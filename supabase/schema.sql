-- =============================================================================
-- BoardSprint CBSE — Supabase Postgres Schema + Row-Level Security (RLS)
-- Paste & run this entire file once in: Supabase Dashboard -> SQL Editor -> Run
-- =============================================================================

-- 1. USER PROFILES (1:1 with auth.users; shared Coins, XP, Ranks, Themes, Power-ups)
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Scholar',
  active_class TEXT CHECK (active_class IN ('10', '12')), -- NULL until /select-class is completed
  target_exams JSONB NOT NULL DEFAULT '["CBSE Board Exams"]'::jsonb,
  daily_streak INTEGER NOT NULL DEFAULT 1,
  last_played_date TEXT,
  total_xp INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 120,
  current_rank TEXT NOT NULL DEFAULT 'Starter',
  active_theme TEXT NOT NULL DEFAULT 'midnight-neon',
  color_mode TEXT NOT NULL DEFAULT 'dark' CHECK (color_mode IN ('dark', 'light')),
  unlocked_themes JSONB NOT NULL DEFAULT '["pastel-calm","midnight-neon"]'::jsonb,
  unlocked_badges JSONB NOT NULL DEFAULT '[]'::jsonb,
  powerups JSONB NOT NULL DEFAULT '{"fifty_fifty":3,"hint_peek":3,"time_freeze":2}'::jsonb,
  negative_marking BOOLEAN NOT NULL DEFAULT FALSE, -- CBSE Boards have NO negative marking by default
  language TEXT NOT NULL DEFAULT 'en',
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  questions_per_round INTEGER NOT NULL DEFAULT 10,
  maths_track TEXT NOT NULL DEFAULT 'all' CHECK (maths_track IN ('all', 'standard', 'basic')),
  daily_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
  seen_ids_by_class JSONB NOT NULL DEFAULT '{"10":[],"12":[]}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. WEEKLY TOPICS (strictly isolated by user_id + class_level)
CREATE TABLE IF NOT EXISTS public.weekly_topics (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  class_level TEXT NOT NULL CHECK (class_level IN ('10', '12')),
  week_label TEXT NOT NULL,
  subject TEXT NOT NULL,
  topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, class_level, week_label, subject)
);
CREATE INDEX IF NOT EXISTS idx_weekly_topics_user_class ON public.weekly_topics(user_id, class_level);

-- 3. GAME SESSIONS (strictly isolated by user_id + class_level)
CREATE TABLE IF NOT EXISTS public.sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  class_level TEXT NOT NULL CHECK (class_level IN ('10', '12')),
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  mode TEXT NOT NULL,
  subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_questions INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  wrong_count INTEGER NOT NULL,
  skipped_count INTEGER NOT NULL,
  score DOUBLE PRECISION NOT NULL,
  accuracy DOUBLE PRECISION NOT NULL,
  time_taken_sec INTEGER NOT NULL,
  avg_speed_sec DOUBLE PRECISION NOT NULL,
  best_combo INTEGER NOT NULL DEFAULT 0,
  coins_earned INTEGER NOT NULL,
  xp_earned INTEGER NOT NULL,
  negative_marking BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_class_date ON public.sessions(user_id, class_level, date DESC);

-- 4. MISTAKES / REVENGE LIST (strictly isolated by user_id + class_level)
CREATE TABLE IF NOT EXISTS public.mistakes (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  class_level TEXT NOT NULL CHECK (class_level IN ('10', '12')),
  question_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  sub_subject TEXT,
  topic TEXT NOT NULL,
  exam_tag TEXT NOT NULL,
  level TEXT,
  question_type TEXT NOT NULL DEFAULT 'mcq',
  passage TEXT,
  question_en TEXT NOT NULL,
  options JSONB NOT NULL,
  wrong_choice INTEGER,
  correct_option INTEGER NOT NULL,
  hint TEXT NOT NULL,
  explanation TEXT NOT NULL,
  mastered_count INTEGER NOT NULL DEFAULT 0,
  bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'defeated')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, class_level, question_id)
);
CREATE INDEX IF NOT EXISTS idx_mistakes_user_class_status ON public.mistakes(user_id, class_level, status);

-- 5. TOPIC STATS / WEAK TOPICS RADAR (strictly isolated by user_id + class_level)
CREATE TABLE IF NOT EXISTS public.topic_stats (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  class_level TEXT NOT NULL CHECK (class_level IN ('10', '12')),
  subject TEXT NOT NULL,
  topic TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  total_time_ms BIGINT NOT NULL DEFAULT 0,
  accuracy DOUBLE PRECISION NOT NULL DEFAULT 0,
  avg_speed_sec DOUBLE PRECISION NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, class_level, subject, topic)
);
CREATE INDEX IF NOT EXISTS idx_topic_stats_user_class ON public.topic_stats(user_id, class_level);

-- 6. CUSTOM REWARDS / PERSONAL REWARD JAR (shared per user profile; starts empty!)
CREATE TABLE IF NOT EXISTS public.custom_rewards (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  coin_cost INTEGER NOT NULL CHECK (coin_cost >= 20),
  emoji TEXT NOT NULL DEFAULT '🎁',
  times_redeemed INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_custom_rewards_user ON public.custom_rewards(user_id);

-- 7. DAILY GOALS (strictly isolated by user_id + class_level)
CREATE TABLE IF NOT EXISTS public.daily_goals (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  class_level TEXT NOT NULL CHECK (class_level IN ('10', '12')),
  date TEXT NOT NULL,
  title TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'General',
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_daily_goals_user_class_date ON public.daily_goals(user_id, class_level, date);

-- 8. BOOK ROADMAPS (strictly isolated by user_id + class_level)
CREATE TABLE IF NOT EXISTS public.study_roadmaps (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  class_level TEXT NOT NULL CHECK (class_level IN ('10', '12')),
  subject TEXT NOT NULL,
  book_title TEXT NOT NULL,
  hours_per_day DOUBLE PRECISION NOT NULL,
  total_days INTEGER NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
  tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_study_roadmaps_user_class ON public.study_roadmaps(user_id, class_level);

-- =============================================================================
-- ROW-LEVEL SECURITY (RLS) — Student A can NEVER access Student B's data
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mistakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_roadmaps ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Helper macro style policies for every user_id-owned table
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['weekly_topics', 'sessions', 'mistakes', 'topic_stats', 'custom_rewards', 'daily_goals', 'study_roadmaps']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Select own %I" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Select own %I" ON public.%I FOR SELECT USING (auth.uid() = user_id);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Insert own %I" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Insert own %I" ON public.%I FOR INSERT WITH CHECK (auth.uid() = user_id);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Update own %I" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Update own %I" ON public.%I FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);', tbl, tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Delete own %I" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Delete own %I" ON public.%I FOR DELETE USING (auth.uid() = user_id);', tbl, tbl);
  END LOOP;
END $$;

-- =============================================================================
-- AUTO-INITIALIZE NEW USER PROFILE (0 XP, 120 starter coins, default theme,
-- empty Reward Jar, active_class = NULL so they land on /select-class!)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  display_name TEXT;
BEGIN
  display_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''),
    'Scholar'
  );

  INSERT INTO public.profiles (user_id, name, active_class, total_xp, coins)
  VALUES (NEW.id, display_name, NULL, 0, 120)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
