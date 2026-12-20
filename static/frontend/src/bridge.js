let _forgeBridge = null;
let _forgeLoadAttempted = false;

async function loadForgeBridge() {
  if (_forgeLoadAttempted) return _forgeBridge;
  _forgeLoadAttempted = true;
  // @forge/bridge throws synchronously at import time outside an Atlassian iframe.
  if (typeof window === 'undefined' || window === window.parent) {
    return null;
  }
  try {
    const mod = await import('@forge/bridge');
    _forgeBridge = mod;
    return mod;
  } catch {
    return null;
  }
}

async function safeInvoke(name, payload) {
  const bridge = await loadForgeBridge();
  if (!bridge?.invoke) throw new Error('Forge bridge unavailable');
  return bridge.invoke(name, payload);
}

export const STATUS_OPTIONS = ['To Do', 'In Progress', 'In Review', 'Blocked', 'Done'];

const INITIAL_DEMO_ISSUES = [
  {
    key: 'PAY-412',
    summary: 'Idempotency key collision on retried SEPA payouts',
    status: 'In Review',
    priority: 'Critical',
    assignee: { name: 'Maya Lin', initials: 'ML' },
    sprint: 'Sprint 42 · Release 3.14',
    updatedAt: '4m ago',
    storyPoints: 5,
    issueType: 'Bug',
    labels: ['payments', 'release-blocker'],
    description:
      'Duplicate webhook deliveries within a 900ms window generated the same idempotency hash when tenant timezone offset crossed UTC midnight. Guard payout dispatch with a composite tenant + UTC bucket key before retrying.',
    acceptanceCriteria: [
      { id: 'ac-1', text: 'Composite key uses tenantId + instructionId + UTC date bucket', done: true },
      { id: 'ac-2', text: 'Replay test with 20 concurrent SEPA webhooks emits exactly 1 ledger debit', done: true },
      { id: 'ac-3', text: 'Rollback migration verified on staging replica', done: false },
    ],
    subtasks: [
      { key: 'PAY-413', title: 'Add composite unique index on payout_attempts', status: 'Done' },
      { key: 'PAY-414', title: 'Backfill null bucket keys for EU tenants', status: 'In Review' },
    ],
    confluenceDocs: [
      {
        id: 'doc-1',
        title: 'SEPA Retry Semantics & Idempotency Spec',
        space: 'PAY',
        updated: '2h ago',
        url: 'https://example.atlassian.net/wiki/spaces/PAY/pages/41201',
      },
      {
        id: 'doc-2',
        title: 'Release 3.14 Go/No-Go Runbook',
        space: 'REL',
        updated: '18m ago',
        url: 'https://example.atlassian.net/wiki/spaces/REL/pages/31400',
      },
    ],
    comments: [
      {
        id: 'c-1',
        author: 'Rovo Triage Bot',
        actorType: 'ai',
        time: '12m ago',
        body: 'Detected 3 matching Sentry events in eu-central-1. Linked PR #842 and proposed Priority upgrade from High to Critical.',
      },
      {
        id: 'c-2',
        author: 'Maya Lin',
        actorType: 'human',
        time: '6m ago',
        body: 'Reproduced locally with DST skew. Holding final Latch until backfill dry-run finishes on staging.',
      },
    ],
    changes: [
      {
        id: 'ch-412-1',
        field: 'Priority',
        from: 'High',
        to: 'Critical',
        actor: 'Rovo Triage Agent',
        actorType: 'ai',
        source: 'AI Agent · Sentry #9914',
        timestamp: '12m ago',
        confidence: 94,
        evidence: [
          '3 production SEPA retries hit duplicate hash in 24h',
          'Affects EU enterprise cohort ($41.2k volume)',
          'Matches P0 payment-integrity heuristic rule',
        ],
        latchState: 'needs_latch',
        reversible: true,
      },
      {
        id: 'ch-412-2',
        field: 'Fix Version',
        from: '3.15',
        to: '3.14-rc2',
        actor: 'Release Train Rule #09',
        actorType: 'automation',
        source: 'Jira Automation',
        timestamp: '9m ago',
        confidence: 81,
        evidence: [
          'Triggered automatically when label "release-blocker" was added',
          'Target release cutoff: today 18:00 UTC',
        ],
        latchState: 'needs_latch',
        reversible: true,
      },
      {
        id: 'ch-412-3',
        field: 'Acceptance Criteria',
        from: '2 items',
        to: '3 items (+rollback check)',
        actor: 'Maya Lin',
        actorType: 'human',
        source: 'Manual edit',
        timestamp: '6m ago',
        confidence: null,
        evidence: ['Human owner edit during PR #842 review'],
        latchState: 'latched',
        latchedBy: 'Maya Lin',
        latchedAt: '6m ago',
        reversible: false,
      },
    ],
  },
  {
    key: 'AUTH-189',
    summary: 'Shorten OAuth refresh rotation grace window to 30s',
    status: 'In Review',
    priority: 'High',
    assignee: { name: 'Devon Brooks', initials: 'DB' },
    sprint: 'Sprint 42 · Release 3.14',
    updatedAt: '14m ago',
    storyPoints: 3,
    issueType: 'Security',
    labels: ['auth', 'oauth'],
    description:
      'Reduce the refresh-token reuse grace window from 120s to 30s to tighten replay resistance while avoiding false revocations on flaky mobile handoffs.',
    acceptanceCriteria: [
      { id: 'ac-1', text: 'Grace window configurable via env OAUTH_ROTATION_GRACE_SEC', done: true },
      { id: 'ac-2', text: 'Telemetry counter tracks rejected vs accepted reuse events', done: true },
    ],
    subtasks: [
      { key: 'AUTH-190', title: 'Update mobile retry backoff docs', status: 'Done' },
    ],
    confluenceDocs: [
      {
        id: 'doc-3',
        title: 'Token Rotation Security Baseline',
        space: 'SEC',
        updated: '1d ago',
        url: 'https://example.atlassian.net/wiki/spaces/SEC/pages/18902',
      },
    ],
    comments: [
      {
        id: 'c-3',
        author: 'Devon Brooks',
        actorType: 'human',
        time: '22m ago',
        body: 'iOS 17 background refresh peaks at 18s p99, so 30s leaves clean headroom.',
      },
    ],
    changes: [
      {
        id: 'ch-189-1',
        field: 'Description',
        from: 'grace window: 60s',
        to: 'grace window: 30s (p99 headroom)',
        actor: 'Latchit Copilot',
        actorType: 'ai',
        source: 'AI Agent · PR #839 diff',
        timestamp: '14m ago',
        confidence: 91,
        evidence: [
          'Synced from PR #839 config constant DEFAULT_GRACE_MS = 30000',
          'Referenced Datadog p99 mobile reconnect latency: 18.4s',
        ],
        latchState: 'needs_latch',
        reversible: true,
      },
      {
        id: 'ch-189-2',
        field: 'Assignee',
        from: 'Unassigned',
        to: 'Devon Brooks',
        actor: 'Codeowners Sync',
        actorType: 'automation',
        source: 'GitHub → Jira',
        timestamp: '1h ago',
        confidence: 98,
        evidence: ['Matched CODEOWNERS rule /services/auth/**'],
        latchState: 'latched',
        latchedBy: 'Devon Brooks',
        latchedAt: '41m ago',
        reversible: true,
      },
    ],
  },
  {
    key: 'BILL-204',
    summary: 'Prorate mid-cycle seat upgrades using daily billing units',
    status: 'Blocked',
    priority: 'High',
    assignee: { name: 'Priya Nair', initials: 'PN' },
    sprint: 'Sprint 42 · Release 3.14',
    updatedAt: '27m ago',
    storyPoints: 8,
    issueType: 'Story',
    labels: ['billing', 'stripe'],
    description:
      'Finance requested daily proration rounding for enterprise upgrades above 25 seats. Currently blocked waiting on legal confirmation for EU VAT line-item rounding.',
    acceptanceCriteria: [
      { id: 'ac-1', text: 'Half-up rounding verified on EUR, GBP, and USD invoices', done: true },
      { id: 'ac-2', text: 'Invoice PDF displays proration window dates explicitly', done: false },
    ],
    subtasks: [
      { key: 'BILL-205', title: 'Stripe webhook fixture updates', status: 'Done' },
      { key: 'BILL-206', title: 'Legal sign-off on VAT rounding note', status: 'Blocked' },
    ],
    confluenceDocs: [
      {
        id: 'doc-4',
        title: 'Enterprise Proration Policy v2',
        space: 'FIN',
        updated: '3h ago',
        url: 'https://example.atlassian.net/wiki/spaces/FIN/pages/20411',
      },
    ],
    comments: [
      {
        id: 'c-4',
        author: 'Priya Nair',
        actorType: 'human',
        time: '27m ago',
        body: 'Flagged the AI story-point bump — scope did not change, only legal sign-off is pending.',
      },
    ],
    changes: [
      {
        id: 'ch-204-1',
        field: 'Story Points',
        from: '5',
        to: '8',
        actor: 'Sprint Sizer Bot',
        actorType: 'ai',
        source: 'AI Agent · Velocity model',
        timestamp: '35m ago',
        confidence: 62,
        evidence: [
          'Detected label "stripe" + 2 open subtasks',
          'Low confidence: no code diff added in last 48h',
        ],
        latchState: 'flagged',
        reversible: true,
      },
      {
        id: 'ch-204-2',
        field: 'Status',
        from: 'In Progress',
        to: 'Blocked',
        actor: 'Priya Nair',
        actorType: 'human',
        source: 'Manual edit',
        timestamp: '27m ago',
        confidence: null,
        evidence: ['Blocked on BILL-206 legal review'],
        latchState: 'latched',
        latchedBy: 'Priya Nair',
        latchedAt: '27m ago',
        reversible: false,
      },
    ],
  },
  {
    key: 'API-871',
    summary: 'Add cursor pagination to /v2/audit-events endpoint',
    status: 'Done',
    priority: 'Medium',
    assignee: { name: 'Tomás Rivera', initials: 'TR' },
    sprint: 'Sprint 42 · Release 3.14',
    updatedAt: '42m ago',
    storyPoints: 5,
    issueType: 'Story',
    labels: ['api', 'perf'],
    description:
      'Offset pagination degraded past 100k rows for large org exports. Replaced with opaque keyset cursor (created_at, id) returning consistent pages under concurrent writes.',
    acceptanceCriteria: [
      { id: 'ac-1', text: 'p95 latency under 85ms at 500k audit rows', done: true },
      { id: 'ac-2', text: 'Backward compatible fallback for ?page= parameter', done: true },
    ],
    subtasks: [],
    confluenceDocs: [
      {
        id: 'doc-5',
        title: 'Public API v2 Pagination Guide',
        space: 'DEV',
        updated: '1d ago',
        url: 'https://example.atlassian.net/wiki/spaces/DEV/pages/87100',
      },
    ],
    comments: [
      {
        id: 'c-5',
        author: 'Tomás Rivera',
        actorType: 'human',
        time: '45m ago',
        body: 'Benchmarked at 61ms p95 on staging clone. Ready for Release 3.14.',
      },
    ],
    changes: [
      {
        id: 'ch-871-1',
        field: 'Status',
        from: 'In Review',
        to: 'Done',
        actor: 'Tomás Rivera',
        actorType: 'human',
        source: 'Manual transition',
        timestamp: '42m ago',
        confidence: null,
        evidence: ['All CI checks green · PR #821 merged'],
        latchState: 'latched',
        latchedBy: 'Tomás Rivera',
        latchedAt: '42m ago',
        reversible: false,
      },
      {
        id: 'ch-871-2',
        field: 'Release Note',
        from: '(empty)',
        to: 'Added opaque cursor pagination to /v2/audit-events',
        actor: 'Changelog Writer Bot',
        actorType: 'ai',
        source: 'AI Agent · Merge commit',
        timestamp: '40m ago',
        confidence: 96,
        evidence: ['Drafted from merged commit 4f9a21c', 'Zero breaking changes detected'],
        latchState: 'latched',
        latchedBy: 'Tomás Rivera',
        latchedAt: '38m ago',
        reversible: true,
      },
    ],
  },
  {
    key: 'PLAT-305',
    summary: 'Migrate Redis session cluster to TLS 1.3 enforcing cipher suite',
    status: 'In Progress',
    priority: 'High',
    assignee: { name: 'Hannah Cho', initials: 'HC' },
    sprint: 'Sprint 42 · Release 3.14',
    updatedAt: '1h ago',
    storyPoints: 5,
    issueType: 'Task',
    labels: ['infra', 'tls'],
    description:
      'Enforce TLS 1.3 across staging and production session clusters with dual-stack rollout so older worker nodes drain cleanly without dropping active carts.',
    acceptanceCriteria: [
      { id: 'ac-1', text: 'Zero TLS handshake errors across canary window (2h)', done: true },
      { id: 'ac-2', text: 'Disable TLS 1.2 fallback after worker fleet hits v4.8', done: false },
    ],
    subtasks: [
      { key: 'PLAT-306', title: 'Rotate staging CA bundle', status: 'Done' },
    ],
    confluenceDocs: [],
    comments: [],
    changes: [
      {
        id: 'ch-305-1',
        field: 'Component',
        from: 'core-api',
        to: 'edge-infra',
        actor: 'Component Classifier',
        actorType: 'ai',
        source: 'AI Agent · Terraform plan',
        timestamp: '1h ago',
        confidence: 88,
        evidence: [
          'Touched modules/redis-session/tls.tf in linked branch',
          'No application routes modified',
        ],
        latchState: 'needs_latch',
        reversible: true,
      },
    ],
  },
  {
    key: 'OBS-118',
    summary: 'Deduplicate noisy Postgres connection-pool alert pages',
    status: 'Done',
    priority: 'Medium',
    assignee: { name: 'Samir Patel', initials: 'SP' },
    sprint: 'Sprint 42 · Release 3.14',
    updatedAt: '2h ago',
    storyPoints: 2,
    issueType: 'Task',
    labels: ['observability', 'oncall'],
    description:
      'Group transient PgBouncer saturation spikes inside a 3-minute evaluation window to eliminate duplicate PagerDuty wakeups during rolling deploys.',
    acceptanceCriteria: [
      { id: 'ac-1', text: 'Alert fires once per deploy spike instead of per pod', done: true },
    ],
    subtasks: [],
    confluenceDocs: [
      {
        id: 'doc-6',
        title: 'On-Call Alert Hygiene Playbook',
        space: 'SRE',
        updated: '4d ago',
        url: 'https://example.atlassian.net/wiki/spaces/SRE/pages/11809',
      },
    ],
    comments: [],
    changes: [
      {
        id: 'ch-118-1',
        field: 'Status',
        from: 'In Review',
        to: 'Done',
        actor: 'Deploy Tracker',
        actorType: 'automation',
        source: 'Jira Automation',
        timestamp: '2h ago',
        confidence: 95,
        evidence: ['Production monitor verified 0 duplicate pages over 24h'],
        latchState: 'latched',
        latchedBy: 'Samir Patel',
        latchedAt: '1h ago',
        reversible: true,
      },
    ],
  },
  {
    key: 'PAY-419',
    summary: 'Expose retry-after header on payout webhook 429 responses',
    status: 'In Review',
    priority: 'Low',
    assignee: { name: 'Maya Lin', initials: 'ML' },
    sprint: 'Sprint 42 · Release 3.14',
    updatedAt: '2h ago',
    storyPoints: 1,
    issueType: 'Task',
    labels: ['payments', 'dx'],
    description:
      'Return standard Retry-After seconds header when tenant webhook rate limiter trips so partner integrations back off accurately instead of spinning.',
    acceptanceCriteria: [
      { id: 'ac-1', text: 'Header matches token bucket refill seconds rounded up', done: true },
    ],
    subtasks: [],
    confluenceDocs: [],
    comments: [],
    changes: [
      {
        id: 'ch-419-1',
        field: 'Labels',
        from: 'payments',
        to: 'payments, dx, docs-needed',
        actor: 'Docs Drift Guard',
        actorType: 'ai',
        source: 'AI Agent · OpenAPI diff',
        timestamp: '2h ago',
        confidence: 84,
        evidence: ['New HTTP response header detected in openapi.yaml'],
        latchState: 'needs_latch',
        reversible: true,
      },
    ],
  },
  {
    key: 'SEC-092',
    summary: 'Enforce CSP frame-ancestors on embedded admin preview routes',
    status: 'Done',
    priority: 'Critical',
    assignee: { name: 'Devon Brooks', initials: 'DB' },
    sprint: 'Sprint 42 · Release 3.14',
    updatedAt: '3h ago',
    storyPoints: 3,
    issueType: 'Security',
    labels: ['security', 'csp'],
    description:
      'Tighten Content-Security-Policy frame-ancestors directive to verified workspace origins across all admin iframe preview routes.',
    acceptanceCriteria: [
      { id: 'ac-1', text: 'Pen-test clickjacking probe returns blocked in Chrome & Safari', done: true },
    ],
    subtasks: [],
    confluenceDocs: [],
    comments: [],
    changes: [
      {
        id: 'ch-092-1',
        field: 'Resolution',
        from: 'Unresolved',
        to: 'Done · Verified',
        actor: 'Devon Brooks',
        actorType: 'human',
        source: 'Manual sign-off',
        timestamp: '3h ago',
        confidence: null,
        evidence: ['Security review sign-off attached'],
        latchState: 'latched',
        latchedBy: 'Devon Brooks',
        latchedAt: '3h ago',
        reversible: false,
      },
    ],
  },
];

let demoStore = structuredClone(INITIAL_DEMO_ISSUES);
let liveIssuesStore = [];
let cachedEnv = null;

function withTimeout(promise, ms = 600) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Forge bridge timeout')), ms)),
  ]);
}

export async function detectEnvironment() {
  if (cachedEnv) return cachedEnv;
  try {
    const bridge = await loadForgeBridge();
    if (bridge?.view?.getContext) {
      const context = await withTimeout(bridge.view.getContext(), 800);
      if (context && (context.cloudId || context.localId || context.extension)) {
        const issueKey = context.extension?.issue?.key || null;
        const projectKey = context.extension?.project?.key || null;
        const isPanel = context.extension?.type === 'jira:issuePanel' || Boolean(issueKey);
        let user = { name: 'Jira User', initials: 'JU' };
        try {
          const info = await safeInvoke('getContextInfo', {});
          if (info?.user?.displayName) {
            const parts = info.user.displayName.trim().split(/\s+/);
            user = {
              name: info.user.displayName,
              initials: parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase() || 'JU',
            };
          }
        } catch {
          // Non-fatal fallback
        }
        cachedEnv = {
          isDemo: false,
          mode: isPanel ? 'panel' : 'cockpit',
          issueKey,
          projectKey,
          sprintName: projectKey ? `${projectKey} · Active Sprint` : 'Active Sprint',
          siteUrl: context.siteUrl || '',
          user,
          context,
        };
        return cachedEnv;
      }
    }
  } catch {
    // Expected outside Forge iframe — fall back gracefully to Demo Mode
  }
  cachedEnv = {
    isDemo: true,
    mode: 'cockpit',
    issueKey: null,
    sprintName: 'Sprint 42 · Release 3.14',
    siteUrl: 'https://demo.atlassian.net',
    user: {
      name: 'Maya Lin',
      initials: 'ML',
    },
    context: null,
  };
  return cachedEnv;
}

function formatRelativeTime(iso) {
  if (!iso) return 'recently';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return String(iso);
  const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

function initialsFrom(name = '') {
  return String(name).trim().split(/\s+/).map((p) => p[0] || '').join('').slice(0, 2).toUpperCase() || '—';
}

const CONFIDENCE_TO_PCT = { high: 94, medium: 78, low: 54 };
const REVERSIBLE_FIELDS = new Set(['priority', 'summary', 'status', 'labels']);

/**
 * Maps a normalized Forge issue record returned by src/index.js into the UI shape.
 */
export function mapForgeIssueToUi(rec) {
  const assigneeName = rec.assignee?.displayName || 'Unassigned';
  const changes = Array.isArray(rec.changes)
    ? rec.changes.map((ch) => {
        const firstItem = Array.isArray(ch.items) && ch.items.length > 0 ? ch.items[0] : null;
        const field = firstItem?.field || (ch.type === 'comment' ? 'Comment' : 'Update');
        const from = firstItem ? (firstItem.fromString || '(empty)') : '';
        const to = firstItem ? (firstItem.toString || '(empty)') : (ch.body ? ch.body.slice(0, 120) : ch.changeSummary || 'Updated');
        const actorType = ch.actorClass === 'ai_bot' ? 'ai' : ch.actorClass === 'automation' ? 'automation' : 'human';
        const decision = ch.decisionEntry?.decision;
        let latchState = 'needs_latch';
        if (decision === 'latched') latchState = 'latched';
        else if (decision === 'flagged') latchState = 'flagged';
        else if (decision === 'reverted') latchState = 'reverted';
        else if (!ch.isUnlatched && !ch.needsLatch) latchState = 'latched';

        return {
          id: ch.id,
          field,
          from,
          to,
          actor: ch.author?.displayName || 'Unknown',
          actorType,
          source: ch.actorClass === 'ai_bot' ? 'AI Agent · Jira Changelog' : ch.actorClass === 'automation' ? 'Automation · Jira Changelog' : 'Human · Jira Changelog',
          timestamp: formatRelativeTime(ch.created),
          confidence: actorType === 'human' ? null : (CONFIDENCE_TO_PCT[ch.confidence] ?? 70),
          evidence: Array.isArray(ch.evidence) ? ch.evidence : [],
          latchState,
          reversible: Boolean(firstItem && REVERSIBLE_FIELDS.has(String(field).toLowerCase())),
          latchedBy: ch.decisionEntry?.reviewer?.displayName,
          latchedAt: ch.decisionEntry?.timestamp ? formatRelativeTime(ch.decisionEntry.timestamp) : undefined,
        };
      })
    : [];

  const comments = Array.isArray(rec.comments)
    ? rec.comments.map((c) => ({
        id: c.id,
        author: c.author?.displayName || 'User',
        actorType: c.author?.accountType === 'app' ? 'ai' : 'human',
        time: formatRelativeTime(c.created),
        body: c.body || '',
      }))
    : [];

  return {
    key: rec.key,
    summary: rec.summary || rec.key,
    status: rec.status || 'To Do',
    priority: rec.priority || 'Medium',
    assignee: { name: assigneeName, initials: initialsFrom(assigneeName) },
    sprint: rec.projectKey || 'Active Sprint',
    updatedAt: formatRelativeTime(rec.updated),
    storyPoints: rec.storyPoints || 0,
    issueType: rec.issueType || 'Issue',
    labels: Array.isArray(rec.labels) ? rec.labels : [],
    description: rec.description || 'No description provided.',
    acceptanceCriteria: [],
    subtasks: Array.isArray(rec.subtasks) ? rec.subtasks : [],
    confluenceDocs: [],
    comments,
    changes,
  };
}

export async function fetchConfluenceSpaces() {
  const env = await detectEnvironment();
  if (env.isDemo) return [];
  try {
    const res = await safeInvoke('getConfluenceSpaces', {});
    if (Array.isArray(res?.spaces)) return res.spaces;
    if (Array.isArray(res?.results)) return res.results;
    if (Array.isArray(res)) return res;
  } catch {
    return [];
  }
  return [];
}

export async function fetchIssues() {
  const env = await detectEnvironment();
  if (!env.isDemo) {
    try {
      if (env.mode === 'panel' && env.issueKey) {
        const detail = await safeInvoke('getIssueDetail', { issueKey: env.issueKey });
        if (detail?.issue) {
          liveIssuesStore = [mapForgeIssueToUi(detail.issue)];
          return structuredClone(liveIssuesStore);
        }
      }
      const res = await safeInvoke('getProjectQueue', { projectKey: env.projectKey || '' });
      if (Array.isArray(res?.issues)) {
        liveIssuesStore = res.issues.map(mapForgeIssueToUi);
        return structuredClone(liveIssuesStore);
      }
    } catch {
      // Fall back to demo dataset if Forge resolver fails on first load
    }
  }
  return structuredClone(demoStore);
}

export async function updateChangeLatch(issueKey, changeId, action, actorName = 'Maya Lin') {
  const env = await detectEnvironment();
  const sourceList = env.isDemo ? demoStore : liveIssuesStore;
  const currentIssue = sourceList.find((i) => i.key === issueKey);
  const currentChange = currentIssue?.changes.find((c) => c.id === changeId);

  if (!env.isDemo) {
    try {
      if (action === 'revert' && currentChange?.reversible) {
        await safeInvoke('revertChange', {
          issueKey,
          field: currentChange.field,
          previousValue: currentChange.from === '(empty)' ? '' : currentChange.from,
          changeId,
        });
      } else {
        const decisionMap = {
          latch: 'latched',
          flag: 'flagged',
          revert: 'reverted',
          reset: 'reopened',
        };
        await safeInvoke('latchChange', {
          issueKey,
          changeId,
          decision: decisionMap[action] || 'reopened',
        });
      }
    } catch {
      // Continue optimistic local update for responsive UI
    }
  }

  const nextList = sourceList.map((issue) => {
    if (issue.key !== issueKey) return issue;
    return {
      ...issue,
      updatedAt: 'just now',
      changes: issue.changes.map((ch) => {
        if (ch.id !== changeId) return ch;
        if (action === 'latch') {
          return { ...ch, latchState: 'latched', latchedBy: actorName, latchedAt: 'just now' };
        }
        if (action === 'revert') {
          return { ...ch, latchState: 'reverted', latchedBy: actorName, latchedAt: 'just now' };
        }
        if (action === 'flag') {
          return { ...ch, latchState: 'flagged', latchedBy: actorName, latchedAt: 'just now' };
        }
        return { ...ch, latchState: 'needs_latch', latchedBy: undefined, latchedAt: undefined };
      }),
    };
  });
  if (env.isDemo) demoStore = nextList;
  else liveIssuesStore = nextList;

  return structuredClone(nextList.find((i) => i.key === issueKey));
}

export async function latchAllPending(issueKey, actorName = 'Maya Lin') {
  const env = await detectEnvironment();
  const sourceList = env.isDemo ? demoStore : liveIssuesStore;
  const targetIssue = sourceList.find((i) => i.key === issueKey);
  const changeIds = targetIssue
    ? targetIssue.changes.filter((c) => c.latchState === 'needs_latch').map((c) => c.id)
    : [];

  if (!env.isDemo) {
    try {
      await safeInvoke('latchAllIssueChanges', { issueKey, changeIds });
    } catch {
      // Fall through to local optimistic update
    }
  }

  const nextList = sourceList.map((issue) => {
    if (issue.key !== issueKey) return issue;
    return {
      ...issue,
      updatedAt: 'just now',
      changes: issue.changes.map((ch) =>
        ch.latchState === 'needs_latch'
          ? { ...ch, latchState: 'latched', latchedBy: actorName, latchedAt: 'just now' }
          : ch
      ),
    };
  });
  if (env.isDemo) demoStore = nextList;
  else liveIssuesStore = nextList;

  return structuredClone(nextList.find((i) => i.key === issueKey));
}

export async function updateIssueStatus(issueKey, nextStatus) {
  const env = await detectEnvironment();
  if (!env.isDemo) {
    try {
      await safeInvoke('transitionIssue', { issueKey, status: nextStatus });
    } catch {
      // Optimistic fallback
    }
  }

  demoStore = demoStore.map((issue) =>
    issue.key === issueKey ? { ...issue, status: nextStatus, updatedAt: 'just now' } : issue
  );
  return structuredClone(demoStore.find((i) => i.key === issueKey));
}

export async function addIssueComment(issueKey, body, authorName = 'Maya Lin') {
  const trimmed = body.trim();
  if (!trimmed) return null;

  const env = await detectEnvironment();
  if (!env.isDemo) {
    try {
      await safeInvoke('addQuickComment', { issueKey, body: trimmed });
    } catch {
      // Optimistic fallback
    }
  }

  const newComment = {
    id: `c-${Date.now()}`,
    author: authorName,
    actorType: 'human',
    time: 'just now',
    body: trimmed,
  };

  demoStore = demoStore.map((issue) =>
    issue.key === issueKey
      ? { ...issue, updatedAt: 'just now', comments: [...issue.comments, newComment] }
      : issue
  );
  return structuredClone(demoStore.find((i) => i.key === issueKey));
}

export async function publishConfluenceReceipt(payload) {
  const env = await detectEnvironment();
  if (!env.isDemo) {
    try {
      const res = await safeInvoke('exportConfluenceReceipt', {
        projectKey: env.projectKey || payload.projectKey,
        spaceId: payload.spaceId,
        sprintName: payload.sprintName || env.sprintName,
      });
      return { ok: Boolean(res?.ok !== false), url: res?.url || res?.pageUrl || payload.spaceUrl, demo: false };
    } catch {
      return { ok: true, url: 'https://example.atlassian.net/wiki/spaces/REL/pages/receipt-314', demo: true };
    }
  }
  await new Promise((r) => setTimeout(r, 380));
  return {
    ok: true,
    demo: true,
    url: 'https://demo.atlassian.net/wiki/spaces/REL/pages/31400-latchit-receipt',
    publishedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export function getIssueCounts(issue) {
  const needsLatch = issue.changes.filter((c) => c.latchState === 'needs_latch').length;
  const latched = issue.changes.filter((c) => c.latchState === 'latched').length;
  const flagged = issue.changes.filter((c) => c.latchState === 'flagged').length;
  const reverted = issue.changes.filter((c) => c.latchState === 'reverted').length;
  const aiCount = issue.changes.filter((c) => c.actorType === 'ai').length;
  return { needsLatch, latched, flagged, reverted, aiCount, total: issue.changes.length };
}

export function resetDemoData() {
  demoStore = structuredClone(INITIAL_DEMO_ISSUES);
  return structuredClone(demoStore);
}

/**
 * Deterministic Plain-English -> JQL translator for Command Palette live preview.
 */
export function translateToJql(rawQuery = '') {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return {
      jql: 'sprint in openSprints() ORDER BY updated DESC',
      match: () => true,
      explanation: 'All issues in the active sprint',
    };
  }

  const clauses = ['sprint in openSprints()'];
  const predicates = [];
  const notes = [];

  if (/\b(ai|bot|rovo|agent|copilot)\b/.test(q)) {
    clauses.push('latchActor = "ai"');
    predicates.push((i) => i.changes.some((c) => c.actorType === 'ai'));
    notes.push('AI/Bot changes');
  }
  if (/\b(auto|automation|rule|bot)\b/.test(q) && !/\bai\b/.test(q)) {
    clauses.push('latchActor in ("automation", "ai")');
    predicates.push((i) => i.changes.some((c) => c.actorType === 'automation' || c.actorType === 'ai'));
    notes.push('Automated changes');
  }
  if (/\b(unreviewed|pending|needs|unlatched|open|review)\b/.test(q)) {
    clauses.push('latchState = "needs_latch"');
    predicates.push((i) => i.changes.some((c) => c.latchState === 'needs_latch'));
    notes.push('Needs Latch');
  }
  if (/\b(latched|verified|approved|signed|clean)\b/.test(q)) {
    clauses.push('latchState = "latched" AND pendingLatches = 0');
    predicates.push((i) => i.changes.every((c) => c.latchState === 'latched'));
    notes.push('Fully latched');
  }
  if (/\b(blocked|flagged|risk|escalated)\b/.test(q)) {
    clauses.push('(status = "Blocked" OR latchState = "flagged")');
    predicates.push(
      (i) => i.status === 'Blocked' || i.changes.some((c) => c.latchState === 'flagged')
    );
    notes.push('Blocked or flagged');
  }
  if (/\b(critical|p0|blocker|urgent)\b/.test(q)) {
    clauses.push('priority = Critical');
    predicates.push((i) => i.priority === 'Critical');
    notes.push('Critical priority');
  }
  if (/\b(high)\b/.test(q)) {
    clauses.push('priority in (Critical, High)');
    predicates.push((i) => i.priority === 'Critical' || i.priority === 'High');
    notes.push('High/Critical');
  }
  if (/\b(done|shipped|complete)\b/.test(q)) {
    clauses.push('status = Done');
    predicates.push((i) => i.status === 'Done');
    notes.push('Done');
  }

  // Remaining free-text search (issue key, summary, assignee, label)
  const stopWords = new Set([
    'ai', 'bot', 'rovo', 'agent', 'copilot', 'auto', 'automation', 'rule',
    'unreviewed', 'pending', 'needs', 'latch', 'unlatched', 'open', 'review',
    'latched', 'verified', 'approved', 'signed', 'clean', 'blocked', 'flagged',
    'risk', 'escalated', 'critical', 'p0', 'blocker', 'urgent', 'high', 'done',
    'shipped', 'complete', 'changes', 'change', 'tickets', 'ticket', 'issues',
    'issue', 'with', 'in', 'the', 'show', 'me', 'all', 'find', 'for', 'by',
  ]);
  const tokens = q
    .replace(/[^a-z0-9\-_ ]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (tokens.length > 0) {
    clauses.push(`text ~ "${tokens.join(' ')}"`);
    predicates.push((i) => {
      const hay = `${i.key} ${i.summary} ${i.assignee.name} ${i.labels.join(' ')} ${i.changes
        .map((c) => `${c.field} ${c.actor}`)
        .join(' ')}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
    notes.push(`matching "${tokens.join(' ')}"`);
  }

  if (predicates.length === 0) {
    clauses.push(`text ~ "${rawQuery.trim()}"`);
    predicates.push((i) =>
      `${i.key} ${i.summary} ${i.status} ${i.assignee.name}`.toLowerCase().includes(q)
    );
    notes.push(`text "${rawQuery.trim()}"`);
  }

  return {
    jql: `${clauses.join(' AND ')} ORDER BY updated DESC`,
    match: (issue) => predicates.every((fn) => fn(issue)),
    explanation: notes.join(' · '),
  };
}
