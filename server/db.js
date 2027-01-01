import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const defaultDbPath = path.resolve(process.cwd(), 'data', 'boardsprint-cbse.db');
const dbPath = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : defaultDbPath;

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

/**
 * Unified BoardSprint CBSE SQLite schema with mandatory class_level ('10' | '12')
 * isolation across weekly_topics, sessions, mistakes, topic_stats, and questions.
 */
export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL DEFAULT 'Scholar',
      active_class TEXT,
      target_exams TEXT NOT NULL,
      daily_streak INTEGER NOT NULL DEFAULT 1,
      last_played_date TEXT,
      total_xp INTEGER NOT NULL DEFAULT 0,
      coins INTEGER NOT NULL DEFAULT 120,
      current_rank TEXT NOT NULL DEFAULT 'Starter',
      active_theme TEXT NOT NULL DEFAULT 'midnight-neon',
      color_mode TEXT NOT NULL DEFAULT 'dark',
      unlocked_themes TEXT NOT NULL,
      unlocked_badges TEXT NOT NULL,
      powerups TEXT NOT NULL,
      negative_marking INTEGER NOT NULL DEFAULT 0,
      language TEXT NOT NULL DEFAULT 'en',
      sound_enabled INTEGER NOT NULL DEFAULT 1,
      questions_per_round INTEGER NOT NULL DEFAULT 10,
      maths_track TEXT NOT NULL DEFAULT 'all',
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      class_level TEXT NOT NULL CHECK(class_level IN ('10','12')),
      subject TEXT NOT NULL,
      sub_subject TEXT,
      topic TEXT NOT NULL,
      exam_tag TEXT NOT NULL,
      level TEXT,
      question_type TEXT NOT NULL DEFAULT 'mcq',
      passage TEXT,
      question_en TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_option INTEGER NOT NULL,
      hint TEXT NOT NULL,
      explanation TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'seed',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_questions_class_subject ON questions(class_level, subject, topic);

    CREATE TABLE IF NOT EXISTS weekly_topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_level TEXT NOT NULL CHECK(class_level IN ('10','12')),
      week_label TEXT NOT NULL,
      subject TEXT NOT NULL,
      topics_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(class_level, week_label, subject)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_level TEXT NOT NULL CHECK(class_level IN ('10','12')),
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      mode TEXT NOT NULL,
      subjects_json TEXT NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      wrong_count INTEGER NOT NULL,
      skipped_count INTEGER NOT NULL,
      score REAL NOT NULL,
      accuracy REAL NOT NULL,
      time_taken_sec INTEGER NOT NULL,
      avg_speed_sec REAL NOT NULL,
      best_combo INTEGER NOT NULL DEFAULT 0,
      coins_earned INTEGER NOT NULL,
      xp_earned INTEGER NOT NULL,
      negative_marking INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS mistakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_level TEXT NOT NULL CHECK(class_level IN ('10','12')),
      question_id TEXT NOT NULL,
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      exam_tag TEXT NOT NULL,
      question_type TEXT NOT NULL DEFAULT 'mcq',
      passage TEXT,
      question_en TEXT NOT NULL,
      options_json TEXT NOT NULL,
      wrong_choice INTEGER,
      correct_option INTEGER NOT NULL,
      hint TEXT NOT NULL,
      explanation TEXT NOT NULL,
      mastered_count INTEGER NOT NULL DEFAULT 0,
      bookmarked INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(class_level, question_id)
    );

    CREATE TABLE IF NOT EXISTS topic_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_level TEXT NOT NULL CHECK(class_level IN ('10','12')),
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      correct INTEGER NOT NULL DEFAULT 0,
      total_time_ms INTEGER NOT NULL DEFAULT 0,
      accuracy REAL NOT NULL DEFAULT 0,
      avg_speed_sec REAL NOT NULL DEFAULT 0,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(class_level, subject, topic)
    );

    CREATE TABLE IF NOT EXISTS custom_rewards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      coin_cost INTEGER NOT NULL,
      emoji TEXT NOT NULL DEFAULT '🎁',
      times_redeemed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safe column migrations for pre-existing databases
  const addColIfMissing = (table, col, def) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    if (!cols.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def};`);
  };
  addColIfMissing('users', 'active_class', 'TEXT');
  addColIfMissing('users', 'maths_track', "TEXT NOT NULL DEFAULT 'all'");
  addColIfMissing('users', 'questions_per_round', 'INTEGER NOT NULL DEFAULT 10');
  addColIfMissing('weekly_topics', 'class_level', "TEXT NOT NULL DEFAULT '10'");
  addColIfMissing('sessions', 'class_level', "TEXT NOT NULL DEFAULT '10'");
  addColIfMissing('mistakes', 'class_level', "TEXT NOT NULL DEFAULT '10'");
  addColIfMissing('topic_stats', 'class_level', "TEXT NOT NULL DEFAULT '10'");
}
