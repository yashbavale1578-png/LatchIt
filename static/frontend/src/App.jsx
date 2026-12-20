import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Search, ArrowRight, FileText, Settings } from 'lucide-react';
import {
  detectEnvironment,
  fetchIssues,
  updateChangeLatch,
  latchAllPending,
  updateIssueStatus,
  addIssueComment,
  getIssueCounts,
  translateToJql,
  resetDemoData,
} from './bridge.js';
import { TwoCloudLogo, DayNightToggle, WellCloudsBackdrop, AllCaughtUpDiorama } from './components/PaperAssets.jsx';
import QueuePane from './components/QueuePane.jsx';
import IssueDetail from './components/IssueDetail.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import ReleaseBanner from './components/ReleaseBanner.jsx';
import SettingsDrawer from './components/SettingsDrawer.jsx';
import NotificationCenter from './components/NotificationCenter.jsx';
import ShortcutBar from './components/ShortcutBar.jsx';
import OnboardingTour from './components/OnboardingTour.jsx';
import { playLatchSound } from './sounds.js';

const INITIAL_NOTIFICATIONS = [
  {
    id: 'n-1',
    issueKey: 'PAY-412',
    title: 'Rovo Triage Agent raised Priority',
    body: 'High → Critical based on 3 matching Sentry events.',
    time: '12m ago',
    tone: 'ochre',
    read: false,
  },
  {
    id: 'n-2',
    issueKey: 'PLAT-305',
    title: 'Automated rule changed Assignee',
    body: 'Waiting for your calm review before Sprint 42 ships.',
    time: '1h ago',
    tone: 'ochre',
    read: false,
  },
];

export default function App() {
  const [env, setEnv] = useState({
    isDemo: true,
    mode: 'cockpit',
    issueKey: null,
    sprintName: 'Sprint 42 · Release 3.14',
    user: { name: 'Maya Lin', initials: 'ML' },
  });
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('latchit-theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [tourOpen, setTourOpen] = useState(() => {
    try {
      return !localStorage.getItem('latchit-onboarded');
    } catch {
      return false;
    }
  });
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const raw = localStorage.getItem('latchit-user-profile');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [mode, setMode] = useState('cockpit');
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState(null);
  const [filter, setFilter] = useState('needs_latch');
  const [searchQuery, setSearchQuery] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [prefs, setPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem('latchit-prefs');
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        defaultFilter: parsed.defaultFilter || 'needs_latch',
        autoExpandEvidence: Boolean(parsed.autoExpandEvidence),
        reducedMotion: Boolean(parsed.reducedMotion),
        soundProfile: parsed.soundProfile || 'calm',
        soundVolume: typeof parsed.soundVolume === 'number' ? parsed.soundVolume : 0.45,
      };
    } catch {
      return {
        defaultFilter: 'needs_latch',
        autoExpandEvidence: false,
        reducedMotion: false,
        soundProfile: 'calm',
        soundVolume: 0.45,
      };
    }
  });
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [toast, setToast] = useState(null);
  const [flashMap, setFlashMap] = useState({});
  const [statusTrigger, setStatusTrigger] = useState(0);
  const [commentTrigger, setCommentTrigger] = useState(0);

  const toastTimerRef = useRef(null);
  const exportBtnRef = useRef(null);
  const settingsBtnRef = useRef(null);
  const isDark = theme === 'dark';

  // Apply default filter from persisted prefs on mount
  useEffect(() => {
    if (prefs.defaultFilter) setFilter(prefs.defaultFilter);
  }, []);

  // Sync extra calm motion setting
  useEffect(() => {
    if (prefs.reducedMotion) {
      document.documentElement.setAttribute('data-motion', 'reduced');
    } else {
      document.documentElement.removeAttribute('data-motion');
    }
    try {
      localStorage.setItem('latchit-prefs', JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [prefs]);

  // Keep <html data-theme> and theme-color meta synchronized
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#1D262E' : '#F2F2E9');
    try {
      localStorage.setItem('latchit-theme', theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  /**
   * Circular waterwave theme reveal spreading from the Day/Night toggle button.
   * Uses the native View Transitions API (GPU-composited clip-path circle) plus a
   * soft shimmering ripple ring, with graceful fallback and reduced-motion respect.
   */
  const handleToggleTheme = useCallback(
    (originX, originY) => {
      const next = theme === 'dark' ? 'light' : 'dark';
      const x = typeof originX === 'number' ? originX : window.innerWidth - 60;
      const y = typeof originY === 'number' ? originY : 28;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const prefersReduced =
        prefs.reducedMotion ||
        (typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      // Apply a soft concentric water-ripple ring for tactile feel
      if (!prefersReduced && typeof document !== 'undefined') {
        const ring = document.createElement('div');
        ring.className = 'theme-ripple-ring';
        const diameter = maxRadius * 2;
        ring.style.width = `${diameter}px`;
        ring.style.height = `${diameter}px`;
        ring.style.left = `${x}px`;
        ring.style.top = `${y}px`;
        document.body.appendChild(ring);
        setTimeout(() => ring.remove(), 780);
      }

      if (prefersReduced || typeof document.startViewTransition !== 'function') {
        setTheme(next);
        return;
      }

      const transition = document.startViewTransition(() => {
        document.documentElement.setAttribute('data-theme', next);
        flushSync(() => setTheme(next));
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 680,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Graceful fallback if transition is interrupted
        });
    },
    [prefs.reducedMotion, theme]
  );

  // Load Forge context or seamless Demo dataset
  useEffect(() => {
    let active = true;
    (async () => {
      const detected = await detectEnvironment();
      const loaded = await fetchIssues();
      if (!active) return;
      setEnv(
        userProfile?.name
          ? { ...detected, user: { ...detected.user, name: userProfile.name } }
          : detected
      );
      setMode(detected.mode);
      setIssues(loaded);
      const initialKey =
        detected.issueKey && loaded.some((i) => i.key === detected.issueKey)
          ? detected.issueKey
          : loaded[0]?.key || null;
      setSelectedKey(initialKey);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((message, tone = 'neutral') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const pushNotification = useCallback((entry) => {
    setNotifications((prev) => [
      { id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, time: 'just now', read: false, ...entry },
      ...prev.slice(0, 19),
    ]);
  }, []);

  const triggerFlash = useCallback((changeId, type) => {
    setFlashMap((prev) => ({ ...prev, [changeId]: type }));
    setTimeout(() => {
      setFlashMap((prev) => {
        if (!prev[changeId]) return prev;
        const next = { ...prev };
        delete next[changeId];
        return next;
      });
    }, 520);
  }, []);

  const sprintTotals = useMemo(() => {
    let waiting = 0;
    let approved = 0;
    for (const issue of issues) {
      const c = getIssueCounts(issue);
      waiting += c.needsLatch;
      approved += c.latched;
    }
    return { waiting, approved };
  }, [issues]);

  const visibleIssues = useMemo(() => {
    let list = issues;
    if (filter === 'needs_latch') {
      list = list.filter((i) => getIssueCounts(i).needsLatch > 0);
    } else if (filter === 'latched') {
      list = list.filter((i) => {
        const c = getIssueCounts(i);
        return c.needsLatch === 0 && c.flagged === 0;
      });
    }
    if (searchQuery.trim()) {
      const parsed = translateToJql(searchQuery);
      list = list.filter(parsed.match);
    }
    return list;
  }, [issues, filter, searchQuery]);

  const activeIssue = useMemo(() => {
    if (mode === 'panel' && env.issueKey) {
      return issues.find((i) => i.key === env.issueKey) || issues[0] || null;
    }
    return (
      visibleIssues.find((i) => i.key === selectedKey) ||
      visibleIssues[0] ||
      null
    );
  }, [env.issueKey, issues, mode, selectedKey, visibleIssues]);

  const focusedChange = useMemo(() => {
    if (!activeIssue) return null;
    return activeIssue.changes.find((c) => c.latchState === 'needs_latch') || null;
  }, [activeIssue]);

  const handleChangeAction = useCallback(
    async (issueKey, changeId, action) => {
      const updated = await updateChangeLatch(issueKey, changeId, action, env.user.name);
      if (!updated) return;
      const nextIssues = issues.map((i) => (i.key === issueKey ? updated : i));
      const remainingWaiting = nextIssues.reduce((sum, i) => sum + getIssueCounts(i).needsLatch, 0);
      setIssues(nextIssues);
      if (action === 'latch') {
        triggerFlash(changeId, 'latch');
        showToast(remainingWaiting === 0 ? 'All caught up!' : `Approved change on ${issueKey}`, 'sage');
        playLatchSound(remainingWaiting === 0 ? 'all_clear' : 'approve', {
          profile: prefs.soundProfile,
          volume: prefs.soundVolume,
        });
        pushNotification({
          issueKey,
          title: remainingWaiting === 0 ? 'All caught up!' : `Approved change on ${issueKey}`,
          body: remainingWaiting === 0 ? 'Every waiting edit has been signed off.' : `Signed off by ${env.user.name}.`,
          tone: 'sage',
        });
      } else if (action === 'revert') {
        showToast(`Undid change on ${issueKey}`);
        playLatchSound('undo', { profile: prefs.soundProfile, volume: prefs.soundVolume });
        pushNotification({ issueKey, title: `Undid edit on ${issueKey}`, tone: 'clay' });
      } else if (action === 'flag') {
        showToast(`Flagged change on ${issueKey} for a closer look`);
        playLatchSound('flag', { profile: prefs.soundProfile, volume: prefs.soundVolume });
        pushNotification({ issueKey, title: `Flagged edit on ${issueKey}`, tone: 'clay' });
      } else {
        showToast(`Moved change back to waiting`);
      }
    },
    [env.user.name, issues, prefs.soundProfile, prefs.soundVolume, pushNotification, showToast, triggerFlash]
  );

  const handleLatchAll = useCallback(
    async (issueKey) => {
      const target = issues.find((i) => i.key === issueKey);
      if (!target) return;
      const pendingIds = target.changes.filter((c) => c.latchState === 'needs_latch').map((c) => c.id);
      const updated = await latchAllPending(issueKey, env.user.name);
      if (!updated) return;
      const nextIssues = issues.map((i) => (i.key === issueKey ? updated : i));
      const remainingWaiting = nextIssues.reduce((sum, i) => sum + getIssueCounts(i).needsLatch, 0);
      setIssues(nextIssues);
      pendingIds.forEach((id) => triggerFlash(id, 'latch'));
      showToast(
        remainingWaiting === 0
          ? 'All caught up!'
          : `Approved ${pendingIds.length} ${pendingIds.length === 1 ? 'change' : 'changes'} on ${issueKey}`,
        'sage'
      );
      playLatchSound(remainingWaiting === 0 ? 'all_clear' : 'approve', {
        profile: prefs.soundProfile,
        volume: prefs.soundVolume,
      });
      pushNotification({
        issueKey,
        title: `Approved ${pendingIds.length} ${pendingIds.length === 1 ? 'change' : 'changes'}`,
        body: `Signed off by ${env.user.name}.`,
        tone: 'sage',
      });
    },
    [env.user.name, issues, prefs.soundProfile, prefs.soundVolume, pushNotification, showToast, triggerFlash]
  );

  const handleStatusChange = useCallback(
    async (issueKey, nextStatus) => {
      const updated = await updateIssueStatus(issueKey, nextStatus);
      if (!updated) return;
      setIssues((prev) => prev.map((i) => (i.key === issueKey ? updated : i)));
      showToast(`${issueKey} moved to ${nextStatus}`);
    },
    [showToast]
  );

  const handleAddComment = useCallback(
    async (issueKey, body) => {
      const updated = await addIssueComment(issueKey, body, env.user.name);
      if (!updated) return;
      setIssues((prev) => prev.map((i) => (i.key === issueKey ? updated : i)));
      showToast(`Note added to ${issueKey}`);
    },
    [env.user.name, showToast]
  );

  // Instant keyboard shortcuts (zero lag on J/K stepping)
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (e.key === 'Escape') {
        if (paletteOpen) setPaletteOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (receiptOpen) setReceiptOpen(false);
        return;
      }
      if (paletteOpen || receiptOpen || settingsOpen || tourOpen) return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'j' || key === 'k') {
        if (mode !== 'cockpit' || visibleIssues.length === 0) return;
        e.preventDefault();
        const idx = visibleIssues.findIndex((i) => i.key === activeIssue?.key);
        const nextIdx =
          key === 'j'
            ? Math.min(visibleIssues.length - 1, idx < 0 ? 0 : idx + 1)
            : Math.max(0, idx <= 0 ? 0 : idx - 1);
        setSelectedKey(visibleIssues[nextIdx].key);
        return;
      }
      if (!activeIssue) return;
      if (key === 'a') {
        e.preventDefault();
        if (focusedChange) handleChangeAction(activeIssue.key, focusedChange.id, 'latch');
        else showToast(`${activeIssue.key} is already approved`, 'sage');
      } else if (key === 'r') {
        e.preventDefault();
        const target =
          activeIssue.changes.find((c) => c.reversible && c.latchState === 'needs_latch') ||
          activeIssue.changes.find((c) => c.reversible && c.latchState !== 'reverted');
        if (target) handleChangeAction(activeIssue.key, target.id, 'revert');
      } else if (key === 'f') {
        e.preventDefault();
        const target = activeIssue.changes.find((c) => c.latchState === 'needs_latch') || activeIssue.changes[0];
        if (target) handleChangeAction(activeIssue.key, target.id, target.latchState === 'flagged' ? 'reset' : 'flag');
      } else if (key === 's') {
        e.preventDefault();
        setStatusTrigger((n) => n + 1);
      } else if (key === 'c') {
        e.preventDefault();
        setCommentTrigger((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIssue, focusedChange, handleChangeAction, mode, paletteOpen, receiptOpen, settingsOpen, showToast, tourOpen, visibleIssues]);

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Calm, airy top bar showcasing Assets #6 (Logo), #2 (Search Bar), #1 (Day/Night Toggle) */}
      <header
        className="h-[64px] shrink-0 px-4 sm:px-6 border-b flex items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--line-hairline)' }}
      >
        {/* Left: Asset #6 Two-Cloud Clasp Logo + clean wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <TwoCloudLogo size={34} isDark={isDark} closed={sprintTotals.waiting === 0} />
          <div className="flex items-center gap-2 shrink-0">
            <span
              translate="no"
              className="text-[16.5px] font-medium tracking-[-0.015em] whitespace-nowrap"
              style={{ color: 'var(--ink-primary)' }}
            >
              Latch It!
            </span>
            {env.isDemo && (
              <span
                className="hidden sm:inline text-[11px] font-medium px-2 py-0.5 rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-muted)' }}
              >
                Demo
              </span>
            )}
          </div>
        </div>

        {/* Center: Asset #2 — Tactile Sky / Starry Search Bar trigger */}
        <button
          type="button"
          data-tour="search"
          onClick={() => setPaletteOpen(true)}
          aria-label="Search tasks (Ctrl+K)"
          className="paper-well hidden md:flex items-center justify-between gap-2 h-[40px] flex-1 min-w-[140px] max-w-[300px] pl-3.5 pr-1 rounded-full press-feedback"
        >
          <WellCloudsBackdrop isDark={isDark} variant="wide" />
          <span
            className="relative z-10 inline-flex items-center gap-2 text-[13.5px] font-medium truncate"
            style={{ color: 'var(--ink-on-well)' }}
          >
            <Search className="w-4 h-4 shrink-0 opacity-85" aria-hidden="true" />
            {searchQuery ? `“${searchQuery}”` : 'Search…'}
          </span>
          <span
            className="paper-knob relative z-10 w-[32px] h-[32px] rounded-full flex items-center justify-center shrink-0"
            style={{ color: isDark ? '#2B3A48' : '#4C6675' }}
            aria-hidden="true"
          >
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
          </span>
        </button>

        {/* Right: Calm Summary Button + Asset #1 Day/Night Toggle */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search tasks"
            className="md:hidden paper-card w-9 h-9 rounded-full flex items-center justify-center press-feedback"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <div data-tour="release" className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              ref={exportBtnRef}
              type="button"
              onClick={() => setReceiptOpen(true)}
              className="px-3.5 py-2 rounded-full text-[12.5px] font-medium inline-flex items-center gap-1.5 press-feedback"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--line-hairline)',
              }}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Release summary</span>
            </button>

            <NotificationCenter
              items={notifications}
              isDark={isDark}
              soundProfile={prefs.soundProfile}
              onMarkAllRead={() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))}
              onClearAll={() => setNotifications([])}
              onOpenIssue={(key) => {
                setFilter('all');
                setSelectedKey(key);
              }}
              onTestSound={() =>
                playLatchSound('notify', {
                  profile: prefs.soundProfile === 'muted' ? 'calm' : prefs.soundProfile,
                  volume: prefs.soundVolume,
                })
              }
            />

            <button
              ref={settingsBtnRef}
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings and About Us"
              title="Settings & About Us"
              className="w-9 h-9 rounded-full flex items-center justify-center press-feedback"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--ink-secondary)',
                border: '1px solid var(--line-hairline)',
              }}
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </button>

            <DayNightToggle isDark={isDark} onToggle={handleToggleTheme} />
          </div>
        </div>
      </header>

      {/* Main Cozy Split Workspace */}
      {loading ? (
        <div
          role="status"
          aria-live="polite"
          className="flex-1 flex items-center justify-center text-[14px]"
          style={{ color: 'var(--ink-muted)' }}
        >
          Preparing your calm workspace…
        </div>
      ) : mode === 'cockpit' && issues.length === 0 ? (
        /* Single calm centered empty state when Jira project has 0 tasks (no duplicate dioramas!) */
        <main
          className="flex-1 min-h-0 flex items-center justify-center p-8"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="paper-card rounded-[24px] px-10 py-10 max-w-[420px] flex flex-col items-center text-center gap-4">
            <AllCaughtUpDiorama isDark={isDark} size={136} />
            <h2 className="text-[20px] font-medium tracking-[-0.015em]" style={{ color: 'var(--ink-primary)' }}>
              All caught up!
            </h2>
            <p className="text-[14px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
              No Jira work items in this project yet. Create a task in Jira (or ask Rovo to edit one) and it will appear here for calm review.
            </p>
          </div>
        </main>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {mode === 'cockpit' && (
            <QueuePane
              issues={visibleIssues}
              allIssuesCount={issues.length}
              selectedKey={activeIssue?.key}
              onSelect={setSelectedKey}
              filter={filter}
              onFilterChange={setFilter}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              isDark={isDark}
            />
          )}

          <IssueDetail
            issue={activeIssue}
            flashMap={flashMap}
            focusedChangeId={focusedChange?.id}
            onChangeAction={handleChangeAction}
            onLatchAll={handleLatchAll}
            onStatusChange={handleStatusChange}
            onAddComment={handleAddComment}
            statusTrigger={statusTrigger}
            commentTrigger={commentTrigger}
            compactMode={mode === 'panel'}
            isDark={isDark}
            autoExpandEvidence={prefs.autoExpandEvidence}
          />
        </div>
      )}

      {/* Peaceful floating ? shortcut popover (with Replay welcome tour) */}
      <ShortcutBar isDemo={env.isDemo} onReplayTour={() => setTourOpen(true)} />

      {/* One-time Welcome & Circular Waterwave Guided Tour */}
      <OnboardingTour
        open={tourOpen}
        isDark={isDark}
        initialName={userProfile?.name || ''}
        onToggleTheme={handleToggleTheme}
        onApplyDefaultFilter={(nextFilter) => setFilter(nextFilter)}
        onComplete={(profile) => {
          setUserProfile(profile);
          setEnv((prev) => ({
            ...prev,
            user: { ...prev.user, name: profile.name || prev.user.name },
          }));
          try {
            localStorage.setItem('latchit-onboarded', '1');
            localStorage.setItem('latchit-user-profile', JSON.stringify(profile));
          } catch {
            // Ignore storage errors
          }
          setTourOpen(false);
          showToast(`Welcome, ${profile.name}`, 'sage');
        }}
      />

      {/* Calm toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="paper-card anim-toast fixed bottom-4 right-16 z-40 px-4 py-2 rounded-full text-[12.5px] font-medium whitespace-nowrap"
          style={{
            boxShadow: 'var(--shadow-modal)',
            color: toast.tone === 'sage' ? 'var(--accent-sage)' : 'var(--ink-primary)',
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Modals & Drawers */}
      <CommandPalette
        open={paletteOpen}
        initialQuery={searchQuery}
        issues={issues}
        onClose={() => setPaletteOpen(false)}
        onApplySearch={(q) => {
          setSearchQuery(q);
          if (q) setFilter('all');
        }}
        onJumpToIssue={(key) => {
          setFilter('all');
          setSelectedKey(key);
        }}
        isDark={isDark}
      />

      <ReleaseBanner
        open={receiptOpen}
        issues={issues}
        sprintName={env.sprintName}
        onClose={() => setReceiptOpen(false)}
        returnFocusRef={exportBtnRef}
        isDemo={env.isDemo}
      />

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        returnFocusRef={settingsBtnRef}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        userName={userProfile?.name || env.user.name}
        userRole={userProfile?.role || 'developer'}
        defaultFilter={prefs.defaultFilter}
        autoExpandEvidence={prefs.autoExpandEvidence}
        reducedMotion={prefs.reducedMotion}
        soundProfile={prefs.soundProfile}
        soundVolume={prefs.soundVolume}
        isDemo={env.isDemo}
        onUpdateProfile={(next) => {
          const updated = { ...(userProfile || {}), ...next };
          setUserProfile(updated);
          setEnv((prev) => ({
            ...prev,
            user: { ...prev.user, name: updated.name || prev.user.name },
          }));
          try {
            localStorage.setItem('latchit-user-profile', JSON.stringify(updated));
          } catch {
            // Ignore storage errors
          }
          showToast('Profile saved', 'sage');
        }}
        onUpdatePrefs={(patch) => {
          setPrefs((prev) => ({ ...prev, ...patch }));
          if (patch.defaultFilter) setFilter(patch.defaultFilter);
          showToast('Preference saved', 'sage');
        }}
        onReplayTour={() => setTourOpen(true)}
        onResetDemo={() => {
          const fresh = resetDemoData();
          setIssues(fresh);
          setSelectedKey(fresh[0]?.key || null);
          setFilter('needs_latch');
          setSearchQuery('');
          showToast('Sample data reset', 'sage');
        }}
      />
    </div>
  );
}
