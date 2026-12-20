'use strict';

/**
 * Pure, deterministic Plain-English -> JQL translator (zero external API keys).
 * Also detects Latchit-specific review filters (e.g. unlatched AI changes).
 */

function escapeJqlValue(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function looksLikeRawJql(query) {
  // Explicit equality/like/range operators with a field identifier on the left.
  if (/(?:^|\s)[a-zA-Z_][\w.]*\s*(=|!=|~|!~|>=|<=)\s*\S+/.test(query)) {
    return true;
  }
  // Strict > or < only counts as raw JQL when applied to a known JQL field,
  // so plain-English shorthand like "my stuck bugs >3d" still translates.
  if (/\b(updated|created|resolved|due|duedate|lastviewed|votes|watches)\s*(>|<)\s*\S+/i.test(query)) {
    return true;
  }
  if (/\b(AND|OR|ORDER\s+BY)\b/i.test(query)) {
    return true;
  }
  if (/\bIN\s*\(/i.test(query)) {
    return true;
  }
  return false;
}

/**
 * Translates a plain-English query into JQL + optional Latchit review filter.
 *
 * @param {string} rawQuery
 * @param {string} [projectKey]
 * @returns {{ jql: string, latchFilter: string|null, explanation: string, isRawJql: boolean, appliedFilters: string[] }}
 */
function translateNlToJql(rawQuery = '', projectKey = '') {
  const query = String(rawQuery || '').trim();
  const cleanProject = String(projectKey || '').trim().toUpperCase();
  const projectClause = cleanProject ? `project = "${escapeJqlValue(cleanProject)}"` : null;

  if (!query) {
    const jql = projectClause ? `${projectClause} ORDER BY updated DESC` : 'ORDER BY updated DESC';
    return {
      jql,
      latchFilter: null,
      explanation: cleanProject
        ? `Showing all recently updated issues in ${cleanProject}`
        : 'Showing all recently updated issues',
      isRawJql: false,
      appliedFilters: cleanProject ? [`project:${cleanProject}`] : [],
    };
  }

  // Raw JQL passthrough
  if (looksLikeRawJql(query)) {
    let jql = query;
    if (projectClause && !/\bproject\s*(=|in)\b/i.test(jql)) {
      const orderIdx = jql.search(/\bORDER\s+BY\b/i);
      if (orderIdx >= 0) {
        const before = jql.slice(0, orderIdx).trim();
        const after = jql.slice(orderIdx).trim();
        jql = before ? `${projectClause} AND (${before}) ${after}` : `${projectClause} ${after}`;
      } else {
        jql = `${projectClause} AND (${jql})`;
      }
    }
    return {
      jql,
      latchFilter: null,
      explanation: 'Passed through raw JQL query',
      isRawJql: true,
      appliedFilters: ['raw_jql'],
    };
  }

  const lower = query.toLowerCase();
  const clauses = [];
  const appliedFilters = [];
  let latchFilter = null;

  if (projectClause) {
    clauses.push(projectClause);
    appliedFilters.push(`project:${cleanProject}`);
  }

  // Latchit-specific review state filters
  if (/\b(unreviewed|unlatched)\s+(ai|bot|agent)\b/.test(lower) || /\b(ai|bot)\s+(unreviewed|unlatched)\b/.test(lower)) {
    latchFilter = 'unlatched_ai';
    appliedFilters.push('latch:unlatched_ai');
  } else if (/\b(unreviewed|unlatched)\s+automation\b/.test(lower) || /\bautomation\s+(unreviewed|unlatched)\b/.test(lower)) {
    latchFilter = 'unlatched_automation';
    appliedFilters.push('latch:unlatched_automation');
  } else if (/\b(unreviewed|unlatched|needs?\s+latch|pending\s+review)\b/.test(lower)) {
    latchFilter = 'unlatched';
    appliedFilters.push('latch:unlatched');
  } else if (/\b(latched|reviewed|approved)\b/.test(lower)) {
    latchFilter = 'latched';
    appliedFilters.push('latch:latched');
  } else if (/\bflagged\b/.test(lower)) {
    latchFilter = 'flagged';
    appliedFilters.push('latch:flagged');
  } else if (/\breverted\b/.test(lower)) {
    latchFilter = 'reverted';
    appliedFilters.push('latch:reverted');
  }

  // Assignee
  if (/\bunassigned\b/.test(lower)) {
    clauses.push('assignee is EMPTY');
    appliedFilters.push('assignee:unassigned');
  } else if (/\b(my|mine|assigned\s+to\s+me)\b/.test(lower)) {
    clauses.push('assignee = currentUser()');
    appliedFilters.push('assignee:currentUser');
  }

  // Issue types
  if (/\bbugs?\b/.test(lower)) {
    clauses.push('issuetype = Bug');
    appliedFilters.push('type:Bug');
  } else if (/\bstor(y|ies)\b/.test(lower)) {
    clauses.push('issuetype = Story');
    appliedFilters.push('type:Story');
  } else if (/\btasks?\b/.test(lower)) {
    clauses.push('issuetype = Task');
    appliedFilters.push('type:Task');
  } else if (/\bepics?\b/.test(lower)) {
    clauses.push('issuetype = Epic');
    appliedFilters.push('type:Epic');
  } else if (/\bsub-?tasks?\b/.test(lower)) {
    clauses.push('issuetype = Sub-task');
    appliedFilters.push('type:Sub-task');
  }

  // Priority
  if (/\b(highest|critical|p0|sev\s*0|sev\s*1)\b/.test(lower)) {
    clauses.push('priority = Highest');
    appliedFilters.push('priority:Highest');
  } else if (/\bhigh\s+priority\b/.test(lower) || /\b(p1|urgent)\b/.test(lower)) {
    clauses.push('priority in (High, Highest)');
    appliedFilters.push('priority:High+Highest');
  } else if (/\bmedium\s+priority\b/.test(lower)) {
    clauses.push('priority = Medium');
    appliedFilters.push('priority:Medium');
  } else if (/\blow\s+priority\b/.test(lower)) {
    clauses.push('priority in (Low, Lowest)');
    appliedFilters.push('priority:Low+Lowest');
  }

  // Sprint scope
  if (/\b(done\s+this\s+sprint|completed\s+this\s+sprint)\b/.test(lower)) {
    clauses.push('sprint in openSprints()');
    clauses.push('statusCategory = Done');
    appliedFilters.push('sprint:open', 'status:Done');
  } else if (/\b(open\s+sprint|this\s+sprint|current\s+sprint|active\s+sprint)\b/.test(lower)) {
    clauses.push('sprint in openSprints()');
    appliedFilters.push('sprint:open');
  }

  // Status / stuck / blocked
  if (/\bblocked\b/.test(lower)) {
    clauses.push('(status = Blocked OR labels = blocked OR priority = Highest)');
    appliedFilters.push('status:blocked');
  } else if (/\bin\s+progress\b/.test(lower)) {
    clauses.push('statusCategory = "In Progress"');
    appliedFilters.push('status:InProgress');
  } else if (/\bin\s+review\b/.test(lower)) {
    clauses.push('status = "In Review"');
    appliedFilters.push('status:InReview');
  } else if (/\b(to\s*do|backlog)\b/.test(lower)) {
    clauses.push('statusCategory = "To Do"');
    appliedFilters.push('status:ToDo');
  } else if (/\b(done|closed|resolved|shipped)\b/.test(lower) && !appliedFilters.includes('status:Done')) {
    clauses.push('statusCategory = Done');
    appliedFilters.push('status:Done');
  } else if (/\b(stuck|stale|idle|lingering)\b/.test(lower)) {
    clauses.push('statusCategory != Done');
    appliedFilters.push('status:notDone');
  }

  // Relative age / updated time
  const olderMatch = lower.match(/(?:>|older\s+than\s+|over\s+|more\s+than\s+)(\d+)\s*(d|day|days|h|hr|hrs|hour|hours|w|week|weeks)\b/);
  const recentMatch = lower.match(/\b(?:last|past|within)\s+(\d+)\s*(d|day|days|h|hr|hrs|hour|hours|w|week|weeks)\b/);

  if (olderMatch) {
    const amount = Number(olderMatch[1]);
    const unitRaw = olderMatch[2][0]; // d, h, w
    clauses.push(`updated <= -${amount}${unitRaw}`);
    appliedFilters.push(`updated:<=-${amount}${unitRaw}`);
  } else if (recentMatch) {
    const amount = Number(recentMatch[1]);
    const unitRaw = recentMatch[2][0];
    clauses.push(`updated >= -${amount}${unitRaw}`);
    appliedFilters.push(`updated:>=-${amount}${unitRaw}`);
  } else if (/\btoday\b/.test(lower)) {
    clauses.push('updated >= -1d');
    appliedFilters.push('updated:>=-1d');
  } else if (/\b(stale|stuck)\b/.test(lower) && !appliedFilters.some((f) => f.startsWith('updated:'))) {
    clauses.push('updated <= -3d');
    appliedFilters.push('updated:<=-3d');
  }

  // Fallback text search if nothing structured matched (excluding latch-only queries)
  const onlyProjectAndLatch =
    appliedFilters.filter((f) => !f.startsWith('project:') && !f.startsWith('latch:')).length === 0;
  if (onlyProjectAndLatch && !latchFilter) {
    clauses.push(`text ~ "${escapeJqlValue(query)}"`);
    appliedFilters.push(`text:${query}`);
  }

  const jql = clauses.length > 0 ? `${clauses.join(' AND ')} ORDER BY updated DESC` : 'ORDER BY updated DESC';

  const explanationParts = [];
  if (appliedFilters.length > 0) {
    explanationParts.push(`Filters: ${appliedFilters.join(', ')}`);
  }
  if (latchFilter) {
    explanationParts.push(`Latch review filter: ${latchFilter}`);
  }

  return {
    jql,
    latchFilter,
    explanation: explanationParts.join(' · ') || 'Translated plain-English query to JQL',
    isRawJql: false,
    appliedFilters,
  };
}

module.exports = {
  translateNlToJql,
  looksLikeRawJql,
};
