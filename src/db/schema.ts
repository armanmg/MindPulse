export const DATABASE_NAME = 'mindpulse.db';

export const TABLE_METADATA: { name: string; persianTitle: string }[] = [
  { name: 'mood_entries', persianTitle: 'ثبت‌های ژورنال روحیه' },
  { name: 'cliche_responses', persianTitle: 'پاسخ‌های کلیشه‌ای' },
  { name: 'five_step_sessions', persianTitle: 'جلسات ۵ مرحله حل مسئله' },
  { name: 'bad_to_good_tricks', persianTitle: 'جلسات تریک بدتوگود' },
  { name: 'pain_pleasure_decisions', persianTitle: 'تصمیمات اهرم رنج و لذت' },
  { name: 'pain_pleasure_items', persianTitle: 'آیتم‌های رنج و لذت' },
  { name: 'polaris_entries', persianTitle: 'ثبت‌های روزانه پولاریس' },
  { name: 'polaris_field_templates', persianTitle: 'قالب سوالات پولاریس' },
  { name: 'routines', persianTitle: 'آیتم‌های روتین صبح و شب' },
  { name: 'routine_logs', persianTitle: 'گزارش انجام روتین‌ها' },
  { name: 'goals', persianTitle: 'اهداف ماهانه/هفتگی/روزانه' },
  { name: 'brain_dumps', persianTitle: 'یادداشت‌های خلوت ذهن' },
  { name: 'quick_tasks', persianTitle: 'کارهای یهویی' },
  { name: 'settings', persianTitle: 'تنظیمات اپلیکیشن' },
];

/**
 * Exact SQLite DDL matching all tables and constraints from PRD Sections 3 & 7.
 */
export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS mood_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mood TEXT NOT NULL CHECK(mood IN ('good','bad','neutral','busy')),
  reason TEXT,
  selected_cliche TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cliche_responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mood TEXT NOT NULL CHECK(mood IN ('good','bad','neutral','busy')),
  text TEXT NOT NULL,
  is_default INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS five_step_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  step1_answer TEXT NOT NULL,
  step2_answer TEXT NOT NULL,
  step3_answer TEXT NOT NULL,
  step4_answer TEXT NOT NULL,
  step5_answer TEXT NOT NULL,
  status TEXT DEFAULT 'completed' CHECK(status IN ('in_progress','completed')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bad_to_good_tricks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  step1_answer TEXT NOT NULL,
  step2_answer TEXT NOT NULL,
  step3_answer TEXT NOT NULL,
  step4_answer TEXT NOT NULL,
  step5_answer TEXT NOT NULL,
  needs_five_steps INTEGER DEFAULT 0,
  linked_five_step_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (linked_five_step_id) REFERENCES five_step_sessions(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS pain_pleasure_decisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pain_pleasure_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  decision_id INTEGER NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('pleasure','pain')),
  sort_order INTEGER NOT NULL,
  content TEXT NOT NULL,
  FOREIGN KEY (decision_id) REFERENCES pain_pleasure_decisions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS polaris_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK(type IN ('morning','night')),
  date TEXT NOT NULL,
  fields_data TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(type, date)
);

CREATE TABLE IF NOT EXISTS polaris_field_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK(type IN ('morning','night')),
  question TEXT NOT NULL,
  placeholder TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS routines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK(type IN ('morning','night')),
  title TEXT NOT NULL,
  description TEXT,
  audio_file_path TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS routine_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  routine_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  is_completed INTEGER DEFAULT 0,
  completed_at DATETIME,
  FOREIGN KEY (routine_id) REFERENCES routines(id) ON DELETE CASCADE,
  UNIQUE(routine_id, date)
);

CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  level TEXT NOT NULL CHECK(level IN ('monthly','weekly','daily')),
  parent_goal_id INTEGER,
  status TEXT DEFAULT 'todo' CHECK(status IN ('todo','in_progress','done')),
  target_date TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_goal_id) REFERENCES goals(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS brain_dumps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quick_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  priority TEXT DEFAULT 'medium' CHECK(priority IN ('high','medium','low')),
  status TEXT DEFAULT 'todo' CHECK(status IN ('todo','done')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mood_entries_created_at ON mood_entries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_polaris_entries_date ON polaris_entries(date DESC);
CREATE INDEX IF NOT EXISTS idx_routine_logs_date ON routine_logs(date DESC);
CREATE INDEX IF NOT EXISTS idx_goals_level_status ON goals(level, status);
`;
