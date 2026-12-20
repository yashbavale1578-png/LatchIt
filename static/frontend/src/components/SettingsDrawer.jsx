import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Search, RotateCcw, Sparkles, SlidersHorizontal, Volume2, ShieldCheck, ChevronDown, ChevronRight } from 'lucide-react';
import { DayNightToggle, WellCloudsBackdrop, TwoCloudLogo } from './PaperAssets.jsx';
import { playLatchSound } from '../sounds.js';

/**
 * Fill in real profile URLs once shared by the user.
 * Leaving a URL empty renders a calm, non-broken button waiting for its link.
 */
export const FOUNDERS = [
  {
    id: 'yash',
    name: 'Yash Arun Bavale',
    role: 'Research, Design & Frontend',
    school: 'RV University, Bangalore · 2nd Sem',
    avatar: './avatars/yash.jpg',
    objectPosition: '50% 24%',
    links: {
      linkedin: 'https://www.linkedin.com/in/yash-arun-bavale-624876389/',
      github: 'https://github.com/yashbavale1578-png',
      instagram: 'https://www.instagram.com/myselfscorpios?evlk=MWRjMnpoN3RnYmsxNg==',
    },
  },
  {
    id: 'vinay',
    name: 'Vinay Kumar S',
    role: 'Research Strategy & Backend',
    school: 'RV University, Bangalore · 2nd Sem',
    avatar: './avatars/vinay.jpg',
    objectPosition: '50% 18%',
    links: {
      linkedin: 'https://www.linkedin.com/in/vinay-kumar-s-177542299/',
      github: 'https://github.com/mrsparkle100',
      instagram: 'https://www.instagram.com/vinay_tales?jplx=bzJpMWxzdHJmMHYx',
    },
  },
];

function LinkedInIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75zM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68zm1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function SocialPill({ href, label, icon }) {
  const baseStyle = {
    backgroundColor: 'var(--bg-subtle)',
    color: 'var(--ink-secondary)',
    border: '1px solid var(--line-hairline)',
  };

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full px-3 py-1.5 rounded-full text-[12px] font-medium inline-flex items-center justify-center gap-2 press-feedback hover:opacity-90"
        style={baseStyle}
      >
        {icon}
        <span>{label}</span>
      </a>
    );
  }

  return (
    <span
      title="Link coming soon"
      className="w-full px-3 py-1.5 rounded-full text-[12px] font-medium inline-flex items-center justify-center gap-2 opacity-75 select-none"
      style={baseStyle}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}

const ROLES = [
  { id: 'developer', label: 'Developer' },
  { id: 'lead', label: 'Tech lead' },
  { id: 'pm', label: 'Reviewer / PM' },
];

const START_FILTERS = [
  { id: 'needs_latch', label: 'Needs review' },
  { id: 'all', label: 'All tasks' },
  { id: 'latched', label: 'Done' },
];

const SOUND_PROFILES = [
  { id: 'calm', label: 'Calm', hint: 'Soft felt chime' },
  { id: 'crisp', label: 'Crisp', hint: 'Sharp glass ping' },
  { id: 'muted', label: 'Muted', hint: 'Silent' },
];

const LEGAL_ITEMS = [
  {
    id: 'eula',
    title: 'EULA & Asset Copyright',
    subtitle: 'Fonts, synthesized sounds, logo & art protected',
    body: [
      '© 2026 Yash Arun Bavale & Vinay Kumar S (RV University, Bangalore). All Rights Reserved.',
      'Protected proprietary assets — do NOT extract, copy, redistribute, or reuse outside Latch It! without written permission: the Latchit Soft font kit (Regular & Medium .woff2/.ttf), original Web Audio synthesized sound profiles (Calm & Crisp), the Two-Cloud Clasp logo, favicon, and Paper Sky / Quiet Twilight artwork & welcome illustrations.',
      'License grants limited internal use inside authorized Atlassian Cloud environments or the official Codegeist preview.',
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy Policy',
    subtitle: 'Zero external servers · zero tracking · no ads',
    body: [
      'Latch It! runs natively on Atlassian Forge inside Atlassian Cloud. We do not operate external backend servers, sell data, or send Jira/Confluence content to third-party analytics.',
      'Processed data: Jira issue metadata/changelogs/comments (for Human vs. Automation vs. AI review), Atlassian account display name (for “Reviewed by” records inside Forge Storage), and Confluence space/page metadata only when you explicitly send a Release Summary.',
      'Browser localStorage stores only your nickname, role, theme, sound style/volume, default tab, motion preference, and onboarding status — all local to your browser.',
    ],
  },
  {
    id: 'terms',
    title: 'Terms & Conditions',
    subtitle: 'Human oversight & non-medical comfort notice',
    body: [
      'Latch It! is a decision-support aid. All merge, release, security, and compliance approvals remain the responsibility of your human team; confidence scores are heuristic indicators, not guaranteed audits.',
      'Themes (Paper Sky / Quiet Twilight) and the Latchit Soft font follow general visual-ergonomics principles. Latch It! is not a medical device and does not diagnose, treat, or prevent migraines or eye strain.',
      'Provided “AS IS” without warranties of any kind. Standard Codegeist 2026 template — review with legal counsel before commercial Marketplace release.',
    ],
  },
  {
    id: 'security',
    title: 'Security & Open-Source Licenses',
    subtitle: 'Forge sandbox · least privilege · MIT deps',
    body: [
      'Security safeguards: Atlassian Forge tenant isolation & auth (no custom passwords/login), 100% self-hosted fonts & Web Audio (zero external CDN egress), HTML/XSS escaping in Confluence page exports, referrer protection (no-referrer + noopener noreferrer), zero secrets in frontend code, and strictly read-only (GET) Rovo Agent actions.',
      'Least-privilege scopes: read/write Jira work, read Jira user, Forge app storage, and Confluence read/write only on export.',
      'Third-party open-source packages (React, Vite, Tailwind CSS, Lucide Icons, Atlassian Forge SDKs) remain governed by their upstream MIT/Apache-2.0 licenses.',
    ],
  },
];

export default function SettingsDrawer({
  open,
  onClose,
  returnFocusRef,
  isDark,
  onToggleTheme,
  userName,
  userRole,
  defaultFilter,
  autoExpandEvidence,
  reducedMotion,
  soundProfile = 'calm',
  soundVolume = 0.45,
  isDemo,
  onUpdateProfile,
  onUpdatePrefs,
  onReplayTour,
  onResetDemo,
}) {
  const [query, setQuery] = useState('');
  const [nameDraft, setNameDraft] = useState(userName || '');
  const [openLegalId, setOpenLegalId] = useState(null);
  const closeBtnRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    setNameDraft(userName || '');
  }, [userName]);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      setQuery('');
      requestAnimationFrame(() => closeBtnRef.current?.focus());
    } else if (wasOpenRef.current && returnFocusRef?.current) {
      wasOpenRef.current = false;
      returnFocusRef.current.focus();
    }
  }, [open, returnFocusRef]);

  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () => (keywords) => !q || keywords.toLowerCase().includes(q),
    [q]
  );

  if (!open) return null;

  const showProfile = matches('profile name nickname role developer tech lead reviewer pm account');
  const showAppearance = matches('appearance theme dark light paper sky quiet twilight motion animation calm reduced comfort');
  const showReview = matches('review default tab filter needs review all done evidence details expand why flagged tutorial tour reset demo data');
  const showSounds = matches('notification notifications sound sounds audio chime calm crisp sharp muted volume bell alert');
  const showLegal = matches('legal license licensing eula copyright font fonts sound sounds privacy policy terms conditions t&c security xss scopes open source mit compliance gdpr soc2');
  const showAbout = matches('about us team story founders yash arun bavale vinay kumar rv university bangalore codegeist atlassian font linkedin github instagram');

  const nothingMatched = !showProfile && !showAppearance && !showReview && !showSounds && !showLegal && !showAbout;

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
        aria-label="Settings and About Us"
        className="anim-drawer w-full max-w-[540px] h-full flex flex-col border-l"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--line-hairline)',
          boxShadow: 'var(--shadow-modal)',
        }}
      >
        {/* Header + Matching Sky/Starry Search Bar */}
        <div
          className="px-6 pt-5 pb-4 border-b flex flex-col gap-3.5 shrink-0"
          style={{ borderColor: 'var(--line-hairline)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-4 h-4" style={{ color: 'var(--accent-sage)' }} aria-hidden="true" />
              <h2 className="text-[17px] font-medium tracking-[-0.01em]" style={{ color: 'var(--ink-primary)' }}>
                Settings
              </h2>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="paper-card w-8 h-8 rounded-full flex items-center justify-center press-feedback"
              style={{ color: 'var(--ink-secondary)' }}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Asset #2 — Same recessed sky/starry Search Bar */}
          <div className="paper-well h-[44px] rounded-full px-4 flex items-center gap-2.5">
            <WellCloudsBackdrop isDark={isDark} variant="wide" />
            <Search
              className="relative z-10 w-4 h-4 shrink-0 opacity-85"
              style={{ color: 'var(--ink-on-well)' }}
              aria-hidden="true"
            />
            <input
              type="text"
              name="settings-search"
              autoComplete="off"
              aria-label="Search settings"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search settings or About Us…"
              className="relative z-10 flex-1 bg-transparent text-[14px] outline-none placeholder:opacity-80"
              style={{ color: isDark ? '#EDF2F7' : '#2E434E' }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear settings search"
                className="relative z-10 p-1 rounded-full hover:opacity-75"
                style={{ color: 'var(--ink-on-well)' }}
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Settings + About Us at bottom */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6 flex flex-col gap-7">
          {nothingMatched && (
            <p className="text-center py-8 text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
              No settings match “{query}”.
            </p>
          )}

          {/* 1. Profile */}
          {showProfile && (
            <section className="flex flex-col gap-3">
              <h3 className="text-[13px] font-medium px-1" style={{ color: 'var(--ink-secondary)' }}>
                Your Profile
              </h3>
              <div className="paper-card rounded-[20px] p-4 flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="settings-name" className="text-[13px]" style={{ color: 'var(--ink-primary)' }}>
                    What should Latch It! and your AI call you?
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="settings-name"
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onBlur={() => {
                        const trimmed = nameDraft.trim();
                        if (trimmed && trimmed !== userName) {
                          onUpdateProfile({ name: trimmed, role: userRole });
                        }
                      }}
                      placeholder="Your name or nickname…"
                      className="flex-1 rounded-full px-4 py-2 text-[13.5px] outline-none"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--ink-primary)',
                        border: '1px solid var(--line-hairline)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateProfile({ name: nameDraft.trim() || userName, role: userRole })}
                      className="px-4 py-2 rounded-full text-[12.5px] font-medium press-feedback"
                      style={{
                        backgroundColor: 'var(--sage-well)',
                        color: 'var(--ink-on-sage-well)',
                      }}
                    >
                      Save
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1 border-t" style={{ borderColor: 'var(--line-hairline)' }}>
                  <span className="text-[13px] pt-2" style={{ color: 'var(--ink-primary)' }}>
                    Your role
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ROLES.map((r) => {
                      const active = userRole === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onUpdateProfile({ name: nameDraft.trim() || userName, role: r.id })}
                          className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium press-feedback"
                          style={{
                            backgroundColor: active
                              ? isDark
                                ? '#0d1319'
                                : 'var(--sage-well)'
                              : 'var(--bg-subtle)',
                            color: active
                              ? isDark
                                ? '#f0f5f9'
                                : 'var(--ink-on-sage-well)'
                              : 'var(--ink-secondary)',
                            border: '1px solid var(--line-hairline)',
                          }}
                        >
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 2. Appearance & Comfort */}
          {showAppearance && (
            <section className="flex flex-col gap-3">
              <h3 className="text-[13px] font-medium px-1" style={{ color: 'var(--ink-secondary)' }}>
                Comfort & Theme
              </h3>
              <div className="paper-card rounded-[20px] divide-y" style={{ borderColor: 'var(--line-hairline)' }}>
                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                      {isDark ? 'Quiet Twilight (Dark)' : 'Paper Sky (Light)'}
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                      Gentle low-strain palette crafted for long sessions
                    </div>
                  </div>
                  <DayNightToggle isDark={isDark} onToggle={onToggleTheme} />
                </div>

                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                      Extra calm motion
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                      Softens ripples and slide animations for sensitive eyes
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={reducedMotion}
                    onClick={() => onUpdatePrefs({ reducedMotion: !reducedMotion })}
                    className="px-3.5 py-1.5 rounded-full text-[12px] font-medium press-feedback shrink-0"
                    style={{
                      backgroundColor: reducedMotion
                        ? isDark
                          ? '#0d1319'
                          : 'var(--sage-well)'
                        : 'var(--bg-subtle)',
                      color: reducedMotion
                        ? isDark
                          ? '#f0f5f9'
                          : 'var(--ink-on-sage-well)'
                        : 'var(--ink-secondary)',
                      border: '1px solid var(--line-hairline)',
                    }}
                  >
                    {reducedMotion ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* 3. Notifications & Sound */}
          {showSounds && (
            <section className="flex flex-col gap-3">
              <h3 className="text-[13px] font-medium px-1" style={{ color: 'var(--ink-secondary)' }}>
                Notifications &amp; Sound
              </h3>
              <div className="paper-card rounded-[20px] divide-y" style={{ borderColor: 'var(--line-hairline)' }}>
                <div className="px-4 py-3.5 flex flex-col gap-2.5">
                  <div>
                    <div className="text-[13.5px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                      Notification sound style
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                      Original synthesized tones — click any style to preview
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SOUND_PROFILES.map((sp) => {
                      const active = soundProfile === sp.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            onUpdatePrefs({ soundProfile: sp.id });
                            if (sp.id !== 'muted') {
                              playLatchSound('approve', { profile: sp.id, volume: soundVolume });
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium inline-flex items-center gap-1.5 press-feedback"
                          style={{
                            backgroundColor: active
                              ? isDark
                                ? '#0d1319'
                                : 'var(--sage-well)'
                              : 'var(--bg-subtle)',
                            color: active
                              ? isDark
                                ? '#f0f5f9'
                                : 'var(--ink-on-sage-well)'
                              : 'var(--ink-secondary)',
                            border: '1px solid var(--line-hairline)',
                          }}
                          title={sp.hint}
                        >
                          {sp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {soundProfile !== 'muted' && (
                  <div className="px-4 py-3.5 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <label htmlFor="sound-volume" className="text-[13px] font-medium inline-flex items-center gap-1.5" style={{ color: 'var(--ink-primary)' }}>
                        <Volume2 className="w-3.5 h-3.5" style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
                        Volume
                      </label>
                      <span className="text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                        {Math.round(soundVolume * 100)}%
                      </span>
                    </div>
                    <input
                      id="sound-volume"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={soundVolume}
                      onChange={(e) => onUpdatePrefs({ soundVolume: parseFloat(e.target.value) })}
                      className="w-full accent-[#4a7360] cursor-pointer"
                    />
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => playLatchSound('notify', { profile: soundProfile, volume: soundVolume })}
                        className="px-3 py-1 rounded-full text-[12px] font-medium press-feedback"
                        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)', border: '1px solid var(--line-hairline)' }}
                      >
                        Test alert
                      </button>
                      <button
                        type="button"
                        onClick={() => playLatchSound('approve', { profile: soundProfile, volume: soundVolume })}
                        className="px-3 py-1 rounded-full text-[12px] font-medium press-feedback"
                        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)', border: '1px solid var(--line-hairline)' }}
                      >
                        Test approve
                      </button>
                      <button
                        type="button"
                        onClick={() => playLatchSound('all_clear', { profile: soundProfile, volume: soundVolume })}
                        className="px-3 py-1 rounded-full text-[12px] font-medium press-feedback"
                        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)', border: '1px solid var(--line-hairline)' }}
                      >
                        Test all clear
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 4. Review Preferences */}
          {showReview && (
            <section className="flex flex-col gap-3">
              <h3 className="text-[13px] font-medium px-1" style={{ color: 'var(--ink-secondary)' }}>
                Review & Workspace
              </h3>
              <div className="paper-card rounded-[20px] divide-y" style={{ borderColor: 'var(--line-hairline)' }}>
                <div className="px-4 py-3.5 flex flex-col gap-2.5">
                  <div>
                    <div className="text-[13.5px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                      Default queue tab
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                      What you see first when opening Latch It!
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {START_FILTERS.map((f) => {
                      const active = defaultFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onUpdatePrefs({ defaultFilter: f.id })}
                          className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium press-feedback"
                          style={{
                            backgroundColor: active
                              ? isDark
                                ? '#0d1319'
                                : 'var(--sky-well)'
                              : 'var(--bg-subtle)',
                            color: active
                              ? isDark
                                ? '#f0f5f9'
                                : 'var(--ink-on-well)'
                              : 'var(--ink-secondary)',
                            border: '1px solid var(--line-hairline)',
                          }}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[13.5px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                      Auto-open “Why flagged” notes
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                      Show AI evidence immediately instead of folding it
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoExpandEvidence}
                    onClick={() => onUpdatePrefs({ autoExpandEvidence: !autoExpandEvidence })}
                    className="px-3.5 py-1.5 rounded-full text-[12px] font-medium press-feedback shrink-0"
                    style={{
                      backgroundColor: autoExpandEvidence
                        ? isDark
                          ? '#0d1319'
                          : 'var(--sage-well)'
                        : 'var(--bg-subtle)',
                      color: autoExpandEvidence
                        ? isDark
                          ? '#f0f5f9'
                          : 'var(--ink-on-sage-well)'
                        : 'var(--ink-secondary)',
                      border: '1px solid var(--line-hairline)',
                    }}
                  >
                    {autoExpandEvidence ? 'On' : 'Off'}
                  </button>
                </div>

                <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReplayTour();
                    }}
                    className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium inline-flex items-center gap-1.5 press-feedback"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--ink-primary)',
                      border: '1px solid var(--line-hairline)',
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-sage)' }} aria-hidden="true" />
                    Replay welcome tour
                  </button>

                  {isDemo && (
                    <button
                      type="button"
                      onClick={onResetDemo}
                      className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium inline-flex items-center gap-1.5 press-feedback"
                      style={{
                        color: 'var(--accent-clay)',
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Reset sample data
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* 5. Legal, Licensing & Security */}
          {showLegal && (
            <section aria-label="Legal, Licensing and Security" className="flex flex-col gap-3">
              <div className="flex items-center gap-2 px-1">
                <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--accent-sage)' }} aria-hidden="true" />
                <h3 className="text-[13px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  Legal, Licensing &amp; Security
                </h3>
              </div>

              <div className="paper-card rounded-[20px] overflow-hidden divide-y" style={{ borderColor: 'var(--line-hairline)' }}>
                {LEGAL_ITEMS.map((item) => {
                  const isOpen = openLegalId === item.id;
                  return (
                    <div key={item.id} style={{ borderColor: 'var(--line-hairline)' }}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenLegalId(isOpen ? null : item.id)}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:opacity-90"
                      >
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                            {item.title}
                          </div>
                          <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                            {item.subtitle}
                          </div>
                        </div>
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
                        ) : (
                          <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
                        )}
                      </button>

                      {isOpen && (
                        <div
                          className="px-4 pb-4 pt-1 flex flex-col gap-2 text-[12.5px] leading-[1.62]"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          {item.body.map((para, idx) => (
                            <p key={idx}>{para}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="px-1 text-[11.5px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                Full documents included in repository: LICENSE, EULA.md, PRIVACY.md, TERMS.md, and SECURITY.md.
                Standard hackathon template — not formal legal advice.
              </p>
            </section>
          )}

          {/* 6. About Us — at the bottom of the SAME Settings page */}
          {showAbout && (
            <section
              aria-label="About Us"
              className="flex flex-col gap-4 pt-5 border-t"
              style={{ borderColor: 'var(--line-hairline)' }}
            >
              <div className="flex items-center gap-2.5 px-1">
                <TwoCloudLogo size={28} isDark={isDark} closed />
                <div>
                  <h3 className="text-[15.5px] font-medium tracking-[-0.01em]" style={{ color: 'var(--ink-primary)' }}>
                    About Us
                  </h3>
                  <p className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                    Built for Codegeist 2026 · RV University, Bangalore
                  </p>
                </div>
              </div>

              {/* Heartfelt story card */}
              <div className="paper-card rounded-[20px] p-5 flex flex-col gap-3 text-[13.5px] leading-[1.68]" style={{ color: 'var(--ink-secondary)' }}>
                <p>
                  We were two friends looking for our next challenge when we entered the Atlassian hackathon. Instead of guessing what to build, <strong style={{ color: 'var(--ink-primary)' }}>Vinay Kumar S</strong> had the smartest idea: read real developer reviews and listen to what teams actually struggle with every single day.
                </p>
                <p>
                  The same pain kept showing up everywhere — harsh high-contrast screens, fatiguing fonts, glaring light or pitch-black dark themes, messy ticket histories, and the growing stress of not knowing what AI changed behind the scenes.
                </p>
                <p>
                  So we dove into psychology and visual-ergonomics research on how the mind works under pressure versus in a calm, comforting space. We crafted our own soothing <strong style={{ color: 'var(--ink-primary)' }}>Paper Sky &amp; Quiet Twilight</strong> themes, designed our custom <strong style={{ color: 'var(--ink-primary)' }}>Latchit Soft</strong> font for easy reading, and stripped away the clutter so every minute feels lighter — no stress, no distractions.
                </p>
                <p>
                  <strong style={{ color: 'var(--ink-primary)' }}>Yash Arun Bavale</strong> led research, design, and the frontend experience; <strong style={{ color: 'var(--ink-primary)' }}>Vinay Kumar S</strong> built the backend engine and systems architecture. We entered hoping to win a hackathon — and ended up building something designed to give developers and managers a calmer, gentler workday.
                </p>
              </div>

              {/* Two circular Ghibli portrait cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {FOUNDERS.map((person) => (
                  <div
                    key={person.id}
                    className="paper-card rounded-[20px] p-4 flex flex-col items-center text-center gap-3"
                  >
                    <div
                      className="w-[96px] h-[96px] rounded-full overflow-hidden shrink-0"
                      style={{
                        boxShadow: isDark
                          ? '0 8px 20px rgba(4,8,12,0.45), 0 0 0 2px rgba(230,236,241,0.12)'
                          : '0 8px 18px rgba(42,60,64,0.12), 0 0 0 2px rgba(249,248,242,0.9)',
                      }}
                    >
                      <img
                        src={person.avatar}
                        alt={person.name}
                        className="w-full h-full object-cover"
                        style={{ objectPosition: person.objectPosition }}
                      />
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <div className="text-[14.5px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                        {person.name}
                      </div>
                      <div className="text-[12px]" style={{ color: 'var(--accent-sage)' }}>
                        {person.role}
                      </div>
                      <div className="text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
                        {person.school}
                      </div>
                    </div>

                    <div className="w-full flex flex-col gap-1.5 pt-1">
                      <SocialPill href={person.links.linkedin} label="Follow on LinkedIn" icon={<LinkedInIcon />} />
                      <SocialPill href={person.links.github} label="Follow on GitHub" icon={<GitHubIcon />} />
                      <SocialPill href={person.links.instagram} label="Follow on Instagram" icon={<InstagramIcon />} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
