import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { DAILY_MINUTES, GOALS, LANGUAGES, LEVELS } from '../lib/constants';
import { Button, Card, ErrorBanner, Field, Input, Progress, cn } from '../components/ui';

type Answers = {
  nativeLanguage: string;
  level: string;
  goal: string;
  dailyMinutes: number;
};

const TOTAL_STEPS = 6;

export default function Onboarding() {
  const { user, setUser, refresh } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({
    nativeLanguage: 'telugu',
    level: 'beginner',
    goal: 'speak_fluently',
    dailyMinutes: 10,
  });
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.profile?.onboarding_complete) {
      setAnswers((current) => ({
        nativeLanguage: user.profile.native_language ?? current.nativeLanguage,
        level: user.profile.level ?? current.level,
        goal: user.profile.goal ?? current.goal,
        dailyMinutes: user.profile.daily_minutes ?? current.dailyMinutes,
      }));
    }
  }, [user]);

  const alreadySignedIn = Boolean(user);

  function next() {
    setError(null);
    setStep((current) => Math.min(TOTAL_STEPS - 1, current + 1));
  }

  function back() {
    setError(null);
    setStep((current) => Math.max(0, current - 1));
  }

  async function finish(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (!user) {
        await api('/auth/signup', {
          method: 'POST',
          body: { name, email, password, ...answers },
        });
        await refresh();
      }
      await api('/onboarding', { method: 'POST', body: answers });
      await refresh();
      navigate('/home', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-2xl flex-col justify-center px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-nova-500 to-violet-500 text-sm font-black text-white">N</span>
          <div>
            <p className="text-sm font-bold leading-tight">Nova English AI</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Step {step + 1} of {TOTAL_STEPS}</p>
          </div>
        </div>
        <button onClick={() => navigate('/home')} className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400">
          Skip for now
        </button>
      </div>

      <Progress value={((step + 1) / TOTAL_STEPS) * 100} className="mb-6" />

      <Card className="p-6">
        {error && <div className="mb-4"><ErrorBanner message={error} onDismiss={() => setError(null)} /></div>}

        {step === 0 && (
          <div className="space-y-4 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-nova-500 to-violet-500 text-white shadow-xl shadow-nova-500/30">
              <Sparkles className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Welcome to Nova English AI</h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Your personal AI English teacher. Practise speaking out loud, get instant grammar corrections, and build
              confidence — a few minutes a day is enough.
            </p>
            <ul className="mx-auto max-w-sm space-y-2 text-left text-sm">
              {['Talk to Nova with your voice', 'Personalised daily learning plan', 'Explanations in your language'].map((item) => (
                <li key={item} className="flex items-center gap-2 rounded-xl bg-slate-100/70 px-3 py-2 dark:bg-white/5">
                  <Check className="h-4 w-4 text-emerald-500" /> {item}
                </li>
              ))}
            </ul>
            <Button className="w-full" onClick={next} icon={<ArrowRight className="h-4 w-4" />}>Get started</Button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold">What is your native language?</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Nova will explain difficult words in this language.</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {LANGUAGES.map((language) => (
                <button
                  key={language.value}
                  onClick={() => { setAnswers({ ...answers, nativeLanguage: language.value }); next(); }}
                  className={cn(
                    'rounded-2xl border p-3 text-left transition',
                    answers.nativeLanguage === language.value
                      ? 'border-nova-500 bg-nova-500/10 ring-2 ring-nova-500/30'
                      : 'border-slate-200 hover:border-nova-300 dark:border-white/10'
                  )}
                >
                  <p className="text-sm font-semibold">{language.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{language.native}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold">How is your English today?</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">You can change this anytime in your profile.</p>
            </div>
            <div className="space-y-2">
              {LEVELS.map((level) => (
                <button
                  key={level.value}
                  onClick={() => { setAnswers({ ...answers, level: level.value }); next(); }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition',
                    answers.level === level.value
                      ? 'border-nova-500 bg-nova-500/10 ring-2 ring-nova-500/30'
                      : 'border-slate-200 hover:border-nova-300 dark:border-white/10'
                  )}
                >
                  <div>
                    <p className="text-sm font-semibold">{level.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{level.hint}</p>
                  </div>
                  {answers.level === level.value && <Check className="h-5 w-5 text-nova-500" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold">What is your goal?</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Nova builds your plan around this.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {GOALS.map((goal) => (
                <button
                  key={goal.value}
                  onClick={() => { setAnswers({ ...answers, goal: goal.value }); next(); }}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border p-3.5 text-left transition',
                    answers.goal === goal.value
                      ? 'border-nova-500 bg-nova-500/10 ring-2 ring-nova-500/30'
                      : 'border-slate-200 hover:border-nova-300 dark:border-white/10'
                  )}
                >
                  <span className="text-xl">{goal.icon}</span>
                  <span className="text-sm font-semibold">{goal.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold">How much time each day?</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Small, daily practice beats long, rare sessions.</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DAILY_MINUTES.map((option) => (
                <button
                  key={option.value}
                  onClick={() => { setAnswers({ ...answers, dailyMinutes: option.value }); next(); }}
                  className={cn(
                    'rounded-2xl border p-4 text-center transition',
                    answers.dailyMinutes === option.value
                      ? 'border-nova-500 bg-nova-500/10 ring-2 ring-nova-500/30'
                      : 'border-slate-200 hover:border-nova-300 dark:border-white/10'
                  )}
                >
                  <p className="text-2xl font-black">{option.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">minutes / day</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <form onSubmit={finish} className="space-y-4">
            <div>
              <h2 className="text-xl font-bold">{alreadySignedIn ? 'Ready to start' : 'Create your account'}</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {alreadySignedIn
                  ? 'We will save your plan to your account.'
                  : 'Your progress is saved so you can continue on any device.'}
              </p>
            </div>
            {!alreadySignedIn && (
              <>
                <Field label="Full name">
                  <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required />
                </Field>
                <Field label="Email">
                  <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
                </Field>
                <Field label="Password" hint="At least 8 characters">
                  <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} placeholder="••••••••" required />
                </Field>
              </>
            )}
            <div className="rounded-2xl bg-slate-100/80 p-3 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300">
              <p className="font-semibold text-slate-700 dark:text-slate-200">Your plan</p>
              <p className="mt-1">
                {LEVELS.find((level) => level.value === answers.level)?.label} · {GOALS.find((goal) => goal.value === answers.goal)?.label} ·{' '}
                {answers.dailyMinutes} min/day · {LANGUAGES.find((language) => language.value === answers.nativeLanguage)?.label}
              </p>
            </div>
            <Button type="submit" className="w-full" loading={saving} icon={saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}>
              Create my learning plan
            </Button>
          </form>
        )}

        <div className="mt-5 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={back} disabled={step === 0} icon={<ArrowLeft className="h-4 w-4" />}>Back</Button>
          {step > 0 && step < TOTAL_STEPS - 1 && (
            <Button variant="ghost" size="sm" onClick={next} icon={<ArrowRight className="h-4 w-4" />}>Next</Button>
          )}
        </div>
      </Card>
    </div>
  );
}
