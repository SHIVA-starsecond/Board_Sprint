import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Play, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { api } from '../lib/api';
import { CLASS_SUBJECTS, getChaptersFor } from '../lib/cbseConstants';
import { sfx } from '../lib/sound';
import type { BootstrapData, ClassLevel, GameMode, Question, QuestionTypeFilter, Subject, WeeklyTopic } from '../types';

interface TopicsViewProps {
  data: BootstrapData;
  activeClass: ClassLevel;
  onWeeklyTopicsChanged: () => Promise<void>;
  onStartCustomSession: (mode: GameMode, questions: Question[]) => void;
  onQuestionsPerRoundChange: (count: number) => void;
  onToast: (text: string, tone?: 'good' | 'warm' | 'info') => void;
}

export function TopicsView({
  data,
  activeClass,
  onWeeklyTopicsChanged,
  onStartCustomSession,
  onQuestionsPerRoundChange,
  onToast,
}: TopicsViewProps) {
  const ALL_SUBJECTS: Subject[] = CLASS_SUBJECTS[activeClass];
  const [subject, setSubject] = useState<Subject>(ALL_SUBJECTS[0]);
  const [input, setInput] = useState('');
  const [draftTopics, setDraftTopics] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [questionType, setQuestionType] = useState<QuestionTypeFilter>('all');
  const roundCount = data.user.questions_per_round || 10;

  useEffect(() => {
    if (!ALL_SUBJECTS.includes(subject)) {
      setSubject(ALL_SUBJECTS[0]);
      setDraftTopics([]);
    }
  }, [activeClass, ALL_SUBJECTS, subject]);

  const currentPresets = getChaptersFor(activeClass, subject);

  const addTopic = (topic: string) => {
    const clean = topic.trim();
    if (!clean || draftTopics.includes(clean)) return;
    setDraftTopics((prev) => [...prev, clean]);
    setInput('');
    sfx.tap();
  };

  const removeDraft = (topic: string) => {
    setDraftTopics((prev) => prev.filter((t) => t !== topic));
  };

  const handleSave = async () => {
    const finalTopics = input.trim()
      ? [...new Set([...draftTopics, ...input.split(',').map((s) => s.trim()).filter(Boolean)])]
      : draftTopics;
    if (finalTopics.length === 0) {
      onToast('Pick or type at least one topic first!', 'warm');
      return;
    }
    setSaving(true);
    try {
      await api.saveWeeklyTopics({
        week_label: data.meta.currentWeek,
        subject,
        topics: finalTopics,
      });
      setDraftTopics([]);
      setInput('');
      sfx.coin();
      await onWeeklyTopicsChanged();
      onToast(`Saved ${subject} topics for this week!`, 'good');
    } catch (err) {
      onToast((err as Error).message, 'warm');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerate = async (subj: Subject, topics: string[]) => {
    setGenerating(true);
    try {
      const res = await api.generateQuestions({
        subject: subj,
        topics: topics.length ? topics : currentPresets.slice(0, 3),
        count: roundCount,
        exam_tag: `CBSE Class ${activeClass}`,
        mathsTrack: activeClass === '10' ? data.user.maths_track : 'all',
        questionType,
      });
      if (res.source === 'seed_fallback' && res.message) {
        onToast(res.message, 'info');
      } else {
        onToast(`Picked ${res.questions.length} CBSE Class ${activeClass} PYQs!`, 'good');
      }
      onStartCustomSession('chill', res.questions);
    } catch (err) {
      onToast((err as Error).message, 'warm');
    } finally {
      setGenerating(false);
    }
  };

  const handleReplaySet = async (wt: WeeklyTopic) => {
    try {
      const res = await api.fetchQuestions({
        mode: 'chill',
        subjects: [wt.subject],
        topics: wt.topics,
        limit: roundCount,
      });
      sfx.tap();
      onStartCustomSession('chill', res.questions);
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteWeeklyTopic(id);
      await onWeeklyTopicsChanged();
      onToast('Removed topic log', 'info');
    } catch (err) {
      onToast((err as Error).message, 'warm');
    }
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="px-0.5">
        <h1 className="font-display text-2xl font-bold">Weekly Chapters</h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Pick Class {activeClass} NCERT chapters studied this week — strictly rationalized CBSE syllabus (zero deleted topics!).
        </p>
      </div>

      {/* 2-column desktop split: Entry Form | Saved Weekly Sets */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-4 lg:gap-6 items-start">
      {/* Entry Card */}
      <div className="surface-card p-4 md:p-5 space-y-3.5 lg:sticky lg:top-20">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {ALL_SUBJECTS.map((s) => {
            const active = subject === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSubject(s);
                  setDraftTopics([]);
                  sfx.tap();
                }}
                className="px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition active:scale-95"
                style={{
                  background: active ? 'var(--primary)' : 'var(--surface-2)',
                  borderColor: active ? 'var(--primary)' : 'var(--border)',
                  color: active ? '#fff' : 'var(--text)',
                }}
              >
                {s}
              </button>
            );
          })}
        </div>

        {/* Input */}
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTopic(input);
              }
            }}
            placeholder={`Add ${subject} topic (e.g. ${currentPresets[0] || 'Chapter 1'})`}
            className="flex-1 rounded-xl px-3.5 py-2.5 text-sm outline-none border surface-soft"
            style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
          />
          <button
            type="button"
            onClick={() => addTopic(input)}
            className="px-3.5 rounded-xl surface-soft border flex items-center justify-center active:scale-95 transition"
            style={{ borderColor: 'var(--border)', color: 'var(--primary)' }}
            aria-label="Add topic tag"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Quick suggestions */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Quick tap to tag
          </div>
          <div className="flex flex-wrap gap-1.5">
            {currentPresets.map((preset) => {
              const added = draftTopics.includes(preset);
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => (added ? removeDraft(preset) : addTopic(preset))}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold border transition"
                  style={{
                    background: added ? 'var(--primary-soft)' : 'transparent',
                    borderColor: added ? 'var(--primary)' : 'var(--border)',
                    color: added ? 'var(--primary)' : 'var(--text-muted)',
                  }}
                >
                  {added ? '✓ ' : '+ '}
                  {preset}
                </button>
              );
            })}
          </div>
        </div>

        {/* Draft chips */}
        {draftTopics.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {draftTopics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => removeDraft(t)}
                className="px-3 py-1 rounded-full text-xs font-bold text-white flex items-center gap-1"
                style={{ background: 'var(--primary)' }}
              >
                {t} ×
              </button>
            ))}
          </div>
        )}

        {/* Question count picker */}
        <div className="flex items-center justify-between gap-2 rounded-xl surface-soft px-3 py-2">
          <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
            Questions in quiz
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onQuestionsPerRoundChange(Math.max(5, roundCount - 5))}
              disabled={roundCount <= 5}
              aria-label="Decrease quiz questions"
              className="w-7 h-7 rounded-lg surface-card flex items-center justify-center active:scale-90 transition disabled:opacity-35"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-display font-bold text-sm w-8 text-center" style={{ color: 'var(--primary)' }}>
              {roundCount}
            </span>
            <button
              type="button"
              onClick={() => onQuestionsPerRoundChange(Math.min(50, roundCount + 5))}
              disabled={roundCount >= 50}
              aria-label="Increase quiz questions"
              className="w-7 h-7 rounded-lg surface-card flex items-center justify-center active:scale-90 transition disabled:opacity-35"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Question Format toggle */}
        <div className="flex items-center justify-between gap-2 rounded-xl surface-soft px-3 py-2">
          <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
            Question style
          </span>
          <div className="flex gap-1">
            {([
              { id: 'all', label: 'All' },
              { id: 'mcq', label: 'MCQ' },
              { id: 'ar', label: 'A–R' },
              { id: 'case', label: 'Case' },
            ] as { id: QuestionTypeFilter; label: string }[]).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setQuestionType(opt.id)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold transition"
                style={{
                  background: questionType === opt.id ? 'var(--primary)' : 'var(--surface-card)',
                  color: questionType === opt.id ? '#fff' : 'var(--text-muted)',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="py-3 rounded-2xl btn-arcade text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Weekly Set'}
          </button>
          <button
            type="button"
            disabled={generating}
            onClick={() => handleGenerate(subject, draftTopics)}
            className="py-3 rounded-2xl surface-soft border text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
            style={{ borderColor: 'var(--border)', color: 'var(--sky)' }}
          >
            <Wand2 className="w-4 h-4" />
            {generating ? 'Building...' : `Practice PYQs (${roundCount} Qs)`}
          </button>
        </div>

        <div className="text-[10px] leading-relaxed px-1" style={{ color: 'var(--text-muted)' }}>
          Strictly aligned with the rationalized CBSE Class {activeClass} syllabus. Includes Direct MCQs, Assertion–Reason & Case-based Board questions.
        </div>
      </div>

      {/* Saved Weekly Sets */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-display font-bold text-sm">Saved Weekly Sets</h2>
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {data.weeklyTopics.length} logs
          </span>
        </div>

        {data.weeklyTopics.length === 0 ? (
          <div className="surface-card p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            No weekly logs yet. Tag what you revised above!
          </div>
        ) : (
        <div className="space-y-2.5">
          {data.weeklyTopics.map((wt) => (
              <motion.div
                key={wt.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="surface-card p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                      style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                    >
                      {wt.subject}
                    </span>
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      {wt.week_label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(wt.id)}
                    aria-label="Delete topic set"
                    className="p-1.5 rounded-lg opacity-60 hover:opacity-100"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {wt.topics.map((t) => (
                    <span
                      key={t}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-full surface-soft"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleReplaySet(wt)}
                  className="w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition border"
                  style={{
                    background: 'var(--primary-soft)',
                    borderColor: 'var(--primary)',
                    color: 'var(--primary)',
                  }}
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> Replay This Set ({roundCount} Qs)
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
