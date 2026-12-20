'use strict';

const Resolver = require('@forge/resolver').default;
const apiMod = require('@forge/api');
const api = apiMod.default || apiMod;
const { route } = apiMod;

const { classifyIssueChanges } = require('./lib/classifier');
const { translateNlToJql } = require('./lib/nlToJql');
const {
  getIssueLedger,
  recordLatchEntry,
  getLatestDecisionMap,
} = require('./lib/ledger');
const {
  listConfluenceSpaces,
  createConfluenceAuditPage,
} = require('./lib/confluence');

const resolver = new Resolver();

/**
 * Flattens Atlassian Document Format (ADF) or plain text into a string.
 */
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
    const snippet = (event.body || '').slice(0, 90);
    return `Comment: ${snippet}${(event.body || '').length > 90 ? '…' : ''}`;
  }
  const items = Array.isArray(event.items) ? event.items : [];
  if (!items.length) return 'Updated issue';
  return items
    .map((it) => `${it.field}: ${it.fromString || '∅'} → ${it.toString || '∅'}`)
    .join(', ');
}

function normalizeIssueRecord(issue, latestDecisionMap = {}) {
  const fields = issue.fields || {};
  const histories = (issue.changelog && issue.changelog.histories) || [];
  const rawComments = (fields.comment && fields.comment.comments) || [];
  const comments = rawComments.map((c) => ({
    id: c.id,
    author: c.author,
    created: c.created,
    body: extractPlainText(c.body),
  }));

  const changes = classifyIssueChanges(histories, comments).map((ev) => {
    const decisionEntry = latestDecisionMap[ev.id] || null;
    const decision = decisionEntry && decisionEntry.decision !== 'reopened' ? decisionEntry.decision : null;
    const isUnlatched = decisionEntry
      ? decisionEntry.decision === 'reopened'
      : ev.needsLatch;
    return {
      ...ev,
      changeSummary: summarizeChangeEvent(ev),
      decision,
      decisionEntry,
      isUnlatched,
    };
  });

  const unlatchedCount = changes.filter((c) => c.isUnlatched).length;
  const unlatchedAiCount = changes.filter((c) => c.isUnlatched && c.actorClass === 'ai_bot').length;
  const unlatchedAutoCount = changes.filter((c) => c.isUnlatched && c.actorClass === 'automation').length;
  const latchedCount = changes.filter((c) => c.decision === 'latched').length;
  const flaggedCount = changes.filter((c) => c.decision === 'flagged').length;
  const revertedCount = changes.filter((c) => c.decision === 'reverted').length;

  const subtasks = Array.isArray(fields.subtasks)
    ? fields.subtasks.map((st) => ({
        key: st.key,
        title: (st.fields && st.fields.summary) || st.key,
        status: (st.fields && st.fields.status && st.fields.status.name) || 'Open',
      }))
    : [];

  return {
    id: issue.id,
    key: issue.key,
    summary: fields.summary || '',
    description: extractPlainText(fields.description),
    status: fields.status ? fields.status.name : 'Unknown',
    statusCategory: fields.status && fields.status.statusCategory ? fields.status.statusCategory.name : '',
    priority: fields.priority ? fields.priority.name : 'None',
    issueType: fields.issuetype ? fields.issuetype.name : 'Issue',
    assignee: fields.assignee
      ? { accountId: fields.assignee.accountId, displayName: fields.assignee.displayName, avatarUrl: fields.assignee.avatarUrls && fields.assignee.avatarUrls['24x24'] }
      : null,
    updated: fields.updated || null,
    labels: Array.isArray(fields.labels) ? fields.labels : [],
    subtasks,
    comments,
    counts: {
      totalChanges: changes.length,
      unlatched: unlatchedCount,
      unlatchedAi: unlatchedAiCount,
      unlatchedAutomation: unlatchedAutoCount,
      latched: latchedCount,
      flagged: flaggedCount,
      reverted: revertedCount,
    },
    changes,
  };
}

function matchesLatchFilter(issueRecord, latchFilter) {
  if (!latchFilter) return true;
  switch (latchFilter) {
    case 'unlatched':
      return issueRecord.counts.unlatched > 0;
    case 'unlatched_ai':
      return issueRecord.counts.unlatchedAi > 0;
    case 'unlatched_automation':
      return issueRecord.counts.unlatchedAutomation > 0;
    case 'latched':
      return issueRecord.counts.latched > 0;
    case 'flagged':
      return issueRecord.counts.flagged > 0;
    case 'reverted':
      return issueRecord.counts.reverted > 0;
    default:
      return true;
  }
}

async function searchJiraIssues(jql, maxResults = 40) {
  const response = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      jql,
      maxResults,
      fields: ['summary', 'description', 'status', 'priority', 'issuetype', 'assignee', 'updated', 'labels', 'comment', 'subtasks'],
      expand: 'changelog',
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Jira search failed (${response.status}): ${errText.slice(0, 240)}`);
  }

  const data = await response.json();
  return data.issues || [];
}

async function getCurrentUser() {
  try {
    const response = await api.asUser().requestJira(route`/rest/api/3/myself`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return { accountId: 'unknown', displayName: 'Current User' };
    const me = await response.json();
    return {
      accountId: me.accountId || 'unknown',
      displayName: me.displayName || 'Current User',
      avatarUrl: me.avatarUrls && me.avatarUrls['24x24'],
    };
  } catch {
    return { accountId: 'unknown', displayName: 'Current User' };
  }
}

function buildProjectAuditBreakdown(issues) {
  const unlatchedItems = [];
  const latchedItems = [];
  const flaggedItems = [];

  for (const issue of issues) {
    for (const ch of issue.changes) {
      const item = {
        issueKey: issue.key,
        changeId: ch.id,
        actorClass: ch.actorClass,
        confidence: ch.confidence,
        riskLevel: ch.riskLevel,
        summary: ch.changeSummary,
        evidence: ch.evidence,
        decision: ch.decision || 'unlatched',
      };
      if (ch.decision === 'flagged') {
        flaggedItems.push(item);
      } else if (ch.decision === 'latched') {
        latchedItems.push(item);
      } else if (ch.isUnlatched) {
        unlatchedItems.push(item);
      }
    }
  }

  return { unlatchedItems, latchedItems, flaggedItems };
}

// ---------------------------------------------------------------------------
// Resolver Definitions
// ---------------------------------------------------------------------------

resolver.define('getContextInfo', async (req) => {
  const ctx = req.context || {};
  const ext = ctx.extension || {};
  const me = await getCurrentUser();
  return {
    user: me,
    projectKey: ext.project ? ext.project.key : null,
    issueKey: ext.issue ? ext.issue.key : null,
    moduleKey: ctx.moduleKey || null,
  };
});

resolver.define('translateQuery', async (req) => {
  const { query = '', projectKey = '' } = req.payload || {};
  return translateNlToJql(query, projectKey);
});

resolver.define('getProjectQueue', async (req) => {
  const payload = req.payload || {};
  const ext = (req.context && req.context.extension) || {};
  const projectKey = payload.projectKey || (ext.project && ext.project.key) || '';
  const query = payload.query || '';

  const translation = translateNlToJql(query, projectKey);
  const effectiveLatchFilter = payload.latchFilter || translation.latchFilter || null;

  const rawIssues = await searchJiraIssues(translation.jql, 40);
  const enriched = [];

  for (const issue of rawIssues) {
    const latestMap = await getLatestDecisionMap(issue.key);
    enriched.push(normalizeIssueRecord(issue, latestMap));
  }

  const filtered = enriched.filter((rec) => matchesLatchFilter(rec, effectiveLatchFilter));

  const summary = {
    issuesScanned: enriched.length,
    issuesReturned: filtered.length,
    unlatched: enriched.reduce((sum, i) => sum + i.counts.unlatched, 0),
    unlatchedAi: enriched.reduce((sum, i) => sum + i.counts.unlatchedAi, 0),
    unlatchedAutomation: enriched.reduce((sum, i) => sum + i.counts.unlatchedAutomation, 0),
    flagged: enriched.reduce((sum, i) => sum + i.counts.flagged, 0),
    latched: enriched.reduce((sum, i) => sum + i.counts.latched, 0),
    reverted: enriched.reduce((sum, i) => sum + i.counts.reverted, 0),
  };

  return {
    projectKey,
    translation,
    appliedLatchFilter: effectiveLatchFilter,
    summary,
    issues: filtered,
  };
});

resolver.define('getIssueDetail', async (req) => {
  const payload = req.payload || {};
  const ext = (req.context && req.context.extension) || {};
  const issueKey = payload.issueKey || (ext.issue && ext.issue.key);
  if (!issueKey) throw new Error('issueKey is required');

  const response = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?expand=changelog,transitions`,
    { headers: { Accept: 'application/json' } }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Failed to fetch issue ${issueKey} (${response.status}): ${errText.slice(0, 200)}`);
  }

  const issue = await response.json();
  const ledger = await getIssueLedger(issueKey);
  const latestMap = {};
  for (const entry of ledger) {
    latestMap[entry.changeId] = entry;
  }

  const normalized = normalizeIssueRecord(issue, latestMap);
  const transitions = (issue.transitions || []).map((t) => ({
    id: t.id,
    name: t.name,
    toStatus: t.to ? t.to.name : t.name,
  }));

  return {
    issue: {
      ...normalized,
      description: extractPlainText(issue.fields && issue.fields.description),
    },
    transitions,
    ledger,
  };
});

resolver.define('latchChange', async (req) => {
  const { issueKey, changeId, decision, note = '' } = req.payload || {};
  const reviewer = await getCurrentUser();
  return recordLatchEntry({ issueKey, changeId, decision, reviewer, note });
});

resolver.define('latchAllIssueChanges', async (req) => {
  const { issueKey, changeIds, note = 'Batch approved in Latch It!' } = req.payload || {};
  if (!issueKey) throw new Error('issueKey is required');
  const reviewer = await getCurrentUser();
  let targets = Array.isArray(changeIds) ? changeIds.filter(Boolean) : [];

  if (targets.length === 0) {
    const response = await api.asUser().requestJira(
      route`/rest/api/3/issue/${issueKey}?expand=changelog`,
      { headers: { Accept: 'application/json' } }
    );
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Failed to fetch ${issueKey} (${response.status}): ${errText.slice(0, 200)}`);
    }
    const issue = await response.json();
    const latestMap = await getLatestDecisionMap(issueKey);
    const normalized = normalizeIssueRecord(issue, latestMap);
    targets = normalized.changes.filter((c) => c.isUnlatched).map((c) => c.id);
  }

  const results = [];
  for (const cid of targets) {
    results.push(await recordLatchEntry({ issueKey, changeId: cid, decision: 'latched', reviewer, note }));
  }
  return { ok: true, issueKey, latchedCount: results.length, results };
});

resolver.define('revertChange', async (req) => {
  const { issueKey, field, previousValue, changeId } = req.payload || {};
  if (!issueKey) throw new Error('issueKey is required');
  if (!field) throw new Error('field is required');

  const normalizedField = String(field).trim().toLowerCase();

  if (normalizedField === 'status') {
    const tRes = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/transitions`, {
      headers: { Accept: 'application/json' },
    });
    if (!tRes.ok) {
      throw new Error(`Failed to load transitions for ${issueKey}`);
    }
    const tData = await tRes.json();
    const target = (tData.transitions || []).find(
      (t) =>
        (t.to && t.to.name && t.to.name.toLowerCase() === String(previousValue || '').toLowerCase()) ||
        (t.name && t.name.toLowerCase() === String(previousValue || '').toLowerCase())
    );
    if (!target) {
      throw new Error(`No available transition back to status "${previousValue}" on ${issueKey}`);
    }
    const doRes = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/transitions`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ transition: { id: target.id } }),
    });
    if (!doRes.ok) {
      const text = await doRes.text();
      throw new Error(`Failed to revert status (${doRes.status}): ${text.slice(0, 200)}`);
    }
  } else {
    const fieldsPayload = {};
    if (normalizedField === 'priority') {
      fieldsPayload.priority = { name: previousValue };
    } else if (normalizedField === 'summary') {
      fieldsPayload.summary = String(previousValue || '');
    } else if (normalizedField === 'labels') {
      fieldsPayload.labels = Array.isArray(previousValue)
        ? previousValue
        : String(previousValue || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    } else {
      throw new Error(`Field "${field}" is not supported for one-click revert. Supported: priority, summary, status, labels.`);
    }

    const updateRes = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}`, {
      method: 'PUT',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: fieldsPayload }),
    });

    if (!updateRes.ok) {
      const text = await updateRes.text();
      throw new Error(`Failed to revert ${field} (${updateRes.status}): ${text.slice(0, 200)}`);
    }
  }

  const reviewer = await getCurrentUser();
  const ledgerResult = await recordLatchEntry({
    issueKey,
    changeId: changeId || `revert-${normalizedField}-${Date.now()}`,
    decision: 'reverted',
    reviewer,
    note: `Reverted ${field} to "${previousValue}"`,
    metadata: { field, previousValue },
  });

  return {
    ok: true,
    issueKey,
    field,
    previousValue,
    ...ledgerResult,
  };
});

resolver.define('transitionIssue', async (req) => {
  const { issueKey, transitionId, status } = req.payload || {};
  if (!issueKey || (!transitionId && !status)) {
    throw new Error('issueKey and either transitionId or status are required');
  }

  let resolvedId = transitionId ? String(transitionId) : '';
  if (!resolvedId && status) {
    const tRes = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/transitions`, {
      headers: { Accept: 'application/json' },
    });
    if (!tRes.ok) {
      throw new Error(`Failed to load transitions for ${issueKey} (${tRes.status})`);
    }
    const tData = await tRes.json();
    const wanted = String(status).trim().toLowerCase();
    const match = (tData.transitions || []).find(
      (t) =>
        (t.to && t.to.name && t.to.name.toLowerCase() === wanted) ||
        (t.name && t.name.toLowerCase() === wanted)
    );
    if (!match) {
      throw new Error(`No available transition to "${status}" on ${issueKey}`);
    }
    resolvedId = String(match.id);
  }

  const response = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/transitions`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ transition: { id: resolvedId } }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Transition failed (${response.status}): ${text.slice(0, 200)}`);
  }

  return { ok: true, issueKey, transitionId: resolvedId, status: status || null };
});

resolver.define('addQuickComment', async (req) => {
  const { issueKey, body } = req.payload || {};
  if (!issueKey || !String(body || '').trim()) {
    throw new Error('issueKey and non-empty comment body are required');
  }

  const response = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      body: {
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: String(body).trim() }],
          },
        ],
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to add comment (${response.status}): ${text.slice(0, 200)}`);
  }

  const comment = await response.json();
  return { ok: true, commentId: comment.id, created: comment.created };
});

resolver.define('getConfluenceSpaces', async () => {
  return listConfluenceSpaces();
});

resolver.define('exportConfluenceReceipt', async (req) => {
  const payload = req.payload || {};
  const ext = (req.context && req.context.extension) || {};
  const projectKey = payload.projectKey || (ext.project && ext.project.key) || '';
  if (!projectKey) throw new Error('projectKey is required');

  const me = await getCurrentUser();
  const translation = translateNlToJql('', projectKey);
  const rawIssues = await searchJiraIssues(translation.jql, 40);
  const enriched = [];

  for (const issue of rawIssues) {
    const latestMap = await getLatestDecisionMap(issue.key);
    enriched.push(normalizeIssueRecord(issue, latestMap));
  }

  const { unlatchedItems, latchedItems, flaggedItems } = buildProjectAuditBreakdown(enriched);

  return createConfluenceAuditPage({
    projectKey,
    spaceId: payload.spaceId,
    sprintName: payload.sprintName || 'Current Sprint',
    generatedBy: me.displayName,
    summary: { issuesScanned: enriched.length },
    unlatchedItems,
    latchedItems,
    flaggedItems,
  });
});

exports.handler = resolver.getDefinitions();
