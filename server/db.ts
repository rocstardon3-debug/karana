import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database as SqlDatabase, type SqlValue } from 'sql.js';
import { seedContent } from './content';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'nova.db');

export type RunResult = { changes: number; lastInsertRowid: number };

/**
 * Thin synchronous adapter over sql.js (SQLite compiled to WebAssembly).
 * It mirrors the small slice of the better-sqlite3 API the app uses, so the
 * server has real SQL with foreign keys and indexes while staying free of
 * native build tooling (works on the sandbox and on Alpine images alike).
 */
export class NovaDb {
  private inner: SqlDatabase | null = null;
  private saveTimer: NodeJS.Timeout | null = null;
  private closed = false;

  get handle(): SqlDatabase {
    if (!this.inner) throw new Error('Database is not ready yet');
    return this.inner;
  }

  async open(): Promise<void> {
    const wasmDir = resolveWasmDir();
    const SQL = await initSqlJs({
      locateFile: (file: string) => path.join(wasmDir, file),
    });
    if (DB_PATH !== ':memory:' && fs.existsSync(DB_PATH)) {
      const bytes = fs.readFileSync(DB_PATH);
      this.inner = new SQL.Database(bytes);
    } else {
      this.inner = new SQL.Database();
    }
    if (DB_PATH !== ':memory:') {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    }
    try {
      this.handle.run('PRAGMA foreign_keys = ON;');
    } catch {
      /* older builds may not expose the pragma; app-level checks still apply */
    }
  }

  private markDirty() {
    if (DB_PATH === ':memory:' || this.closed) return;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flush();
    }, 150);
    if (typeof this.saveTimer.unref === 'function') this.saveTimer.unref();
  }

  flush() {
    if (DB_PATH === ':memory:' || !this.inner) return;
    const bytes = this.inner.export();
    const tmp = `${DB_PATH}.tmp`;
    try {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
      fs.writeFileSync(tmp, Buffer.from(bytes));
      fs.renameSync(tmp, DB_PATH);
    } catch (error) {
      console.error('Failed to persist database:', error);
    }
  }

  exec(sql: string) {
    this.handle.exec(sql);
    this.markDirty();
  }

  pragma(_statement: string) {
    /* in-memory database: no journal mode to configure */
  }

  prepare(sql: string) {
    const self = this;
    return {
      all(...params: unknown[]): Record<string, unknown>[] {
        const stmt = self.handle.prepare(sql);
        try {
          stmt.bind(normalizeParams(params));
          const rows: Record<string, unknown>[] = [];
          while (stmt.step()) rows.push(stmt.getAsObject() as Record<string, unknown>);
          return rows;
        } finally {
          stmt.free();
        }
      },
      get(...params: unknown[]): Record<string, unknown> | undefined {
        const stmt = self.handle.prepare(sql);
        try {
          stmt.bind(normalizeParams(params));
          if (!stmt.step()) return undefined;
          return stmt.getAsObject() as Record<string, unknown>;
        } finally {
          stmt.free();
        }
      },
      run(...params: unknown[]): RunResult {
        const stmt = self.handle.prepare(sql);
        try {
          stmt.run(normalizeParams(params));
        } finally {
          stmt.free();
        }
        const changes = self.handle.getRowsModified();
        let lastInsertRowid = 0;
        try {
          const rows = self.handle.exec('SELECT last_insert_rowid() AS id');
          const value = rows[0]?.values?.[0]?.[0];
          lastInsertRowid = typeof value === 'number' ? value : Number(value ?? 0);
        } catch {
          lastInsertRowid = 0;
        }
        self.markDirty();
        return { changes, lastInsertRowid };
      },
    };
  }

  transaction<T extends (...args: never[]) => unknown>(fn: T): T {
    const self = this;
    return function wrapped(this: unknown, ...args: never[]) {
      self.exec('BEGIN');
      try {
        const result = fn.apply(this, args);
        self.exec('COMMIT');
        return result;
      } catch (error) {
        try {
          self.exec('ROLLBACK');
        } catch {
          /* ignore rollback failure */
        }
        throw error;
      }
    } as T;
  }

  close() {
    this.closed = true;
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.flush();
    this.inner?.close();
    this.inner = null;
  }
}

function resolveWasmDir(): string {
  const candidates = [
    path.join(process.cwd(), 'node_modules', 'sql.js', 'dist'),
    path.join(process.cwd(), '..', 'node_modules', 'sql.js', 'dist'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'sql-wasm.wasm'))) return dir;
  }
  return candidates[0];
}

function normalizeParams(params: unknown[]): SqlValue[] {
  const flat = params.length === 1 && Array.isArray(params[0]) ? (params[0] as unknown[]) : params;
  return flat.map((value) => {
    if (value === undefined || value === null) return null;
    if (typeof value === 'boolean') return value ? 1 : 0;
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'number' || typeof value === 'string') return value;
    if (typeof value === 'bigint') return Number(value);
    return String(value);
  });
}

export const db = new NovaDb();

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  native_language TEXT NOT NULL DEFAULT 'english',
  level TEXT NOT NULL DEFAULT 'beginner',
  goal TEXT NOT NULL DEFAULT 'speak_fluently',
  daily_minutes INTEGER NOT NULL DEFAULT 10,
  xp INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,
  onboarding_complete INTEGER NOT NULL DEFAULT 0,
  theme TEXT NOT NULL DEFAULT 'dark',
  voice_speed REAL NOT NULL DEFAULT 1,
  accent TEXT NOT NULL DEFAULT 'american',
  english_only INTEGER NOT NULL DEFAULT 0,
  reminders INTEGER NOT NULL DEFAULT 1,
  plan TEXT NOT NULL DEFAULT 'free',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS learning_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level TEXT NOT NULL,
  goal TEXT NOT NULL,
  daily_minutes INTEGER NOT NULL,
  weekly_target_minutes INTEGER NOT NULL,
  focus_areas TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  level TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'BookOpen',
  accent TEXT NOT NULL DEFAULT 'nova',
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  level TEXT NOT NULL,
  skill TEXT NOT NULL DEFAULT 'speaking',
  duration_min INTEGER NOT NULL DEFAULT 8,
  summary TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '{}',
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS vocabulary (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word TEXT NOT NULL UNIQUE,
  meaning TEXT NOT NULL,
  phonetic TEXT NOT NULL DEFAULT '',
  example TEXT NOT NULL DEFAULT '',
  translations TEXT NOT NULL DEFAULT '{}',
  synonyms TEXT NOT NULL DEFAULT '[]',
  antonyms TEXT NOT NULL DEFAULT '[]',
  level TEXT NOT NULL DEFAULT 'beginner',
  category TEXT NOT NULL DEFAULT 'general'
);

CREATE TABLE IF NOT EXISTS quizzes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_id INTEGER REFERENCES lessons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'beginner',
  questions TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS quiz_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  answers TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL DEFAULT 'friendly_teacher',
  title TEXT NOT NULL DEFAULT 'New conversation',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  corrections TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS speaking_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scenario_id INTEGER,
  scenario_title TEXT NOT NULL DEFAULT '',
  transcript TEXT NOT NULL DEFAULT '',
  score INTEGER NOT NULL DEFAULT 0,
  feedback TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS grammar_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  original TEXT NOT NULL,
  corrected TEXT NOT NULL,
  natural TEXT NOT NULL DEFAULT '',
  explanation TEXT NOT NULL DEFAULT '',
  issues TEXT NOT NULL DEFAULT '[]',
  source TEXT NOT NULL DEFAULT 'rules',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS learning_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL,
  item_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  score INTEGER NOT NULL DEFAULT 0,
  minutes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'Award',
  threshold INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS user_achievements (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id INTEGER NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'free',
  status TEXT NOT NULL DEFAULT 'active',
  provider TEXT NOT NULL DEFAULT 'none',
  current_period_end TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS saved_words (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vocabulary_id INTEGER NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, vocabulary_id)
);

CREATE TABLE IF NOT EXISTS ai_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  UNIQUE(user_id, day)
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_resets (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS speaking_scenarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'beginner',
  icon TEXT NOT NULL DEFAULT 'Mic',
  description TEXT NOT NULL,
  prompt TEXT NOT NULL,
  follow_ups TEXT NOT NULL DEFAULT '[]',
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS listening_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'beginner',
  script TEXT NOT NULL,
  questions TEXT NOT NULL DEFAULT '[]',
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reading_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'beginner',
  passage TEXT NOT NULL,
  questions TEXT NOT NULL DEFAULT '[]',
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS writing_prompts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'beginner',
  prompt TEXT NOT NULL,
  tips TEXT NOT NULL DEFAULT '[]',
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_lesson ON quizzes(lesson_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_user ON quiz_results(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, id);
CREATE INDEX IF NOT EXISTS idx_speaking_sessions_user ON speaking_sessions(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_grammar_feedback_user ON grammar_feedback(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_progress_user ON learning_progress(user_id, item_type);
CREATE INDEX IF NOT EXISTS idx_saved_words_user ON saved_words(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_day ON ai_usage(user_id, day);
CREATE INDEX IF NOT EXISTS idx_vocabulary_level ON vocabulary(level);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
`;

export async function initDb(): Promise<NovaDb> {
  if (!(db as unknown as { inner: SqlDatabase | null }).inner) {
    await db.open();
  }
  db.exec(SCHEMA);
  seedContent(db);
  const settings = db.prepare('SELECT COUNT(*) AS c FROM app_settings').get() as { c: number };
  if (settings.c === 0) {
    const insert = db.prepare('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)');
    insert.run('app_name', 'Nova English AI');
    insert.run('tagline', 'Your Personal AI English Teacher');
    insert.run('free_ai_daily_limit', '20');
    insert.run('premium_ai_daily_limit', '300');
    insert.run('maintenance_mode', 'false');
    insert.run(
      'announcement_banner',
      'Welcome to Nova English AI — practise speaking every day to build confidence.'
    );
  }
  db.flush();
  return db;
}

export function getSetting(key: string, fallback = ''): string {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row ? row.value : fallback;
}

export function setSetting(key: string, value: string) {
  db.prepare(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value);
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}
