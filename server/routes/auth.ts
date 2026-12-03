import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { db, getSetting } from '../db';
import {
  clearAuthCookie,
  consumeAiUsage,
  currentUser,
  ensureAdminSeed,
  findUserForLogin,
  getProfile,
  hashPassword,
  logEvent,
  requireAuth,
  serializeUser,
  setAuthCookie,
  signToken,
  touchStreak,
  verifyPassword,
} from '../auth';
import { providerStatus, voiceSettings } from '../ai';
import type { AuthUser } from '../auth';

export const authRouter = Router();
export const accountRouter = Router();

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or name.'),
  password: z.string().min(1, 'Enter your password.'),
});

function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function appBaseUrl(req: { protocol: string; get: (h: string) => string | undefined }) {
  return process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
}

function createUserWithProfile(name: string, email: string, passwordHash: string) {
  const info = db
    .prepare('INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)')
    .run(email.toLowerCase(), passwordHash, name, 'user');
  const userId = info.lastInsertRowid as number;
  db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(userId);
  db.prepare("INSERT INTO subscriptions (user_id, plan, status, provider) VALUES (?, 'free', 'active', 'none')").run(userId);
  return userId;
}

/* ------------------------------- Sign up ------------------------------- */

authRouter.post('/signup', (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid details.' });
    return;
  }
  const { name, email, password } = parsed.data;
  const exists = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email);
  if (exists) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    return;
  }
  const userId = createUserWithProfile(name, email, hashPassword(password));
  const user = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(userId) as AuthUser;
  setAuthCookie(res, signToken(userId));
  touchStreak(userId);
  logEvent('auth.signup', { userId });
  res.status(201).json({ user: serializeUser(user) });
});

/* -------------------------------- Login -------------------------------- */

authRouter.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid details.' });
    return;
  }
  const candidates = findUserForLogin(parsed.data.identifier);
  const match = candidates.find((c) => verifyPassword(parsed.data.password, c.password_hash));
  if (!match) {
    logEvent('auth.login_failed', { identifier: parsed.data.identifier.slice(0, 3) + '***' });
    res.status(401).json({ error: 'Incorrect email/name or password. Please try again.' });
    return;
  }
  const user: AuthUser = { id: match.id, email: match.email, name: match.name, role: match.role };
  setAuthCookie(res, signToken(user.id));
  touchStreak(user.id);
  logEvent('auth.login', { userId: user.id });
  res.json({ user: serializeUser(user) });
});

authRouter.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

authRouter.get('/me', (req, res) => {
  const user = (req as unknown as { user?: AuthUser }).user;
  const session = require('../auth').getUserFromRequest(req) as AuthUser | null;
  const active = user ?? session;
  if (!active) {
    res.status(401).json({ error: 'Not signed in.' });
    return;
  }
  res.json({ user: serializeUser(active), ai: providerStatus() });
});

/* ----------------------------- Password reset ----------------------------- */

authRouter.post('/forgot-password', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  if (!email) {
    res.status(400).json({ error: 'Enter your email address.' });
    return;
  }
  const user = db.prepare('SELECT id FROM users WHERE lower(email) = lower(?)').get(email) as
    | { id: number }
    | undefined;
  const generic = { message: 'If that email is registered, a password reset link has been created.' };
  if (!user) {
    res.json(generic);
    return;
  }
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO password_resets (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, user.id, expires);
  logEvent('auth.password_reset_requested', { userId: user.id });
  const resetUrl = `/reset-password?token=${token}`;
  const mailConfigured = Boolean(process.env.SMTP_URL || process.env.RESEND_API_KEY);
  res.json({
    ...generic,
    emailSent: mailConfigured,
    ...(mailConfigured
      ? {}
      : {
          resetUrl,
          notice:
            'Email delivery is not configured on this deployment, so your reset link is shown here. Add SMTP_URL or RESEND_API_KEY to send reset emails automatically.',
        }),
  });
});

authRouter.post('/reset-password', (req, res) => {
  const token = String(req.body?.token ?? '');
  const password = String(req.body?.password ?? '');
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }
  const row = db.prepare('SELECT token, user_id, expires_at, used FROM password_resets WHERE token = ?').get(token) as
    | { token: string; user_id: number; expires_at: string; used: number }
    | undefined;
  if (!row || row.used || new Date(row.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'This reset link is invalid or has expired. Please request a new one.' });
    return;
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), row.user_id);
  db.prepare('UPDATE password_resets SET used = 1 WHERE token = ?').run(token);
  logEvent('auth.password_reset_completed', { userId: row.user_id });
  res.json({ ok: true, message: 'Password updated. You can sign in now.' });
});

/* ------------------------------ Google OAuth ------------------------------ */

authRouter.get('/google/status', (_req, res) => {
  res.json({ configured: googleConfigured() });
});

authRouter.get('/google', (req, res) => {
  if (!googleConfigured()) {
    res.status(503).json({
      error:
        'Google sign-in is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Settings → Environment variables to enable it.',
      requiredEnvironment: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    });
    return;
  }
  const state = crypto.randomBytes(16).toString('hex');
  res.cookie('nova_oauth_state', state, { httpOnly: true, sameSite: 'lax', maxAge: 10 * 60 * 1000, path: '/' });
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID as string,
    redirect_uri: `${appBaseUrl(req)}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

authRouter.get('/google/callback', async (req, res) => {
  const code = String(req.query.code ?? '');
  const state = String(req.query.state ?? '');
  const cookies = (req as unknown as { cookies?: Record<string, string> }).cookies ?? {};
  if (!googleConfigured()) {
    res.redirect('/login?error=google_not_configured');
    return;
  }
  if (!code || !state || state !== cookies.nova_oauth_state) {
    res.redirect('/login?error=google_state_mismatch');
    return;
  }
  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID as string,
        client_secret: process.env.GOOGLE_CLIENT_SECRET as string,
        redirect_uri: `${appBaseUrl(req)}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) throw new Error(`token ${tokenRes.status}`);
    const tokens = (await tokenRes.json()) as { access_token?: string };
    const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoRes.ok) throw new Error(`userinfo ${infoRes.status}`);
    const info = (await infoRes.json()) as { email?: string; name?: string };
    if (!info.email) throw new Error('no email');

    const email = info.email.toLowerCase();
    let user = db.prepare('SELECT id, email, name, role FROM users WHERE lower(email) = ?').get(email) as
      | AuthUser
      | undefined;
    if (!user) {
      const userId = createUserWithProfile(info.name || email.split('@')[0], email, hashPassword(crypto.randomBytes(24).toString('hex')));
      user = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(userId) as AuthUser;
    }
    setAuthCookie(res, signToken(user.id));
    touchStreak(user.id);
    res.redirect('/');
  } catch (err) {
    logEvent('auth.google_error', { message: (err as Error).message });
    res.redirect('/login?error=google_failed');
  }
});

/* --------------------------- Account & profile --------------------------- */

const profileSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  nativeLanguage: z.enum(['telugu', 'hindi', 'tamil', 'kannada', 'malayalam', 'english']).optional(),
  level: z.enum(['beginner', 'elementary', 'intermediate', 'advanced']).optional(),
  goal: z
    .enum(['speak_fluently', 'improve_grammar', 'improve_pronunciation', 'improve_vocabulary', 'interview_prep'])
    .optional(),
  dailyMinutes: z.number().int().min(5).max(120).optional(),
  theme: z.enum(['light', 'dark']).optional(),
  voiceSpeed: z.number().min(0.5).max(1.5).optional(),
  accent: z.enum(['american', 'british', 'indian']).optional(),
  englishOnly: z.boolean().optional(),
  reminders: z.boolean().optional(),
});

accountRouter.patch('/profile', requireAuth, (req, res) => {
  const user = currentUser(req);
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile details.' });
    return;
  }
  const d = parsed.data;
  if (d.name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(d.name, user.id);
  const fields: string[] = [];
  const values: (string | number)[] = [];
  const map: Record<string, string | number | boolean | undefined> = {
    native_language: d.nativeLanguage,
    level: d.level,
    goal: d.goal,
    daily_minutes: d.dailyMinutes,
    theme: d.theme,
    voice_speed: d.voiceSpeed,
    accent: d.accent,
    english_only: d.englishOnly === undefined ? undefined : d.englishOnly ? 1 : 0,
    reminders: d.reminders === undefined ? undefined : d.reminders ? 1 : 0,
  };
  for (const [column, value] of Object.entries(map)) {
    if (value !== undefined) {
      fields.push(`${column} = ?`);
      values.push(value as string | number);
    }
  }
  getProfile(user.id);
  if (fields.length) {
    db.prepare(`UPDATE profiles SET ${fields.join(', ')}, updated_at = datetime('now') WHERE user_id = ?`).run(
      ...values,
      user.id
    );
  }
  const refreshed = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(user.id) as AuthUser;
  res.json({ user: serializeUser(refreshed) });
});

accountRouter.post('/onboarding', requireAuth, (req, res) => {
  const user = currentUser(req);
  const parsed = z
    .object({
      nativeLanguage: z.enum(['telugu', 'hindi', 'tamil', 'kannada', 'malayalam', 'english']),
      level: z.enum(['beginner', 'elementary', 'intermediate', 'advanced']),
      goal: z.enum(['speak_fluently', 'improve_grammar', 'improve_pronunciation', 'improve_vocabulary', 'interview_prep']),
      dailyMinutes: z.number().int().min(5).max(60),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete every onboarding step.' });
    return;
  }
  const { nativeLanguage, level, goal, dailyMinutes } = parsed.data;
  const focusByGoal: Record<string, string[]> = {
    speak_fluently: ['Daily speaking', 'Sentence formation', 'Confidence building'],
    improve_grammar: ['Tenses', 'Articles and prepositions', 'Sentence structure'],
    improve_pronunciation: ['Word stress', 'Difficult sounds', 'Shadowing practice'],
    improve_vocabulary: ['Daily words', 'Word families', 'Usage in sentences'],
    interview_prep: ['Self introduction', 'Interview answers', 'Professional vocabulary'],
  };
  getProfile(user.id);
  db.prepare(
    `UPDATE profiles SET native_language = ?, level = ?, goal = ?, daily_minutes = ?, onboarding_complete = 1,
      updated_at = datetime('now') WHERE user_id = ?`
  ).run(nativeLanguage, level, goal, dailyMinutes, user.id);
  db.prepare('DELETE FROM learning_plans WHERE user_id = ?').run(user.id);
  db.prepare(
    `INSERT INTO learning_plans (user_id, level, goal, daily_minutes, weekly_target_minutes, focus_areas)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(user.id, level, goal, dailyMinutes, dailyMinutes * 7, JSON.stringify(focusByGoal[goal] ?? []));
  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, status, minutes)
     VALUES (?, 'onboarding', 1, 'completed', 0)
     ON CONFLICT(user_id, item_type, item_id) DO NOTHING`
  ).run(user.id);
  const refreshed = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(user.id) as AuthUser;
  logEvent('onboarding.completed', { userId: user.id, level, goal });
  res.json({ user: serializeUser(refreshed) });
});

accountRouter.delete('/account', requireAuth, (req, res) => {
  const user = currentUser(req);
  const password = String(req.body?.password ?? '');
  const confirmEmail = String(req.body?.confirmEmail ?? '');
  const row = db.prepare('SELECT password_hash, email FROM users WHERE id = ?').get(user.id) as
    | { password_hash: string; email: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const passwordOk = password && verifyPassword(password, row.password_hash);
  const emailOk = confirmEmail && confirmEmail.toLowerCase() === row.email.toLowerCase();
  if (!passwordOk && !emailOk) {
    res.status(400).json({ error: 'Enter your password (or your account email) to confirm deletion.' });
    return;
  }
  if (user.role === 'admin') {
    res.status(400).json({ error: 'Admin accounts cannot be deleted from the app. Ask another admin to remove it.' });
    return;
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  clearAuthCookie(res);
  logEvent('account.deleted', { userId: user.id });
  res.json({ ok: true });
});

/* ------------------------------- Bootstrap ------------------------------- */

accountRouter.get('/bootstrap', (req, res) => {
  const user = require('../auth').getUserFromRequest(req) as AuthUser | null;
  res.json({
    app: {
      name: getSetting('app_name', 'Nova English AI'),
      tagline: getSetting('tagline', 'Your Personal AI English Teacher'),
      banner: getSetting('announcement_banner', ''),
      maintenance: getSetting('maintenance_mode', 'false') === 'true',
    },
    ai: providerStatus(),
    voice: voiceSettings(),
    google: { configured: googleConfigured() },
    payments: { configured: Boolean(process.env.STRIPE_SECRET_KEY) },
    user: user ? serializeUser(user) : null,
  });
});

accountRouter.get('/announcements', (_req, res) => {
  const rows = db
    .prepare('SELECT id, title, body, created_at FROM announcements WHERE active = 1 ORDER BY id DESC LIMIT 5')
    .all();
  res.json({ announcements: rows });
});

accountRouter.get('/usage', requireAuth, (req, res) => {
  const user = currentUser(req);
  const profile = getProfile(user.id);
  const usage = consumeAiUsagePreview(user.id, profile.plan);
  res.json(usage);
});

function consumeAiUsagePreview(userId: number, plan: string) {
  const { aiDailyLimit, aiUsageToday } = require('../auth') as typeof import('../auth');
  const used = aiUsageToday(userId);
  const limit = aiDailyLimit(plan);
  return { used, limit, remaining: Math.max(0, limit - used), plan };
}

export { ensureAdminSeed };
