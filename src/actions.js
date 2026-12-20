'use strict';

/**
 * Rovo Agent Actions for Latchit.
 * All actions are read-only and return explicit evidence, confidence markers,
 * and scan scope limits to support calibrated human-in-the-loop review.
 */

const apiMod = require('@forge/api');
const api = apiMod.default || apiMod;
const { route } = apiMod;

const { classifyIssueChanges } = require('./lib/classifier');
const { getIssueLedger, getLatestDecisionMap } = require('./lib/ledger');

function extractPlainText(doc) {
  if (!doc) return '';
  if (typeof doc === 'string') return doc;
  if (typeof doc !== 'object') return '';
  if (typeof doc.text === 'string') return doc.text;
  if (Array.isArray(doc.content)) {
    return doc.content.map(extractPlainText).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }
  return '';
}

function summarizeChangeEvent(event) {
  if (event.type === 'comment') {
    const text = (event.body || '').slice(0, 80);
    return `Comment: ${text}${(event.body || '').length > 80 ? '…' : ''}`;
  }
  const items = Array.isArray(event.items) ? event.items : [];
  if (!items.length) return 'Updated issue';
  return items.map((i) => `${i.field}: ${i.fromString || '∅'} → ${i.toString || '∅'}`).join(', ');
}

async function fetchProjectIssues(projectKey, maxResults = 50) {
  const safeProject = String(projectKey || '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
  if (!safeProject) {
    throw new Error('A valid projectKey is required.');
  }

  const jql = `project = "${safeProject}" ORDER BY updated DESC`;
  const response = await api.asApp().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jql,
      maxResults,
      fields: ['summary', 'status', 'priority', 'updated', 'comment'],
      expand: 'changelog',
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Jira search failed (${response.status}): ${text.slice(0, 200)}`);
  }

  const data = await response.json();
  return { projectKey: safeProject, issues: data.issues || [], maxResults };
}

async function analyzeIssueChanges(issue) {
  const fields = issue.fields || {};
  const histories = (issue.changelog && issue.changelog.histories) || [];
  const comments = ((fields.comment && fields.comment.comments) || []).map((c) => ({
    id: c.id,
    author: c.author,
    created: c.created,
    body: extractPlainText(c.body),
  }));

  const latestMap = await getLatestDecisionMap(issue.key);
  const classified = classifyIssueChanges(histories, comments).map((ev) => {
    const decisionEntry = latestMap[ev.id] || null;
    return {
      issueKey: issue.key,
      issueSummary: fields.summary || '',
      changeId: ev.id,
      type: ev.type,
      created: ev.created,
      authorName: (ev.author && ev.author.displayName) || 'Unknown',
      actorClass: ev.actorClass,
      confidence: ev.confidence,
      riskLevel: ev.riskLevel,
      needsLatch: ev.needsLatch,
      evidence: ev.evidence,
      changeSummary: summarizeChangeEvent(ev),
      decision: decisionEntry ? decisionEntry.decision : null,
      isUnlatched: ev.needsLatch && !decisionEntry,
    };
  });

  return classified;
}

/**
 * Rovo action: check-sprint-readiness
 */
async function checkSprintReadiness(payload = {}) {
  const { projectKey, issues, maxResults } = await fetchProjectIssues(payload.projectKey, 50);

  let unlatchedCount = 0;
  let unlatchedHighRisk = 0;
  let unlatchedAi = 0;
  let unlatchedAutomation = 0;
  let flaggedCount = 0;
  let latchedCount = 0;
  let lowConfidenceCount = 0;
  const topRisks = [];

  for (const issue of issues) {
    const changes = await analyzeIssueChanges(issue);
    for (const ch of changes) {
      if (ch.decision === 'flagged') flaggedCount++;
      if (ch.decision === 'latched') latchedCount++;
      if (ch.isUnlatched) {
        unlatchedCount++;
        if (ch.riskLevel === 'high') unlatchedHighRisk++;
        if (ch.actorClass === 'ai_bot') unlatchedAi++;
        if (ch.actorClass === 'automation') unlatchedAutomation++;
        if (ch.confidence === 'low') lowConfidenceCount++;
        if (topRisks.length < 10) {
          topRisks.push({
            issueKey: ch.issueKey,
            changeId: ch.changeId,
            actorClass: ch.actorClass,
            confidence: ch.confidence,
            riskLevel: ch.riskLevel,
            changeSummary: ch.changeSummary,
            evidence: ch.evidence,
          });
        }
      }
    }
  }

  const verdict =
    flaggedCount > 0
      ? 'HOLD'
      : unlatchedHighRisk > 0 || unlatchedCount > 0
        ? 'REVIEW REQUIRED'
        : 'READY';

  return {
    projectKey,
    verdict,
    issuesScanned: issues.length,
    scanLimit: maxResults,
    scanTruncated: issues.length >= maxResults,
    counts: {
      unlatched: unlatchedCount,
      unlatchedHighRisk,
      unlatchedAi,
      unlatchedAutomation,
      flagged: flaggedCount,
      latched: latchedCount,
      lowConfidenceUnlatched: lowConfidenceCount,
    },
    topRisks,
    note:
      issues.length >= maxResults
        ? `Scan capped at ${maxResults} most recently updated issues; older sprint items were not inspected.`
        : 'All issues returned by the project search were inspected.',
  };
}

/**
 * Rovo action: list-unlatched-changes
 */
async function listUnlatchedChanges(payload = {}) {
  const { projectKey, issues, maxResults } = await fetchProjectIssues(payload.projectKey, 50);
  const unlatched = [];

  for (const issue of issues) {
    const changes = await analyzeIssueChanges(issue);
    for (const ch of changes) {
      if (ch.isUnlatched) {
        unlatched.push({
          issueKey: ch.issueKey,
          issueSummary: ch.issueSummary,
          changeId: ch.changeId,
          actorClass: ch.actorClass,
          confidence: ch.confidence,
          riskLevel: ch.riskLevel,
          authorName: ch.authorName,
          created: ch.created,
          changeSummary: ch.changeSummary,
          evidence: ch.evidence,
        });
      }
    }
  }

  return {
    projectKey,
    issuesScanned: issues.length,
    scanTruncated: issues.length >= maxResults,
    totalUnlatched: unlatched.length,
    changes: unlatched.slice(0, 25),
    omittedCount: Math.max(0, unlatched.length - 25),
  };
}

/**
 * Rovo action: get-ticket-latch-ledger
 */
async function getTicketLatchLedger(payload = {}) {
  const issueKey = String(payload.issueKey || '').trim().toUpperCase();
  if (!issueKey) {
    throw new Error('issueKey is required.');
  }

  const response = await api.asApp().requestJira(
    route`/rest/api/3/issue/${issueKey}?expand=changelog`,
    { headers: { Accept: 'application/json' } }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to fetch issue ${issueKey} (${response.status}): ${text.slice(0, 200)}`);
  }

  const issue = await response.json();
  const changes = await analyzeIssueChanges(issue);
  const ledger = await getIssueLedger(issueKey);

  return {
    issueKey,
    summary: (issue.fields && issue.fields.summary) || '',
    status: (issue.fields && issue.fields.status && issue.fields.status.name) || 'Unknown',
    unlatchedCount: changes.filter((c) => c.isUnlatched).length,
    changes: changes.slice(0, 20),
    ledger,
  };
}

module.exports = {
  checkSprintReadiness,
  listUnlatchedChanges,
  getTicketLatchLedger,
};
