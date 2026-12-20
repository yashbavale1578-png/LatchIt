import React from 'react';
import { X } from 'lucide-react';
import { getIssueCounts } from '../bridge.js';
import { WellCloudsBackdrop, AllCaughtUpDiorama } from './PaperAssets.jsx';

const TABS = [
  { id: 'needs_latch', label: 'Needs review' },
  { id: 'all', label: 'All' },
  { id: 'latched', label: 'Done' },
];

export default function QueuePane({
  issues,
  allIssuesCount,
  selectedKey,
  onSelect,
  filter,
  onFilterChange,
  searchQuery,
  onClearSearch,
  isDark = false,
}) {
  const activeIndex = Math.max(0, TABS.findIndex((t) => t.id === filter));

  return (
    <aside
      className="w-full max-h-[38vh] md:max-h-none md:w-[272px] lg:w-[316px] xl:w-[356px] shrink-0 flex flex-col min-h-0 border-b md:border-b-0 md:border-r"
      style={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--line-hairline)' }}
    >
      {/* Asset #4 — Recessed Paper-Cut Segmented Pill Switcher */}
      <div className="px-4 pt-4 pb-3 flex flex-col gap-2.5">
        <div
          data-tour="queue"
          className="paper-well h-[40px] rounded-full p-[3px] grid grid-cols-3 items-center select-none"
          role="tablist"
          aria-label="Filter review queue"
        >
          <WellCloudsBackdrop isDark={isDark} variant="wide" />

          {/* Gliding cream / moon-pearl active pill */}
          <span
            aria-hidden="true"
            className="paper-tab-pill absolute top-[3px] bottom-[3px] left-[3px] rounded-full pointer-events-none"
            style={{
              width: 'calc((100% - 6px) / 3)',
              transform: `translateX(${activeIndex * 100}%)`,
              transition: 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)',
            }}
          />

          {TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onFilterChange(tab.id)}
                className="relative z-10 h-full rounded-full text-[12.5px] font-medium tracking-[-0.005em] whitespace-nowrap"
                style={{
                  color: active ? 'var(--ink-on-tab-pill)' : 'var(--ink-on-well)',
                  transition: 'color 180ms ease',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {searchQuery ? (
          <div
            className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-full text-[12px]"
            style={{
              backgroundColor: 'var(--accent-slate-soft)',
              color: 'var(--ink-secondary)',
            }}
          >
            <span className="truncate">
              Showing: <strong style={{ color: 'var(--ink-primary)' }}>“{searchQuery}”</strong>
            </span>
            <button
              type="button"
              onClick={onClearSearch}
              className="p-0.5 rounded-full hover:opacity-80 shrink-0"
              aria-label="Clear search filter"
              style={{ color: 'var(--ink-secondary)' }}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div
            className="flex items-center justify-between px-1.5 text-[12px] tabular-nums"
            style={{ color: 'var(--ink-muted)' }}
          >
            <span>
              {issues.length} of {allIssuesCount} {allIssuesCount === 1 ? 'task' : 'tasks'}
            </span>
            <span>J / K to step</span>
          </div>
        )}
      </div>

      {/* Asset #5 — Soft Pillowy Paper Ticket Cards */}
      <div
        className="flex-1 overflow-y-auto px-4 pb-5 pt-1 flex flex-col gap-2.5"
        role="listbox"
        aria-label="Sprint review queue"
      >
        {issues.length === 0 ? (
          <div className="paper-card rounded-[20px] px-6 py-8 mt-2 flex flex-col items-center text-center gap-3">
            <AllCaughtUpDiorama isDark={isDark} size={118} />
            <div>
              <p className="text-[15px] font-semibold tracking-[-0.01em]" style={{ color: 'var(--ink-primary)' }}>
                All caught up!
              </p>
              <p className="text-[13px] mt-1" style={{ color: 'var(--ink-muted)' }}>
                {searchQuery ? 'No items match your search.' : 'No items left to review.'}
              </p>
            </div>
            {(searchQuery || filter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  onFilterChange('all');
                  onClearSearch();
                }}
                className="mt-1 px-4 py-1.5 rounded-full text-[12.5px] font-medium press-feedback"
                style={{
                  backgroundColor: 'var(--sky-well)',
                  color: 'var(--ink-on-well)',
                }}
              >
                Show all tasks
              </button>
            )}
          </div>
        ) : (
          issues.map((issue) => {
            const isSelected = issue.key === selectedKey;
            const counts = getIssueCounts(issue);
            const isWaiting = counts.needsLatch > 0;
            const isFlagged = counts.flagged > 0 || issue.status === 'Blocked';

            return (
              <button
                key={issue.key}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => onSelect(issue.key)}
                className="w-full text-left rounded-[16px] px-4 py-3.5 flex flex-col gap-2 paper-card-hover"
                style={{
                  backgroundColor: isSelected ? 'var(--bg-surface-hover)' : 'var(--bg-surface)',
                  boxShadow: isSelected ? 'var(--shadow-card-active)' : 'var(--shadow-card)',
                  border: isSelected
                    ? `1px solid ${isDark ? 'rgba(148,183,208,0.34)' : 'rgba(74,115,96,0.28)'}`
                    : '1px solid var(--line-hairline)',
                }}
              >
                {/* Line 1: Key chip or gentle status dot + Title */}
                <div className="flex items-start gap-2.5 min-w-0">
                  {isWaiting ? (
                    <span
                      translate="no"
                      className="font-mono-tech text-[11px] font-medium px-2 py-0.5 rounded-md shrink-0 mt-0.5"
                      style={{
                        backgroundColor: 'var(--accent-slate-soft)',
                        color: 'var(--accent-slate)',
                      }}
                    >
                      {issue.key}
                    </span>
                  ) : (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5"
                      aria-hidden="true"
                      style={{
                        backgroundColor: isFlagged ? 'var(--accent-clay)' : 'var(--accent-sage)',
                      }}
                    />
                  )}
                  <span
                    className="text-[13.5px] font-medium leading-snug line-clamp-2"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {issue.summary}
                  </span>
                </div>

                {/* Line 2: Quiet metadata + calm Waiting / Approved pill */}
                <div className="flex items-center justify-between gap-2 pl-0.5">
                  <span className="text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                    {isWaiting
                      ? `${counts.needsLatch} ${counts.needsLatch === 1 ? 'change' : 'changes'} · ${issue.updatedAt}`
                      : `${issue.key} · ${issue.changes.length} ${issue.changes.length === 1 ? 'change' : 'changes'}`}
                  </span>

                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium whitespace-nowrap"
                    style={
                      isFlagged
                        ? {
                            backgroundColor: 'var(--accent-clay-soft)',
                            color: 'var(--accent-clay)',
                          }
                        : isWaiting
                        ? {
                            backgroundColor: isDark ? 'rgba(67,104,130,0.32)' : 'rgba(187,210,221,0.55)',
                            color: 'var(--ink-on-well)',
                          }
                        : {
                            backgroundColor: 'var(--accent-sage-soft)',
                            color: 'var(--accent-sage)',
                          }
                    }
                  >
                    {isFlagged ? 'Needs look' : isWaiting ? 'Waiting' : 'Approved'}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
