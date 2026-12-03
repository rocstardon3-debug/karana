import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { db, getSetting, todayKey } from './db';

export const COOKIE_NAME = 'nova_token';
const JWT_SECRET = process.env.JWT_SECRET || 'nova-local-dev-secret-change-in-production';
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const isProd = process.env.NODE_ENV === 'production';

export type AuthUser = { id: number; email: string; name: string; role: string };

export type ProfileRow = {
  user_id: number;
  native_language: string;
  level: string;
  goal: string;
  daily_minutes: number;
  xp: number;
  streak: number;
  longest_streak: number;
  last_active_date: string | null;
  onboarding_complete: number;
  theme: string;
  voice_speed: number;
  accent: string;
  english_only: number;
  reminders: number;
  plan: string;
};

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  try {
    return bcrypt.compareSync(password, hash);
  } catch {
    return false;
  }
}

export function signToken(userId: number): string {
  return jwt.sign({ uid: userId }, JWT_SECRET, { expiresIn: '30d' });
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: MAX_AGE_MS,
    path: '/',
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export function getUserFromRequest(req: Request): AuthUser | null {
  const token = (req as Request & { cookies?: Record<string, string> }).cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { uid: number };
    const user = db
      .prepare('SELECT id, email, name, role FROM users WHERE id = ?')
      .get(payload.uid) as AuthUser | undefined;
    return user ?? null;
  } catch {
    return null;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  (req as Request & { user: AuthUser }).user = user;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = getUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access is required for this action.' });
    return;
  }
  (req as Request & { user: AuthUser }).user = user;
  next();
}

export function currentUser(req: Request): AuthUser {
  return (req as Request & { user: AuthUser }).user;
}

export function getProfile(userId: number): ProfileRow {
  let profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId) as ProfileRow | undefined;
  if (!profile) {
    db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(userId);
    profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId) as ProfileRow;
  }
  return profile;
}

export function serializeUser(user: AuthUser) {
  const profile = getProfile(user.id);
  const subscription = db
    .prepare('SELECT plan, status, provider, current_period_end FROM subscriptions WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(user.id);
  return { ...user, profile, subscription: subscription ?? null };
}

/** Create the initial admin account (override with ADMIN_EMAIL / ADMIN_PASSWORD). */
export function ensureAdminSeed() {
  const email = (process.env.ADMIN_EMAIL || 'manu@novaenglish.ai').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'mokshitha@123';
  const name = process.env.ADMIN_NAME || 'Manu Nova';

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
  if (existing) {
    db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(existing.id);
    return;
  }
  const info = db
    .prepare('INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)')
    .run(email, hashPassword(password), name, 'admin');
  const userId = info.lastInsertRowid as number;
  db.prepare(
    `INSERT INTO profiles (user_id, level, goal, daily_minutes, onboarding_complete, plan, theme)
     VALUES (?, 'advanced', 'speak_fluently', 15, 1, 'premium', 'dark')`
  ).run(userId);
  db.prepare("INSERT INTO subscriptions (user_id, plan, status, provider) VALUES (?, 'premium', 'active', 'owner')").run(
    userId
  );
  db.prepare(
    `INSERT INTO learning_plans (user_id, level, goal, daily_minutes, weekly_target_minutes, focus_areas)
     VALUES (?, 'advanced', 'speak_fluently', 15, 105, ?)`
  ).run(userId, JSON.stringify(['Speaking fluency', 'Interview practice', 'Professional vocabulary']));
}

export function findUserForLogin(identifier: string) {
  const rows = db
    .prepare('SELECT id, email, name, role, password_hash FROM users WHERE lower(email) = lower(?) OR lower(name) = lower(?)')
    .all(identifier.trim(), identifier.trim()) as (AuthUser & { password_hash: string })[];
  return rows;
}

export function todayDateKey() {
  return todayKey();
}

/** Update the daily streak exactly once per calendar day. */
export function touchStreak(userId: number) {
  const profile = getProfile(userId);
  const today = todayKey();
  if (profile.last_active_date === today) return profile;

  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const streak = profile.last_active_date === yesterday ? profile.streak + 1 : 1;
  const longest = Math.max(streak, profile.longest_streak);
  db.prepare(
    "UPDATE profiles SET streak = ?, longest_streak = ?, last_active_date = ?, updated_at = datetime('now') WHERE user_id = ?"
  ).run(streak, longest, today, userId);
  if (streak >= 3) grantAchievement(userId, 'streak_3');
  if (streak >= 7) grantAchievement(userId, 'streak_7');
  return getProfile(userId);
}

export function addXp(userId: number, amount: number) {
  db.prepare("UPDATE profiles SET xp = xp + ?, updated_at = datetime('now') WHERE user_id = ?").run(amount, userId);
}

export function grantAchievement(userId: number, code: string) {
  const achievement = db.prepare('SELECT id FROM achievements WHERE code = ?').get(code) as
    | { id: number }
    | undefined;
  if (!achievement) return false;
  const info = db
    .prepare('INSERT OR IGNORE INTO user_achievements (user_id, achievement_id) VALUES (?, ?)')
    .run(userId, achievement.id);
  return info.changes > 0;
}

export function aiDailyLimit(plan: string): number {
  const key = plan === 'premium' ? 'premium_ai_daily_limit' : 'free_ai_daily_limit';
  return Number(getSetting(key, plan === 'premium' ? '300' : '20')) || 20;
}

export function aiUsageToday(userId: number): number {
  const row = db.prepare('SELECT count FROM ai_usage WHERE user_id = ? AND day = ?').get(userId, todayKey()) as
    | { count: number }
    | undefined;
  return row?.count ?? 0;
}

export function consumeAiUsage(userId: number, plan: string): { allowed: boolean; used: number; limit: number } {
  const limit = aiDailyLimit(plan);
  const used = aiUsageToday(userId);
  if (used >= limit) return { allowed: false, used, limit };
  db.prepare(
    `INSERT INTO ai_usage (user_id, day, count) VALUES (?, ?, 1)
     ON CONFLICT(user_id, day) DO UPDATE SET count = count + 1`
  ).run(userId, todayKey());
  return { allowed: true, used: used + 1, limit };
}

export function logEvent(event: string, meta: Record<string, unknown> = {}) {
  // Structured server log without emails, tokens or message content.
  console.log(JSON.stringify({ at: new Date().toISOString(), event, ...meta }));
}
