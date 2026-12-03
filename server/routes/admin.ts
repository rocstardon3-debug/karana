import { Router } from 'express';
import { z } from 'zod';
import { db, getSetting, setSetting } from '../db';
import { requireAdmin, hashPassword, logEvent } from '../auth';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

adminRouter.get('/stats', (_req, res) => {
  const count = (sql: string) => (db.prepare(sql).get() as { c: number }).c;
  res.json({
    users: count('SELECT COUNT(*) AS c FROM users'),
    premiumUsers: count("SELECT COUNT(*) AS c FROM profiles WHERE plan = 'premium'"),
    lessons: count('SELECT COUNT(*) AS c FROM lessons'),
    vocabulary: count('SELECT COUNT(*) AS c FROM vocabulary'),
    quizzes: count('SELECT COUNT(*) AS c FROM quizzes'),
    conversations: count('SELECT COUNT(*) AS c FROM conversations'),
    speakingSessions: count('SELECT COUNT(*) AS c FROM speaking_sessions'),
    grammarChecks: count('SELECT COUNT(*) AS c FROM grammar_feedback'),
    newUsers7d: count("SELECT COUNT(*) AS c FROM users WHERE created_at >= date('now','-7 days')"),
    activeToday: count(
      "SELECT COUNT(DISTINCT user_id) AS c FROM learning_progress WHERE date(created_at) = date('now')"
    ),
  });
});

/* ---------------------------------- Lessons ---------------------------------- */

adminRouter.get('/lessons', (_req, res) => {
  const lessons = db
    .prepare(
      `SELECT l.*, c.title AS course_title FROM lessons l JOIN courses c ON c.id = l.course_id
       ORDER BY c.order_index, l.order_index`
    )
    .all();
  res.json({ lessons });
});

const lessonSchema = z.object({
  course_id: z.number().int().positive(),
  slug: z.string().trim().min(3).max(80).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(3).max(140),
  level: z.enum(['beginner', 'elementary', 'intermediate', 'advanced']),
  skill: z.string().trim().max(40).default('speaking'),
  summary: z.string().trim().max(400).default(''),
  content: z.string().max(20000).default('{}'),
  duration_min: z.number().int().min(1).max(120).default(10),
  order_index: z.number().int().min(0).default(0),
  published: z.boolean().default(true),
});

adminRouter.post('/lessons', (req, res) => {
  const parsed = lessonSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid lesson data.' });
    return;
  }
  const d = parsed.data;
  const info = db
    .prepare(
      `INSERT INTO lessons (course_id, slug, title, level, skill, summary, content, duration_min, order_index, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(d.course_id, d.slug, d.title, d.level, d.skill, d.summary, d.content, d.duration_min, d.order_index, d.published ? 1 : 0);
  logEvent('admin_lesson_created', { id: info.lastInsertRowid });
  res.status(201).json({ id: info.lastInsertRowid });
});

adminRouter.put('/lessons/:id', (req, res) => {
  const parsed = lessonSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lesson data.' });
    return;
  }
  const fields = parsed.data as Record<string, unknown>;
  const allowed = ['course_id', 'slug', 'title', 'level', 'skill', 'summary', 'content', 'duration_min', 'order_index', 'published'];
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const key of allowed) {
    if (key in fields) {
      sets.push(`${key} = ?`);
      values.push(key === 'published' ? (fields[key] ? 1 : 0) : fields[key]);
    }
  }
  if (!sets.length) {
    res.status(400).json({ error: 'Nothing to update.' });
    return;
  }
  values.push(Number(req.params.id));
  db.prepare(`UPDATE lessons SET ${sets.join(', ')}, updated_at = datetime('now') WHERE id = ?`).run(...values);
  res.json({ ok: true });
});

adminRouter.delete('/lessons/:id', (req, res) => {
  db.prepare('DELETE FROM lessons WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

/* -------------------------------- Vocabulary -------------------------------- */

adminRouter.get('/vocabulary', (_req, res) => {
  const words = db.prepare('SELECT * FROM vocabulary ORDER BY word').all();
  res.json({ vocabulary: words });
});

const wordSchema = z.object({
  word: z.string().trim().min(1).max(60),
  phonetic: z.string().trim().max(80).default(''),
  meaning: z.string().trim().min(1).max(300),
  translations: z.string().max(3000).default('{}'),
  example: z.string().trim().max(400).default(''),
  synonyms: z.string().max(1000).default('[]'),
  antonyms: z.string().max(1000).default('[]'),
  category: z.string().trim().max(40).default('everyday'),
  level: z.enum(['beginner', 'elementary', 'intermediate', 'advanced']).default('beginner'),
  audio_url: z.string().max(500).nullable().optional(),
});

adminRouter.post('/vocabulary', (req, res) => {
  const parsed = wordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid word.' });
    return;
  }
  const d = parsed.data;
  const info = db
    .prepare(
      `INSERT INTO vocabulary (word, phonetic, meaning, translations, example, synonyms, antonyms, category, level, audio_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(d.word, d.phonetic, d.meaning, d.translations, d.example, d.synonyms, d.antonyms, d.category, d.level, d.audio_url ?? null);
  res.status(201).json({ id: info.lastInsertRowid });
});

adminRouter.put('/vocabulary/:id', (req, res) => {
  const parsed = wordSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid word data.' });
    return;
  }
  const fields = parsed.data as Record<string, unknown>;
  const allowed = ['word', 'phonetic', 'meaning', 'translations', 'example', 'synonyms', 'antonyms', 'category', 'level', 'audio_url'];
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const key of allowed) {
    if (key in fields) {
      sets.push(`${key} = ?`);
      values.push(fields[key]);
    }
  }
  if (!sets.length) {
    res.status(400).json({ error: 'Nothing to update.' });
    return;
  }
  values.push(Number(req.params.id));
  db.prepare(`UPDATE vocabulary SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  res.json({ ok: true });
});

adminRouter.delete('/vocabulary/:id', (req, res) => {
  db.prepare('DELETE FROM vocabulary WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

/* ---------------------------------- Quizzes ---------------------------------- */

adminRouter.get('/quizzes', (_req, res) => {
  const quizzes = db
    .prepare('SELECT q.*, l.title AS lesson_title FROM quizzes q LEFT JOIN lessons l ON l.id = q.lesson_id ORDER BY q.id')
    .all();
  res.json({ quizzes });
});

const quizSchema = z.object({
  lesson_id: z.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3).max(140),
  level: z.enum(['beginner', 'elementary', 'intermediate', 'advanced']),
  questions: z.string().min(2).max(30000),
});

adminRouter.post('/quizzes', (req, res) => {
  const parsed = quizSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quiz data.' });
    return;
  }
  const d = parsed.data;
  try {
    JSON.parse(d.questions);
  } catch {
    res.status(400).json({ error: 'Questions must be valid JSON.' });
    return;
  }
  const info = db
    .prepare('INSERT INTO quizzes (lesson_id, title, level, questions) VALUES (?, ?, ?, ?)')
    .run(d.lesson_id ?? null, d.title, d.level, d.questions);
  res.status(201).json({ id: info.lastInsertRowid });
});

adminRouter.put('/quizzes/:id', (req, res) => {
  const parsed = quizSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quiz data.' });
    return;
  }
  const d = parsed.data as Record<string, unknown>;
  if (typeof d.questions === 'string') {
    try {
      JSON.parse(d.questions);
    } catch {
      res.status(400).json({ error: 'Questions must be valid JSON.' });
      return;
    }
  }
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const key of ['lesson_id', 'title', 'level', 'questions']) {
    if (key in d) {
      sets.push(`${key} = ?`);
      values.push(d[key]);
    }
  }
  if (!sets.length) {
    res.status(400).json({ error: 'Nothing to update.' });
    return;
  }
  values.push(Number(req.params.id));
  db.prepare(`UPDATE quizzes SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  res.json({ ok: true });
});

adminRouter.delete('/quizzes/:id', (req, res) => {
  db.prepare('DELETE FROM quizzes WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

/* ----------------------------------- Users ----------------------------------- */

adminRouter.get('/users', (req, res) => {
  const search = typeof req.query.q === 'string' ? `%${req.query.q.trim()}%` : '%';
  const users = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.created_at, p.level, p.native_language, p.plan, p.streak, p.xp, p.daily_minutes
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.email LIKE ? OR u.name LIKE ? ORDER BY u.id DESC LIMIT 100`
    )
    .all(search, search);
  res.json({ users });
});

adminRouter.put('/users/:id', (req, res) => {
  const schema = z.object({
    role: z.enum(['user', 'admin']).optional(),
    plan: z.enum(['free', 'premium']).optional(),
    level: z.enum(['beginner', 'elementary', 'intermediate', 'advanced']).optional(),
    daily_minutes: z.number().int().min(5).max(120).optional(),
    name: z.string().trim().min(1).max(80).optional(),
    password: z.string().min(8).max(128).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid update.' });
    return;
  }
  const id = Number(req.params.id);
  const user = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id) as { id: number; role: string } | undefined;
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const d = parsed.data;
  if (d.role && user.role === 'admin' && d.role === 'user') {
    const admins = (db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get() as { c: number }).c;
    if (admins <= 1) {
      res.status(400).json({ error: 'At least one admin account must remain.' });
      return;
    }
  }
  if (d.name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(d.name, id);
  if (d.role) db.prepare('UPDATE users SET role = ? WHERE id = ?').run(d.role, id);
  if (d.password) db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(d.password), id);
  if (d.plan || d.level || d.daily_minutes) {
    const current = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(id) as Record<string, unknown> | undefined;
    if (current) {
      db.prepare(
        `UPDATE profiles SET plan = COALESCE(?, plan), level = COALESCE(?, level), daily_minutes = COALESCE(?, daily_minutes),
         updated_at = datetime('now') WHERE user_id = ?`
      ).run(d.plan ?? null, d.level ?? null, d.daily_minutes ?? null, id);
    }
  }
  logEvent('admin_user_updated', { id });
  res.json({ ok: true });
});

adminRouter.delete('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user!.id) {
    res.status(400).json({ error: 'You cannot delete your own admin account.' });
    return;
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  logEvent('admin_user_deleted', { id });
  res.json({ ok: true });
});

/* -------------------------------- Announcements -------------------------------- */

adminRouter.get('/announcements', (_req, res) => {
  res.json({ announcements: db.prepare('SELECT * FROM announcements ORDER BY id DESC').all() });
});

adminRouter.post('/announcements', (req, res) => {
  const schema = z.object({ title: z.string().trim().min(2).max(140), body: z.string().trim().min(2).max(1000) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a title and body.' });
    return;
  }
  const info = db.prepare('INSERT INTO announcements (title, body) VALUES (?, ?)').run(parsed.data.title, parsed.data.body);
  res.status(201).json({ id: info.lastInsertRowid });
});

adminRouter.put('/announcements/:id', (req, res) => {
  const active = req.body?.active ? 1 : 0;
  db.prepare('UPDATE announcements SET active = ? WHERE id = ?').run(active, Number(req.params.id));
  res.json({ ok: true });
});

adminRouter.delete('/announcements/:id', (req, res) => {
  db.prepare('DELETE FROM announcements WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

/* ---------------------------------- Settings ---------------------------------- */

adminRouter.get('/settings', (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM app_settings ORDER BY key').all() as { key: string; value: string }[];
  res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
});

adminRouter.put('/settings', (req, res) => {
  const schema = z.record(z.string().min(1).max(60), z.string().max(600));
  const parsed = schema.safeParse(req.body?.settings);
  if (!parsed.success) {
    res.status(400).json({ error: 'Settings must be a set of text values.' });
    return;
  }
  for (const [key, value] of Object.entries(parsed.data)) setSetting(key, value);
  logEvent('admin_settings_updated', { keys: Object.keys(parsed.data) });
  res.json({ ok: true, settings: Object.fromEntries(Object.entries(parsed.data)) });
});

adminRouter.get('/app-name', (_req, res) => {
  res.json({ app_name: getSetting('app_name', 'Nova English AI') });
});
