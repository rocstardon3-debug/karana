import express, { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { consumeAiUsage, currentUser, getProfile, logEvent, requireAuth } from '../auth';
import {
  evaluateResponse,
  grammarCheck,
  providerStatus,
  synthesizeSpeech,
  transcribeAudio,
  translate,
  tutorReply,
  voiceSettings,
} from '../ai';

export const aiRouter = Router();

const LANGUAGES = ['telugu', 'hindi', 'tamil', 'kannada', 'malayalam', 'english'] as const;

aiRouter.get('/status', (_req, res) => {
  res.json({ provider: providerStatus(), voice: voiceSettings() });
});

/* --------------------------------- Tutor --------------------------------- */

const tutorSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  mode: z.enum(['teacher', 'speaking', 'grammar', 'interview']).default('teacher'),
  conversationId: z.number().int().positive().optional(),
  englishOnly: z.boolean().optional(),
  nativeLanguage: z.enum(LANGUAGES).optional(),
});

aiRouter.post('/tutor', requireAuth, async (req, res) => {
  const user = currentUser(req);
  const profile = getProfile(user.id);
  const parsed = tutorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please send a message between 1 and 2000 characters.' });
    return;
  }
  const { message, mode, englishOnly } = parsed.data;

  const quota = consumeAiUsage(user.id, profile.plan);
  if (!quota.allowed) {
    res.status(429).json({
      error: `You have reached today's AI limit (${quota.limit} messages on the ${profile.plan} plan). Upgrade to Premium for more practice.`,
      code: 'QUOTA',
      usage: quota,
    });
    return;
  }

  let conversationId = parsed.data.conversationId;
  if (conversationId) {
    const owned = db.prepare('SELECT id FROM conversations WHERE id = ? AND user_id = ?').get(conversationId, user.id);
    if (!owned) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
  } else {
    const info = db
      .prepare('INSERT INTO conversations (user_id, mode, title) VALUES (?, ?, ?)')
      .run(user.id, mode, message.slice(0, 60));
    conversationId = Number(info.lastInsertRowid);
  }

  const history = (
    db
      .prepare('SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 14')
      .all(conversationId) as { role: 'user' | 'assistant'; content: string }[]
  ).reverse();

  db.prepare('INSERT INTO messages (conversation_id, user_id, role, content) VALUES (?, ?, ?, ?)').run(
    conversationId,
    user.id,
    'user',
    message
  );

  try {
    const reply = await tutorReply({
      mode,
      level: profile.level,
      nativeLanguage: parsed.data.nativeLanguage ?? profile.native_language,
      history,
      userText: message,
      englishOnly: englishOnly ?? profile.english_only === 1,
    });

    const assistantText = [
      reply.reply,
      reply.followUp ? `\n${reply.followUp}` : '',
    ]
      .join('')
      .trim();

    const info = db
      .prepare('INSERT INTO messages (conversation_id, user_id, role, content, corrections) VALUES (?, ?, ?, ?, ?)')
      .run(conversationId, user.id, 'assistant', assistantText, JSON.stringify(reply.corrections ?? []));
    db.prepare("UPDATE conversations SET updated_at = datetime('now'), mode = ? WHERE id = ?").run(mode, conversationId);

    res.json({
      conversationId,
      messageId: info.lastInsertRowid,
      reply: assistantText,
      corrections: reply.corrections,
      vocabulary: reply.vocabulary,
      nativeExplanation: reply.nativeExplanation,
      encouragement: reply.encouragement,
      followUp: reply.followUp,
      usage: quota,
    });
  } catch (error) {
    const message_ = error instanceof Error ? error.message : 'AI request failed';
    logEvent('ai_tutor_error', { userId: user.id, message: message_ });
    if (message_ === 'AI_NOT_CONFIGURED') {
      res.status(503).json({
        error:
          'Nova AI is not connected yet. Add OPENAI_API_KEY (and optionally OPENAI_BASE_URL, OPENAI_MODEL) in Settings → Environment variables, then restart the app.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }
    res.status(502).json({ error: 'Nova could not reach the AI provider. Please try again.', code: 'AI_ERROR' });
  }
});

/* -------------------------------- Grammar -------------------------------- */

aiRouter.post('/grammar', requireAuth, async (req, res) => {
  const user = currentUser(req);
  const profile = getProfile(user.id);
  const text = String(req.body?.text ?? '').trim();
  if (text.length < 2) {
    res.status(400).json({ error: 'Enter a sentence to check.' });
    return;
  }
  if (text.length > 2000) {
    res.status(400).json({ error: 'Please keep sentences under 2000 characters.' });
    return;
  }
  const quota = consumeAiUsage(user.id, profile.plan);
  if (!quota.allowed && providerStatus().configured) {
    res.status(429).json({ error: 'Daily AI limit reached. Try again tomorrow or upgrade to Premium.', code: 'QUOTA', usage: quota });
    return;
  }
  try {
    const result = await grammarCheck({ text, level: profile.level, nativeLanguage: profile.native_language });
    const info = db
      .prepare(
        `INSERT INTO grammar_feedback (user_id, original, corrected, natural, explanation, issues, source)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(user.id, result.original, result.corrected, result.improved, result.explanation, JSON.stringify(result.issues), result.source);
    res.json({ id: info.lastInsertRowid, ...result, usage: quota });
  } catch (error) {
    logEvent('grammar_error', { userId: user.id, message: error instanceof Error ? error.message : 'unknown' });
    res.status(502).json({ error: 'Grammar check failed. Please try again.' });
  }
});

/* ------------------------------- Evaluation ------------------------------- */

aiRouter.post('/evaluate', requireAuth, async (req, res) => {
  const user = currentUser(req);
  const profile = getProfile(user.id);
  const prompt = String(req.body?.prompt ?? '').slice(0, 1200);
  const transcript = String(req.body?.transcript ?? '').slice(0, 4000);
  const kind = req.body?.kind === 'writing' ? 'writing' : 'speaking';
  if (!transcript.trim()) {
    res.status(400).json({ error: 'Record or type an answer first.' });
    return;
  }
  const quota = consumeAiUsage(user.id, profile.plan);
  if (!quota.allowed && providerStatus().configured) {
    res.status(429).json({ error: 'Daily AI limit reached.', code: 'QUOTA', usage: quota });
    return;
  }
  try {
    const evaluation = await evaluateResponse({
      prompt,
      transcript,
      level: profile.level,
      nativeLanguage: profile.native_language,
      kind,
    });
    res.json({ evaluation, usage: quota });
  } catch (error) {
    logEvent('evaluate_error', { userId: user.id, message: error instanceof Error ? error.message : 'unknown' });
    res.status(502).json({ error: 'Nova could not evaluate that answer. Please try again.' });
  }
});

/* ------------------------------- Translation ------------------------------- */

aiRouter.post('/translate', requireAuth, async (req, res) => {
  const profile = getProfile(currentUser(req).id);
  const text = String(req.body?.text ?? '').trim();
  const from = LANGUAGES.includes(req.body?.from) ? req.body.from : 'english';
  const to = LANGUAGES.includes(req.body?.to) ? req.body.to : 'telugu';
  if (!text) {
    res.status(400).json({ error: 'Enter text to translate.' });
    return;
  }
  if (text.length > 1200) {
    res.status(400).json({ error: 'Please keep text under 1200 characters.' });
    return;
  }
  try {
    const result = await translate({ text, from, to, nativeLanguage: profile.native_language });
    res.json({ ...result, from, to });
  } catch (error) {
    logEvent('translate_error', { message: error instanceof Error ? error.message : 'unknown' });
    res.status(502).json({ error: 'Translation failed. Please try again.' });
  }
});

/* ---------------------------------- Audio ---------------------------------- */

aiRouter.post('/tts', requireAuth, async (req, res) => {
  const text = String(req.body?.text ?? '').trim();
  const speed = Math.min(1.5, Math.max(0.5, Number(req.body?.speed ?? 1)));
  if (!text) {
    res.status(400).json({ error: 'No text to speak.' });
    return;
  }
  if (!providerStatus().configured) {
    res.status(503).json({
      error: 'Server voice is not configured. Nova uses your device speech voice until OPENAI_API_KEY is added.',
      code: 'TTS_NOT_CONFIGURED',
    });
    return;
  }
  try {
    const audio = await synthesizeSpeech(text, 'nova', speed);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    res.send(audio);
  } catch (error) {
    logEvent('tts_error', { message: error instanceof Error ? error.message : 'unknown' });
    res.status(502).json({ error: 'Voice generation failed. Falling back to your device voice.' });
  }
});

aiRouter.post('/stt', requireAuth, express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '12mb' }), async (req, res) => {
  const body = req.body as Buffer;
  if (!Buffer.isBuffer(body) || body.length < 1200) {
    res.status(400).json({ error: 'No audio received. Hold the microphone a little longer.' });
    return;
  }
  if (!providerStatus().configured) {
    res.status(503).json({
      error: 'Server speech recognition is not configured. Your browser speech recognition is used instead.',
      code: 'STT_NOT_CONFIGURED',
    });
    return;
  }
  try {
    const text = await transcribeAudio(body, req.headers['content-type'] || 'audio/webm');
    res.json({ text });
  } catch (error) {
    logEvent('stt_error', { message: error instanceof Error ? error.message : 'unknown' });
    res.status(502).json({ error: 'Could not transcribe that recording. Please try again.' });
  }
});

/* ---------------------------- Conversation list ---------------------------- */

aiRouter.get('/usage', requireAuth, (req, res) => {
  const profile = getProfile(currentUser(req).id);
  res.json({ usage: consumeAiUsage(profile.user_id, profile.plan, true) });
});
