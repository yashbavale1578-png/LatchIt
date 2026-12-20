import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Square,
  FileText,
  GitBranch,
  ExternalLink,
  Send,
  Bot,
  User,
} from 'lucide-react';
import { STATUS_OPTIONS, getIssueCounts } from '../bridge.js';
import { WellCloudsBackdrop, AllCaughtUpDiorama } from './PaperAssets.jsx';
import LatchTimeline from './LatchTimeline.jsx';

const DETAIL_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'related', label: 'Related' },
  { id: 'comments', label: 'Comments' },
];

export default function IssueDetail({
  issue,
  flashMap,
  focusedChangeId,
  onChangeAction,
  onLatchAll,
  onStatusChange,
  onAddComment,
  statusTrigger,
  commentTrigger,
  compactMode = false,
  isDark = false,
  autoExpandEvidence = false,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const statusSelectRef = useRef(null);
  const commentInputRef = useRef(null);

  useEffect(() => {
    if (statusTrigger > 0) {
      statusSelectRef.current?.focus();
    }
  }, [statusTrigger]);

  useEffect(() => {
    if (commentTrigger > 0) {
      setActiveTab('comments');
      requestAnimationFrame(() => {
        commentInputRef.current?.focus();
      });
    }
  }, [commentTrigger]);

  if (!issue) {
    return (
      <main className="flex-1 flex items-center justify-center p-8" style={{ backgroundColor: 'var(--bg-canvas)' }}>
        <div className="paper-card rounded-[24px] px-10 py-10 flex flex-col items-center text-center gap-3">
          <AllCaughtUpDiorama isDark={isDark} size={132} />
          <h2 className="text-[18px] font-semibold tracking-[-0.01em]" style={{ color: 'var(--ink-primary)' }}>
            All caught up!
          </h2>
          <p className="text-[13.5px] max-w-[34ch]" style={{ color: 'var(--ink-muted)' }}>
            Pick a task on the left whenever you’re ready to take a look.
          </p>
        </div>
      </main>
    );
  }

  const counts = getIssueCounts(issue);
  const tabIndex = Math.max(0, DETAIL_TABS.findIndex((t) => t.id === activeTab));

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onAddComment(issue.key, commentText);
      setCommentText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 min-w-0 overflow-y-auto" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      <div
        className={`${compactMode ? 'max-w-full px-6 py-6' : 'max-w-[740px] mx-auto px-7 sm:px-10 py-8 sm:py-10'} flex flex-col gap-8`}
      >
        {/* Calm, unboxed Issue Header */}
        <header className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-[12.5px]">
              <span
                translate="no"
                className="font-mono-tech font-medium px-2.5 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'var(--accent-slate-soft)',
                  color: 'var(--accent-slate)',
                }}
              >
                {issue.key}
              </span>
              <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                {issue.issueType} · {issue.priority} · {issue.assignee.name}
              </span>
            </div>

            <select
              ref={statusSelectRef}
              aria-label="Issue status"
              value={issue.status}
              onChange={(e) => onStatusChange(issue.key, e.target.value)}
              className="paper-card rounded-full px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer"
              style={{ color: 'var(--ink-primary)' }}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <h1
            className="text-[22px] sm:text-[25px] font-semibold tracking-[-0.02em] leading-snug text-balance"
            style={{ color: 'var(--ink-primary)' }}
          >
            {issue.summary}
          </h1>
        </header>

        {/* Star Feature: Asset #3 Waiting <-> Approved Change Ledger */}
        <LatchTimeline
          changes={issue.changes}
          focusedChangeId={focusedChangeId}
          flashMap={flashMap}
          onAction={(changeId, action) => onChangeAction(issue.key, changeId, action)}
          onLatchAll={() => onLatchAll(issue.key)}
          pendingCount={counts.needsLatch}
          isDark={isDark}
          autoExpandEvidence={autoExpandEvidence}
        />

        {/* Progressive Disclosure: Asset #4 — Overview | Related | Comments */}
        <section className="flex flex-col gap-5 pt-1">
          <div className="flex items-center justify-start">
            <div
              className="paper-well h-[40px] w-full max-w-[360px] rounded-full p-[3px] grid grid-cols-3 items-center select-none"
              role="tablist"
              aria-label="Ticket details"
            >
              <WellCloudsBackdrop isDark={isDark} variant="wide" />

              <span
                aria-hidden="true"
                className="paper-tab-pill absolute top-[3px] bottom-[3px] left-[3px] rounded-full pointer-events-none"
                style={{
                  width: 'calc((100% - 6px) / 3)',
                  transform: `translateX(${tabIndex * 100}%)`,
                  transition: 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)',
                }}
              />

              {DETAIL_TABS.map((tab) => {
                const active = activeTab === tab.id;
                const count =
                  tab.id === 'comments' && issue.comments.length > 0
                    ? ` (${issue.comments.length})`
                    : '';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className="relative z-10 h-full rounded-full text-[12.5px] font-medium whitespace-nowrap tabular-nums"
                    style={{
                      color: active ? 'var(--ink-on-tab-pill)' : 'var(--ink-on-well)',
                      transition: 'color 180ms ease',
                    }}
                  >
                    {tab.label}
                    {count}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Panel 1: Overview */}
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-6 max-w-[66ch]">
              <div>
                <h3 className="text-[13px] font-semibold mb-2" style={{ color: 'var(--ink-secondary)' }}>
                  What needs to happen
                </h3>
                <p className="text-[14.5px] leading-[1.7]" style={{ color: 'var(--ink-primary)' }}>
                  {issue.description}
                </p>
              </div>

              {issue.acceptanceCriteria?.length > 0 && (
                <div>
                  <h3 className="text-[13px] font-semibold mb-2.5" style={{ color: 'var(--ink-secondary)' }}>
                    Checklist
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {issue.acceptanceCriteria.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start gap-2.5 text-[14px] leading-relaxed"
                        style={{ color: item.done ? 'var(--ink-muted)' : 'var(--ink-primary)' }}
                      >
                        {item.done ? (
                          <CheckSquare
                            className="w-4 h-4 mt-1 shrink-0"
                            style={{ color: 'var(--accent-sage)' }}
                            aria-hidden="true"
                          />
                        ) : (
                          <Square
                            className="w-4 h-4 mt-1 shrink-0"
                            style={{ color: 'var(--ink-muted)' }}
                            aria-hidden="true"
                          />
                        )}
                        <span className={item.done ? 'line-through decoration-1' : ''}>{item.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Tab Panel 2: Related (Subtasks + Linked Confluence Docs) */}
          {activeTab === 'related' && (
            <div className="flex flex-col gap-6">
              <div>
                <h3
                  className="text-[13px] font-semibold mb-2.5 inline-flex items-center gap-1.5"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                  Subtasks ({issue.subtasks.length})
                </h3>
                {issue.subtasks.length === 0 ? (
                  <p className="text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
                    No subtasks linked.
                  </p>
                ) : (
                  <div className="paper-card rounded-[16px] divide-y" style={{ borderColor: 'var(--line-hairline)' }}>
                    {issue.subtasks.map((st) => (
                      <div
                        key={st.key}
                        className="px-4 py-3 flex items-center justify-between gap-3 text-[13.5px]"
                        style={{ borderColor: 'var(--line-hairline)' }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            translate="no"
                            className="font-mono-tech text-[11.5px] shrink-0"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            {st.key}
                          </span>
                          <span className="truncate" style={{ color: 'var(--ink-primary)' }}>
                            {st.title}
                          </span>
                        </div>
                        <span
                          className="text-[12px] font-medium shrink-0"
                          style={{
                            color: st.status === 'Done' ? 'var(--accent-sage)' : 'var(--ink-muted)',
                          }}
                        >
                          {st.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3
                  className="text-[13px] font-semibold mb-2.5 inline-flex items-center gap-1.5"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  Confluence docs ({issue.confluenceDocs.length})
                </h3>
                {issue.confluenceDocs.length === 0 ? (
                  <p className="text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
                    No docs linked yet.
                  </p>
                ) : (
                  <div className="paper-card rounded-[16px] divide-y" style={{ borderColor: 'var(--line-hairline)' }}>
                    {issue.confluenceDocs.map((doc) => (
                      <a
                        key={doc.id}
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-3 flex items-center justify-between gap-3 text-[13.5px] hover:opacity-80 transition-opacity"
                        style={{ borderColor: 'var(--line-hairline)' }}
                      >
                        <span className="truncate font-medium" style={{ color: 'var(--ink-primary)' }}>
                          {doc.title}
                        </span>
                        <span
                          className="inline-flex items-center gap-1.5 text-[12px] shrink-0"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {doc.space} · {doc.updated}
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab Panel 3: Comments */}
          {activeTab === 'comments' && (
            <div className="flex flex-col gap-4 max-w-[66ch]">
              {issue.comments.length === 0 ? (
                <p className="text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
                  No notes yet. Leave a quick thought for your teammate below.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {issue.comments.map((c) => (
                    <div key={c.id} className="paper-card rounded-[16px] px-4 py-3.5">
                      <div className="flex items-center gap-2 text-[12.5px] mb-1.5">
                        {c.actorType === 'ai' ? (
                          <Bot className="w-3.5 h-3.5" style={{ color: 'var(--accent-slate)' }} aria-hidden="true" />
                        ) : (
                          <User className="w-3.5 h-3.5" style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
                        )}
                        <span
                          className="font-medium"
                          style={{
                            color: c.actorType === 'ai' ? 'var(--accent-slate)' : 'var(--ink-primary)',
                          }}
                        >
                          {c.author}
                        </span>
                        <span style={{ color: 'var(--ink-muted)' }}>· {c.time}</span>
                      </div>
                      <p className="text-[14px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {c.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmitComment} className="flex items-center gap-2.5 pt-1">
                <input
                  ref={commentInputRef}
                  type="text"
                  name="comment"
                  autoComplete="off"
                  aria-label="Add a note"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a calm note…"
                  className="paper-card flex-1 rounded-full px-4 py-2.5 text-[13.5px]"
                  style={{ color: 'var(--ink-primary)' }}
                />
                <button
                  type="submit"
                  disabled={!commentText.trim() || submitting}
                  aria-label="Send note"
                  className="paper-knob w-10 h-10 rounded-full flex items-center justify-center shrink-0 press-feedback disabled:opacity-45"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
