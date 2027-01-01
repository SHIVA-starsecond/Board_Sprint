import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, FlaskConical, GraduationCap, ShieldCheck, Sparkles } from 'lucide-react';
import type { ClassLevel } from '../types';

interface ClassSelectorProps {
  onSelect: (classLevel: ClassLevel) => void;
}

export function ClassSelector({ onSelect }: ClassSelectorProps) {
  return (
    <div
      className="min-h-dvh flex items-center justify-center p-5 md:p-8"
      style={{ background: 'var(--bg)', backgroundImage: 'var(--bg-glow)' }}
    >
      <div className="w-full max-w-2xl space-y-6">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-3"
        >
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center shadow-lg"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--sky))' }}
          >
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
              Welcome to BoardSprint CBSE
            </h1>
            <p className="text-sm md:text-base max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
              Pick your class to start bite-sized, stress-free CBSE Board PYQ revision. You can switch anytime!
            </p>
          </div>
        </motion.div>

        {/* Two Large Class Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect('10')}
            className="surface-card surface-card-interactive p-6 text-left flex flex-col justify-between gap-5 border-2"
            style={{ borderColor: 'color-mix(in srgb, var(--mint) 40%, var(--border))' }}
          >
            <div className="flex items-start justify-between gap-3">
              <span
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: 'rgba(34,197,94,0.14)', color: 'var(--mint)' }}
              >
                <BookOpen className="w-6 h-6" />
              </span>
              <span
                className="px-2.5 py-1 rounded-full text-[11px] font-bold"
                style={{ background: 'rgba(34,197,94,0.14)', color: 'var(--mint)' }}
              >
                46 Chapters
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="font-display text-2xl font-bold">Class 10 (CBSE)</div>
              <p className="text-xs md:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Maths (Standard & Basic), Science & SST — high-yield Direct, Assertion–Reason & Case-based Board PYQs.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t text-xs font-bold" style={{ borderColor: 'var(--border)', color: 'var(--mint)' }}>
              <span>Start Class 10 Sprint</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </motion.button>

          <motion.button
            type="button"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect('12')}
            className="surface-card surface-card-interactive p-6 text-left flex flex-col justify-between gap-5 border-2"
            style={{ borderColor: 'color-mix(in srgb, var(--primary) 40%, var(--border))' }}
          >
            <div className="flex items-start justify-between gap-3">
              <span
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
              >
                <FlaskConical className="w-6 h-6" />
              </span>
              <span
                className="px-2.5 py-1 rounded-full text-[11px] font-bold"
                style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
              >
                50 Chapters · 80+/ch
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="font-display text-2xl font-bold">Class 12 (CBSE)</div>
              <p className="text-xs md:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Physics, Chemistry, Maths & Biology — 4,000+ Section-A MCQs, Assertion–Reason & Case-based Board PYQs.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t text-xs font-bold" style={{ borderColor: 'var(--border)', color: 'var(--primary)' }}>
              <span>Start Class 12 Sprint</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </motion.button>
        </div>

        {/* Reassurance Footer */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--mint)' }} />
            Latest rationalized NCERT syllabus
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--amber)' }} />
            No negative marking by default
          </span>
        </div>
      </div>
    </div>
  );
}
