import React, { useEffect, useLayoutEffect, useState, useRef } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { TwoCloudLogo, WellCloudsBackdrop } from './PaperAssets.jsx';

const ROLES = [
  { id: 'developer', label: 'Developer' },
  { id: 'lead', label: 'Tech lead' },
  { id: 'pm', label: 'Reviewer / PM' },
];

const SCOPES = [
  { id: 'ai', label: 'AI & bot edits', filter: 'needs_latch' },
  { id: 'all', label: 'All changes', filter: 'all' },
  { id: 'done', label: 'Already approved', filter: 'latched' },
];

const TOUR_STEPS = [
  {
    target: '[data-tour="queue"]',
    title: 'Your calm queue',
    body: 'See what needs a look. Press J / K to step through tasks.',
    preferredSide: 'right',
  },
  {
    target: '[data-tour="latch"]',
    title: 'The Latch switch',
    body: 'Slide (or press A) to approve an AI edit. Undo is always one click away.',
    preferredSide: 'left',
  },
  {
    target: '[data-tour="search"]',
    title: 'Plain-English search',
    body: 'Hit Ctrl+K and type naturally — no JQL needed.',
    preferredSide: 'bottom',
  },
  {
    target: '[data-tour="release"]',
    title: 'Summary & calm mode',
    body: 'Send a clean release summary to Confluence, or ripple between Day & Night.',
    preferredSide: 'bottom',
  },
];

/**
 * One-time startup welcome & circular waterwave spotlight tour.
 * Phase 'wave'  -> bright/dark waterwave reveals the welcome card (auto-detects system theme)
 * Phase 'intro' -> asks preferred name ("What should Latchit & AI call you?")
 * Phase 'prefs' -> asks 2 quick details (role + default review focus) + theme preview
 * Phase 'tour'  -> circular waterwave spotlight glides across 4 real UI anchors with 1-line explanations
 */
export default function OnboardingTour({
  open,
  isDark,
  initialName = '',
  onToggleTheme,
  onComplete,
  onApplyDefaultFilter,
}) {
  const [phase, setPhase] = useState('intro'); // 'intro' | 'prefs' | 'tour'
  const [name, setName] = useState(initialName);
  const [role, setRole] = useState('developer');
  const [scope, setScope] = useState('ai');
  const [stepIdx, setStepIdx] = useState(0);
  const [spot, setSpot] = useState(null);
  const [waveKey, setWaveKey] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setPhase('intro');
      setStepIdx(0);
      setWaveKey((k) => k + 1);
      if (initialName) setName(initialName);
    }
  }, [open, initialName]);

  useEffect(() => {
    if (open && phase === 'intro') {
      const id = setTimeout(() => inputRef.current?.focus(), 380);
      return () => clearTimeout(id);
    }
  }, [open, phase]);

  // Measure target element for the circular waterwave spotlight
  useLayoutEffect(() => {
    if (!open || phase !== 'tour') return;
    const step = TOUR_STEPS[stepIdx];
    const measure = () => {
      const el = document.querySelector(step.target);
      if (!el) {
        setSpot(null);
        return;
      }
      el.scrollIntoView({ behavior: 'auto', block: 'nearest' });
      const rect = el.getBoundingClientRect();
      const pad = 10;
      setSpot({
        top: Math.max(6, rect.top - pad),
        left: Math.max(6, rect.left - pad),
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height / 2,
        radius: Math.max(rect.width, rect.height) / 2 + 16,
      });
    };
    measure();
    setWaveKey((k) => k + 1);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, phase, stepIdx]);

  // Keyboard Escape to skip, Enter/ArrowRight to advance tour
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        finishTour();
      } else if (phase === 'tour' && e.key === 'ArrowRight') {
        handleNextTourStep();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!open) return null;

  const displayName = name.trim() || 'friend';
  const artSrc = isDark ? './welcome-dark.jpg' : './welcome-light.jpg';

  const finishTour = () => {
    const selectedScope = SCOPES.find((s) => s.id === scope);
    onApplyDefaultFilter?.(selectedScope?.filter || 'needs_latch');
    onComplete({
      name: name.trim() || initialName || 'You',
      role,
      scope,
    });
  };

  const handleStartTour = () => {
    const selectedScope = SCOPES.find((s) => s.id === scope);
    onApplyDefaultFilter?.(selectedScope?.filter || 'needs_latch');
    setPhase('tour');
    setStepIdx(0);
  };

  const handleNextTourStep = () => {
    if (stepIdx < TOUR_STEPS.length - 1) {
      setStepIdx((i) => i + 1);
    } else {
      finishTour();
    }
  };

  // Compute tooltip card coordinates relative to spotlight
  const getTooltipStyle = () => {
    const cardW = 300;
    if (!spot) {
      return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: cardW };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const side = TOUR_STEPS[stepIdx].preferredSide;
    let top = spot.top + spot.height + 16;
    let left = spot.cx - cardW / 2;

    if (side === 'right' && spot.left + spot.width + cardW + 24 < vw) {
      top = Math.max(20, Math.min(vh - 170, spot.top + 12));
      left = spot.left + spot.width + 18;
    } else if (side === 'left' && spot.left - cardW - 24 > 0) {
      top = Math.max(20, Math.min(vh - 170, spot.top - 12));
      left = spot.left - cardW - 18;
    } else {
      top = spot.top + spot.height + 18;
      if (top + 160 > vh) top = Math.max(16, spot.top - 156);
    }

    left = Math.max(16, Math.min(vw - cardW - 16, left));
    top = Math.max(16, Math.min(vh - 165, top));
    return { top, left, width: cardW };
  };

  /* -------------------- WELCOME OVERLAY (intro / prefs) -------------------- */
  if (phase === 'intro' || phase === 'prefs') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to Latch It!"
        className="fixed inset-0 z-50 flex items-center justify-center p-5 onboarding-wave-bg"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        {/* Expanding circular waterwave reveal ring */}
        <div key={waveKey} className="onboarding-entry-ripple" aria-hidden="true" />

        <div className="relative z-10 w-full max-w-[440px] flex flex-col items-center text-center gap-5 anim-modal">
          {/* Custom Nano Banana paper-cut vignette */}
          <div
            className="w-[164px] h-[164px] rounded-full overflow-hidden flex items-center justify-center shrink-0"
            style={{
              backgroundColor: isDark ? '#1D262E' : '#F2F2E9',
              boxShadow: isDark
                ? '0 14px 36px rgba(4,8,12,0.52), 0 0 0 1px rgba(230,236,241,0.12)'
                : '0 14px 34px rgba(42,60,64,0.12), 0 0 0 1px rgba(42,54,61,0.06)',
            }}
          >
            <img
              src={artSrc}
              alt=""
              width="164"
              height="164"
              className="w-full h-full object-cover scale-[1.52]"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>

          <div className="flex items-center gap-2">
            <TwoCloudLogo size={26} isDark={isDark} closed={phase === 'prefs'} />
            <span className="text-[14px] font-semibold tracking-[-0.015em]" style={{ color: 'var(--ink-secondary)' }}>
              Latch It!
            </span>
          </div>

          {phase === 'intro' ? (
            <form
              className="w-full flex flex-col items-center gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                setPhase('prefs');
                setWaveKey((k) => k + 1);
              }}
            >
              <div>
                <h1
                  className="text-[24px] font-semibold tracking-[-0.02em] leading-snug"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  Welcome. Take a breath.
                </h1>
                <p className="text-[14.5px] mt-1.5 leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  What should Latch It! and your AI call you?
                </p>
              </div>

              <div className="paper-well w-full max-w-[340px] h-[50px] rounded-full px-5 flex items-center gap-2">
                <WellCloudsBackdrop isDark={isDark} variant="wide" />
                <input
                  ref={inputRef}
                  type="text"
                  name="user-name"
                  autoComplete="given-name"
                  aria-label="Your preferred name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your first name or nickname…"
                  className="relative z-10 w-full bg-transparent text-center text-[15px] font-medium outline-none"
                  style={{ color: isDark ? '#EDF2F7' : '#2E434E' }}
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full text-[13.5px] font-medium inline-flex items-center gap-2 press-feedback"
                  style={{
                    backgroundColor: 'var(--sage-well)',
                    color: 'var(--ink-on-sage-well)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  Continue
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={finishTour}
                className="text-[12.5px] hover:underline mt-1"
                style={{ color: 'var(--ink-muted)' }}
              >
                Skip intro
              </button>
            </form>
          ) : (
            <div className="w-full flex flex-col items-center gap-5">
              <div>
                <h1
                  className="text-[22px] font-semibold tracking-[-0.02em] leading-snug"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  Nice to meet you, {displayName}.
                </h1>
                <p className="text-[13.5px] mt-1" style={{ color: 'var(--ink-muted)' }}>
                  Two quick picks so your workspace feels right.
                </p>
              </div>

              {/* Role picker */}
              <div className="w-full flex flex-col gap-2">
                <span className="text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  What do you mostly do?
                </span>
                <div className="flex flex-wrap justify-center gap-2">
                  {ROLES.map((r) => {
                    const active = role === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setRole(r.id)}
                        className="px-4 py-2 rounded-full text-[13px] font-medium press-feedback"
                        style={{
                          backgroundColor: active
                            ? isDark
                              ? '#0d1319'
                              : 'var(--sage-well)'
                            : 'var(--bg-surface)',
                          color: active
                            ? isDark
                              ? '#f0f5f9'
                              : 'var(--ink-on-sage-well)'
                            : 'var(--ink-secondary)',
                          border: active
                            ? '1px solid var(--border-tab-pill)'
                            : '1px solid var(--line-hairline)',
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default focus */}
              <div className="w-full flex flex-col gap-2">
                <span className="text-[12px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  Show me first
                </span>
                <div className="flex flex-wrap justify-center gap-2">
                  {SCOPES.map((s) => {
                    const active = scope === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setScope(s.id)}
                        className="px-4 py-2 rounded-full text-[13px] font-medium press-feedback"
                        style={{
                          backgroundColor: active
                            ? isDark
                              ? '#0d1319'
                              : 'var(--sky-well)'
                            : 'var(--bg-surface)',
                          color: active
                            ? isDark
                              ? '#f0f5f9'
                              : 'var(--ink-on-well)'
                            : 'var(--ink-secondary)',
                          border: active
                            ? '1px solid var(--border-tab-pill)'
                            : '1px solid var(--line-hairline)',
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme quick preview (triggers circular waterwave!) */}
              <div className="flex items-center gap-2 text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                <span>Mood:</span>
                <button
                  type="button"
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    onToggleTheme?.(r.left + r.width / 2, r.top + r.height / 2);
                  }}
                  className="px-3 py-1 rounded-full font-medium underline decoration-dotted underline-offset-4 hover:opacity-80"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {isDark ? 'Quiet Twilight (Night)' : 'Paper Sky (Day)'} · switch
                </button>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleStartTour}
                  className="px-6 py-2.5 rounded-full text-[13.5px] font-medium inline-flex items-center gap-2 press-feedback"
                  style={{
                    backgroundColor: 'var(--sage-well)',
                    color: 'var(--ink-on-sage-well)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  Show me around
                </button>
              </div>

              <button
                type="button"
                onClick={finishTour}
                className="text-[12.5px] hover:underline"
                style={{ color: 'var(--ink-muted)' }}
              >
                Jump straight in
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* -------------------- GUIDED CIRCULAR WATERWAVE TOUR -------------------- */
  const current = TOUR_STEPS[stepIdx];
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none" aria-label="Quick app tour">
      {/* Dimmed veil with crisp cutout around the highlighted spot */}
      {spot && (
        <>
          <div
            aria-hidden="true"
            className="fixed rounded-[20px] pointer-events-none"
            style={{
              top: spot.top,
              left: spot.left,
              width: spot.width,
              height: spot.height,
              boxShadow: isDark
                ? '0 0 0 9999px rgba(10, 15, 20, 0.62), 0 0 0 2px rgba(134, 182, 160, 0.7)'
                : '0 0 0 9999px rgba(42, 54, 61, 0.34), 0 0 0 2px rgba(74, 115, 96, 0.65)',
              transition: 'all 340ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
          {/* Expanding circular waterwave ripple around each stop */}
          <div
            key={waveKey}
            aria-hidden="true"
            className="tour-spot-ripple"
            style={{
              top: spot.cy,
              left: spot.cx,
              width: Math.max(spot.width, spot.height) * 1.45,
              height: Math.max(spot.width, spot.height) * 1.45,
            }}
          />
        </>
      )}

      {/* Calm concise tooltip card */}
      <div
        role="dialog"
        aria-live="polite"
        className="paper-card anim-modal fixed pointer-events-auto rounded-[20px] p-5 flex flex-col gap-2.5"
        style={{
          ...getTooltipStyle(),
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        <div className="flex items-center justify-between gap-2 text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
          <span className="tabular-nums">
            {stepIdx + 1} of {TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={finishTour}
            className="hover:underline"
            style={{ color: 'var(--ink-muted)' }}
          >
            Skip
          </button>
        </div>

        <h3 className="text-[15.5px] font-semibold tracking-[-0.01em]" style={{ color: 'var(--ink-primary)' }}>
          {current.title}
        </h3>
        <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          {current.body}
        </p>

        <div className="flex items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {TOUR_STEPS.map((_, idx) => (
              <span
                key={idx}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: idx === stepIdx ? '16px' : '6px',
                  backgroundColor: idx === stepIdx ? 'var(--accent-sage)' : 'var(--line-strong)',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNextTourStep}
            className="px-4 py-1.5 rounded-full text-[12.5px] font-medium inline-flex items-center gap-1.5 press-feedback"
            style={{
              backgroundColor: 'var(--sage-well)',
              color: 'var(--ink-on-sage-well)',
            }}
          >
            {isLast ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Done
              </>
            ) : (
              <>
                Next
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
