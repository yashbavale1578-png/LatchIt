import React, { useState } from 'react';
import {
  Lock,
  LockOpen,
  RotateCcw,
  Flag,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Bot,
  Cog,
  User,
} from 'lucide-react';
import { WellCloudsBackdrop } from './PaperAssets.jsx';

const ACTOR_LABEL = {
  ai: { label: 'AI', icon: Bot, color: 'var(--accent-slate)' },
  automation: { label: 'Automation', icon: Cog, color: 'var(--ink-secondary)' },
  human: { label: 'Teammate', icon: User, color: 'var(--ink-secondary)' },
};

/**
 * Asset #3 — The signature tactile Waiting <-> Approved sliding padlock switch.
 * Clicking (or pressing A) smoothly glides the raised knob from left (unlocked, sky/twilight)
 * to right (locked, soft eucalyptus sage / moonlit pine) over layered paper-cut clouds.
 */
function LatchSwitch({ isApproved, isFlagged, isReverted, isDark, onToggle, label, dataTour }) {
  const knobRight = isApproved;

  return (
    <button
      type="button"
      data-tour={dataTour}
      role="switch"
      aria-checked={isApproved}
      aria-label={label}
      onClick={onToggle}
      className={`paper-well h-[40px] w-[142px] rounded-full shrink-0 flex items-center select-none press-feedback ${
        isApproved ? 'paper-well-sage' : ''
      }`}
      style={{
        transition: 'background 320ms cubic-bezier(0.23, 1, 0.32, 1), opacity 200ms ease',
        opacity: isReverted ? 0.68 : 1,
      }}
    >
      <WellCloudsBackdrop isDark={isDark} variant="pill" approved={isApproved} />

      {/* Centered state label, shifted optically opposite the knob */}
      <span
        className="relative z-10 w-full text-[13px] font-medium tracking-[-0.005em] pointer-events-none"
        style={{
          color: isApproved ? 'var(--ink-on-sage-well)' : 'var(--ink-on-well)',
          paddingLeft: knobRight ? '16px' : '40px',
          paddingRight: knobRight ? '40px' : '16px',
          textAlign: 'center',
          transition: 'padding 260ms cubic-bezier(0.23, 1, 0.32, 1), color 220ms ease',
        }}
      >
        {isApproved ? 'Approved' : isFlagged ? 'Flagged' : isReverted ? 'Reverted' : 'Waiting'}
      </span>

      {/* Raised circular padlock knob */}
      <span
        className="paper-knob absolute top-[4px] left-[4px] w-[30px] h-[30px] rounded-full flex items-center justify-center z-20"
        style={{
          backgroundColor: isApproved ? 'var(--bg-knob-approved)' : 'var(--bg-knob)',
          transform: knobRight ? 'translateX(102px)' : 'translateX(0px)',
          transition: 'transform 300ms cubic-bezier(0.23, 1, 0.32, 1), background-color 240ms ease',
          color: isApproved ? '#3D5C51' : isDark ? '#324250' : '#4E6B7B',
        }}
      >
        {isApproved ? (
          <Lock className="w-[15px] h-[15px]" strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <LockOpen className="w-[15px] h-[15px]" strokeWidth={2.2} aria-hidden="true" />
        )}
      </span>
    </button>
  );
}

export default function LatchTimeline({
  changes,
  focusedChangeId,
  flashMap,
  onAction,
  onLatchAll,
  pendingCount,
  isDark = false,
  autoExpandEvidence = false,
}) {
  const [expandedIds, setExpandedIds] = useState({});

  const toggleEvidence = (id) => {
    setExpandedIds((prev) => {
      const current = prev[id] ?? autoExpandEvidence;
      return { ...prev, [id]: !current };
    });
  };

  const pendingAutomatedCount = changes.filter(
    (c) => c.latchState === 'needs_latch' && (c.actorType === 'ai' || c.actorType === 'automation')
  ).length;

  const pendingSubtitle = (() => {
    if (pendingCount === 0) {
      return `Everything on this ticket (${changes.length} ${changes.length === 1 ? 'edit' : 'edits'}) has been looked over.`;
    }
    const noun = pendingCount === 1 ? 'edit is' : 'edits are';
    if (pendingAutomatedCount === pendingCount) {
      return `${pendingCount} automated ${noun} ready — press A or slide to approve.`;
    }
    if (pendingAutomatedCount === 0) {
      return `${pendingCount} ${noun} ready — press A or slide to approve.`;
    }
    return `${pendingCount} ${noun} ready (${pendingAutomatedCount} automated) — press A or slide to approve.`;
  })();

  return (
    <section aria-label="Changes to review" className="flex flex-col gap-3">
      {/* Calm plain-English header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <div>
          <h2 className="text-[14.5px] font-semibold tracking-[-0.01em]" style={{ color: 'var(--ink-primary)' }}>
            {pendingCount > 0 ? 'Waiting for your OK' : 'All changes reviewed'}
          </h2>
          <p className="text-[13px] mt-0.5 tabular-nums" style={{ color: 'var(--ink-muted)' }}>
            {pendingSubtitle}
          </p>
        </div>

        {pendingCount > 1 && (
          <button
            type="button"
            onClick={onLatchAll}
            className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium press-feedback"
            style={{
              backgroundColor: 'var(--sage-well)',
              color: 'var(--ink-on-sage-well)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            Approve all ({pendingCount})
          </button>
        )}
      </div>

      {/* Single calm paper surface — open rows separated by whisper hairlines (zero nested boxes!) */}
      <div className="paper-card rounded-[20px] overflow-hidden divide-y" style={{ borderColor: 'var(--line-hairline)' }}>
        {changes.map((ch, idx) => {
          const actor = ACTOR_LABEL[ch.actorType] || ACTOR_LABEL.human;
          const ActorIcon = actor.icon;
          const isApproved = ch.latchState === 'latched';
          const isFlagged = ch.latchState === 'flagged';
          const isReverted = ch.latchState === 'reverted';
          const isFocused = ch.id === focusedChangeId;
          const isExpanded = expandedIds[ch.id] ?? autoExpandEvidence;
          const flash = flashMap[ch.id];

          return (
            <div
              key={ch.id}
              className={`px-5 py-4 flex flex-col gap-3 ${flash === 'latch' ? 'anim-latch' : ''}`}
              style={{
                borderColor: 'var(--line-hairline)',
                backgroundColor:
                  isFocused && !isApproved && !flash
                    ? isDark
                      ? 'rgba(134,182,160,0.04)'
                      : 'rgba(187,210,221,0.14)'
                    : 'transparent',
              }}
            >
              <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-4">
                {/* Left: Plain-English description of what changed */}
                <div className="min-w-0 flex-1 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                    <span
                      className="inline-flex items-center gap-1 font-medium"
                      style={{ color: actor.color }}
                    >
                      <ActorIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      {ch.actor}
                    </span>
                    <span style={{ color: 'var(--ink-secondary)' }}>
                      changed <strong style={{ color: 'var(--ink-primary)' }}>{ch.field}</strong>
                    </span>
                    <span className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                      · {ch.timestamp}
                    </span>
                  </div>

                  {/* Calm diff line */}
                  <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[12.5px]">
                    <span
                      className="px-2 py-0.5 rounded-md line-through decoration-1"
                      style={{ backgroundColor: 'var(--diff-from-bg)', color: 'var(--diff-from-ink)' }}
                    >
                      {ch.from}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
                    <span
                      className="px-2 py-0.5 rounded-md font-medium"
                      style={{ backgroundColor: 'var(--diff-to-bg)', color: 'var(--diff-to-ink)' }}
                    >
                      {ch.to}
                    </span>
                  </div>

                  {/* Quiet progressive-disclosure row: evidence toggle + secondary text links */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[12px]">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleEvidence(ch.id)}
                      className="inline-flex items-center gap-1 hover:underline"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span className="tabular-nums">
                        {typeof ch.confidence === 'number'
                          ? `Why flagged (${ch.confidence}% confident)`
                          : 'View details'}
                      </span>
                    </button>

                    {ch.reversible && !isReverted && (
                      <button
                        type="button"
                        onClick={() => onAction(ch.id, 'revert')}
                        className="inline-flex items-center gap-1 hover:underline"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        Undo
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onAction(ch.id, isFlagged ? 'reset' : 'flag')}
                      className="inline-flex items-center gap-1 hover:underline"
                      style={{ color: isFlagged ? 'var(--accent-clay)' : 'var(--ink-muted)' }}
                    >
                      <Flag className="w-3 h-3" aria-hidden="true" />
                      {isFlagged ? 'Unflag' : 'Flag'}
                    </button>

                    {ch.latchedBy && (
                      <span style={{ color: 'var(--ink-muted)' }}>
                        Reviewed by {ch.latchedBy}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: Asset #3 — Hero Sliding Padlock Latch Switch */}
                <LatchSwitch
                  dataTour={idx === 0 ? 'latch' : undefined}
                  isApproved={isApproved}
                  isFlagged={isFlagged}
                  isReverted={isReverted}
                  isDark={isDark}
                  label={`${isApproved ? 'Reopen' : 'Approve'} ${ch.field} change by ${ch.actor}`}
                  onToggle={() => onAction(ch.id, isApproved ? 'reset' : 'latch')}
                />
              </div>

              {/* Expanded evidence notes (progressive disclosure) */}
              {isExpanded && ch.evidence?.length > 0 && (
                <div
                  className="rounded-xl px-4 py-3 text-[13px] leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  <ul className="list-disc pl-4 space-y-1 max-w-[65ch]">
                    {ch.evidence.map((line, idx) => (
                      <li key={idx}>{line}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                    Source: {ch.source}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
