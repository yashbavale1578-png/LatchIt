import React, { useEffect, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

const SHORTCUTS = [
  { key: 'J / K', label: 'Previous / next task' },
  { key: 'A', label: 'Approve waiting change' },
  { key: 'R', label: 'Undo reversible edit' },
  { key: 'F', label: 'Flag for closer look' },
  { key: 'S', label: 'Change status' },
  { key: 'C', label: 'Jump to notes' },
  { key: 'Ctrl+K', label: 'Search in plain English' },
  { key: 'Esc', label: 'Close open dialog' },
];

/**
 * Peaceful floating ? shortcuts popover — replaces the loud bottom shortcut bar
 * so the reading workspace stays airy and uncrowded.
 */
export default function ShortcutBar({ isDemo, onReplayTour }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
      {open && (
        <div
          role="dialog"
          aria-label="Keyboard shortcuts"
          className="paper-card anim-modal rounded-[20px] p-4 w-[256px]"
          style={{ boxShadow: 'var(--shadow-modal)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[13px] font-semibold" style={{ color: 'var(--ink-primary)' }}>
              Shortcuts
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close shortcuts"
              className="p-1 rounded-full hover:opacity-75"
              style={{ color: 'var(--ink-muted)' }}
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <ul className="flex flex-col gap-2 text-[12.5px]">
            {SHORTCUTS.map((s) => (
              <li key={s.key} className="flex items-center justify-between gap-2">
                <span style={{ color: 'var(--ink-secondary)' }}>{s.label}</span>
                <kbd
                  className="font-mono-tech text-[11px] px-1.5 py-0.5 rounded-md shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--ink-primary)',
                    border: '1px solid var(--line-hairline)',
                  }}
                >
                  {s.key}
                </kbd>
              </li>
            ))}
          </ul>
          <div className="mt-3 pt-2.5 border-t flex items-center justify-between gap-2 text-[11.5px]" style={{ color: 'var(--ink-muted)', borderColor: 'var(--line-hairline)' }}>
            <span>{isDemo ? 'Sample sprint data' : 'Jira Forge live'}</span>
            {onReplayTour && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onReplayTour();
                }}
                className="font-medium hover:underline"
                style={{ color: 'var(--accent-sage)' }}
              >
                Replay tour
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Keyboard shortcuts"
        title="Shortcuts (?)"
        className="paper-card w-9 h-9 rounded-full flex items-center justify-center press-feedback"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <HelpCircle className="w-[17px] h-[17px]" aria-hidden="true" />
      </button>
    </div>
  );
}
