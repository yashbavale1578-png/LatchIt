import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Trash2, Volume2, VolumeX } from 'lucide-react';
import { AllCaughtUpDiorama } from './PaperAssets.jsx';

/**
 * Calm Notification Center popover anchored to a quiet bell button in the header.
 * Shows live AI/automation alerts and review confirmations with soft ochre dot.
 */
export default function NotificationCenter({
  items,
  isDark,
  soundProfile,
  onMarkAllRead,
  onClearAll,
  onOpenIssue,
  onTestSound,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const unreadCount = items.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        title="Notifications"
        className="relative w-9 h-9 rounded-full flex items-center justify-center press-feedback"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          color: 'var(--ink-secondary)',
          border: '1px solid var(--line-hairline)',
        }}
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
            style={{
              backgroundColor: 'var(--accent-ochre)',
              boxShadow: '0 0 0 2px var(--bg-subtle)',
            }}
          />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="paper-card anim-modal absolute right-0 top-12 z-50 w-[332px] sm:w-[356px] rounded-[22px] overflow-hidden flex flex-col max-h-[440px]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            boxShadow: 'var(--shadow-modal)',
          }}
        >
          {/* Header */}
          <div
            className="px-4 py-3 border-b flex items-center justify-between gap-2"
            style={{ borderColor: 'var(--line-hairline)' }}
          >
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                Notifications
              </span>
              {unreadCount > 0 && (
                <span
                  className="text-[11px] font-medium px-2 py-0.5 rounded-full tabular-nums"
                  style={{
                    backgroundColor: 'var(--accent-ochre-soft)',
                    color: 'var(--accent-ochre)',
                  }}
                >
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onTestSound}
                title={`Sound: ${soundProfile} (click to preview)`}
                aria-label={`Preview ${soundProfile} sound`}
                className="p-1.5 rounded-full hover:opacity-80"
                style={{ color: 'var(--ink-muted)' }}
              >
                {soundProfile === 'muted' ? (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  title="Mark all read"
                  aria-label="Mark all read"
                  className="p-1.5 rounded-full hover:opacity-80"
                  style={{ color: 'var(--accent-sage)' }}
                >
                  <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  title="Clear notifications"
                  aria-label="Clear notifications"
                  className="p-1.5 rounded-full hover:opacity-80"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Feed */}
          <div className="flex-1 overflow-y-auto overscroll-contain divide-y" style={{ borderColor: 'var(--line-hairline)' }}>
            {items.length === 0 ? (
              <div className="px-5 py-7 flex flex-col items-center text-center gap-2.5">
                <AllCaughtUpDiorama isDark={isDark} size={84} />
                <p className="text-[13.5px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                  Quiet as a cloud
                </p>
                <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                  No new alerts right now.
                </p>
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    if (n.issueKey) onOpenIssue(n.issueKey);
                    setOpen(false);
                  }}
                  className="w-full text-left px-4 py-3 flex items-start gap-2.5 transition-colors hover:opacity-90"
                  style={{
                    backgroundColor: !n.read
                      ? isDark
                        ? 'rgba(148,183,208,0.06)'
                        : 'rgba(187,210,221,0.22)'
                      : 'transparent',
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                    aria-hidden="true"
                    style={{
                      backgroundColor: n.read
                        ? 'transparent'
                        : n.tone === 'sage'
                        ? 'var(--accent-sage)'
                        : n.tone === 'clay'
                        ? 'var(--accent-clay)'
                        : 'var(--accent-ochre)',
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium leading-snug" style={{ color: 'var(--ink-primary)' }}>
                      {n.title}
                    </p>
                    {n.body && (
                      <p className="text-[12px] mt-0.5 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {n.body}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-1 text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
                      {n.issueKey && (
                        <span translate="no" className="font-mono-tech" style={{ color: 'var(--accent-slate)' }}>
                          {n.issueKey}
                        </span>
                      )}
                      <span>{n.time}</span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
