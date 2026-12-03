import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Info, LogOut, Moon, Save, Sparkles, Sun, Volume2 } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { DAILY_MINUTES, LANGUAGES, labelForLanguage } from '../lib/constants';
import { speechLangFor, useSpeaker } from '../lib/speech';
import { Badge, Button, Card, ErrorBanner, Field, SectionTitle, Select, Spinner, cn } from '../components/ui';

const ACCENTS = [
  { value: 'indian', label: 'Indian English' },
  { value: 'american', label: 'American English' },
  { value: 'british', label: 'British English' },
];

export default function Settings() {
  const { user, ai, refresh, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const speaker = useSpeaker();

  const profile = (user?.profile ?? {}) as Record<string, unknown>;

  const [nativeLanguage, setNativeLanguage] = useState(String(profile.native_language ?? 'english'));
  const [dailyMinutes, setDailyMinutes] = useState(String(profile.daily_minutes ?? 10));
  const [accent, setAccent] = useState(String(profile.accent ?? 'indian'));
  const [voiceSpeed, setVoiceSpeed] = useState(String(profile.voice_speed ?? 1));
  const [englishOnly, setEnglishOnly] = useState(Boolean(profile.english_only));
  const [reminders, setReminders] = useState(Boolean(profile.reminders));

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (user) setReady(true);
  }, [user]);

  const save = async () => {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await api('/profile', {
        method: 'PATCH',
        body: {
          nativeLanguage,
          dailyMinutes: Number(dailyMinutes),
          accent,
          voiceSpeed: Number(voiceSpeed),
          englishOnly,
          reminders,
          theme,
        },
      });
      await refresh();
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (!ready) return <div className="flex justify-center py-20"><Spinner className="h-7 w-7" /></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-muted">Preferences for how Nova teaches and speaks with you.</p>
      </div>

      {error && <ErrorBanner message={error} />}

      <Card className="p-5">
        <SectionTitle title="Appearance" subtitle="Choose how the app looks on this device." />
        <div className="grid grid-cols-2 gap-3">
          {([
            { value: 'light' as const, label: 'Light', icon: <Sun className="h-4 w-4" /> },
            { value: 'dark' as const, label: 'Dark', icon: <Moon className="h-4 w-4" /> },
          ]).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setTheme(option.value)}
              className={cn(
                'flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition',
                theme === option.value ? 'border-brand-500 bg-brand-500/10 text-brand-600 dark:text-brand-300' : 'border-line hover:bg-surface-2'
              )}
            >
              {option.icon}
              {option.label}
              {theme === option.value && <Check className="ml-auto h-4 w-4" />}
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle title="Nova's voice" subtitle="Used for lessons, vocabulary and tutor replies." />

        <div className="space-y-4">
          <Field label="Accent">
            <Select value={accent} onChange={(e) => setAccent(e.target.value)}>
              {ACCENTS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </Select>
          </Field>

          <div>
            <label className="mb-1.5 flex items-center justify-between text-sm font-medium">
              <span>Speaking speed</span>
              <span className="text-muted">{Number(voiceSpeed).toFixed(2)}×</span>
            </label>
            <input
              type="range"
              min={0.6}
              max={1.4}
              step={0.05}
              value={voiceSpeed}
              onChange={(e) => setVoiceSpeed(e.target.value)}
              className="w-full accent-[rgb(var(--brand-500))]"
            />
            <div className="mt-1 flex justify-between text-[11px] text-muted">
              <span>Slower</span>
              <span>Natural</span>
              <span>Faster</span>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            icon={<Volume2 className="h-4 w-4" />}
            onClick={() =>
              speaker.speak('Hello! I am Nova, your English teacher. Let us practise speaking today.', {
                rate: Number(voiceSpeed) || 1,
                lang: speechLangFor(accent),
              })
            }
          >
            Test the voice
          </Button>
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle title="Learning preferences" />

        <div className="space-y-4">
          <Field label="Explain in">
            <Select value={nativeLanguage} onChange={(e) => setNativeLanguage(e.target.value)}>
              {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label} ({l.native})</option>)}
            </Select>
          </Field>

          <Field label="Daily goal">
            <Select value={dailyMinutes} onChange={(e) => setDailyMinutes(e.target.value)}>
              {DAILY_MINUTES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
            </Select>
          </Field>

          <button
            type="button"
            onClick={() => setEnglishOnly((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl border border-line px-4 py-3 text-left transition hover:bg-surface-2"
          >
            <span>
              <span className="block text-sm font-medium">English-only tutor</span>
              <span className="block text-xs text-muted">
                Nova replies only in English. Turn off for {labelForLanguage(nativeLanguage)} explanations.
              </span>
            </span>
            <span className={cn('h-6 w-11 shrink-0 rounded-full p-0.5 transition', englishOnly ? 'bg-brand-500' : 'bg-line')}>
              <span className={cn('block h-5 w-5 rounded-full bg-white transition', englishOnly && 'translate-x-5')} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setReminders((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl border border-line px-4 py-3 text-left transition hover:bg-surface-2"
          >
            <span>
              <span className="block text-sm font-medium">Practice reminders</span>
              <span className="block text-xs text-muted">Show a daily nudge on your dashboard when you have not practised.</span>
            </span>
            <span className={cn('h-6 w-11 shrink-0 rounded-full p-0.5 transition', reminders ? 'bg-brand-500' : 'bg-line')}>
              <span className={cn('block h-5 w-5 rounded-full bg-white transition', reminders && 'translate-x-5')} />
            </span>
          </button>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <Button icon={<Save className="h-4 w-4" />} loading={saving} onClick={save}>
            Save preferences
          </Button>
          {saved && <span className="text-sm text-emerald-600 dark:text-emerald-400">Saved</span>}
        </div>
      </Card>

      <Card className="p-5">
        <SectionTitle title="AI tutor status" subtitle="Nova uses your configured AI provider on the server." />
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={ai?.configured ? 'success' : 'warning'}>
            {ai?.configured ? 'AI connected' : 'AI not configured'}
          </Badge>
          {ai?.model && <span className="text-xs text-muted">Model: {ai.model}</span>}
          {ai?.provider && <span className="text-xs text-muted">Provider: {ai.provider}</span>}
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {ai?.configured
            ? 'Tutor chat, grammar correction and speaking feedback are generated live by the AI model.'
            : 'Without an AI key, grammar uses the built-in rule engine, pronunciation uses the speech engine, and the tutor explains what needs configuring instead of inventing answers.'}
        </p>
      </Card>

      <Card className="p-5">
        <SectionTitle title="Account" />
        <div className="space-y-3 text-sm">
          <p className="text-muted">
            Signed in as <span className="font-medium text-ink">{user?.name}</span> ({user?.email})
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/profile">
              <Button variant="secondary" size="sm">Edit profile</Button>
            </Link>
            <Link to="/pricing">
              <Button variant="outline" size="sm" icon={<Sparkles className="h-4 w-4" />}>Plan & billing</Button>
            </Link>
            <Button variant="ghost" size="sm" icon={<LogOut className="h-4 w-4" />} onClick={() => void logout()}>
              Sign out
            </Button>
          </div>
          <p className="text-xs text-muted">
            You can delete your account and all learning data from the profile page.
          </p>
        </div>
      </Card>

      <p className="px-1 pb-2 text-[11px] leading-relaxed text-muted">
        Privacy: conversations, transcripts and scores are stored against your account only. AI requests are sent from
        the server, so provider keys never reach this browser.
      </p>
    </div>
  );
}
