import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Copy, Check, ExternalLink, FileText } from 'lucide-react';
import { getIssueCounts, publishConfluenceReceipt, fetchConfluenceSpaces } from '../bridge.js';

export default function ReleaseBanner({ open, issues, sprintName, onClose, returnFocusRef, isDemo = true }) {
  const [copied, setCopied] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(null);
  const [spaces, setSpaces] = useState([]);
  const [selectedSpaceId, setSelectedSpaceId] = useState('');
  const closeBtnRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      setPublished(null);
      setCopied(false);
      if (!isDemo) {
        fetchConfluenceSpaces().then((list) => {
          setSpaces(list);
          if (list.length > 0 && !selectedSpaceId) {
            setSelectedSpaceId(String(list[0].id || list[0].key || ''));
          }
        });
      }
      requestAnimationFrame(() => closeBtnRef.current?.focus());
    } else if (wasOpenRef.current && returnFocusRef?.current) {
      wasOpenRef.current = false;
      returnFocusRef.current.focus();
    }
  }, [open, returnFocusRef, isDemo, selectedSpaceId]);

  const summary = useMemo(() => {
    let humanVerified = 0;
    let aiLatched = 0;
    let pendingTickets = 0;
    let totalApproved = 0;
    let totalChanges = 0;

    for (const issue of issues) {
      const c = getIssueCounts(issue);
      totalApproved += c.latched;
      totalChanges += c.total;
      if (c.needsLatch > 0 || c.flagged > 0) {
        pendingTickets += 1;
      } else if (c.aiCount > 0) {
        aiLatched += 1;
      } else {
        humanVerified += 1;
      }
    }
    return { humanVerified, aiLatched, pendingTickets, totalApproved, totalChanges };
  }, [issues]);

  const markdown = useMemo(() => {
    const lines = [
      `# ${sprintName} — Latch It! Release Summary`,
      '',
      `- **Changes approved**: ${summary.totalApproved} / ${summary.totalChanges}`,
      `- **Human-only verified**: ${summary.humanVerified}`,
      `- **AI-edited & approved**: ${summary.aiLatched}`,
      `- **Still waiting / flagged**: ${summary.pendingTickets}`,
      '',
      '| Task | Status | Edits | State |',
      '| :--- | :--- | ---: | :--- |',
      ...issues.map((i) => {
        const c = getIssueCounts(i);
        const state = c.flagged > 0 ? 'Flagged' : c.needsLatch > 0 ? `${c.needsLatch} waiting` : 'Approved';
        return `| ${i.key} — ${i.summary} | ${i.status} | ${c.total} | ${state} |`;
      }),
    ];
    return lines.join('\n');
  }, [issues, sprintName, summary]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await publishConfluenceReceipt({
        sprintName,
        markdown,
        summary,
        spaceId: selectedSpaceId || undefined,
      });
      setPublished(res);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      style={{ backgroundColor: 'var(--backdrop)', backdropFilter: 'blur(3px)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Release summary"
        className="paper-card anim-drawer w-full max-w-[520px] h-full flex flex-col border-l"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--line-hairline)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        <div
          className="px-6 py-5 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--line-hairline)' }}
        >
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4" style={{ color: 'var(--accent-sage)' }} aria-hidden="true" />
            <div>
              <h2 className="text-[16px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
                Release Summary
              </h2>
              <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                {sprintName}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close release summary"
            className="paper-card w-8 h-8 rounded-full flex items-center justify-center press-feedback"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5 flex flex-col gap-6">
          {/* Three calm unboxed summary figures */}
          <div
            className="grid grid-cols-3 gap-4 pb-5 border-b text-left"
            style={{ borderColor: 'var(--line-hairline)' }}
          >
            <div>
              <div className="text-[22px] font-semibold tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                {summary.humanVerified}
              </div>
              <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                Human verified
              </div>
            </div>
            <div>
              <div className="text-[22px] font-semibold tabular-nums" style={{ color: 'var(--accent-sage)' }}>
                {summary.aiLatched}
              </div>
              <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                AI approved
              </div>
            </div>
            <div>
              <div
                className="text-[22px] font-semibold tabular-nums"
                style={{ color: summary.pendingTickets > 0 ? 'var(--accent-ochre)' : 'var(--accent-sage)' }}
              >
                {summary.pendingTickets}
              </div>
              <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                Still waiting
              </div>
            </div>
          </div>

          {/* Calm hairline table preview */}
          <div className="paper-card rounded-[16px] overflow-hidden">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr
                  className="border-b"
                  style={{ borderColor: 'var(--line-hairline)', color: 'var(--ink-muted)' }}
                >
                  <th className="py-2.5 px-4 font-medium">Task</th>
                  <th className="py-2.5 px-3 font-medium text-right">State</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--line-hairline)' }}>
                {issues.map((issue) => {
                  const c = getIssueCounts(issue);
                  const state = c.flagged > 0 ? 'Flagged' : c.needsLatch > 0 ? `${c.needsLatch} waiting` : 'Approved';
                  return (
                    <tr key={issue.key}>
                      <td className="py-2.5 px-4">
                        <span
                          translate="no"
                          className="font-mono-tech text-[11px] mr-2"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {issue.key}
                        </span>
                        <span style={{ color: 'var(--ink-primary)' }}>{issue.summary}</span>
                      </td>
                      <td
                        className="py-2.5 px-3 text-right whitespace-nowrap font-medium tabular-nums"
                        style={{
                          color:
                            c.flagged > 0
                              ? 'var(--accent-clay)'
                              : c.needsLatch > 0
                              ? 'var(--accent-ochre)'
                              : 'var(--accent-sage)',
                        }}
                      >
                        {state}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {published && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl px-4 py-3 text-[13px] flex items-center justify-between gap-3"
              style={{ backgroundColor: 'var(--accent-sage-soft)', color: 'var(--accent-sage)' }}
            >
              <span>
                {published.demo
                  ? 'Draft receipt prepared (Demo preview).'
                  : 'Published to Confluence.'}
              </span>
              {published.url && (
                <a
                  href={published.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium underline shrink-0"
                >
                  Open <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div
          className="px-6 py-4 border-t flex flex-wrap items-center justify-between gap-2.5"
          style={{ borderColor: 'var(--line-hairline)', backgroundColor: 'var(--bg-surface)' }}
        >
          {!isDemo && spaces.length > 0 ? (
            <select
              aria-label="Confluence space"
              value={selectedSpaceId}
              onChange={(e) => setSelectedSpaceId(e.target.value)}
              className="paper-card rounded-full px-3 py-1.5 text-[12px] max-w-[180px]"
              style={{ color: 'var(--ink-primary)' }}
            >
              {spaces.map((sp) => (
                <option key={sp.id || sp.key} value={sp.id || sp.key}>
                  {sp.name || sp.key}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
              {isDemo ? 'Demo preview' : 'Default Confluence space'}
            </span>
          )}

          <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2 rounded-full text-[13px] font-medium inline-flex items-center gap-1.5 press-feedback"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy Markdown'}
          </button>
          <button
            type="button"
            disabled={publishing}
            onClick={handlePublish}
            className="px-5 py-2 rounded-full text-[13px] font-medium press-feedback disabled:opacity-60"
            style={{
              backgroundColor: 'var(--sage-well)',
              color: 'var(--ink-on-sage-well)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            {publishing ? 'Sending…' : 'Send to Confluence'}
          </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
