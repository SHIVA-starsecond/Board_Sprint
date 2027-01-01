import { Coins, Flame, GraduationCap, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import type { ClassLevel, UserProfile } from '../types';
import { CLASS_META } from '../lib/cbseConstants';
import { ClassSwitcherPill } from './ClassSwitcherPill';

interface TopBarProps {
  user: UserProfile;
  activeClass: ClassLevel;
  onSwitchClass: (next: ClassLevel) => void;
  onToggleSound: () => void;
  onToggleColorMode: () => void;
  onOpenShop: () => void;
}

export function TopBar({
  user,
  activeClass,
  onSwitchClass,
  onToggleSound,
  onToggleColorMode,
  onOpenShop,
}: TopBarProps) {
  const meta = CLASS_META[activeClass];

  return (
    <header
      className="sticky top-0 z-30 safe-pt px-4 md:px-6 pb-2.5 md:py-3 backdrop-blur-xl border-b"
      style={{
        background: 'color-mix(in srgb, var(--bg) 82%, transparent)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="max-w-md md:max-w-none mx-auto flex items-center justify-between gap-2">
        {/* Mobile Brand + Compact Switcher */}
        <div className="flex items-center gap-2 min-w-0 md:hidden">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'var(--primary)' }}
          >
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          <ClassSwitcherPill activeClass={activeClass} onChange={onSwitchClass} compact />
        </div>

        {/* Desktop Breadcrumb + Switcher */}
        <div className="hidden md:flex items-center gap-2.5 min-w-0">
          <ClassSwitcherPill activeClass={activeClass} onChange={onSwitchClass} />
          <span
            className="px-2 py-0.5 rounded-md text-[11px] font-semibold border truncate"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            {meta.subjectLine}
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 md:gap-2 tabular-nums">
          <div
            className="flex items-center gap-1 px-2 py-1 md:py-1.5 rounded-lg text-xs font-semibold border"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }}
            title="Daily study streak"
          >
            <Flame className="w-3.5 h-3.5" style={{ color: 'var(--amber)' }} />
            <span>{user.daily_streak}</span>
            <span className="hidden md:inline font-normal" style={{ color: 'var(--text-muted)' }}>days</span>
          </div>

          <button
            type="button"
            onClick={onOpenShop}
            className="flex items-center gap-1 px-2 py-1 md:py-1.5 rounded-lg text-xs font-semibold border active:scale-95 transition"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }}
            title="Open Theme & Power-Up Shop"
          >
            <Coins className="w-3.5 h-3.5" style={{ color: 'var(--mint)' }} />
            <span>{user.coins}</span>
            <span className="hidden md:inline font-normal" style={{ color: 'var(--text-muted)' }}>coins</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={user.sound_enabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center border active:scale-95 transition"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            {user.sound_enabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleColorMode}
            aria-label={user.color_mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center border active:scale-95 transition"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            {user.color_mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
