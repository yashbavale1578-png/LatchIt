'use strict';

/**
 * Pure, deterministic classifier for Jira changelog entries and comments.
 * Applies calibrated confidence and explicit evidence signals so humans can
 * audit AI and automation activity without overtrust or blind alerts.
 */

const AI_BOT_PATTERNS = [
  { regex: /\brovo\b/i, label: 'Rovo AI identifier' },
  { regex: /\bcopilot\b/i, label: 'Copilot AI identifier' },
  { regex: /\bclaude\b/i, label: 'Claude AI identifier' },
  { regex: /\b(chatgpt|openai|gpt-?\d*)\b/i, label: 'OpenAI/GPT identifier' },
  { regex: /\banthropic\b/i, label: 'Anthropic AI identifier' },
  { regex: /\bgemini\b/i, label: 'Gemini AI identifier' },
  { regex: /\b(devin|cursor\s*bot|ai\s*agent|ai\s*assistant)\b/i, label: 'AI agent identifier' },
  { regex: /\b(llm|autonomous\s+agent)\b/i, label: 'LLM/autonomous agent identifier' },
];

const AUTOMATION_PATTERNS = [
  { regex: /automation\s+for\s+jira/i, label: 'Automation for Jira' },
  { regex: /jira\s+automation/i, label: 'Jira Automation' },
  { regex: /\bscriptrunner\b/i, label: 'ScriptRunner automation' },
  { regex: /\b(github|gitlab|bitbucket)\s*(app|bot|actions|sync)?\b/i, label: 'VCS integration/bot' },
  { regex: /\b(jenkins|circleci|buildkite|azure\s+pipelines)\b/i, label: 'CI/CD integration' },
  { regex: /\b(dependabot|renovate)\b/i, label: 'Dependency automation bot' },
  { regex: /\b(webhook|auto-?sync|workflow\s+rule)\b/i, label: 'Workflow/webhook automation' },
  { regex: /\bbot\b/i, label: 'Bot naming pattern' },
  { regex: /\bagent\b/i, label: 'Agent naming pattern' },
];

const AI_TEXT_SIGNATURES = [
  { regex: /\b(generated|authored|drafted|updated)\s+by\s+(rovo|ai|copilot|claude|gemini|an?\s+agent)\b/i, label: 'Explicit AI authorship marker in text' },
  { regex: /\bautomated\s+(update|triage|summary|comment|transition)\b/i, label: 'Automated action marker in text' },
  { regex: /\b\[(?:ai|bot|auto(?:mation)?)\]/i, label: 'Bracketed AI/bot tag in text' },
];

const HIGH_RISK_FIELDS = new Set([
  'status',
  'resolution',
  'priority',
  'assignee',
  'fix version',
  'fixversions',
  'sprint',
  'security',
]);

const MEDIUM_RISK_FIELDS = new Set([
  'description',
  'summary',
  'duedate',
  'due date',
  'story points',
  'story point estimate',
  'labels',
  'issuetype',
  'parent',
]);

const RISK_RANK = { low: 0, medium: 1, high: 2 };

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function matchPatterns(text, patterns) {
  const hits = [];
  if (!text) return hits;
  for (const { regex, label } of patterns) {
    if (regex.test(text)) {
      hits.push(label);
    }
  }
  return hits;
}

function computeRiskLevel(entry, isBurst) {
  if (entry.type === 'comment') {
    const body = normalizeText(entry.body);
    if (/\b(urgent|blocker|escalat|revert|approved|ship\s+it|ready\s+to\s+release)\b/i.test(body)) {
      return { riskLevel: 'medium', reason: 'Comment contains release or priority-impacting keywords' };
    }
    return { riskLevel: 'low', reason: 'Comment does not alter structured issue fields' };
  }

  const items = Array.isArray(entry.items) ? entry.items : [];
  let maxRank = 0;
  let reason = 'Minor metadata update';

  for (const item of items) {
    const field = normalizeText(item.field || item.fieldId).toLowerCase();
    if (HIGH_RISK_FIELDS.has(field)) {
      if (RISK_RANK.high > maxRank) {
        maxRank = RISK_RANK.high;
        reason = `High-impact field modified: ${item.field || field}`;
      }
    } else if (MEDIUM_RISK_FIELDS.has(field)) {
      if (RISK_RANK.medium > maxRank) {
        maxRank = RISK_RANK.medium;
        reason = `Scope/schedule field modified: ${item.field || field}`;
      }
    }
  }

  if (isBurst && maxRank < RISK_RANK.high) {
    maxRank = RISK_RANK.high;
    reason = `Multi-field/rapid burst edit (${items.length} fields in event)`;
  }

  const riskLevel = Object.keys(RISK_RANK).find((k) => RISK_RANK[k] === maxRank) || 'low';
  return { riskLevel, reason };
}

/**
 * Classifies a single Jira changelog history item or comment.
 *
 * @param {object} entry - { id, type: 'changelog'|'comment', author, created, items?, body? }
 * @param {object} [context] - Optional { burstCount?: number }
 * @returns {{ actorClass: 'human'|'automation'|'ai_bot', confidence: 'high'|'medium'|'low', evidence: string[], needsLatch: boolean, riskLevel: 'low'|'medium'|'high' }}
 */
function classifyChange(entry = {}, context = {}) {
  const author = entry.author || {};
  const accountType = normalizeText(author.accountType).toLowerCase();
  const displayName = normalizeText(author.displayName);
  const email = normalizeText(author.emailAddress);
  const identityText = [displayName, email].filter(Boolean).join(' ');
  const bodyText = entry.type === 'comment' ? normalizeText(entry.body) : '';
  const items = Array.isArray(entry.items) ? entry.items : [];

  const evidence = [];
  let actorClass = 'human';
  let confidence = 'low';

  const isAppAccount = accountType === 'app';
  const aiIdentityHits = matchPatterns(identityText, AI_BOT_PATTERNS);
  const autoIdentityHits = matchPatterns(identityText, AUTOMATION_PATTERNS);
  const textSigHits = matchPatterns(bodyText, AI_TEXT_SIGNATURES);

  const isMultiFieldBurst = items.length >= 3;
  const isRapidBurst = Number(context.burstCount || 0) >= 3;
  const isBurst = isMultiFieldBurst || isRapidBurst;

  if (isAppAccount) {
    evidence.push('Jira accountType is "app"');
  }
  for (const label of aiIdentityHits) {
    evidence.push(`Author matches ${label}`);
  }
  for (const label of autoIdentityHits) {
    evidence.push(`Author matches ${label}`);
  }
  for (const label of textSigHits) {
    evidence.push(label);
  }
  if (isMultiFieldBurst) {
    evidence.push(`Single event changed ${items.length} fields (bulk edit pattern)`);
  } else if (isRapidBurst) {
    evidence.push(`Author triggered ${context.burstCount} rapid changes in burst window`);
  }

  // Decide actor class and calibrate confidence honestly based on signal strength.
  if (aiIdentityHits.length > 0) {
    actorClass = 'ai_bot';
    confidence = isAppAccount || textSigHits.length > 0 ? 'high' : 'medium';
  } else if (textSigHits.length > 0 && /ai|rovo|copilot|claude|gemini|agent/i.test(bodyText)) {
    actorClass = 'ai_bot';
    confidence = isAppAccount ? 'high' : 'low';
  } else if (isAppAccount || autoIdentityHits.length > 0) {
    actorClass = 'automation';
    if (isAppAccount && autoIdentityHits.length > 0) {
      confidence = 'high';
    } else if (isAppAccount) {
      confidence = 'high';
    } else {
      // Name-only match without accountType='app' could be a human with "agent" in title.
      confidence = 'medium';
    }
  } else if (textSigHits.length > 0) {
    actorClass = 'automation';
    confidence = 'low';
  } else if (isBurst) {
    actorClass = 'human';
    confidence = 'low';
    evidence.push('No app/bot account signal; burst may be scripted or bulk manual edit');
  } else {
    actorClass = 'human';
    if (accountType === 'atlassian') {
      confidence = 'high';
      evidence.push('Standard Atlassian human account (accountType: "atlassian")');
    } else if (displayName) {
      confidence = 'medium';
      evidence.push('No automation or AI markers detected on author profile');
    } else {
      confidence = 'low';
      evidence.push('Missing author metadata — verify actor manually');
    }
  }

  const { riskLevel, reason: riskReason } = computeRiskLevel(entry, isBurst);
  if (riskLevel !== 'low' || entry.type !== 'comment') {
    evidence.push(riskReason);
  }

  const needsLatch = actorClass !== 'human' || (isBurst && riskLevel === 'high');

  return {
    actorClass,
    confidence,
    evidence,
    needsLatch,
    riskLevel,
  };
}

/**
 * Counts how many events the same author created within a 60-second window
 * to detect rapid automated bursts.
 */
function buildBurstCounts(events, windowMs = 60000) {
  const counts = new Map();
  const byAuthor = new Map();

  for (const ev of events) {
    const key = (ev.author && (ev.author.accountId || ev.author.displayName)) || 'unknown';
    const ts = ev.created ? Date.parse(ev.created) : NaN;
    if (!Number.isFinite(ts)) continue;
    if (!byAuthor.has(key)) byAuthor.set(key, []);
    byAuthor.get(key).push({ id: ev.id, ts });
  }

  for (const list of byAuthor.values()) {
    list.sort((a, b) => a.ts - b.ts);
    for (let i = 0; i < list.length; i++) {
      let count = 0;
      for (let j = 0; j < list.length; j++) {
        if (Math.abs(list[j].ts - list[i].ts) <= windowMs) {
          count++;
        }
      }
      counts.set(list[i].id, count);
    }
  }

  return counts;
}

/**
 * Classifies an issue's changelog histories and comments together.
 */
function classifyIssueChanges(histories = [], comments = []) {
  const normalized = [];

  for (const h of histories) {
    normalized.push({
      id: String(h.id || `hist-${normalized.length}`),
      type: 'changelog',
      author: h.author || null,
      created: h.created || null,
      items: Array.isArray(h.items) ? h.items : [],
    });
  }

  for (const c of comments) {
    normalized.push({
      id: String(c.id || `comment-${normalized.length}`),
      type: 'comment',
      author: c.author || null,
      created: c.created || null,
      body: typeof c.body === 'string' ? c.body : '',
    });
  }

  const burstCounts = buildBurstCounts(normalized);

  const classified = normalized
    .map((entry) => {
      const classification = classifyChange(entry, {
        burstCount: burstCounts.get(entry.id) || 1,
      });
      return {
        ...entry,
        ...classification,
      };
    })
    .sort((a, b) => {
      const ta = a.created ? Date.parse(a.created) : 0;
      const tb = b.created ? Date.parse(b.created) : 0;
      return tb - ta;
    });

  return classified;
}

module.exports = {
  classifyChange,
  classifyIssueChanges,
  AI_BOT_PATTERNS,
  AUTOMATION_PATTERNS,
  HIGH_RISK_FIELDS,
  MEDIUM_RISK_FIELDS,
};
