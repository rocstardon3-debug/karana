import { Router } from 'express';
import { z } from 'zod';
import { db, getSetting } from '../db';
import {
  addXp,
  aiDailyLimit,
  aiUsageToday,
  currentUser,
  getProfile,
  grantAchievement,
  requireAuth,
  touchStreak,
} from '../auth';
import { providerStatus } from '../ai';

export const learningRouter = Router();

type Json = Record<string, unknown> | unknown[];

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

type Question = { q: string; options: string[]; answer: number; why?: string };

function publicQuestions(raw: string): { q: string; options: string[] }[] {
  const questions = parseJson<Question[]>(raw, []);
  return questions.map(({ q, options }) => ({ q, options }));
}

function dayKey(offset = 0) {
  return new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
}

function weeklySeries(userId: number) {
  const days: { date: string; label: string; minutes: number; activities: number }[] = [];
  const progress = db
    .prepare(
      `SELECT date(created_at) AS day, SUM(minutes) AS minutes, COUNT(*) AS activities
       FROM learning_progress WHERE user_id = ? AND created_at >= date('now','-6 days') GROUP BY day`
    )
    .all(userId) as { day: string; minutes: number; activities: number }[];
  const quizzes = db
    .prepare(
      `SELECT date(created_at) AS day, COUNT(*) AS n FROM quiz_results
       WHERE user_id = ? AND created_at >= date('now','-6 days') GROUP BY day`
    )
    .all(userId) as { day: string; n: number }[];
  const speaking = db
    .prepare(
      `SELECT date(created_at) AS day, COUNT(*) AS n FROM speaking_sessions
       WHERE user_id = ? AND created_at >= date('now','-6 days') GROUP BY day`
    )
    .all(userId) as { day: string; n: number }[];

  for (let i = 6; i >= 0; i -= 1) {
    const date = dayKey(i);
    const p = progress.find((row) => row.day === date);
    const q = quizzes.find((row) => row.day === date);
    const s = speaking.find((row) => row.day === date);
    days.push({
      date,
      label: new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short' }),
      minutes: Math.round((p?.minutes ?? 0) + (q?.n ?? 0) * 3 + (s?.n ?? 0) * 4),
      activities: (p?.activities ?? 0) + (q?.n ?? 0) + (s?.n ?? 0),
    });
  }
  return days;
}

function lessonList(userId: number): Array<Record<string, unknown> & { completed: boolean }> {
  const lessons = db
    .prepare(
      `SELECT l.id, l.slug, l.title, l.level, l.skill, l.duration_min, l.summary, l.order_index,
              c.id AS course_id, c.title AS course_title, c.slug AS course_slug, c.accent
       FROM lessons l JOIN courses c ON c.id = l.course_id
       ORDER BY c.order_index, l.order_index`
    )
    .all() as Record<string, unknown>[];
  const done = new Set(
    (db
      .prepare("SELECT item_id FROM learning_progress WHERE user_id = ? AND item_type = 'lesson' AND status = 'completed'")
      .all(userId) as { item_id: number }[]).map((r) => r.item_id)
  );
  return lessons.map((l) => ({ ...l, completed: done.has(l.id as number) }));
}

/* ------------------------------- Dashboard ------------------------------- */

learningRouter.get('/dashboard', requireAuth, (req, res) => {
  const user = currentUser(req);
  const profile = touchStreak(user.id);
  const plan = db
    .prepare('SELECT * FROM learning_plans WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(user.id) as Record<string, unknown> | undefined;
  const lessons = lessonList(user.id);
  const continueLesson =
    lessons.find((l) => l.level === profile.level && !l.completed) ?? lessons.find((l) => !l.completed) ?? lessons[0];

  const words = db.prepare('SELECT * FROM vocabulary ORDER BY id').all() as Record<string, unknown>[];
  const dailyWord = words.length ? words[new Date().getUTCDate() % words.length] : null;

  const quizzes = db
    .prepare(
      `SELECT q.id, q.title, q.level, q.questions, l.title AS lesson_title
       FROM quizzes q LEFT JOIN lessons l ON l.id = q.lesson_id
       WHERE q.level = ? ORDER BY q.id`
    )
    .all(profile.level) as Record<string, unknown>[];
  const challenge = quizzes[new Date().getUTCDate() % Math.max(quizzes.length, 1)] ?? quizzes[0] ?? null;

  const lessonsCompleted = lessons.filter((l) => l.completed).length;
  const speakingCount = (
    db.prepare('SELECT COUNT(*) AS c FROM speaking_sessions WHERE user_id = ?').get(user.id) as { c: number }
  ).c;
  const wordsSaved = (db.prepare('SELECT COUNT(*) AS c FROM saved_words WHERE user_id = ?').get(user.id) as { c: number }).c;
  const quizCount = (db.prepare('SELECT COUNT(*) AS c FROM quiz_results WHERE user_id = ?').get(user.id) as { c: number }).c;
  const minutesToday = (
    db
      .prepare("SELECT COALESCE(SUM(minutes),0) AS m FROM learning_progress WHERE user_id = ? AND date(created_at) = date('now')")
      .get(user.id) as { m: number }
  ).m;
  const weekly = weeklySeries(user.id);
  const weeklyMinutes = weekly.reduce((sum, d) => sum + d.minutes, 0);
  const earned = db
    .prepare(
      `SELECT a.code, a.title, a.description, a.icon, ua.earned_at FROM user_achievements ua
       JOIN achievements a ON a.id = ua.achievement_id WHERE ua.user_id = ? ORDER BY ua.earned_at DESC LIMIT 4`
    )
    .all(user.id);
  const announcement = db
    .prepare('SELECT title, body FROM announcements WHERE active = 1 ORDER BY id DESC LIMIT 1')
    .get() as { title: string; body: string } | undefined;
  const usage = { used: aiUsageToday(user.id), limit: aiDailyLimit(profile.plan) };

  res.json({
    profile,
    plan: plan
      ? { ...plan, focus_areas: parseJson<string[]>(plan.focus_areas as string, []) }
      : null,
    continueLesson: continueLesson ?? null,
    dailyWord: dailyWord
      ? {
          ...dailyWord,
          translations: parseJson(dailyWord.translations as string, {}),
          synonyms: parseJson(dailyWord.synonyms as string, []),
          antonyms: parseJson(dailyWord.antonyms as string, []),
        }
      : null,
    dailyChallenge: challenge ? { id: challenge.id, title: challenge.title, level: challenge.level, questionCount: parseJson<Question[]>(challenge.questions as string, []).length } : null,
    stats: {
      lessonsCompleted,
      totalLessons: lessons.length,
      speakingSessions: speakingCount,
      wordsSaved,
      quizzesTaken: quizCount,
      minutesToday,
      weeklyMinutes,
      streak: profile.streak,
      longestStreak: profile.longest_streak,
      xp: profile.xp,
      level: profile.level,
      dailyTarget: profile.daily_minutes,
    },
    weekly,
    achievements: earned,
    announcement: announcement ?? null,
    ai: providerStatus(),
    usage,
    banner: getSetting('announcement_banner', ''),
  });
});

/* -------------------------------- Courses -------------------------------- */

learningRouter.get('/courses', requireAuth, (req, res) => {
  const user = currentUser(req);
  const courses = db.prepare('SELECT * FROM courses ORDER BY order_index').all() as Record<string, unknown>[];
  const lessons = lessonList(user.id);
  const quizzes = db.prepare('SELECT id, lesson_id FROM quizzes').all() as { id: number; lesson_id: number | null }[];
  const results = db
    .prepare('SELECT quiz_id, MAX(score) AS best FROM quiz_results WHERE user_id = ? GROUP BY quiz_id')
    .all(user.id) as { quiz_id: number; best: number }[];

  res.json({
    courses: courses.map((course) => {
      const courseLessons = lessons
        .filter((l) => l.course_id === course.id)
        .map((l) => {
          const quiz = quizzes.find((q) => q.lesson_id === l.id);
          return { ...l, quizId: quiz?.id ?? null, bestScore: quiz ? results.find((r) => r.quiz_id === quiz.id)?.best ?? null : null };
        });
      const completed = courseLessons.filter((l) => l.completed).length;
      return {
        ...course,
        lessons: courseLessons,
        completed,
        total: courseLessons.length,
        progress: courseLessons.length ? Math.round((completed / courseLessons.length) * 100) : 0,
      };
    }),
  });
});

learningRouter.get('/lessons/:slug', requireAuth, (req, res) => {
  const user = currentUser(req);
  const lesson = db
    .prepare(
      `SELECT l.*, c.title AS course_title, c.slug AS course_slug, c.accent FROM lessons l
       JOIN courses c ON c.id = l.course_id WHERE l.slug = ?`
    )
    .get(req.params.slug) as Record<string, unknown> | undefined;
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }
  const quiz = db.prepare('SELECT id, title, questions FROM quizzes WHERE lesson_id = ?').get(lesson.id) as
    | { id: number; title: string; questions: string }
    | undefined;
  const progress = db
    .prepare("SELECT status, score FROM learning_progress WHERE user_id = ? AND item_type = 'lesson' AND item_id = ?")
    .get(user.id, lesson.id);
  res.json({
    lesson: { ...lesson, content: parseJson<Json>(lesson.content as string, {}) },
    quiz: quiz ? { id: quiz.id, title: quiz.title, questions: publicQuestions(quiz.questions) } : null,
    progress: progress ?? null,
  });
});

learningRouter.post('/lessons/:id/complete', requireAuth, (req, res) => {
  const user = currentUser(req);
  const lessonId = Number(req.params.id);
  const minutes = Math.max(1, Math.min(60, Number(req.body?.minutes ?? 8)));
  const lesson = db.prepare('SELECT id, title FROM lessons WHERE id = ?').get(lessonId) as
    | { id: number; title: string }
    | undefined;
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }
  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, status, minutes)
     VALUES (?, 'lesson', ?, 'completed', ?)
     ON CONFLICT(user_id, item_type, item_id)
     DO UPDATE SET status = 'completed', minutes = excluded.minutes, updated_at = datetime('now')`
  ).run(user.id, lessonId, minutes);
  addXp(user.id, 20);
  grantAchievement(user.id, 'first_step');
  const profile = touchStreak(user.id);
  const completed = (
    db
      .prepare("SELECT COUNT(*) AS c FROM learning_progress WHERE user_id = ? AND item_type = 'lesson' AND status = 'completed'")
      .get(user.id) as { c: number }
  ).c;
  res.json({ ok: true, xp: profile.xp, streak: profile.streak, lessonsCompleted: completed });
});

/* -------------------------------- Quizzes -------------------------------- */

learningRouter.get('/quizzes/:id', requireAuth, (req, res) => {
  const quiz = db
    .prepare('SELECT q.id, q.title, q.level, q.questions, l.title AS lesson_title FROM quizzes q LEFT JOIN lessons l ON l.id = q.lesson_id WHERE q.id = ?')
    .get(Number(req.params.id)) as Record<string, unknown> | undefined;
  if (!quiz) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  res.json({ quiz: { ...quiz, questions: publicQuestions(quiz.questions as string) } });
});

learningRouter.post('/quizzes/:id/submit', requireAuth, (req, res) => {
  const user = currentUser(req);
  const quizId = Number(req.params.id);
  const quiz = db.prepare('SELECT id, questions FROM quizzes WHERE id = ?').get(quizId) as
    | { id: number; questions: string }
    | undefined;
  if (!quiz) {
    res.status(404).json({ error: 'Quiz not found.' });
    return;
  }
  const answers = Array.isArray(req.body?.answers) ? (req.body.answers as number[]) : [];
  const questions = parseJson<Question[]>(quiz.questions, []);
  let score = 0;
  const review = questions.map((question, index) => {
    const chosen = Number(answers[index] ?? -1);
    const correct = chosen === question.answer;
    if (correct) score += 1;
    return {
      question: question.q,
      chosen: question.options[chosen] ?? null,
      correctAnswer: question.options[question.answer] ?? null,
      correct,
      why: question.why ?? null,
    };
  });
  const total = questions.length;
  const percent = total ? Math.round((score / total) * 100) : 0;
  const passed = percent >= 60;
  db.prepare('INSERT INTO quiz_results (user_id, quiz_id, score, total, passed, answers) VALUES (?, ?, ?, ?, ?, ?)').run(
    user.id,
    quizId,
    score,
    total,
    passed ? 1 : 0,
    JSON.stringify(answers)
  );
  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, status, score, minutes)
     VALUES (?, 'quiz', ?, 'completed', ?, 3)
     ON CONFLICT(user_id, item_type, item_id)
     DO UPDATE SET score = MAX(score, excluded.score), updated_at = datetime('now')`
  ).run(user.id, quizId, percent);
  addXp(user.id, score * 5);
  touchStreak(user.id);
  res.json({ score, total, percent, passed, review });
});

/* ------------------------------- Vocabulary ------------------------------- */

learningRouter.get('/vocabulary', requireAuth, (req, res) => {
  const user = currentUser(req);
  const level = typeof req.query.level === 'string' && req.query.level !== 'all' ? req.query.level : null;
  const category = typeof req.query.category === 'string' && req.query.category !== 'all' ? req.query.category : null;
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const savedOnly = req.query.saved === '1';

  const rows = db.prepare('SELECT * FROM vocabulary ORDER BY word').all() as Record<string, unknown>[];
  const saved = new Set(
    (db.prepare('SELECT vocabulary_id FROM saved_words WHERE user_id = ?').all(user.id) as { vocabulary_id: number }[]).map(
      (r) => r.vocabulary_id
    )
  );
  const items = rows
    .filter((w) => (level ? w.level === level : true))
    .filter((w) => (category ? w.category === category : true))
    .filter((w) => (search ? String(w.word).toLowerCase().includes(search) || String(w.meaning).toLowerCase().includes(search) : true))
    .filter((w) => (savedOnly ? saved.has(w.id as number) : true))
    .map((w) => ({
      ...w,
      translations: parseJson(w.translations as string, {}),
      synonyms: parseJson(w.synonyms as string, []),
      antonyms: parseJson(w.antonyms as string, []),
      saved: saved.has(w.id as number),
    }));
  const categories = Array.from(new Set(rows.map((w) => String(w.category)))).sort();
  res.json({ vocabulary: items, categories, savedCount: saved.size });
});

learningRouter.get('/vocabulary/daily', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = db.prepare('SELECT * FROM vocabulary ORDER BY id').all() as Record<string, unknown>[];
  if (!rows.length) {
    res.json({ word: null });
    return;
  }
  const start = new Date(Date.UTC(new Date().getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((Date.now() - start.getTime()) / 86_400_000);
  const word = rows[dayOfYear % rows.length];
  const saved = db.prepare('SELECT 1 FROM saved_words WHERE user_id = ? AND vocabulary_id = ?').get(user.id, word.id);
  res.json({
    word: {
      ...word,
      translations: parseJson(word.translations as string, {}),
      synonyms: parseJson(word.synonyms as string, []),
      antonyms: parseJson(word.antonyms as string, []),
      saved: Boolean(saved),
    },
  });
});

learningRouter.post('/vocabulary/:id/save', requireAuth, (req, res) => {
  const user = currentUser(req);
  const id = Number(req.params.id);
  const word = db.prepare('SELECT id FROM vocabulary WHERE id = ?').get(id);
  if (!word) {
    res.status(404).json({ error: 'Word not found.' });
    return;
  }
  const existing = db.prepare('SELECT 1 FROM saved_words WHERE user_id = ? AND vocabulary_id = ?').get(user.id, id);
  if (existing) {
    db.prepare('DELETE FROM saved_words WHERE user_id = ? AND vocabulary_id = ?').run(user.id, id);
  } else {
    db.prepare('INSERT INTO saved_words (user_id, vocabulary_id) VALUES (?, ?)').run(user.id, id);
    addXp(user.id, 5);
    const count = (db.prepare('SELECT COUNT(*) AS c FROM saved_words WHERE user_id = ?').get(user.id) as { c: number }).c;
    if (count >= 10) grantAchievement(user.id, 'words_10');
    if (count >= 50) grantAchievement(user.id, 'words_50');
  }
  const count = (db.prepare('SELECT COUNT(*) AS c FROM saved_words WHERE user_id = ?').get(user.id) as { c: number }).c;
  res.json({ saved: !existing, savedCount: count });
});

learningRouter.get('/vocabulary/quiz', requireAuth, (req, res) => {
  const level = typeof req.query.level === 'string' && req.query.level !== 'all' ? req.query.level : null;
  const rows = db.prepare('SELECT id, word, meaning, level FROM vocabulary').all() as {
    id: number;
    word: string;
    meaning: string;
    level: string;
  }[];
  const pool = level ? rows.filter((r) => r.level === level) : rows;
  if (pool.length < 4) {
    res.json({ questions: [] });
    return;
  }
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 6);
  const questions = shuffled.map((word) => {
    const distractors = pool
      .filter((r) => r.id !== word.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((r) => r.meaning);
    const options = [word.meaning, ...distractors].sort(() => Math.random() - 0.5);
    return { id: word.id, word: word.word, options };
  });
  res.json({ questions });
});

learningRouter.post('/vocabulary/quiz/submit', requireAuth, (req, res) => {
  const user = currentUser(req);
  const answers = (req.body?.answers ?? []) as { id: number; choice: string }[];
  if (!Array.isArray(answers) || !answers.length) {
    res.status(400).json({ error: 'No answers submitted.' });
    return;
  }
  let score = 0;
  const review = answers.map((entry) => {
    const word = db.prepare('SELECT id, word, meaning FROM vocabulary WHERE id = ?').get(Number(entry.id)) as
      | { id: number; word: string; meaning: string }
      | undefined;
    const correct = Boolean(word && word.meaning === entry.choice);
    if (correct) score += 1;
    return { word: word?.word ?? '', correct, correctAnswer: word?.meaning ?? '' };
  });
  const percent = Math.round((score / answers.length) * 100);
  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, status, score, minutes)
     VALUES (?, 'vocabulary_quiz', 1, 'completed', ?, 3)
     ON CONFLICT(user_id, item_type, item_id)
     DO UPDATE SET score = MAX(score, excluded.score), updated_at = datetime('now')`
  ).run(user.id, percent);
  addXp(user.id, score * 5);
  touchStreak(user.id);
  res.json({ score, total: answers.length, percent, review });
});

/* ------------------------------- Progress ------------------------------- */

learningRouter.get('/progress', requireAuth, (req, res) => {
  const user = currentUser(req);
  const profile = getProfile(user.id);
  const weekly = weeklySeries(user.id);
  const speaking = db
    .prepare('SELECT COUNT(*) AS sessions, COALESCE(AVG(score),0) AS avg FROM speaking_sessions WHERE user_id = ?')
    .get(user.id) as { sessions: number; avg: number };
  const grammar = db
    .prepare('SELECT COUNT(*) AS checks FROM grammar_feedback WHERE user_id = ?')
    .get(user.id) as { checks: number };
  const quizzes = db
    .prepare('SELECT COUNT(*) AS taken, COALESCE(AVG(CAST(score AS REAL) / NULLIF(total,0) * 100),0) AS avg FROM quiz_results WHERE user_id = ?')
    .get(user.id) as { taken: number; avg: number };
  const bySkill = db
    .prepare(
      `SELECT item_type, COUNT(*) AS count, COALESCE(AVG(score),0) AS avg FROM learning_progress
       WHERE user_id = ? GROUP BY item_type`
    )
    .all(user.id) as { item_type: string; count: number; avg: number }[];
  const wordsSaved = (db.prepare('SELECT COUNT(*) AS c FROM saved_words WHERE user_id = ?').get(user.id) as { c: number }).c;
  const lessonsCompleted = (
    db
      .prepare("SELECT COUNT(*) AS c FROM learning_progress WHERE user_id = ? AND item_type = 'lesson' AND status = 'completed'")
      .get(user.id) as { c: number }
  ).c;
  const totalLessons = (db.prepare('SELECT COUNT(*) AS c FROM lessons').get() as { c: number }).c;
  const monthly = db
    .prepare(
      `SELECT COALESCE(SUM(minutes),0) AS minutes, COUNT(*) AS activities FROM learning_progress
       WHERE user_id = ? AND created_at >= date('now','-29 days')`
    )
    .get(user.id) as { minutes: number; activities: number };
  const recent = db
    .prepare(
      `SELECT item_type, item_id, score, minutes, created_at FROM learning_progress
       WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`
    )
    .all(user.id) as Record<string, unknown>[];
  const achievements = db
    .prepare(
      `SELECT a.code, a.title, a.description, a.icon, a.threshold, ua.earned_at FROM achievements a
       LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ?
       ORDER BY a.threshold`
    )
    .all(user.id) as Record<string, unknown>[];

  res.json({
    profile,
    summary: {
      lessonsCompleted,
      totalLessons,
      wordsSaved,
      speakingSessions: speaking.sessions,
      speakingScore: Math.round(speaking.avg),
      grammarChecks: grammar.checks,
      quizzesTaken: quizzes.taken,
      quizAverage: Math.round(quizzes.avg),
      weeklyMinutes: weekly.reduce((s, d) => s + d.minutes, 0),
      monthlyMinutes: monthly.minutes,
      monthlyActivities: monthly.activities,
      streak: profile.streak,
      longestStreak: profile.longest_streak,
      xp: profile.xp,
      dailyTarget: profile.daily_minutes,
    },
    weekly,
    bySkill,
    recent,
    achievements: achievements.map((a) => ({ ...a, earned: Boolean(a.earned_at) })),
  });
});

learningRouter.get('/achievements', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = db
    .prepare(
      `SELECT a.*, ua.earned_at FROM achievements a
       LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ?
       ORDER BY a.threshold`
    )
    .all(user.id) as Record<string, unknown>[];
  res.json({ achievements: rows.map((r) => ({ ...r, earned: Boolean(r.earned_at) })) });
});

/* ----------------------------- Conversations ----------------------------- */

learningRouter.get('/conversations', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = db
    .prepare(
      `SELECT c.id, c.mode, c.title, c.created_at, c.updated_at,
        (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count
       FROM conversations c WHERE c.user_id = ? ORDER BY c.updated_at DESC LIMIT 40`
    )
    .all(user.id);
  res.json({ conversations: rows });
});

learningRouter.get('/conversations/:id', requireAuth, (req, res) => {
  const user = currentUser(req);
  const conversation = db
    .prepare('SELECT id, mode, title, created_at FROM conversations WHERE id = ? AND user_id = ?')
    .get(Number(req.params.id), user.id);
  if (!conversation) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }
  const messages = db
    .prepare('SELECT id, role, content, corrections, created_at FROM messages WHERE conversation_id = ? ORDER BY id')
    .all(Number(req.params.id)) as Record<string, unknown>[];
  res.json({
    conversation,
    messages: messages.map((m) => ({ ...m, corrections: parseJson(m.corrections as string, []) })),
  });
});

learningRouter.post('/conversations', requireAuth, (req, res) => {
  const user = currentUser(req);
  const mode = z.enum(['teacher', 'speaking', 'grammar', 'interview']).safeParse(req.body?.mode);
  const info = db
    .prepare('INSERT INTO conversations (user_id, mode, title) VALUES (?, ?, ?)')
    .run(user.id, mode.success ? mode.data : 'teacher', 'New conversation');
  res.status(201).json({ id: info.lastInsertRowid });
});

learningRouter.delete('/conversations/:id', requireAuth, (req, res) => {
  const user = currentUser(req);
  const info = db.prepare('DELETE FROM conversations WHERE id = ? AND user_id = ?').run(Number(req.params.id), user.id);
  res.json({ deleted: info.changes > 0 });
});

/* -------------------------------- Settings -------------------------------- */

learningRouter.get('/settings', requireAuth, (req, res) => {
  const user = currentUser(req);
  const profile = getProfile(user.id);
  res.json({
    profile,
    ai: providerStatus(),
    app: {
      name: getSetting('app_name', 'Nova English AI'),
      tagline: getSetting('tagline', 'Your Personal AI English Teacher'),
    },
    google: { configured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) },
    payments: { configured: Boolean(process.env.STRIPE_SECRET_KEY) },
  });
});
