import type { ClassLevel } from '../types';

interface ClassSwitcherPillProps {
  activeClass: ClassLevel;
  onChange: (next: ClassLevel) => void;
  compact?: boolean;
}

export function ClassSwitcherPill({ activeClass, onChange, compact = false }: ClassSwitcherPillProps) {
  return (
    <div
      className="inline-flex items-center p-0.5 rounded-full border"
      style={{ background: 'var(--surface-2)', borderColor: 'var(--border)' }}
      role="group"
      aria-label="Switch CBSE Class"
    >
      {(['10', '12'] as ClassLevel[]).map((cls) => {
        const active = activeClass === cls;
        return (
          <button
            key={cls}
            type="button"
            onClick={() => {
              if (!active) onChange(cls);
            }}
            className={`${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'} rounded-full font-display font-bold transition active:scale-95`}
            style={{
              background: active ? 'var(--primary)' : 'transparent',
              color: active ? '#ffffff' : 'var(--text-muted)',
            }}
          >
            {compact ? `${cls}th` : `Class ${cls}`}
          </button>
        );
      })}
    </div>
  );
}
