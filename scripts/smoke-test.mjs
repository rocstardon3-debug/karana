/* End-to-end smoke test: boots the compiled server on a throwaway database and
   exercises the real learner journey plus admin access control. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = 3311;
const BASE = `http://127.0.0.1:${PORT}`;
const DB_FILE = path.join(os.tmpdir(), `nova-smoke-${Date.now()}.db`);

const failures = [];
const checks = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  if (!ok) failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : ` — ${detail}`}`);
}

const server = spawn(process.execPath, ['dist-server/index.js'], {
  env: {
    ...process.env,
    PORT: String(PORT),
    DB_PATH: DB_FILE,
    JWT_SECRET: 'smoke-test-secret-not-for-production',
    NODE_ENV: 'test',
    OPENAI_API_KEY: '',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d.toString(); });
server.stderr.on('data', (d) => { serverLog += d.toString(); });

async function waitForServer(timeoutMs = 25000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

const cookies = new Map();
function storeCookies(res) {
  const raw = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [res.headers.get('set-cookie')].filter(Boolean);
  for (const entry of raw) {
    const pair = entry.split(';')[0];
    const index = pair.indexOf('=');
    if (index > 0) cookies.set(pair.slice(0, index).trim(), pair.slice(index + 1));
  }
}
function cookieHeader() {
  return [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
}
async function req(method, url, body) {
  const res = await fetch(`${BASE}${url}`, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), cookie: cookieHeader() },
    body: body ? JSON.stringify(body) : undefined,
  });
  storeCookies(res);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON */ }
  return { status: res.status, json, text };
}

async function main() {
  const up = await waitForServer();
  check('server boots and /api/health responds', up, up ? '' : serverLog.slice(-400));
  if (!up) return;

  const health = await req('GET', '/api/health');
  check('health payload identifies Nova English AI', health.json?.ok === true && /Nova English AI/.test(health.json?.app ?? ''));

  const email = `learner${Date.now()}@example.com`;
  const signup = await req('POST', '/api/auth/signup', { name: 'Smoke Learner', email, password: 'smokePass123' });
  check('signup creates an account and session', signup.status === 201 && Boolean(signup.json?.user?.id), `status ${signup.status} ${signup.text.slice(0, 120)}`);

  const me = await req('GET', '/api/auth/me');
  check('session resolves current user', me.status === 200 && me.json?.user?.email === email);

  const onboarding = await req('POST', '/api/onboarding', {
    nativeLanguage: 'telugu', level: 'beginner', goal: 'speak_fluently', dailyMinutes: 10,
  });
  check('onboarding saves preferences and builds a plan', onboarding.status === 200 || onboarding.status === 201, `status ${onboarding.status} ${onboarding.text.slice(0, 160)}`);

  const meAfter = await req('GET', '/api/auth/me');
  check('profile reflects onboarding level', meAfter.json?.user?.profile?.level === 'beginner' && meAfter.json?.user?.profile?.native_language === 'telugu');

  const dashboard = await req('GET', '/api/dashboard');
  check('dashboard returns plan, streak and daily content', dashboard.status === 200 && Boolean(dashboard.json?.plan ?? dashboard.json?.dailyWord), `status ${dashboard.status}`);

  const courses = await req('GET', '/api/courses');
  const firstLesson = courses.json?.courses?.[0]?.lessons?.[0];
  check('seeded courses and lessons are available', courses.status === 200 && Boolean(firstLesson?.slug), `status ${courses.status}`);

  if (firstLesson) {
    const detail = await req('GET', `/api/lessons/${firstLesson.slug}`);
    check('lesson detail loads content', detail.status === 200 && Boolean(detail.json?.lesson?.content), `status ${detail.status}`);
    const done = await req('POST', `/api/lessons/${firstLesson.id}/complete`, { minutes: 6 });
    check('completing a lesson records progress', done.status === 200 || done.status === 201, `status ${done.status} ${done.text.slice(0, 120)}`);
  }

  const vocab = await req('GET', '/api/vocabulary');
  const firstWord = vocab.json?.vocabulary?.[0];
  check('vocabulary list returns words with meanings', vocab.status === 200 && Boolean(firstWord?.meaning), `status ${vocab.status}`);
  if (firstWord) {
    const saved = await req('POST', `/api/vocabulary/${firstWord.id}/save`, { saved: true });
    check('saving a word persists', saved.status === 200, `status ${saved.status}`);
  }

  const grammar = await req('POST', '/api/ai/grammar', { text: 'i am agree with he go to school yesterday' });
  const grammarOk = grammar.status === 200 && typeof grammar.json?.corrected === 'string' && grammar.json.corrected !== 'i am agree with he go to school yesterday';
  check('grammar check corrects real mistakes', grammarOk, `status ${grammar.status} ${grammar.text.slice(0, 160)}`);
  check('grammar result labels its source (ai or rules)', ['ai', 'rules'].includes(grammar.json?.source), `source ${grammar.json?.source}`);

  const translate = await req('POST', '/api/ai/translate', { text: 'Good morning, how are you?', target: 'telugu' });
  check('translation endpoint responds with text or a clear configuration error', translate.status === 200 || translate.status === 503, `status ${translate.status}`);

  const tutor = await req('POST', '/api/ai/tutor', { message: 'Hello NOVA, my name is Manu.', mode: 'teacher' });
  check('tutor responds without a server error', [200, 429, 503].includes(tutor.status), `status ${tutor.status} ${tutor.text.slice(0, 160)}`);
  if (tutor.status === 200) {
    check('tutor returns a reply string', typeof tutor.json?.reply === 'string' && tutor.json.reply.length > 0);
  } else {
    check('unconfigured tutor explains what is missing', /OPENAI_API_KEY|not configured|configure/i.test(tutor.text), tutor.text.slice(0, 160));
  }

  const speaking = await req('GET', '/api/speaking/scenarios');
  check('speaking scenarios are seeded', speaking.status === 200 && (speaking.json?.scenarios?.length ?? 0) > 0);

  const progress = await req('GET', '/api/progress');
  check('progress endpoint returns totals', progress.status === 200 && Boolean(progress.json?.summary), `status ${progress.status}`);

  const announcements = await req('GET', '/api/announcements');
  check('announcements endpoint is public', announcements.status === 200);

  const usage = await req('GET', '/api/ai/usage');
  check('AI usage quota is reported', usage.status === 200 && typeof usage.json?.usage?.limit === 'number');

  const forbidden = await req('GET', '/api/admin/stats');
  check('learner is denied admin stats', forbidden.status === 403, `status ${forbidden.status}`);

  const adminLogin = await req('POST', '/api/auth/login', { identifier: 'manu@novaenglish.ai', password: 'mokshitha@123' });
  check('admin can sign in with the configured credentials', adminLogin.status === 200 && adminLogin.json?.user?.role === 'admin', `status ${adminLogin.status} ${adminLogin.text.slice(0, 120)}`);

  const adminStats = await req('GET', '/api/admin/stats');
  check('admin stats load for admin role', adminStats.status === 200, `status ${adminStats.status}`);

  const adminLessons = await req('GET', '/api/admin/lessons');
  check('admin can list lessons for editing', adminLessons.status === 200);

  const logout = await req('POST', '/api/auth/logout');
  check('logout clears the session', logout.status === 200);
  cookies.clear();
  const afterLogout = await req('GET', '/api/dashboard');
  check('dashboard is protected after logout', afterLogout.status === 401, `status ${afterLogout.status}`);
}

try {
  await main();
} catch (error) {
  failures.push(`unexpected error: ${error instanceof Error ? error.message : String(error)}`);
  console.error(error);
} finally {
  server.kill('SIGTERM');
  await new Promise((r) => setTimeout(r, 400));
  try { fs.rmSync(DB_FILE, { force: true }); } catch { /* ignore */ }
}

const passed = checks.filter((c) => c.ok).length;
console.log(`\n${passed}/${checks.length} checks passed`);
if (failures.length) {
  console.error(`\n${failures.length} failing check(s):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('Smoke test passed.');
