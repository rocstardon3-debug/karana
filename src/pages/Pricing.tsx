import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Crown, Sparkles } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Badge, Button, Card, ErrorBanner, NoticeBanner, SectionTitle, Spinner, cn } from '../components/ui';

type Plan = {
  id: string;
  name: string;
  price?: number;
  priceLabel?: string;
  period?: string;
  tagline?: string;
  features?: string[];
  highlight?: boolean;
};

type PlansResponse = { plans: Plan[]; paymentsConfigured: boolean };

const FALLBACK: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    priceLabel: '₹0',
    period: 'forever',
    features: ['Basic lessons', 'Limited AI chat', 'Daily vocabulary', 'Basic speaking practice'],
  },
  {
    id: 'premium',
    name: 'Premium',
    priceLabel: '₹399',
    period: 'per month',
    highlight: true,
    features: [
      'Extended AI conversations',
      'More voice practice',
      'Advanced grammar feedback',
      'Complete learning courses',
      'Detailed progress reports',
    ],
  },
];

export default function Pricing() {
  const { user, refresh } = useAuth();
  const [searchParams] = useSearchParams();
  const [plans, setPlans] = useState<Plan[]>(FALLBACK);
  const [configured, setConfigured] = useState(false);
  const [currentPlan, setCurrentPlan] = useState<string>(user?.subscription?.plan ?? 'free');
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const status = searchParams.get('status');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api<PlansResponse>('/billing/plans');
        if (!active) return;
        if (data.plans?.length) setPlans(data.plans);
        setConfigured(Boolean(data.paymentsConfigured));
        if (user) {
          const subscription = await api<{ plan: string }>('/billing/subscription');
          if (active) setCurrentPlan(subscription.plan ?? 'free');
        }
      } catch (err) {
        if (active) setError(errorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  async function choose(plan: Plan) {
    if (plan.id === currentPlan) return;
    setWorking(plan.id);
    setError(null);
    try {
      const data = await api<{ url?: string }>('/billing/checkout', { method: 'POST', body: { plan: plan.id } });
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setError('Checkout did not return a payment link. Please try again later.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorking(null);
      void refresh();
    }
  }

  return (
    <div className="space-y-5">
      <SectionTitle title="Plans" subtitle="Start free. Upgrade when you want more practice with Nova." />

      {status === 'success' && (
        <NoticeBanner title="Payment received">Your Premium plan is being activated. Refresh in a moment if it still shows Free.</NoticeBanner>
      )}
      {status === 'cancelled' && <NoticeBanner title="Checkout cancelled">No payment was taken. You are still on your current plan.</NoticeBanner>}
      {!configured && (
        <NoticeBanner title="Payments are not connected yet">
          Premium checkout needs <code className="font-mono">STRIPE_SECRET_KEY</code> and{' '}
          <code className="font-mono">STRIPE_PRICE_PREMIUM</code> in Settings → Environment variables. Until then you can
          explore the plan comparison and the free tier.
        </NoticeBanner>
      )}
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading ? (
        <Card><Spinner label="Loading plans…" /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => {
            const isCurrent = plan.id === currentPlan;
            const premium = plan.highlight || plan.id !== 'free';
            return (
              <Card
                key={plan.id}
                className={cn('relative overflow-hidden', premium && 'border-nova-500/40 bg-gradient-to-br from-nova-500/[0.07] to-violet-500/[0.07]')}
              >
                {premium && (
                  <span className="absolute right-4 top-4 rounded-full bg-gradient-to-r from-nova-500 to-violet-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                    Best value
                  </span>
                )}
                <div className="flex items-center gap-2">
                  {premium ? <Crown className="h-5 w-5 text-amber-500" /> : <Sparkles className="h-5 w-5 text-nova-500" />}
                  <h3 className="text-lg font-bold">{plan.name}</h3>
                </div>
                <p className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-black tracking-tight">{plan.priceLabel ?? `₹${plan.price ?? 0}`}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{plan.period ?? ''}</span>
                </p>
                {plan.tagline && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{plan.tagline}</p>}
                <ul className="mt-4 space-y-2 text-sm">
                  {(plan.features ?? []).map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="text-slate-700 dark:text-slate-200">{feature}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5">
                  {isCurrent ? (
                    <Badge tone="mint" className="w-full justify-center py-2">Current plan</Badge>
                  ) : (
                    <Button
                      className="w-full"
                      variant={premium ? 'primary' : 'outline'}
                      loading={working === plan.id}
                      disabled={!configured && premium}
                      onClick={() => void choose(plan)}
                    >
                      {premium ? (configured ? 'Upgrade to Premium' : 'Payments not configured') : 'Switch to Free'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <p className="font-semibold">What stays free forever</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Daily vocabulary, basic lessons, grammar checking and a limited number of AI tutor messages each day. Premium
          unlocks longer conversations, more voice practice and detailed reports.
        </p>
      </Card>
    </div>
  );
}
