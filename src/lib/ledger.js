'use strict';

/**
 * Immutable Latch Review Ledger backed by @forge/kvs with graceful in-memory
 * fallback so unit tests and local Node execution work without Forge runtime.
 */

const VALID_DECISIONS = new Set(['latched', 'reverted', 'flagged', 'reopened']);

const memoryStore = new Map();
let cachedKvs = undefined;

function getKvs() {
  if (cachedKvs !== undefined) return cachedKvs;
  try {
    // Only use @forge/kvs when actually available and running inside Forge.
    if (process.env.FORGE_APP_ID || process.env.FORGE_ENV) {
      const mod = require('@forge/kvs');
      cachedKvs = mod.kvs || mod.default || mod;
    } else {
      cachedKvs = null;
    }
  } catch {
    cachedKvs = null;
  }
  return cachedKvs;
}

function ledgerKey(issueKey) {
  return `ledger:${String(issueKey || '').trim().toUpperCase()}`;
}

function generateEntryId(issueKey) {
  const rand = Math.random().toString(36).slice(2, 8);
  return `latch-${String(issueKey).toUpperCase()}-${Date.now()}-${rand}`;
}

async function readRaw(key) {
  const kvs = getKvs();
  if (kvs) {
    const val = await kvs.get(key);
    return Array.isArray(val) ? val : [];
  }
  const val = memoryStore.get(key);
  return Array.isArray(val) ? val.slice() : [];
}

async function writeRaw(key, value) {
  const kvs = getKvs();
  if (kvs) {
    await kvs.set(key, value);
    return;
  }
  memoryStore.set(key, value.slice());
}

/**
 * Retrieves all immutable latch entries for an issue (oldest first).
 */
async function getIssueLedger(issueKey) {
  const key = ledgerKey(issueKey);
  return readRaw(key);
}

/**
 * Appends a new immutable decision entry to an issue's ledger.
 */
async function recordLatchEntry({ issueKey, changeId, decision, reviewer, note, metadata }) {
  const normalizedIssue = String(issueKey || '').trim().toUpperCase();
  if (!normalizedIssue) {
    throw new Error('issueKey is required');
  }
  const normalizedChange = String(changeId || '').trim();
  if (!normalizedChange) {
    throw new Error('changeId is required');
  }
  const normalizedDecision = String(decision || '').trim().toLowerCase();
  if (!VALID_DECISIONS.has(normalizedDecision)) {
    throw new Error(`Invalid decision "${decision}". Must be one of: latched, reverted, flagged, reopened`);
  }

  const entry = Object.freeze({
    entryId: generateEntryId(normalizedIssue),
    issueKey: normalizedIssue,
    changeId: normalizedChange,
    decision: normalizedDecision,
    reviewer: Object.freeze({
      accountId: (reviewer && reviewer.accountId) || 'unknown',
      displayName: (reviewer && reviewer.displayName) || 'Unknown Reviewer',
    }),
    timestamp: new Date().toISOString(),
    note: typeof note === 'string' ? note.trim() : '',
    metadata: metadata && typeof metadata === 'object' ? Object.freeze({ ...metadata }) : Object.freeze({}),
  });

  const key = ledgerKey(normalizedIssue);
  const existing = await readRaw(key);
  const updated = [...existing, entry];
  await writeRaw(key, updated);

  return { entry, ledger: updated };
}

/**
 * Returns a map of changeId -> latest immutable ledger entry for an issue.
 */
async function getLatestDecisionMap(issueKey) {
  const entries = await getIssueLedger(issueKey);
  const map = {};
  for (const entry of entries) {
    map[entry.changeId] = entry;
  }
  return map;
}

/**
 * Computes aggregate ledger decision counts across a list of issue keys.
 */
async function getProjectLedgerSummary(issueKeys = []) {
  const totals = {
    latched: 0,
    reverted: 0,
    flagged: 0,
    totalEntries: 0,
    byIssue: {},
  };

  for (const rawKey of issueKeys) {
    const key = String(rawKey || '').trim().toUpperCase();
    if (!key) continue;
    const latestMap = await getLatestDecisionMap(key);
    const values = Object.values(latestMap);
    const issueCounts = { latched: 0, reverted: 0, flagged: 0 };

    for (const entry of values) {
      if (issueCounts[entry.decision] !== undefined) {
        issueCounts[entry.decision] += 1;
        totals[entry.decision] += 1;
      }
      totals.totalEntries += 1;
    }

    totals.byIssue[key] = issueCounts;
  }

  return totals;
}

/**
 * Clears the in-memory store (for unit tests only).
 */
function _resetMemoryStore() {
  memoryStore.clear();
}

module.exports = {
  VALID_DECISIONS,
  getIssueLedger,
  recordLatchEntry,
  getLatestDecisionMap,
  getProjectLedgerSummary,
  _resetMemoryStore,
};
