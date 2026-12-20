import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowRight, CornerDownLeft, Sparkles, X } from 'lucide-react';
import { translateToJql, getIssueCounts } from '../bridge.js';
import { WellCloudsBackdrop } from './PaperAssets.jsx';

const PRESETS = [
  { label: 'Unreviewed AI edits', query: 'unreviewed ai changes' },
  { label: 'Blocked or flagged', query: 'blocked or flagged' },
  { label: 'Critical tasks', query: 'critical' },
  { label: 'Already approved', query: 'latched' },
];

export default function CommandPalette({
  open,
  initialQuery = '',
  issues,
  onClose,
  onApplySearch,
  onJumpToIssue,
  isDark = false,
}) {
  const [query, setQuery] = useState(initialQuery);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, initialQuery]);

  const translation = useMemo(() => translateToJql(query), [query]);
  const matches = useMemo(() => issues.filter(translation.match), [issues, translation]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onApplySearch(query.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4"
      style={{ backgroundColor: 'var(--backdrop)', backdropFilter: 'blur(4px)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search tasks in plain English"
        className="paper-card anim-modal w-full max-w-[600px] rounded-[24px] overflow-hidden flex flex-col max-h-[78vh]"
        style={{ boxShadow: 'var(--shadow-modal)' }}
      >
        {/* Asset #2 — Recessed Sky / Starry Search Bar with raised circular arrow button */}
        <form onSubmit={handleSubmit} className="p-4 pb-3 border-b" style={{ borderColor: 'var(--line-hairline)' }}>
          <div className="paper-well h-[54px] rounded-full px-4 pr-1.5 flex items-center gap-3">
            <WellCloudsBackdrop isDark={isDark} variant="wide" />

            <Search
              className="relative z-10 w-[18px] h-[18px] shrink-0"
              style={{ color: 'var(--ink-on-well)' }}
              aria-hidden="true"
            />

            <input
              ref={inputRef}
              type="text"
              name="command-search"
              autoComplete="off"
              spellCheck={false}
              aria-label="Search tasks or type plain English"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search… or try “unreviewed AI edits”"
              className="relative z-10 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:opacity-80"
              style={{ color: isDark ? '#EDF2F7' : '#2E434E' }}
            />

            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="relative z-10 p-1 rounded-full hover:opacity-75"
                style={{ color: 'var(--ink-on-well)' }}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="submit"
              aria-label="Apply search filter"
              className="paper-knob relative z-10 w-[42px] h-[42px] rounded-full flex items-center justify-center shrink-0 press-feedback"
              style={{ color: isDark ? '#2B3A48' : '#4C6675' }}
            >
              <ArrowRight className="w-[18px] h-[18px]" strokeWidth={2.1} aria-hidden="true" />
            </button>
          </div>
        </form>

        {/* Calm wrapped JQL translation preview */}
        <div
          className="px-5 py-3 flex items-start gap-2.5 border-b"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--line-hairline)' }}
        >
          <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--accent-slate)' }} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[12px] mb-1">
              <span style={{ color: 'var(--ink-secondary)' }}>
                {translation.explanation}
              </span>
              <span className="tabular-nums shrink-0" style={{ color: 'var(--ink-muted)' }}>
                {matches.length} {matches.length === 1 ? 'match' : 'matches'}
              </span>
            </div>
            <code
              className="font-mono-tech block text-[11.5px] leading-relaxed whitespace-normal break-words"
              style={{ color: 'var(--accent-slate)' }}
            >
              {translation.jql}
            </code>
          </div>
        </div>

        {/* Quick suggestions */}
        {!query.trim() && (
          <div className="px-5 pt-3 pb-2 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.query}
                type="button"
                onClick={() => setQuery(p.query)}
                className="px-3 py-1.5 rounded-full text-[12.5px] font-medium press-feedback"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--ink-secondary)',
                  border: '1px solid var(--line-hairline)',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {/* Matching tasks */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 flex flex-col gap-1">
          {matches.length === 0 ? (
            <p className="text-center py-8 text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
              No matching tasks. Try a simpler phrase or clear your search.
            </p>
          ) : (
            matches.map((issue) => {
              const counts = getIssueCounts(issue);
              return (
                <button
                  key={issue.key}
                  type="button"
                  onClick={() => {
                    onJumpToIssue(issue.key);
                    onClose();
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors"
                  style={{ color: 'var(--ink-primary)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-subtle)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      translate="no"
                      className="font-mono-tech text-[11.5px] px-2 py-0.5 rounded-md shrink-0"
                      style={{
                        backgroundColor: 'var(--accent-slate-soft)',
                        color: 'var(--accent-slate)',
                      }}
                    >
                      {issue.key}
                    </span>
                    <span className="text-[13.5px] font-medium truncate">{issue.summary}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="text-[11.5px] px-2.5 py-0.5 rounded-full font-medium"
                      style={
                        counts.needsLatch > 0
                          ? {
                              backgroundColor: isDark ? 'rgba(67,104,130,0.3)' : 'rgba(187,210,221,0.55)',
                              color: 'var(--ink-on-well)',
                            }
                          : {
                              backgroundColor: 'var(--accent-sage-soft)',
                              color: 'var(--accent-sage)',
                            }
                      }
                    >
                      {counts.needsLatch > 0 ? 'Waiting' : 'Approved'}
                    </span>
                    <CornerDownLeft className="w-3.5 h-3.5" style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
