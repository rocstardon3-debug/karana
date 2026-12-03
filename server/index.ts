import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { db, initDb } from './db';
import { ensureAdminSeed, getUserFromRequest, logEvent } from './auth';
import { authRouter, accountRouter } from './routes/auth';
import { learningRouter } from './routes/learning';
import { practiceRouter } from './routes/practice';
import { aiRouter } from './routes/ai';
import { adminRouter } from './routes/admin';
import { billingRouter } from './routes/billing';

const PORT = Number(process.env.PORT || 3000);

const readyPromise = (async () => {
  await initDb();
  ensureAdminSeed();
})().catch((error) => {
  console.error('Database initialisation failed:', error);
  process.exit(1);
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
  next();
});

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Hold requests until the database is initialised.
app.use((_req, _res, next) => {
  readyPromise.then(() => next()).catch(next);
});

const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 240,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down for a moment.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
});

app.use('/api', apiLimiter);
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    app: 'Nova English AI',
    time: new Date().toISOString(),
    aiConfigured: Boolean(process.env.OPENAI_API_KEY),
  });
});

app.use('/api/auth', authLimiter, authRouter);
app.use('/api', accountRouter);
app.use('/api', learningRouter);
app.use('/api', practiceRouter);
app.use('/api/ai', aiRouter);
app.use('/api/admin', adminRouter);
app.use('/api/billing', billingRouter);

app.use('/api', (req, res) => {
  res.status(404).json({ error: `No API route for ${req.method} ${req.originalUrl}` });
});

/* ------------------------------ Static client ------------------------------ */

const clientDir = path.join(process.cwd(), 'dist');
if (fs.existsSync(clientDir)) {
  app.use(express.static(clientDir, { maxAge: '1h', index: false }));
  app.get(/^\/(?!api).*/, (_req, res) => {
    res.sendFile(path.join(clientDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.type('text/plain').send('Nova English AI API is running. Build the client with `npm run build`.');
  });
}

/* --------------------------------- Errors --------------------------------- */

app.use((error: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : 'Unexpected error';
  logEvent('server_error', { path: req.path, message });
  if (res.headersSent) return;
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Nova English AI listening on http://0.0.0.0:${PORT}`);
  console.log(
    process.env.OPENAI_API_KEY
      ? 'AI tutor: connected'
      : 'AI tutor: not configured (add OPENAI_API_KEY for live AI; grammar uses the built-in rule engine)'
  );
  void readyPromise.then(() => {
    const admins = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'").get() as { c: number };
    console.log(`Admin accounts ready: ${admins.c}`);
  });
});

function shutdown(signal: string) {
  console.log(`Received ${signal}, closing server…`);
  server.close(() => {
    try {
      db.close();
    } catch {
      /* ignore */
    }
    process.exit(0);
  });
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
