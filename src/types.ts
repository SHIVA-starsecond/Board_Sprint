export type ClassLevel = '10' | '12';
export type Subject10 = 'Maths' | 'Science' | 'SST';
export type Subject12 = 'Maths' | 'Physics' | 'Chemistry' | 'Biology';
export type Subject = Subject10 | Subject12;
export type MathsTrack = 'all' | 'standard' | 'basic';
export type QuestionType = 'mcq' | 'ar' | 'case';
export type QuestionTypeFilter = 'all' | QuestionType;
export type GoalSubject = Subject | 'General';
export type GameMode = 'chill' | 'rapid' | 'revenge' | 'boss';
export type Language = 'en' | 'hi';
export type ColorMode = 'dark' | 'light';
export type PowerupType = 'fifty_fifty' | 'hint_peek' | 'time_freeze';

export interface RawJsonQuestion {
  id: string;
  class_level: ClassLevel;
  subject: Subject;
  sub_subject?: string;
  topic: string;
  exam_tag: string;
  level?: 'standard' | 'basic' | 'both';
  question_type?: QuestionType;
  passage?: string;
  question_en: string;
  options: string[];
  correct_option: number;
  hint: string;
  explanation: string;
  source?: string;
}

export interface Question {
  id: string;
  class_level: ClassLevel;
  subject: Subject;
  sub_subject?: string;
  topic: string;
  exam_tag: string;
  level?: 'standard' | 'basic' | 'both';
  question_type?: QuestionType;
  passage?: string;
  question_en: string;
  question_hi: string;
  options: { en: string[]; hi: string[] };
  correct_option: number;
  hint: string;
  explanation: string;
  source?: string;
  mastered_count?: number;
  bookmarked?: boolean;
  status?: 'active' | 'defeated';
  wrong_choice?: number | null;
}

export interface UserProfile {
  id: number;
  name: string;
  active_class: ClassLevel | null; // null on first launch -> shows onboarding selector
  target_exams: string[];
  daily_streak: number;
  last_played_date: string | null;
  total_xp: number;
  coins: number;
  current_rank: string;
  active_theme: string;
  color_mode: ColorMode;
  unlocked_themes: string[];
  unlocked_badges: string[];
  powerups: Record<PowerupType, number>;
  negative_marking: boolean;
  language: Language;
  sound_enabled: boolean;
  questions_per_round?: number;
  maths_track?: MathsTrack; // Used only when active_class === '10'
}

export interface RankInfo {
  name: string;
  title: string;
  minXp: number;
  icon: string;
  color: string;
  xp: number;
  nextRank: string | null;
  nextRankXp: number;
  progress: number;
}

export interface ThemeDef {
  id: string;
  name: string;
  tagline: string;
  cost: number;
  emoji: string;
  swatches: string[];
}

export interface PowerupCatalogItem {
  id: PowerupType;
  name: string;
  description: string;
  cost: number;
  emoji: string;
}

export interface BadgeDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
}

export interface WeeklyTopic {
  id: number;
  class_level: ClassLevel;
  week_label: string;
  subject: Subject;
  topics: string[];
  created_at: string;
}

export interface RadarItem {
  class_level: ClassLevel;
  subject: string;
  topic: string;
  attempts: number;
  correct: number;
  accuracy: number;
  avg_speed_sec: number;
  bucket?: 'mastered' | 'warming' | 'needs_love';
}

export interface RadarData {
  mastered: RadarItem[];
  warming: RadarItem[];
  needs_love: RadarItem[];
  all: RadarItem[];
}

export interface SessionRecord {
  id: number;
  class_level: ClassLevel;
  date: string;
  mode: GameMode;
  subjects: string[];
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  score: number;
  accuracy: number;
  time_taken_sec: number;
  avg_speed_sec: number;
  best_combo: number;
  coins_earned: number;
  xp_earned: number;
  negative_marking: boolean;
}

export interface CustomReward {
  id: number;
  title: string;
  coin_cost: number;
  emoji: string;
  times_redeemed: number;
  created_at: string;
}

export interface DailyGoal {
  id: string;
  class_level: ClassLevel;
  date: string;
  title: string;
  subject: GoalSubject;
  completed: boolean;
  completed_at?: string;
  created_at: string;
}

export interface RoadmapChapter {
  id: string;
  title: string;
  pages?: number;
}

export interface RoadmapTask {
  id: string;
  date: string;
  title: string;
  chapterId: string;
  minutes: number;
  kind: 'study' | 'revision';
  completed: boolean;
  completed_at?: string;
}

export interface StudyRoadmap {
  id: string;
  class_level: ClassLevel;
  subject: GoalSubject;
  bookTitle: string;
  hoursPerDay: number;
  totalDays: number;
  startDate: string;
  endDate: string;
  chapters: RoadmapChapter[];
  tasks: RoadmapTask[];
  createdAt: string;
  updatedAt: string;
}

export interface DailyActivityEntry {
  questions: number;
  sessions: number;
  xp: number;
  tasks?: number;
}

export interface BootstrapData {
  user: UserProfile;
  activeClass: ClassLevel | null;
  rank: RankInfo;
  ranks: Omit<RankInfo, 'xp' | 'nextRank' | 'nextRankXp' | 'progress'>[];
  themes: ThemeDef[];
  powerupCatalog: PowerupCatalogItem[];
  badges: BadgeDef[];
  weeklyTopics: WeeklyTopic[];
  mistakes: { active: Question[]; defeated: Question[] };
  radar: RadarData;
  sessions: SessionRecord[];
  rewards: CustomReward[];
  dailyActivity: Record<string, DailyActivityEntry>;
  goals?: DailyGoal[];
  roadmaps?: StudyRoadmap[];
  meta: {
    totalQuestions: number;
    subjectCounts: { subject: string; count: number }[];
    currentWeek: string;
    llmConfigured: boolean;
  };
}

export interface AnswerEntry {
  question_id: string;
  question: Question;
  selected_option: number | null;
  time_ms: number;
  multiplier: number;
  is_correct: boolean;
}

export interface SessionCompleteResult {
  session: SessionRecord;
  rewards: {
    coinsEarned: number;
    xpEarned: number;
    bossChestWon: boolean;
    defeatedNow: number;
    rankedUp: boolean;
    newRank: string;
    newlyUnlockedBadges: string[];
  };
  user: UserProfile;
  rank: RankInfo;
  radar: RadarData;
  mistakes: { active: Question[]; defeated: Question[] };
  dailyActivity?: Record<string, DailyActivityEntry>;
}
