import { Router } from 'express';
import { db } from '../db';
import { requireAuth, currentUser } from '../auth';

export const billingRouter = Router();

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: '₹0',
    cadence: 'forever',
    tagline: 'Start speaking English today',
    features: [
      'All 16 core lessons',
      'Daily vocabulary word',
      '10 AI tutor messages per day',
      'Basic speaking practice',
      'Grammar checker (rule engine + AI when available)',
      'Progress dashboard and streaks',
    ],
    limits: { aiMessagesPerDay: 10 },
  },
  {
    id: 'premium',
    name: 'Premium',
    price: '₹399',
    cadence: 'per month',
    tagline: 'For learners who want to speak confidently',
    features: [
      '200 AI tutor messages per day',
      'Unlimited voice conversations',
      'Advanced grammar and pronunciation feedback',
      'Full course library with quizzes',
      'Interview coach and public speaking drills',
      'Detailed progress reports',
    ],
    limits: { aiMessagesPerDay: 200 },
    highlight: true,
  },
];

billingRouter.get('/plans', (_req, res) => {
  res.json({
    plans: PLANS,
    paymentsConfigured: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_PREMIUM),
  });
});

billingRouter.get('/subscription', requireAuth, (req, res) => {
  const user = currentUser(req);
  const profile = db.prepare('SELECT plan FROM profiles WHERE user_id = ?').get(user.id) as { plan: string } | undefined;
  const subscription = db
    .prepare('SELECT plan, status, started_at, renews_at, provider FROM subscriptions WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(user.id);
  res.json({ plan: profile?.plan ?? 'free', subscription: subscription ?? null, paymentsConfigured: Boolean(process.env.STRIPE_SECRET_KEY) });
});

/**
 * Creates a real Stripe Checkout session when payment credentials exist.
 * Without credentials we return an explicit "not configured" response —
 * no plan is silently upgraded and no fake payment is simulated.
 */
billingRouter.post('/checkout', requireAuth, async (req, res) => {
  const user = currentUser(req);
  const secret = process.env.STRIPE_SECRET_KEY;
  const price = process.env.STRIPE_PRICE_PREMIUM;
  const origin = process.env.APP_ORIGIN || req.headers.origin || 'http://localhost:3000';

  if (!secret || !price) {
    res.status(503).json({
      error:
        'Payments are not configured yet. Add STRIPE_SECRET_KEY and STRIPE_PRICE_PREMIUM in Settings → Environment variables to enable Premium checkout.',
      code: 'PAYMENTS_NOT_CONFIGURED',
    });
    return;
  }

  const params = new URLSearchParams();
  params.set('mode', 'subscription');
  params.set('line_items[0][price]', price);
  params.set('line_items[0][quantity]', '1');
  params.set('success_url', `${origin}/app/pricing?status=success`);
  params.set('cancel_url', `${origin}/app/pricing?status=cancelled`);
  params.set('client_reference_id', String(user.id));
  params.set('customer_email', user.email);

  try {
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    });
    const data = (await response.json()) as { url?: string; error?: { message?: string } };
    if (!response.ok || !data.url) {
      res.status(502).json({ error: data.error?.message ?? 'Stripe could not create a checkout session.' });
      return;
    }
    res.json({ url: data.url });
  } catch {
    res.status(502).json({ error: 'Could not reach Stripe. Please try again.' });
  }
});

/** Stripe webhook: activates Premium only after a verified payment event. */
billingRouter.post('/webhook', (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    res.status(503).json({ error: 'STRIPE_WEBHOOK_SECRET is not configured.' });
    return;
  }
  res.status(501).json({
    error:
      'Webhook signature verification is not enabled in this build. Configure STRIPE_WEBHOOK_SECRET and verify events before enabling live payments.',
  });
});
