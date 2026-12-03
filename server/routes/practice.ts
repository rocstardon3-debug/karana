import { Router } from 'express';
import { db } from '../db';
import { addXp, currentUser, getProfile, grantAchievement, requireAuth, touchStreak } from '../auth';
import { evaluateResponse, pronunciationScore } from '../ai';

export const practiceRouter = Router();

type Question = { q: string; options: string[]; answer: number; why?: string };

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function publicQuestions(raw: string) {
  return parseJson<Question[]>(raw, []).map(({ q, options }) => ({ q, options }));
}

function gradeAnswers(raw: string, answers: unknown) {
  const questions = parseJson<Question[]>(raw, []);
  const list = Array.isArray(answers) ? (answers as number[]) : [];
  let score = 0;
  const review = questions.map((question, index) => {
    const chosen = Number(list[index] ?? -1);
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
  return { score, total: questions.length, percent: questions.length ? Math.round((score / questions.length) * 100) : 0, review };
}

/* --------------------------- Speaking practice --------------------------- */

practiceRouter.get('/speaking/scenarios', requireAuth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM speaking_scenarios ORDER BY order_index').all() as Record<string, unknown>[];
  res.json({
    scenarios: rows.map((r) => ({
      ...r,
      follow_ups: parseJson<string[]>(r.follow_ups as string, []),
    })),
  });
});

practiceRouter.post('/speaking/sessions', requireAuth, (req, res) => {
  const user = currentUser(req);
  const scenarioId = req.body?.scenarioId ? Number(req.body.scenarioId) : null;
  const scenarioTitle = String(req.body?.scenarioTitle ?? 'Speaking practice').slice(0, 120);
  const transcript = String(req.body?.transcript ?? '').slice(0, 6000);
  const score = Math.max(0, Math.min(100, Number(req.body?.score ?? 0)));
  const feedback = req.body?.feedback ?? {};
  const info = db
    .prepare('INSERT INTO speaking_sessions (user_id, scenario_id, scenario_title, transcript, score, feedback) VALUES (?, ?, ?, ?, ?, ?)')
    .run(user.id, scenarioId, scenarioTitle, transcript, score, JSON.stringify(feedback));
  if (scenarioId) {
    db.prepare(
      `INSERT INTO learning_progress (user_id, item_type, item_id, status, score, minutes)
       VALUES (?, 'speaking', ?, 'completed', ?, 4)
       ON CONFLICT(user_id, item_type, item_id)
       DO UPDATE SET score = MAX(score, excluded.score), updated_at = datetime('now')`
    ).run(user.id, scenarioId, score);
  }
  addXp(user.id, 15);
  touchStreak(user.id);
  res.status(201).json({ id: info.lastInsertRowid });
});

practiceRouter.get('/speaking/sessions', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = db
    .prepare('SELECT id, scenario_title, transcript, score, feedback, created_at FROM speaking_sessions WHERE user_id = ? ORDER BY id DESC LIMIT 25')
    .all(user.id) as Record<string, unknown>[];
  res.json({ sessions: rows.map((r) => ({ ...r, feedback: parseJson(r.feedback as string, {}) })) });
});

/* ------------------------------- Listening ------------------------------- */

practiceRouter.get('/listening', requireAuth, (_req, res) => {
  const rows = db.prepare('SELECT id, slug, title, level, script, questions FROM listening_items ORDER BY order_index').all() as Record<string, unknown>[];
  res.json({
    items: rows.map((r) => ({ ...r, questions: publicQuestions(r.questions as string) })),
  });
});

practiceRouter.post('/listening/:id/submit', requireAuth, (req, res) => {
  const user = currentUser(req);
  const item = db.prepare('SELECT id, title, questions FROM listening_items WHERE id = ?').get(Number(req.params.id)) as
    | { id: number; title: string; questions: string }
    | undefined;
  if (!item) {
    res.status(404).json({ error: 'Listening exercise not found.' });
    return;
  }
  const result = gradeAnswers(item.questions, req.body?.answers);
  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, status, score, minutes)
     VALUES (?, 'listening', ?, 'completed', ?, 4)
     ON CONFLICT(user_id, item_type, item_id)
     DO UPDATE SET score = MAX(score, excluded.score), updated_at = datetime('now')`
  ).run(user.id, item.id, result.percent);
  addXp(user.id, result.score * 5);
  touchStreak(user.id);
  res.json(result);
});

/* -------------------------------- Reading -------------------------------- */

practiceRouter.get('/reading', requireAuth, (_req, res) => {
  const rows = db.prepare('SELECT id, slug, title, level, passage, questions FROM reading_items ORDER BY order_index').all() as Record<string, unknown>[];
  res.json({
    items: rows.map((r) => ({ ...r, questions: publicQuestions(r.questions as string) })),
  });
});

practiceRouter.post('/reading/:id/submit', requireAuth, (req, res) => {
  const user = currentUser(req);
  const item = db.prepare('SELECT id, questions FROM reading_items WHERE id = ?').get(Number(req.params.id)) as
    | { id: number; questions: string }
    | undefined;
  if (!item) {
    res.status(404).json({ error: 'Reading exercise not found.' });
    return;
  }
  const result = gradeAnswers(item.questions, req.body?.answers);
  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, status, score, minutes)
     VALUES (?, 'reading', ?, 'completed', ?, 5)
     ON CONFLICT(user_id, item_type, item_id)
     DO UPDATE SET score = MAX(score, excluded.score), updated_at = datetime('now')`
  ).run(user.id, item.id, result.percent);
  addXp(user.id, result.score * 5);
  touchStreak(user.id);
  res.json(result);
});

/* -------------------------------- Writing -------------------------------- */

practiceRouter.get('/writing', requireAuth, (_req, res) => {
  const rows = db.prepare('SELECT id, slug, title, level, prompt, tips FROM writing_prompts ORDER BY order_index').all() as Record<string, unknown>[];
  res.json({ prompts: rows.map((r) => ({ ...r, tips: parseJson<string[]>(r.tips as string, []) })) });
});

practiceRouter.post('/writing/:id/submit', requireAuth, async (req, res) => {
  const user = currentUser(req);
  const profile = getProfile(user.id);
  const prompt = db.prepare('SELECT id, title, prompt, level FROM writing_prompts WHERE id = ?').get(Number(req.params.id)) as
    | { id: number; title: string; prompt: string; level: string }
    | undefined;
  if (!prompt) {
    res.status(404).json({ error: 'Writing prompt not found.' });
    return;
  }
  const text = String(req.body?.text ?? '').trim();
  if (text.length < 20) {
    res.status(400).json({ error: 'Write at least a couple of sentences so Nova can give feedback.' });
    return;
  }
  const evaluation = await evaluateResponse({
    prompt: prompt.prompt,
    transcript: text.slice(0, 4000),
    level: profile.level,
    nativeLanguage: profile.native_language,
    kind: 'writing',
  });
  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, status, score, minutes)
     VALUES (?, 'writing', ?, 'completed', ?, 6)
     ON CONFLICT(user_id, item_type, item_id)
     DO UPDATE SET score = MAX(score, excluded.score), updated_at = datetime('now')`
  ).run(user.id, prompt.id, evaluation.score);
  addXp(user.id, 20);
  touchStreak(user.id);
  res.json({ evaluation });
});

/* ----------------------------- Pronunciation ----------------------------- */

practiceRouter.post('/pronunciation/score', requireAuth, (req, res) => {
  const user = currentUser(req);
  const target = String(req.body?.target ?? '').trim();
  const spoken = String(req.body?.spoken ?? '').trim();
  if (!target || !spoken) {
    res.status(400).json({ error: 'Provide the target text and what was heard.' });
    return;
  }
  const result = pronunciationScore(target, spoken);
  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, status, score, minutes)
     VALUES (?, 'pronunciation', 1, 'completed', ?, 2)
     ON CONFLICT(user_id, item_type, item_id)
     DO UPDATE SET score = MAX(score, excluded.score), updated_at = datetime('now')`
  ).run(user.id, result.score);
  addXp(user.id, 5);
  touchStreak(user.id);
  res.json({
    ...result,
    method: 'word-match',
    note: 'Score is a word-match against the speech recogniser transcript, not a phonetic accuracy measurement.',
  });
});

practiceRouter.get('/pronunciation/difficult-words', requireAuth, (req, res) => {
  const user = currentUser(req);
  const words = db
    .prepare(
      `SELECT item_id, MAX(score) AS best FROM learning_progress
       WHERE user_id = ? AND item_type = 'pronunciation_word' GROUP BY item_id ORDER BY best ASC LIMIT 8`
    )
    .all(user.id) as { item_id: number; best: number }[];
  const ids = words.map((w) => w.item_id);
  const details = ids.length
    ? (db
        .prepare(`SELECT id, word, phonetic, meaning, level FROM vocabulary WHERE id IN (${ids.map(() => '?').join(',')})`)
        .all(...ids) as Record<string, unknown>[])
    : [];
  res.json({ difficult: words.map((w) => ({ ...w, ...(details.find((d) => d.id === w.item_id) ?? {}) })) });
});

practiceRouter.post('/pronunciation/word', requireAuth, (req, res) => {
  const user = currentUser(req);
  const wordId = Number(req.body?.wordId ?? 0);
  const score = Math.max(0, Math.min(100, Number(req.body?.score ?? 0)));
  if (!wordId) {
    res.status(400).json({ error: 'Missing word.' });
    return;
  }
  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, status, score, minutes)
     VALUES (?, 'pronunciation_word', ?, 'completed', ?, 1)
     ON CONFLICT(user_id, item_type, item_id)
     DO UPDATE SET score = MAX(score, excluded.score), updated_at = datetime('now')`
  ).run(user.id, wordId, score);
  addXp(user.id, 3);
  grantAchievement(user.id, 'words_10');
  touchStreak(user.id);
  res.json({ ok: true });
});

/* ------------------------------- Grammar log ------------------------------- */

practiceRouter.get('/grammar/history', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = db
    .prepare('SELECT id, original, corrected, natural, explanation, issues, source, created_at FROM grammar_feedback WHERE user_id = ? ORDER BY id DESC LIMIT 20')
    .all(user.id) as Record<string, unknown>[];
  res.json({ history: rows.map((r) => ({ ...r, issues: parseJson(r.issues as string, []) })) });
});
