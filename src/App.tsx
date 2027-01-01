import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';
import { api } from './lib/api';
import { getSupabase, IS_SUPABASE_CONFIGURED } from './lib/supabase';
import { setSoundEnabled, sfx } from './lib/sound';
import { AuthScreen, type AuthMode } from './components/AuthScreen';
import { ClassSelector } from './components/ClassSelector';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { TopBar } from './components/TopBar';
import { BottomNav, DesktopSidebar, type TabId } from './components/BottomNav';
import { Toast, type ToastMessage } from './components/Toast';
import { GameModal } from './components/GameModal';
import { HomeView } from './views/HomeView';
import { PlannerView } from './views/PlannerView';
import { TopicsView } from './views/TopicsView';
import { RadarView } from './views/RadarView';
import { RewardsView } from './views/RewardsView';
import { ShopView } from './views/ShopView';
import type {
  BootstrapData,
  ClassLevel,
  GameMode,
  Language,
  MathsTrack,
  PowerupType,
  Question,
  QuestionTypeFilter,
  SessionCompleteResult,
  Subject,
} from './types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const VALID_TABS: TabId[] = ['home', 'planner', 'topics', 'radar', 'rewards', 'shop'];

function readTabFromHash(): TabId {
  const hash = window.location.hash.replace(/^#/, '').split('/')[0] as TabId;
  return VALID_TABS.includes(hash) ? hash : 'home';
}

function readAuthModeFromPath(): AuthMode {
  return window.location.pathname === '/register' ? 'register' : 'login';
}

function replacePath(path: string, hash = '') {
  const target = `${path}${hash}`;
  if (window.location.pathname + window.location.hash !== target) {
    window.history.replaceState(window.history.state, '', target);
  }
}

export default function App() {
  const [showPrivacy, setShowPrivacy] = useState(() => window.location.pathname === '/privacy');
  const [authChecking, setAuthChecking] = useState(true);
  const [authUser, setAuthUser] = useState<{ id: string; email: string } | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>(() => readAuthModeFromPath());

  const [data, setData] = useState<BootstrapData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>(() => readTabFromHash());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const [activeGame, setActiveGame] = useState<{
    id: number;
    mode: GameMode;
    questions: Question[];
    subjects: Subject[];
    opts?: { mathsTrack?: MathsTrack; questionType?: QuestionTypeFilter };
  } | null>(null);

  const activeGameRef = useRef(activeGame);
  activeGameRef.current = activeGame;

  const showToast = useCallback((text: string, tone: 'good' | 'warm' | 'info' = 'info') => {
    const id = Date.now() + Math.random();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2800);
  }, []);

  const loadUserBootstrap = useCallback(async () => {
    const boot = await api.bootstrap();
    setData(boot);
    setError(null);
    setSoundEnabled(boot.user.sound_enabled);
    document.documentElement.setAttribute('data-theme', boot.user.active_theme);
    document.documentElement.setAttribute('data-mode', boot.user.color_mode);
    if (!boot.activeClass) {
      replacePath('/select-class');
    } else if (
      window.location.pathname === '/login' ||
      window.location.pathname === '/register' ||
      window.location.pathname === '/select-class'
    ) {
      replacePath('/', `#${readTabFromHash()}`);
    }
    return boot;
  }, []);

  // Strict startup auth check (shows splash screen so /login never flashes for logged-in users!)
  useEffect(() => {
    let mounted = true;
    document.documentElement.setAttribute('data-theme', 'midnight-neon');
    document.documentElement.setAttribute('data-mode', 'dark');

    if (!IS_SUPABASE_CONFIGURED) {
      setAuthUser(null);
      setData(null);
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register' && window.location.pathname !== '/privacy') {
        replacePath('/login');
      }
      setAuthChecking(false);
      return;
    }

    const sb = getSupabase();
    (async () => {
      try {
        const { data: sessionData } = await sb.auth.getSession();
        const user = sessionData.session?.user;
        if (!mounted) return;
        if (!user) {
          setAuthUser(null);
          setData(null);
          if (window.location.pathname !== '/login' && window.location.pathname !== '/register' && window.location.pathname !== '/privacy') {
            replacePath('/login');
          }
        } else {
          setAuthUser({ id: user.id, email: user.email || '' });
          await loadUserBootstrap();
        }
      } catch (err) {
        if (mounted) setError((err as Error).message);
      } finally {
        if (mounted) setAuthChecking(false);
      }
    })();

    const { data: listener } = sb.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        setAuthUser(null);
        setData(null);
        setActiveGame(null);
        setAuthMode('login');
        if (window.location.pathname !== '/privacy') {
          replacePath('/login');
        }
      } else if (event === 'SIGNED_IN') {
        setAuthUser({ id: session.user.id, email: session.user.email || '' });
        try {
          await loadUserBootstrap();
        } catch (err) {
          setError((err as Error).message);
        }
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserBootstrap]);

  const refresh = useCallback(async () => {
    try {
      await loadUserBootstrap();
    } catch (err) {
      setError((err as Error).message);
    }
  }, [loadUserBootstrap]);

  const handleAuthModeChange = (next: AuthMode) => {
    setAuthMode(next);
    if (next === 'register') replacePath('/register');
    else if (next === 'login') replacePath('/login');
  };

  const handleAuthenticated = async (isNewSignup: boolean) => {
    setAuthChecking(true);
    try {
      const sb = getSupabase();
      const { data: sessionData } = await sb.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) throw new Error('Session not found — please log in again.');
      setAuthUser({ id: user.id, email: user.email || '' });
      const boot = await loadUserBootstrap();
      if (isNewSignup || !boot.activeClass) {
        replacePath('/select-class');
        showToast('Welcome! Pick your CBSE class to get started.', 'good');
      } else {
        replacePath('/', '#home');
        setTab('home');
        showToast(`Welcome back, ${boot.user.name}!`, 'good');
      }
    } finally {
      setAuthChecking(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (IS_SUPABASE_CONFIGURED) {
        await getSupabase().auth.signOut();
      }
    } finally {
      setAuthUser(null);
      setData(null);
      setActiveGame(null);
      setTab('home');
      setAuthMode('login');
      replacePath('/login');
      showToast('Logged out safely. See you soon!', 'info');
    }
  };

  const handleSwitchClass = async (nextClass: ClassLevel) => {
    try {
      sfx.powerup();
      const updated = await api.setActiveClass(nextClass);
      setData(updated);
      setActiveGame(null);
      setTab('home');
      replacePath('/', '#home');
      showToast(`Switched to CBSE Class ${nextClass}! Progress stays isolated.`, 'good');
    } catch (err) {
      showToast((err as Error).message, 'warm');
    }
  };

  // Sync in-app tabs and GameModal with browser Back button
  useEffect(() => {
    const onPopState = () => {
      if (!authUser) {
        setAuthMode(readAuthModeFromPath());
        return;
      }
      if (activeGameRef.current) {
        setActiveGame(null);
        refresh();
      }
      setTab(readTabFromHash());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [authUser, refresh]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const navigateToTab = useCallback(
    (nextTab: TabId) => {
      setTab(nextTab);
      window.history.pushState({ tab: nextTab, game: false }, '', `/#${nextTab}`);
    },
    []
  );

  const openGame = (
    nextGame: {
      id: number;
      mode: GameMode;
      questions: Question[];
      subjects: Subject[];
      opts?: { mathsTrack?: MathsTrack; questionType?: QuestionTypeFilter };
    },
    replace = false
  ) => {
    setActiveGame(nextGame);
    if (replace) window.history.replaceState({ tab, game: true }, '', `/#game/${nextGame.mode}`);
    else window.history.pushState({ tab, game: true }, '', `/#game/${nextGame.mode}`);
  };

  const closeGame = () => {
    setActiveGame(null);
    window.history.replaceState({ tab, game: false }, '', `/#${tab}`);
    refresh();
  };

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('BoardSprint CBSE added to your home screen! 🎉', 'good');
      setDeferredPrompt(null);
    }
  };

  const handleToggleSound = async () => {
    if (!data) return;
    const next = !data.user.sound_enabled;
    setSoundEnabled(next);
    if (next) sfx.tap();
    setData({ ...data, user: { ...data.user, sound_enabled: next } });
    await api.updateUser({ sound_enabled: next });
  };

  const handleToggleColorMode = async () => {
    if (!data) return;
    const next = data.user.color_mode === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-mode', next);
    sfx.tap();
    setData({ ...data, user: { ...data.user, color_mode: next } });
    await api.updateUser({ color_mode: next });
  };

  const handleToggleNegativeMarking = async () => {
    if (!data) return;
    const next = !data.user.negative_marking;
    sfx.tap();
    setData({ ...data, user: { ...data.user, negative_marking: next } });
    await api.updateUser({ negative_marking: next });
    showToast(next ? 'Challenge Mode ON (+1 / -0.25) 🎯' : 'Board Mode ON — +1 mark, zero negative! ✨', 'info');
  };

  const handleToggleLanguage = async (lang: Language) => {
    if (!data) return;
    setData({ ...data, user: { ...data.user, language: lang } });
  };

  const handleQuestionsPerRoundChange = async (nextCount: number) => {
    if (!data) return;
    const clamped = Math.max(5, Math.min(50, Math.round(nextCount)));
    sfx.tap();
    setData({ ...data, user: { ...data.user, questions_per_round: clamped } });
    await api.updateUser({ questions_per_round: clamped });
  };

  const handleMathsTrackChange = async (track: MathsTrack) => {
    if (!data) return;
    sfx.tap();
    setData({ ...data, user: { ...data.user, maths_track: track } });
    await api.updateUser({ maths_track: track });
  };

  const startGame = async (
    mode: GameMode,
    subjects: Subject[],
    opts?: { mathsTrack?: MathsTrack; questionType?: QuestionTypeFilter },
    replaceHistory = false
  ) => {
    try {
      const roundCount = data?.user.questions_per_round || 10;
      const limit = mode === 'boss' ? 5 : mode === 'rapid' ? Math.max(roundCount, 15) : roundCount;
      const res = await api.fetchQuestions({
        mode,
        subjects,
        limit,
        mathsTrack: opts?.mathsTrack || data?.user.maths_track || 'all',
        questionType: opts?.questionType || 'all',
      });
      if (mode === 'revenge' && res.questions.length === 0) {
        showToast('Your Revenge List is empty! Play a round first 💪', 'info');
        return;
      }
      if (res.questions.length === 0) {
        showToast('No questions match this filter yet — try switching to All MCQs!', 'warm');
        return;
      }
      sfx.tap();
      openGame({ id: Date.now(), mode, questions: res.questions, subjects, opts }, replaceHistory);
    } catch (err) {
      showToast((err as Error).message, 'warm');
    }
  };

  const handleStartCustomSession = (mode: GameMode, questions: Question[]) => {
    openGame({ id: Date.now(), mode, questions, subjects: [] });
  };

  const handleSessionComplete = (result: SessionCompleteResult) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            user: result.user,
            rank: result.rank,
            radar: result.radar,
            mistakes: result.mistakes,
            dailyActivity: result.dailyActivity ?? prev.dailyActivity,
            sessions: [result.session, ...prev.sessions].slice(0, 15),
          }
        : prev
    );
  };

  const handlePowerupsChange = (next: Record<PowerupType, number>) => {
    setData((prev) => (prev ? { ...prev, user: { ...prev.user, powerups: next } } : prev));
  };

  // Public Privacy Policy route (required for Google OAuth publishing — no login needed)
  if (showPrivacy) {
    return (
      <PrivacyPolicy
        onBack={() => {
          setShowPrivacy(false);
          replacePath(authUser ? '/' : '/login');
        }}
      />
    );
  }

  // Smooth Splash Screen while checking auth session (no flash of /login!)
  if (authChecking) {
    return (
      <div
        className="min-h-dvh flex flex-col items-center justify-center gap-3"
        style={{ background: 'var(--bg)', backgroundImage: 'var(--bg-glow)' }}
      >
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 1.2 }}
          className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
          style={{ background: 'linear-gradient(135deg, var(--primary), var(--sky))' }}
        >
          <GraduationCap className="w-8 h-8 text-white" />
        </motion.div>
        <div className="font-display font-bold text-lg">BoardSprint CBSE</div>
        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Checking your account...
        </div>
      </div>
    );
  }

  // PAGE 1 — Strict Auth Gate (/login & /register)
  if (!authUser) {
    return (
      <>
        <AuthScreen
          mode={authMode}
          onModeChange={handleAuthModeChange}
          onAuthenticated={handleAuthenticated}
        />
        <Toast toast={toast} />
      </>
    );
  }

  // Error fallback while loading profile
  if (error && !data) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6 text-center">
        <div className="surface-card p-6 max-w-sm space-y-3">
          <div className="text-4xl">🎓</div>
          <h1 className="font-display text-xl font-bold">Could not load profile</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {error}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={refresh} className="flex-1 py-2.5 rounded-xl btn-arcade text-xs font-bold">
              Retry
            </button>
            <button type="button" onClick={handleLogout} className="flex-1 py-2.5 rounded-xl surface-soft border text-xs font-bold" style={{ borderColor: 'var(--border)' }}>
              Log Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 1.2 }}
          className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
          style={{ background: 'linear-gradient(135deg, var(--primary), var(--sky))' }}
        >
          <GraduationCap className="w-8 h-8 text-white" />
        </motion.div>
        <div className="font-display font-bold text-lg">Loading your board arena...</div>
      </div>
    );
  }

  // PAGE 2 — Class Selection Onboarding (/select-class)
  if (!data.activeClass) {
    return (
      <>
        <ClassSelector onSelect={handleSwitchClass} />
        <Toast toast={toast} />
      </>
    );
  }

  // PAGE 3 — Main Authenticated App Dashboard
  const activeClass: ClassLevel = data.activeClass;
  const affordableRewards = data.rewards.filter((r) => data.user.coins >= r.coin_cost).length;
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const pendingGoalsCount = (data.goals || []).filter((g) => g.date === todayKey && !g.completed).length;

  return (
    <div className="min-h-dvh flex">
      <DesktopSidebar
        active={tab}
        activeClass={activeClass}
        onChange={(nextTab) => {
          sfx.tap();
          navigateToTab(nextTab);
        }}
        mistakeCount={data.mistakes.active.length}
        affordableRewards={affordableRewards}
        pendingGoalsCount={pendingGoalsCount}
        rank={data.rank}
        userName={data.user.name}
        cloudEmail={authUser.email}
        onOpenAuth={() => navigateToTab('shop')}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          user={data.user}
          activeClass={activeClass}
          onSwitchClass={handleSwitchClass}
          onToggleSound={handleToggleSound}
          onToggleColorMode={handleToggleColorMode}
          onOpenShop={() => {
            sfx.tap();
            navigateToTab('shop');
          }}
        />

        <main className="flex-1 w-full max-w-md md:max-w-5xl lg:max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-4 md:pt-6 pb-24 md:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeClass}-${tab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
            >
              {tab === 'home' && (
                <HomeView
                  data={data}
                  activeClass={activeClass}
                  canInstallPwa={Boolean(deferredPrompt)}
                  onInstallPwa={handleInstallPwa}
                  onStartGame={startGame}
                  onToggleNegativeMarking={handleToggleNegativeMarking}
                  onToggleLanguage={handleToggleLanguage}
                  onQuestionsPerRoundChange={handleQuestionsPerRoundChange}
                  onMathsTrackChange={handleMathsTrackChange}
                  onGoToTopics={() => navigateToTab('topics')}
                />
              )}
              {tab === 'planner' && (
                <PlannerView data={data} activeClass={activeClass} onRefresh={refresh} onToast={showToast} />
              )}
              {tab === 'topics' && (
                <TopicsView
                  data={data}
                  activeClass={activeClass}
                  onWeeklyTopicsChanged={refresh}
                  onStartCustomSession={handleStartCustomSession}
                  onQuestionsPerRoundChange={handleQuestionsPerRoundChange}
                  onToast={showToast}
                />
              )}
              {tab === 'radar' && (
                <RadarView data={data} onStartRevenge={() => startGame('revenge', [])} />
              )}
              {tab === 'rewards' && (
                <RewardsView data={data} onRefresh={refresh} onToast={showToast} />
              )}
              {tab === 'shop' && (
                <ShopView
                  data={data}
                  activeClass={activeClass}
                  onSwitchClass={handleSwitchClass}
                  cloudUser={{ id: authUser.id, name: data.user.name, email: authUser.email }}
                  syncing={false}
                  onOpenAuth={() => {}}
                  onSyncNow={refresh}
                  onSignOut={handleLogout}
                  onRefresh={refresh}
                  onToast={showToast}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNav
        active={tab}
        onChange={(nextTab) => {
          sfx.tap();
          navigateToTab(nextTab);
        }}
        mistakeCount={data.mistakes.active.length}
        affordableRewards={affordableRewards}
        pendingGoalsCount={pendingGoalsCount}
      />

      <Toast toast={toast} />

      <AnimatePresence>
        {activeGame && (
          <GameModal
            key={activeGame.id}
            mode={activeGame.mode}
            questions={activeGame.questions}
            initialLanguage="en"
            negativeMarking={data.user.negative_marking}
            powerups={data.user.powerups}
            onPowerupsChange={handlePowerupsChange}
            onLanguageChange={handleToggleLanguage}
            onToast={showToast}
            onSessionComplete={handleSessionComplete}
            onPlayAgain={() => {
              const { mode, subjects, opts } = activeGame;
              window.setTimeout(() => startGame(mode, subjects, opts, true), 40);
            }}
            onClose={closeGame}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
