import type {
  BootstrapData,
  ClassLevel,
  CustomReward,
  DailyActivityEntry,
  DailyGoal,
  GameMode,
  GoalSubject,
  MathsTrack,
  PowerupType,
  Question,
  QuestionTypeFilter,
  RadarData,
  RadarItem,
  RankInfo,
  SessionCompleteResult,
  SessionRecord,
  StudyRoadmap,
  Subject,
  UserProfile,
  WeeklyTopic,
} from '../types';
import { CLASS_SUBJECTS } from './cbseConstants';
import { getCachedQuestionById, loadClassQuestions } from './questionLoader';
import { rebalanceRoadmap } from './roadmapScheduler';
import { CLIENT_BADGES, CLIENT_POWERUP_CATALOG, CLIENT_RANKS, CLIENT_THEMES } from './seedData';
import { getSupabase } from './supabase';

interface ProfileRow {
  user_id: string;
  name: string;
  active_class: ClassLevel | null;
  target_exams: string[];
  daily_streak: number;
  last_played_date: string | null;
  total_xp: number;
  coins: number;
  current_rank: string;
  active_theme: string;
  color_mode: 'dark' | 'light';
  unlocked_themes: string[];
  unlocked_badges: string[];
  powerups: Record<PowerupType, number>;
  negative_marking: boolean;
  language: 'en' | 'hi';
  sound_enabled: boolean;
  questions_per_round: number;
  maths_track: MathsTrack;
  daily_activity: Record<string, DailyActivityEntry>;
  seen_ids_by_class: Record<ClassLevel, string[]>;
}

let manifestCounts: Record<ClassLevel, { total: number; subjects: Record<string, number> }> | null = null;

function getLocalDateKey(dateInput: Date | string = new Date()): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getIsoWeekLabel(date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((temp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function computeRank(xp: number): RankInfo {
  const PRESTIGE_STEP = 2000;
  let current = CLIENT_RANKS[0];
  let next: (typeof CLIENT_RANKS)[number] | null = CLIENT_RANKS[1] || null;
  for (let i = 0; i < CLIENT_RANKS.length; i++) {
    if (xp >= CLIENT_RANKS[i].minXp) {
      current = CLIENT_RANKS[i];
      next = CLIENT_RANKS[i + 1] || null;
    }
  }
  if (!next) {
    const extraXp = Math.max(0, xp - current.minXp);
    const prestigeLv = Math.floor(extraXp / PRESTIGE_STEP) + 1;
    const lvStart = current.minXp + (prestigeLv - 1) * PRESTIGE_STEP;
    const lvNext = lvStart + PRESTIGE_STEP;
    const progress = Math.min(100, Math.round(((xp - lvStart) / PRESTIGE_STEP) * 100));
    const displayName = prestigeLv > 1 ? `${current.name} Lv. ${prestigeLv}` : current.name;
    return { ...current, name: displayName, title: displayName, xp, nextRank: `${current.name} Lv. ${prestigeLv + 1}`, nextRankXp: lvNext, progress };
  }
  const progress = Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100));
  return { ...current, xp, nextRank: next.name, nextRankXp: next.minXp, progress };
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function filterPool(
  pool: Question[],
  classLevel: ClassLevel,
  mathsTrack: MathsTrack = 'all',
  questionType: QuestionTypeFilter = 'all'
): Question[] {
  return pool.filter((q) => {
    if (questionType !== 'all' && (q.question_type || 'mcq') !== questionType) return false;
    if (classLevel === '10' && q.subject === 'Maths' && mathsTrack !== 'all') {
      const lv = q.level || 'both';
      if (mathsTrack === 'standard') return lv === 'standard' || lv === 'both';
      if (mathsTrack === 'basic') return lv === 'basic' || lv === 'both';
    }
    return true;
  });
}

function pickNonRepeating(pool: Question[], count: number, seenIds: Set<string>): Question[] {
  if (pool.length === 0) return [];
  const unseen = shuffle(pool.filter((q) => !seenIds.has(q.id)));
  if (unseen.length >= count) {
    const chosen = unseen.slice(0, count);
    chosen.forEach((q) => seenIds.add(q.id));
    return chosen;
  }
  const chosen = [...unseen];
  const chosenIds = new Set(chosen.map((q) => q.id));
  pool.forEach((q) => seenIds.delete(q.id));
  for (const q of shuffle(pool.filter((q) => !chosenIds.has(q.id)))) {
    if (chosen.length >= count) break;
    chosen.push(q);
    seenIds.add(q.id);
  }
  chosen.forEach((q) => seenIds.add(q.id));
  return chosen;
}

async function ensureManifestCounts() {
  if (manifestCounts) return manifestCounts;
  try {
    const res = await fetch('/data/manifest.json');
    if (res.ok) {
      const json = await res.json();
      manifestCounts = json.counts;
      return manifestCounts!;
    }
  } catch {
    // fallback
  }
  return {
    '10': { total: 996, subjects: { Maths: 332, Science: 332, SST: 332 } },
    '12': { total: 4048, subjects: { Maths: 1052, Physics: 1132, Chemistry: 812, Biology: 1052 } },
  };
}

function rowToUser(row: ProfileRow): UserProfile {
  return {
    id: 1,
    name: row.name || 'Scholar',
    active_class: row.active_class,
    target_exams: Array.isArray(row.target_exams) ? row.target_exams : ['CBSE Board Exams'],
    daily_streak: row.daily_streak ?? 1,
    last_played_date: row.last_played_date,
    total_xp: row.total_xp ?? 0,
    coins: row.coins ?? 120,
    current_rank: row.current_rank || 'Starter',
    active_theme: row.active_theme || 'midnight-neon',
    color_mode: row.color_mode || 'dark',
    unlocked_themes: Array.isArray(row.unlocked_themes) ? row.unlocked_themes : ['pastel-calm', 'midnight-neon'],
    unlocked_badges: Array.isArray(row.unlocked_badges) ? row.unlocked_badges : [],
    powerups: row.powerups || { fifty_fifty: 3, hint_peek: 3, time_freeze: 2 },
    negative_marking: Boolean(row.negative_marking),
    language: 'en',
    sound_enabled: row.sound_enabled !== false,
    questions_per_round: row.questions_per_round || 10,
    maths_track: row.maths_track || 'all',
  };
}

function rowToMistake(r: Record<string, unknown>): Question {
  const opts = Array.isArray(r.options) ? (r.options as string[]) : [];
  return {
    id: String(r.question_id),
    class_level: r.class_level as ClassLevel,
    subject: r.subject as Subject,
    sub_subject: (r.sub_subject as string) || undefined,
    topic: String(r.topic),
    exam_tag: String(r.exam_tag),
    level: (r.level as Question['level']) || undefined,
    question_type: (r.question_type as Question['question_type']) || 'mcq',
    passage: (r.passage as string) || undefined,
    question_en: String(r.question_en),
    question_hi: String(r.question_en),
    options: { en: opts, hi: opts },
    correct_option: Number(r.correct_option) || 0,
    hint: String(r.hint || ''),
    explanation: String(r.explanation || ''),
    mastered_count: Number(r.mastered_count) || 0,
    bookmarked: Boolean(r.bookmarked),
    status: (r.status as 'active' | 'defeated') || 'active',
    wrong_choice: r.wrong_choice === null || r.wrong_choice === undefined ? null : Number(r.wrong_choice),
  };
}

function buildRadar(rows: Record<string, unknown>[], classLevel: ClassLevel): RadarData {
  const mastered: RadarItem[] = [];
  const warming: RadarItem[] = [];
  const needs_love: RadarItem[] = [];
  const items: RadarItem[] = rows
    .map((r) => ({
      class_level: r.class_level as ClassLevel,
      subject: String(r.subject),
      topic: String(r.topic),
      attempts: Number(r.attempts) || 0,
      correct: Number(r.correct) || 0,
      accuracy: Number(Number(r.accuracy || 0).toFixed(1)),
      avg_speed_sec: Number(Number(r.avg_speed_sec || 0).toFixed(1)),
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.avg_speed_sec - a.avg_speed_sec);

  const fastLimit = classLevel === '10' ? 15 : 18;
  const slowLimit = classLevel === '10' ? 20 : 25;
  for (const item of items) {
    if (item.accuracy > 80 && item.avg_speed_sec <= fastLimit) mastered.push({ ...item, bucket: 'mastered' });
    else if (item.accuracy < 50 || item.avg_speed_sec > slowLimit) needs_love.push({ ...item, bucket: 'needs_love' });
    else warming.push({ ...item, bucket: 'warming' });
  }
  return { mastered, warming, needs_love, all: items };
}

async function requireUser() {
  const sb = getSupabase();
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) throw new Error('Please log in to continue.');
  return { sb, user: data.user };
}

async function getOrCreateProfile(): Promise<{ sb: ReturnType<typeof getSupabase>; userId: string; row: ProfileRow }> {
  const { sb, user } = await requireUser();
  const { data, error } = await sb.from('profiles').select('*').eq('user_id', user.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (data) return { sb, userId: user.id, row: data as ProfileRow };

  // Fallback creation if DB trigger did not run yet
  const displayName =
    (user.user_metadata?.name as string) ||
    (user.user_metadata?.full_name as string) ||
    user.email?.split('@')[0] ||
    'Scholar';

  const { data: created, error: insertErr } = await sb
    .from('profiles')
    .insert({ user_id: user.id, name: displayName, active_class: null, total_xp: 0, coins: 120 })
    .select('*')
    .single();
  if (insertErr) throw new Error(insertErr.message);
  return { sb, userId: user.id, row: created as ProfileRow };
}

export const supabaseStore = {
  async bootstrap(): Promise<BootstrapData> {
    const { sb, userId, row } = await getOrCreateProfile();
    const activeClass: ClassLevel = row.active_class || '10';
    const counts = await ensureManifestCounts();
    const classCounts = counts[activeClass] || counts['10'];

    const [wtRes, sessRes, mistRes, statRes, rewRes, goalRes, rmRes] = await Promise.all([
      sb.from('weekly_topics').select('*').eq('user_id', userId).eq('class_level', activeClass).order('id', { ascending: false }),
      sb.from('sessions').select('*').eq('user_id', userId).eq('class_level', activeClass).order('date', { ascending: false }).limit(15),
      sb.from('mistakes').select('*').eq('user_id', userId).eq('class_level', activeClass),
      sb.from('topic_stats').select('*').eq('user_id', userId).eq('class_level', activeClass),
      sb.from('custom_rewards').select('*').eq('user_id', userId).order('coin_cost', { ascending: true }),
      sb.from('daily_goals').select('*').eq('user_id', userId).eq('class_level', activeClass).order('created_at', { ascending: true }),
      sb.from('study_roadmaps').select('*').eq('user_id', userId).eq('class_level', activeClass).order('updated_at', { ascending: false }),
    ]);

    const allMistakes = (mistRes.data || []).map(rowToMistake);
    const roadmaps: StudyRoadmap[] = (rmRes.data || []).map((r) => ({
      id: String(r.id),
      class_level: r.class_level as ClassLevel,
      subject: r.subject as GoalSubject,
      bookTitle: String(r.book_title),
      hoursPerDay: Number(r.hours_per_day),
      totalDays: Number(r.total_days),
      startDate: String(r.start_date),
      endDate: String(r.end_date),
      chapters: r.chapters || [],
      tasks: r.tasks || [],
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));

    return {
      user: rowToUser(row),
      activeClass: row.active_class,
      rank: computeRank(row.total_xp || 0),
      ranks: CLIENT_RANKS,
      themes: CLIENT_THEMES,
      powerupCatalog: CLIENT_POWERUP_CATALOG,
      badges: CLIENT_BADGES,
      weeklyTopics: (wtRes.data || []) as WeeklyTopic[],
      mistakes: {
        active: allMistakes.filter((m) => m.status === 'active'),
        defeated: allMistakes.filter((m) => m.status === 'defeated'),
      },
      radar: buildRadar((statRes.data || []) as Record<string, unknown>[], activeClass),
      sessions: (sessRes.data || []) as SessionRecord[],
      rewards: (rewRes.data || []) as CustomReward[],
      dailyActivity: row.daily_activity || {},
      goals: (goalRes.data || []) as DailyGoal[],
      roadmaps,
      meta: {
        totalQuestions: classCounts.total,
        subjectCounts: Object.entries(classCounts.subjects).map(([subject, count]) => ({ subject, count })),
        currentWeek: getIsoWeekLabel(),
        llmConfigured: false,
      },
    };
  },

  async setActiveClass(classLevel: ClassLevel) {
    const { sb, userId } = await getOrCreateProfile();
    const targets =
      classLevel === '10'
        ? ['CBSE Class 10 Board', 'Maths (041/241)', 'Science', 'SST']
        : ['CBSE Class 12 Board', 'Maths (041)', 'Physics (042)', 'Chemistry (043)', 'Biology (044)'];
    const { error } = await sb
      .from('profiles')
      .update({ active_class: classLevel, target_exams: targets, updated_at: new Date().toISOString() })
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return supabaseStore.bootstrap();
  },

  async updateUser(patch: Partial<UserProfile>) {
    const { sb, userId } = await getOrCreateProfile();
    const allowed: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.name !== undefined) allowed.name = patch.name;
    if (patch.active_class !== undefined) allowed.active_class = patch.active_class;
    if (patch.active_theme !== undefined) allowed.active_theme = patch.active_theme;
    if (patch.color_mode !== undefined) allowed.color_mode = patch.color_mode;
    if (patch.negative_marking !== undefined) allowed.negative_marking = patch.negative_marking;
    if (patch.sound_enabled !== undefined) allowed.sound_enabled = patch.sound_enabled;
    if (patch.questions_per_round !== undefined) allowed.questions_per_round = patch.questions_per_round;
    if (patch.maths_track !== undefined) allowed.maths_track = patch.maths_track;

    const { data, error } = await sb.from('profiles').update(allowed).eq('user_id', userId).select('*').single();
    if (error) throw new Error(error.message);
    const u = rowToUser(data as ProfileRow);
    return { user: u, rank: computeRank(u.total_xp) };
  },

  async saveWeeklyTopics(payload: { week_label?: string; subject: string; topics: string[] }) {
    const { sb, userId, row } = await getOrCreateProfile();
    const classLevel: ClassLevel = row.active_class || '10';
    const weekLabel = payload.week_label || getIsoWeekLabel();
    const clean = [...new Set(payload.topics.map((t) => t.trim()).filter(Boolean))];

    const { data: existing } = await sb
      .from('weekly_topics')
      .select('*')
      .eq('user_id', userId)
      .eq('class_level', classLevel)
      .eq('week_label', weekLabel)
      .eq('subject', payload.subject)
      .maybeSingle();

    if (existing) {
      const merged = [...new Set([...((existing.topics as string[]) || []), ...clean])];
      const { data, error } = await sb
        .from('weekly_topics')
        .update({ topics: merged })
        .eq('id', existing.id)
        .eq('user_id', userId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as WeeklyTopic;
    }

    const { data, error } = await sb
      .from('weekly_topics')
      .insert({ user_id: userId, class_level: classLevel, week_label: weekLabel, subject: payload.subject, topics: clean })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as WeeklyTopic;
  },

  async deleteWeeklyTopic(id: number) {
    const { sb, userId } = await requireUser().then((r) => ({ sb: r.sb, userId: r.user.id }));
    await sb.from('weekly_topics').delete().eq('id', id).eq('user_id', userId);
    return { ok: true };
  },

  async fetchQuestions(params: {
    mode: GameMode;
    subjects?: string[];
    topics?: string[];
    limit?: number;
    mathsTrack?: MathsTrack;
    questionType?: QuestionTypeFilter;
  }) {
    const { sb, userId, row } = await getOrCreateProfile();
    const classLevel: ClassLevel = row.active_class || '10';
    const limit = Math.max(1, Math.min(50, params.limit || 10));
    const track = params.mathsTrack || row.maths_track || 'all';
    const qType = params.questionType || 'all';

    if (params.mode === 'revenge') {
      const { data } = await sb
        .from('mistakes')
        .select('*')
        .eq('user_id', userId)
        .eq('class_level', classLevel)
        .eq('status', 'active');
      return { questions: shuffle((data || []).map(rowToMistake)).slice(0, limit), mode: params.mode };
    }

    const validSubjects = CLASS_SUBJECTS[classLevel];
    const subjectsFilter = (params.subjects || []).filter((s) => s !== 'All' && validSubjects.includes(s as Subject)) as Subject[];
    const topicsLower = (params.topics || []).map((t) => t.trim().toLowerCase()).filter(Boolean);

    let basePool = await loadClassQuestions(classLevel, subjectsFilter.length ? subjectsFilter : validSubjects);
    basePool = filterPool(basePool, classLevel, track, qType);
    if (topicsLower.length > 0) {
      const matched = basePool.filter((q) => {
        const qt = q.topic.toLowerCase();
        return topicsLower.some((t) => qt === t || qt.includes(t) || t.includes(qt));
      });
      if (matched.length > 0) basePool = matched;
    }

    const seenMap: Record<ClassLevel, string[]> = {
      '10': [...(row.seen_ids_by_class?.['10'] || [])],
      '12': [...(row.seen_ids_by_class?.['12'] || [])],
    };
    const seenIds = new Set<string>(seenMap[classLevel]);

    let batch: Question[];
    if (params.mode === 'boss') {
      const [mRes, sRes] = await Promise.all([
        sb.from('mistakes').select('*').eq('user_id', userId).eq('class_level', classLevel).eq('status', 'active'),
        sb.from('topic_stats').select('topic, accuracy').eq('user_id', userId).eq('class_level', classLevel).lt('accuracy', 75),
      ]);
      const activeMistakes = shuffle((mRes.data || []).map(rowToMistake)).slice(0, 2);
      batch = [...activeMistakes];
      const weakSet = new Set((sRes.data || []).map((r) => String(r.topic).toLowerCase()));
      const weakPool = basePool.filter((q) => weakSet.has(q.topic.toLowerCase()));
      batch.push(...pickNonRepeating((weakPool.length >= 3 ? weakPool : basePool).filter((q) => !batch.some((x) => x.id === q.id)), Math.max(0, 5 - batch.length), seenIds));
      if (batch.length < 5) {
        batch.push(...pickNonRepeating(basePool.filter((q) => !batch.some((x) => x.id === q.id)), 5 - batch.length, seenIds));
      }
      batch = shuffle(batch).slice(0, 5);
    } else if (subjectsFilter.length === 0 && topicsLower.length === 0) {
      const perSubj = Math.max(1, Math.floor(limit / validSubjects.length));
      batch = [];
      for (const s of validSubjects) batch.push(...pickNonRepeating(basePool.filter((q) => q.subject === s), perSubj, seenIds));
      const used = new Set(batch.map((q) => q.id));
      if (batch.length < limit) batch.push(...pickNonRepeating(basePool.filter((q) => !used.has(q.id)), limit - batch.length, seenIds));
      batch = shuffle(batch);
    } else {
      batch = shuffle(pickNonRepeating(basePool, limit, seenIds));
    }

    seenMap[classLevel] = [...seenIds].slice(-800);
    await sb.from('profiles').update({ seen_ids_by_class: seenMap }).eq('user_id', userId);
    return { questions: batch, mode: params.mode };
  },

  async generateQuestions(payload: {
    subject: string;
    topics: string[];
    count?: number;
    exam_tag?: string;
    mathsTrack?: MathsTrack;
    questionType?: QuestionTypeFilter;
  }) {
    const res = await supabaseStore.fetchQuestions({
      mode: 'chill',
      subjects: payload.subject ? [payload.subject] : [],
      topics: payload.topics,
      limit: Math.max(1, Math.min(50, payload.count || 10)),
      mathsTrack: payload.mathsTrack,
      questionType: payload.questionType,
    });
    return { source: 'seed_fallback' as const, message: `Picked ${res.questions.length} verified CBSE ${payload.subject} PYQs!`, questions: res.questions };
  },

  async toggleBookmark(question_id: string) {
    const { sb, userId, row } = await getOrCreateProfile();
    const classLevel: ClassLevel = row.active_class || '10';
    const { data: existing } = await sb
      .from('mistakes')
      .select('id, bookmarked')
      .eq('user_id', userId)
      .eq('class_level', classLevel)
      .eq('question_id', question_id)
      .maybeSingle();

    if (existing) {
      const next = !existing.bookmarked;
      await sb.from('mistakes').update({ bookmarked: next, updated_at: new Date().toISOString() }).eq('id', existing.id).eq('user_id', userId);
      return { bookmarked: next };
    }
    const q = getCachedQuestionById(classLevel, question_id);
    if (!q) return { bookmarked: false };
    await sb.from('mistakes').insert({
      user_id: userId,
      class_level: classLevel,
      question_id: q.id,
      subject: q.subject,
      sub_subject: q.sub_subject || null,
      topic: q.topic,
      exam_tag: q.exam_tag,
      level: q.level || null,
      question_type: q.question_type || 'mcq',
      passage: q.passage || null,
      question_en: q.question_en,
      options: q.options.en,
      correct_option: q.correct_option,
      hint: q.hint,
      explanation: q.explanation,
      mastered_count: 0,
      bookmarked: true,
      status: 'active',
    });
    return { bookmarked: true };
  },

  async usePowerup(type: PowerupType) {
    const { sb, userId, row } = await getOrCreateProfile();
    const p = { ...(row.powerups || { fifty_fifty: 0, hint_peek: 0, time_freeze: 0 }) };
    if ((p[type] || 0) <= 0) throw new Error('Out of this lifeline! Restock in the Shop with Coins.');
    p[type] -= 1;
    await sb.from('profiles').update({ powerups: p }).eq('user_id', userId);
    return { ok: true, powerups: p };
  },

  async buyPowerup(type: PowerupType) {
    const item = CLIENT_POWERUP_CATALOG.find((x) => x.id === type);
    if (!item) throw new Error('Invalid power-up');
    const { sb, userId, row } = await getOrCreateProfile();
    if (row.coins < item.cost) throw new Error(`Need ${item.cost} Coins to grab ${item.name}!`);
    const p = { ...(row.powerups || { fifty_fifty: 0, hint_peek: 0, time_freeze: 0 }) };
    p[type] = (p[type] || 0) + 1;
    const { data, error } = await sb.from('profiles').update({ coins: row.coins - item.cost, powerups: p }).eq('user_id', userId).select('*').single();
    if (error) throw new Error(error.message);
    return { ok: true, user: rowToUser(data as ProfileRow) };
  },

  async completeSession(payload: {
    mode: GameMode;
    answers: { question_id: string; selected_option: number | null; time_ms: number; multiplier: number }[];
    time_taken_sec: number;
    best_combo: number;
    negative_marking: boolean;
  }): Promise<SessionCompleteResult> {
    const { sb, userId, row } = await getOrCreateProfile();
    const classLevel: ClassLevel = row.active_class || '10';
    const subjectsSet = new Set<string>();
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    let rawScore = 0;
    let coinsEarned = 0;
    let xpEarned = 0;
    let defeatedNow = 0;

    const { data: existingMistakes } = await sb.from('mistakes').select('*').eq('user_id', userId).eq('class_level', classLevel);
    const mistakeMap = new Map((existingMistakes || []).map((m) => [String(m.question_id), m]));

    const { data: existingStats } = await sb.from('topic_stats').select('*').eq('user_id', userId).eq('class_level', classLevel);
    const statMap = new Map((existingStats || []).map((s) => [`${s.subject}::${s.topic}`, s]));

    for (const ans of payload.answers) {
      const existingM = mistakeMap.get(ans.question_id);
      const q = getCachedQuestionById(classLevel, ans.question_id) || (existingM ? rowToMistake(existingM) : undefined);
      if (!q) continue;
      subjectsSet.add(q.subject);
      const elapsedMs = Math.max(500, ans.time_ms || 5000);
      const isSkipped = ans.selected_option === null || ans.selected_option === undefined;
      const isCorrect = !isSkipped && ans.selected_option === q.correct_option;

      if (isSkipped) {
        skippedCount += 1;
      } else if (isCorrect) {
        correctCount += 1;
        rawScore += 1;
        const mult = payload.mode === 'rapid' ? Math.min(3, Math.max(1, ans.multiplier || 1)) : 1;
        coinsEarned += 12 * mult;
        xpEarned += 20 * mult;
      } else {
        wrongCount += 1;
        if (payload.negative_marking) rawScore -= 0.25;
      }

      if (!isSkipped) {
        const key = `${q.subject}::${q.topic}`;
        const prev = statMap.get(key);
        const attempts = (prev ? Number(prev.attempts) : 0) + 1;
        const correct = (prev ? Number(prev.correct) : 0) + (isCorrect ? 1 : 0);
        const total_time_ms = (prev ? Number(prev.total_time_ms) : 0) + elapsedMs;
        const accuracy = (correct / attempts) * 100;
        const avg_speed_sec = total_time_ms / attempts / 1000;
        statMap.set(key, { user_id: userId, class_level: classLevel, subject: q.subject, topic: q.topic, attempts, correct, total_time_ms, accuracy, avg_speed_sec });
        await sb.from('topic_stats').upsert(
          { user_id: userId, class_level: classLevel, subject: q.subject, topic: q.topic, attempts, correct, total_time_ms, accuracy, avg_speed_sec, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,class_level,subject,topic' }
        );
      }

      if (!isCorrect && !isSkipped) {
        await sb.from('mistakes').upsert(
          {
            user_id: userId,
            class_level: classLevel,
            question_id: q.id,
            subject: q.subject,
            sub_subject: q.sub_subject || null,
            topic: q.topic,
            exam_tag: q.exam_tag,
            level: q.level || null,
            question_type: q.question_type || 'mcq',
            passage: q.passage || null,
            question_en: q.question_en,
            options: q.options.en,
            wrong_choice: ans.selected_option,
            correct_option: q.correct_option,
            hint: q.hint,
            explanation: q.explanation,
            mastered_count: 0,
            bookmarked: existingM ? Boolean(existingM.bookmarked) : false,
            status: 'active',
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,class_level,question_id' }
        );
      } else if (isCorrect && payload.mode === 'revenge' && existingM && existingM.status === 'active') {
        const nextCount = Number(existingM.mastered_count || 0) + 1;
        const defeated = nextCount >= 2;
        await sb
          .from('mistakes')
          .update({ mastered_count: nextCount, status: defeated ? 'defeated' : 'active', updated_at: new Date().toISOString() })
          .eq('id', existingM.id)
          .eq('user_id', userId);
        if (defeated) {
          defeatedNow += 1;
          coinsEarned += 40;
          xpEarned += 60;
        }
      }
    }

    let bossChestWon = false;
    if (payload.mode === 'boss' && correctCount >= 3) {
      bossChestWon = true;
      coinsEarned += 150;
      xpEarned += 180;
    }
    coinsEarned += 20;
    xpEarned += 25;

    const totalQuestions = payload.answers.length;
    const accuracy = totalQuestions > 0 ? Number(((correctCount / totalQuestions) * 100).toFixed(1)) : 0;
    const totalTime = Math.max(1, Math.round(payload.time_taken_sec));
    const avgSpeedSec = totalQuestions > 0 ? Number((totalTime / totalQuestions).toFixed(1)) : 0;

    const today = getLocalDateKey();
    const yDate = new Date();
    yDate.setDate(yDate.getDate() - 1);
    const yesterday = getLocalDateKey(yDate);
    let streak = row.daily_streak || 1;
    let lastPlayed = row.last_played_date;
    if (lastPlayed !== today) {
      streak = lastPlayed === yesterday ? streak + 1 : 1;
      lastPlayed = today;
    }

    const prevRank = computeRank(row.total_xp || 0);
    const newXp = (row.total_xp || 0) + xpEarned;
    const newCoins = (row.coins || 0) + coinsEarned;
    const nextRank = computeRank(newXp);

    const badges = new Set<string>(row.unlocked_badges || []);
    const newlyUnlockedBadges: string[] = [];
    const addBadge = (id: string) => {
      if (!badges.has(id)) {
        badges.add(id);
        newlyUnlockedBadges.push(id);
      }
    };
    addBadge('first-sprint');
    if (streak >= 3 || payload.best_combo >= 5) addBadge('streak-3');
    if (defeatedNow > 0) addBadge('revenge-slayer');
    if (bossChestWon) addBadge('boss-buster');

    const dailyActivity = { ...(row.daily_activity || {}) };
    if (!dailyActivity[today]) dailyActivity[today] = { questions: 0, sessions: 0, xp: 0 };
    dailyActivity[today].questions += totalQuestions;
    dailyActivity[today].sessions += 1;
    dailyActivity[today].xp += xpEarned;

    const [{ data: updatedProfile }, { data: insertedSession }, { data: refreshedMistakes }, { data: refreshedStats }] = await Promise.all([
      sb
        .from('profiles')
        .update({
          total_xp: newXp,
          coins: newCoins,
          current_rank: nextRank.name,
          daily_streak: streak,
          last_played_date: lastPlayed,
          unlocked_badges: [...badges],
          daily_activity: dailyActivity,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .select('*')
        .single(),
      sb
        .from('sessions')
        .insert({
          user_id: userId,
          class_level: classLevel,
          mode: payload.mode,
          subjects: [...subjectsSet],
          total_questions: totalQuestions,
          correct_count: correctCount,
          wrong_count: wrongCount,
          skipped_count: skippedCount,
          score: rawScore,
          accuracy,
          time_taken_sec: totalTime,
          avg_speed_sec: avgSpeedSec,
          best_combo: payload.best_combo,
          coins_earned: coinsEarned,
          xp_earned: xpEarned,
          negative_marking: payload.negative_marking,
        })
        .select('*')
        .single(),
      sb.from('mistakes').select('*').eq('user_id', userId).eq('class_level', classLevel),
      sb.from('topic_stats').select('*').eq('user_id', userId).eq('class_level', classLevel),
    ]);

    const allMistakes = (refreshedMistakes || []).map(rowToMistake);
    return {
      session: insertedSession as SessionRecord,
      rewards: { coinsEarned, xpEarned, bossChestWon, defeatedNow, rankedUp: nextRank.name !== prevRank.name, newRank: nextRank.name, newlyUnlockedBadges },
      user: rowToUser(updatedProfile as ProfileRow),
      rank: nextRank,
      radar: buildRadar((refreshedStats || []) as Record<string, unknown>[], classLevel),
      dailyActivity,
      mistakes: {
        active: allMistakes.filter((m) => m.status === 'active'),
        defeated: allMistakes.filter((m) => m.status === 'defeated'),
      },
    };
  },

  async unlockTheme(theme_id: string) {
    const theme = CLIENT_THEMES.find((t) => t.id === theme_id);
    if (!theme) throw new Error('Theme not found');
    const { sb, userId, row } = await getOrCreateProfile();
    const unlocked = [...(row.unlocked_themes || ['pastel-calm', 'midnight-neon'])];
    if (unlocked.includes(theme_id)) {
      const { data } = await sb.from('profiles').update({ active_theme: theme_id }).eq('user_id', userId).select('*').single();
      return { user: rowToUser(data as ProfileRow), alreadyUnlocked: true };
    }
    if (row.coins < theme.cost) throw new Error(`Need ${theme.cost} Coins to unlock ${theme.name}!`);
    unlocked.push(theme_id);
    const badges = new Set<string>(row.unlocked_badges || []);
    const badgeUnlocked = unlocked.length >= 3 && !badges.has('theme-collector');
    if (badgeUnlocked) badges.add('theme-collector');
    const { data, error } = await sb
      .from('profiles')
      .update({ coins: row.coins - theme.cost, unlocked_themes: unlocked, active_theme: theme_id, unlocked_badges: [...badges] })
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return { user: rowToUser(data as ProfileRow), badgeUnlocked };
  },

  async createReward(payload: { title: string; coin_cost: number; emoji: string }) {
    const { sb, userId } = await getOrCreateProfile();
    const { data, error } = await sb
      .from('custom_rewards')
      .insert({ user_id: userId, title: payload.title.trim(), coin_cost: Math.max(20, Math.round(payload.coin_cost || 300)), emoji: payload.emoji || '🎁', times_redeemed: 0 })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as CustomReward;
  },

  async redeemReward(id: number) {
    const { sb, userId, row } = await getOrCreateProfile();
    const { data: reward, error: rErr } = await sb.from('custom_rewards').select('*').eq('id', id).eq('user_id', userId).single();
    if (rErr || !reward) throw new Error('Treat not found');
    if (row.coins < reward.coin_cost) throw new Error(`Almost there! You need ${reward.coin_cost - row.coins} more Coins.`);
    const badges = new Set<string>(row.unlocked_badges || []);
    const badgeUnlocked = !badges.has('treat-yourself');
    if (badgeUnlocked) badges.add('treat-yourself');
    const [{ data: updatedReward }, { data: updatedProfile }] = await Promise.all([
      sb.from('custom_rewards').update({ times_redeemed: Number(reward.times_redeemed || 0) + 1 }).eq('id', id).eq('user_id', userId).select('*').single(),
      sb.from('profiles').update({ coins: row.coins - reward.coin_cost, unlocked_badges: [...badges] }).eq('user_id', userId).select('*').single(),
    ]);
    return { reward: updatedReward as CustomReward, user: rowToUser(updatedProfile as ProfileRow), badgeUnlocked };
  },

  async deleteReward(id: number) {
    const { sb, userId } = await getOrCreateProfile();
    await sb.from('custom_rewards').delete().eq('id', id).eq('user_id', userId);
    return { ok: true };
  },

  async addGoal(payload: { title: string; subject: GoalSubject; date?: string }): Promise<DailyGoal> {
    const { sb, userId, row } = await getOrCreateProfile();
    const classLevel: ClassLevel = row.active_class || '10';
    const id = `goal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await sb
      .from('daily_goals')
      .insert({ id, user_id: userId, class_level: classLevel, date: payload.date || getLocalDateKey(), title: payload.title.trim(), subject: payload.subject || 'General', completed: false })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as DailyGoal;
  },

  async toggleGoal(id: string) {
    const { sb, userId, row } = await getOrCreateProfile();
    const { data: goal, error } = await sb.from('daily_goals').select('*').eq('id', id).eq('user_id', userId).single();
    if (error || !goal) throw new Error('Goal not found');
    const nextDone = !goal.completed;
    const dayKey = String(goal.date || getLocalDateKey());
    const dailyActivity = { ...(row.daily_activity || {}) };
    if (!dailyActivity[dayKey]) dailyActivity[dayKey] = { questions: 0, sessions: 0, xp: 0, tasks: 0 };
    dailyActivity[dayKey].tasks = Math.max(0, (dailyActivity[dayKey].tasks || 0) + (nextDone ? 1 : -1));
    dailyActivity[dayKey].xp = Math.max(0, (dailyActivity[dayKey].xp || 0) + (nextDone ? 15 : -15));
    const coins = Math.max(0, row.coins + (nextDone ? 10 : -10));
    const total_xp = Math.max(0, row.total_xp + (nextDone ? 15 : -15));
    const rank = computeRank(total_xp);
    const [{ data: updatedGoal }, { data: updatedProfile }] = await Promise.all([
      sb.from('daily_goals').update({ completed: nextDone, completed_at: nextDone ? new Date().toISOString() : null }).eq('id', id).eq('user_id', userId).select('*').single(),
      sb.from('profiles').update({ coins, total_xp, current_rank: rank.name, daily_activity: dailyActivity }).eq('user_id', userId).select('*').single(),
    ]);
    return { goal: updatedGoal as DailyGoal, user: rowToUser(updatedProfile as ProfileRow), rank, dailyActivity };
  },

  async deleteGoal(id: string) {
    const { sb, userId } = await getOrCreateProfile();
    await sb.from('daily_goals').delete().eq('id', id).eq('user_id', userId);
    return { ok: true };
  },

  async carryOverGoals(fromDate: string, toDate: string) {
    const { sb, userId, row } = await getOrCreateProfile();
    const classLevel: ClassLevel = row.active_class || '10';
    const { data } = await sb
      .from('daily_goals')
      .update({ date: toDate })
      .eq('user_id', userId)
      .eq('class_level', classLevel)
      .eq('date', fromDate)
      .eq('completed', false)
      .select('id');
    return { moved: (data || []).length };
  },

  async saveRoadmap(roadmap: Omit<StudyRoadmap, 'class_level'> & { class_level?: ClassLevel }): Promise<StudyRoadmap> {
    const { sb, userId, row } = await getOrCreateProfile();
    const classLevel: ClassLevel = roadmap.class_level || row.active_class || '10';
    const { error } = await sb.from('study_roadmaps').upsert(
      {
        id: roadmap.id,
        user_id: userId,
        class_level: classLevel,
        subject: roadmap.subject,
        book_title: roadmap.bookTitle,
        hours_per_day: roadmap.hoursPerDay,
        total_days: roadmap.totalDays,
        start_date: roadmap.startDate,
        end_date: roadmap.endDate,
        chapters: roadmap.chapters,
        tasks: roadmap.tasks,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error(error.message);
    return { ...roadmap, class_level: classLevel };
  },

  async deleteRoadmap(id: string) {
    const { sb, userId } = await getOrCreateProfile();
    await sb.from('study_roadmaps').delete().eq('id', id).eq('user_id', userId);
    return { ok: true };
  },

  async toggleRoadmapTask(roadmapId: string, taskId: string) {
    const { sb, userId, row } = await getOrCreateProfile();
    const { data: rm, error } = await sb.from('study_roadmaps').select('*').eq('id', roadmapId).eq('user_id', userId).single();
    if (error || !rm) throw new Error('Roadmap not found');
    const tasks = [...((rm.tasks as StudyRoadmap['tasks']) || [])];
    const t = tasks.find((x) => x.id === taskId);
    if (!t) throw new Error('Task not found');
    t.completed = !t.completed;
    t.completed_at = t.completed ? new Date().toISOString() : undefined;

    const dayKey = getLocalDateKey();
    const dailyActivity = { ...(row.daily_activity || {}) };
    if (!dailyActivity[dayKey]) dailyActivity[dayKey] = { questions: 0, sessions: 0, xp: 0, tasks: 0 };
    dailyActivity[dayKey].tasks = Math.max(0, (dailyActivity[dayKey].tasks || 0) + (t.completed ? 1 : -1));
    dailyActivity[dayKey].xp = Math.max(0, (dailyActivity[dayKey].xp || 0) + (t.completed ? 15 : -15));
    const coins = Math.max(0, row.coins + (t.completed ? 10 : -10));
    const total_xp = Math.max(0, row.total_xp + (t.completed ? 15 : -15));
    const rank = computeRank(total_xp);

    const [{ data: updatedRm }, { data: updatedProfile }] = await Promise.all([
      sb.from('study_roadmaps').update({ tasks, updated_at: new Date().toISOString() }).eq('id', roadmapId).eq('user_id', userId).select('*').single(),
      sb.from('profiles').update({ coins, total_xp, current_rank: rank.name, daily_activity: dailyActivity }).eq('user_id', userId).select('*').single(),
    ]);
    return {
      roadmap: {
        id: String(updatedRm.id),
        class_level: updatedRm.class_level as ClassLevel,
        subject: updatedRm.subject as GoalSubject,
        bookTitle: String(updatedRm.book_title),
        hoursPerDay: Number(updatedRm.hours_per_day),
        totalDays: Number(updatedRm.total_days),
        startDate: String(updatedRm.start_date),
        endDate: String(updatedRm.end_date),
        chapters: updatedRm.chapters || [],
        tasks: updatedRm.tasks || [],
        createdAt: String(updatedRm.created_at),
        updatedAt: String(updatedRm.updated_at),
      },
      task: t,
      user: rowToUser(updatedProfile as ProfileRow),
      rank,
      dailyActivity,
    };
  },

  async rebalanceRoadmapById(roadmapId: string, mode: 'keep_deadline' | 'extend_deadline') {
    const { sb, userId } = await getOrCreateProfile();
    const { data: rm, error } = await sb.from('study_roadmaps').select('*').eq('id', roadmapId).eq('user_id', userId).single();
    if (error || !rm) throw new Error('Roadmap not found');
    const current: StudyRoadmap = {
      id: String(rm.id),
      class_level: rm.class_level as ClassLevel,
      subject: rm.subject as GoalSubject,
      bookTitle: String(rm.book_title),
      hoursPerDay: Number(rm.hours_per_day),
      totalDays: Number(rm.total_days),
      startDate: String(rm.start_date),
      endDate: String(rm.end_date),
      chapters: rm.chapters || [],
      tasks: rm.tasks || [],
      createdAt: String(rm.created_at),
      updatedAt: String(rm.updated_at),
    };
    const { updated, movedCount } = rebalanceRoadmap(current, getLocalDateKey(), mode);
    await sb
      .from('study_roadmaps')
      .update({ end_date: updated.endDate, total_days: updated.totalDays, tasks: updated.tasks, updated_at: updated.updatedAt })
      .eq('id', roadmapId)
      .eq('user_id', userId);
    return { roadmap: updated, movedCount };
  },
};
