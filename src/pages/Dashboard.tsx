import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  Mic,
  Play,
  Sparkles,
  Target,
  Trophy,
  Volume2,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { labelForLevel } from '../lib/constants';
import { speechLangFor, useSpeaker } from '../lib/speech';
import { Badge, Button, Card, ErrorBanner, Progress, SectionTitle, Spinner } from '../components/ui';

type DashboardData = {
  profile: {
    name?: string;
    level?: string;
    native_language?: string;
    streak?: number;
    longest_streak?: number;
    xp?: number;
    plan?: string;
  };
  plan: { focus_areas?: string[]; weekly_target_minutes?: number; title?: string } | null;
  continueLesson: { id: number; slug: string; title: string; course_title?: string; duration_min?: number } | null;
  dailyWord: {
    id: number;
    word: string;
    phonetic?: string;
    meaning: string;
    example?: string;
    translations?: Record<string, string>;
    synonyms?: string[];
  } | null;
  dailyChallenge: { id: number; title: string; level: string; questionCount: number } | null;
  stats: {
    lessonsCompleted: number;
    totalLessons: number;
    speakingSessions: number;
    wordsSaved: number;
    quizzesTaken: number;
    minutesToday: number;
    weeklyMinutes: number;
    streak: number;
    longestStreak: number;
    xp: number;
    level: string;
    dailyTarget: number;
  };
  weekly: { date?: string; label?: string; minutes: number }[];
  achievements: { code: string; title: string; icon?: string; description?: string }[];
  announcement: { title: string; body: string } | null;
  usage: { used: number; limit: number };
  ai: { configured: boolean; model?: string };
};

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const speaker = useSpeaker();

  const load = useCallback(async () => {
    try {
      const response = await api<DashboardData>('/dashboard');
      setData(response);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <Card><Spinner label="Preparing your dashboard…" /></Card>;
  if (error && !data) return <ErrorBanner message={error} onDismiss={() => setError(null)} />;
  if (!data) return null;

  const stats = data.stats;
  const native = data.profile.native_language ?? user?.profile?.native_language ?? 'telugu';
  const target = stats.dailyTarget || 10;
  const todayPercent = Math.min(100, Math.round((stats.minutesToday / Math.max(target, 1)) * 100));
  const weeklyMax = Math.max(...data.weekly.map((day) => day.minutes), target, 1);
  const translation = data.dailyWord?.translations?.[native.slice(0, 2)] ?? data.dailyWord?.translations?.[native] ?? '';

  return (
    <div className="space-y-5">
      {data.announcement && (
        <div className="rounded-2xl border border-nova-500/30 bg-nova-500/10 px-4 py-3 text-sm">
          <p className="font-semibold text-nova-700 dark:text-nova-200">{data.announcement.title}</p>
          <p className="mt-0.5 text-slate-600 dark:text-slate-300">{data.announcement.body}</p>
        </div>
      )}
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-nova-600 dark:text-nova-300">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Welcome back, {data.profile.name?.split(' ')[0] ?? user?.name?.split(' ')[0] ?? 'learner'} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {labelForLevel(stats.level)} level · {stats.xp} XP · goal: {target} min today
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="sun" className="px-3 py-1.5">
            <Flame className="h-4 w-4" /> {stats.streak} day streak
          </Badge>
          <Badge tone="nova" className="px-3 py-1.5">
            {data.profile.plan === 'premium' ? 'Premium' : 'Free plan'}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Target className="h-3.5 w-3.5" /> Today
          </p>
          <p className="mt-1 text-2xl font-black">{stats.minutesToday}<span className="text-sm font-medium text-slate-400">/{target} min</span></p>
          <Progress value={todayPercent} className="mt-2" />
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> Lessons
          </p>
          <p className="mt-1 text-2xl font-black">{stats.lessonsCompleted}<span className="text-sm font-medium text-slate-400">/{stats.totalLessons}</span></p>
          <Progress value={(stats.lessonsCompleted / Math.max(stats.totalLessons, 1)) * 100} className="mt-2" />
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Mic className="h-3.5 w-3.5" /> Speaking
          </p>
          <p className="mt-1 text-2xl font-black">{stats.speakingSessions}</p>
          <p className="mt-1 text-[11px] text-slate-400">sessions completed</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <BookOpen className="h-3.5 w-3.5" /> Words
          </p>
          <p className="mt-1 text-2xl font-black">{stats.wordsSaved}</p>
          <p className="mt-1 text-[11px] text-slate-400">saved to practise</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 flex flex-col justify-between gap-4 bg-gradient-to-br from-nova-600 to-violet-600 text-white">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-white/70">Continue learning</p>
            <h2 className="mt-1 text-xl font-bold">{data.continueLesson?.title ?? 'Start your first lesson'}</h2>
            <p className="mt-1 text-sm text-white/80">
              {data.continueLesson?.course_title ?? 'Beginner course'}
              {data.continueLesson?.duration_min ? ` · ${data.continueLesson.duration_min} min` : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={data.continueLesson ? `/lessons/${data.continueLesson.slug}` : '/lessons'}>
              <Button className="bg-white text-nova-700 hover:bg-white/90" icon={<Play className="h-4 w-4" />}>Continue lesson</Button>
            </Link>
            <Link to="/speaking">
              <Button variant="ghost" className="text-white hover:bg-white/15" icon={<Mic className="h-4 w-4" />}>Start speaking</Button>
            </Link>
            <Link to="/tutor">
              <Button variant="ghost" className="text-white hover:bg-white/15" icon={<Sparkles className="h-4 w-4" />}>Talk to Nova</Button>
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Word of the day</p>
              {data.dailyWord && (
                <button
                  onClick={() => void speaker.speak(data.dailyWord!.word, { rate: 0.9, lang: speechLangFor(user?.profile?.accent) })}
                  aria-label="Listen to word"
                  className="rounded-full bg-nova-500/10 p-1.5 text-nova-600 hover:bg-nova-500/20 dark:text-nova-300"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              )}
            </div>
            <p className="mt-2 text-2xl font-black">{data.dailyWord?.word ?? '—'}</p>
            {data.dailyWord?.phonetic && <p className="text-xs text-slate-400">{data.dailyWord.phonetic}</p>}
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{data.dailyWord?.meaning}</p>
            {translation && <p className="mt-1 text-sm font-medium text-nova-600 dark:text-nova-300">{translation}</p>}
            {data.dailyWord?.example && (
              <p className="mt-2 rounded-xl bg-slate-100/80 px-3 py-2 text-xs italic text-slate-600 dark:bg-white/5 dark:text-slate-300">
                “{data.dailyWord.example}”
              </p>
            )}
          </div>
          <Link to="/vocabulary" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-nova-600 dark:text-nova-300">
            Practise vocabulary <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <SectionTitle title="This week" subtitle={`${stats.weeklyMinutes} of ${data.plan?.weekly_target_minutes ?? target * 7} minutes`} />
            <Badge tone="slate">{stats.longestStreak} day best</Badge>
          </div>
          <div className="mt-4 flex h-36 items-end gap-2">
            {data.weekly.map((day, index) => (
              <div key={day.date ?? index} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-nova-500 to-violet-400 transition-all"
                    style={{ height: `${Math.max(4, (day.minutes / weeklyMax) * 100)}%` }}
                    title={`${day.minutes} minutes`}
                  />
                </div>
                <span className="text-[10px] font-medium text-slate-400">
                  {day.label ?? new Date(day.date ?? Date.now()).toLocaleDateString(undefined, { weekday: 'narrow' })}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-semibold">Daily challenge</p>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {data.dailyChallenge
              ? `${data.dailyChallenge.title} · ${data.dailyChallenge.questionCount} questions`
              : 'Complete a lesson to unlock today’s challenge.'}
          </p>
          <Link to="/lessons">
            <Button className="w-full" variant="secondary" icon={<ArrowRight className="h-4 w-4" />}>Open lessons</Button>
          </Link>
          <div className="border-t border-slate-200/70 pt-3 dark:border-white/10">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">AI tutor usage today</p>
            <p className="mt-1 text-sm">{data.usage.used} / {data.usage.limit} messages</p>
            <Progress value={(data.usage.used / Math.max(data.usage.limit, 1)) * 100} className="mt-2" />
            {data.profile.plan !== 'premium' && (
              <Link to="/pricing" className="mt-2 inline-block text-xs font-semibold text-nova-600 dark:text-nova-300">
                Upgrade for more
              </Link>
            )}
          </div>
        </Card>
      </div>

      {data.plan?.focus_areas && data.plan.focus_areas.length > 0 && (
        <Card>
          <p className="text-sm font-semibold">Your learning plan</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {data.plan.focus_areas.map((area) => (
              <Badge key={area} tone="mint">{area}</Badge>
            ))}
          </div>
        </Card>
      )}

      {data.achievements.length > 0 && (
        <div>
          <SectionTitle title="Achievements" subtitle="Keep your streak alive to unlock more." action={<Link to="/progress" className="text-sm font-semibold text-nova-600 dark:text-nova-300">See all</Link>} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {data.achievements.map((achievement) => (
              <Card key={achievement.code} className="text-center">
                <p className="text-2xl">{achievement.icon ?? '🏅'}</p>
                <p className="mt-1 text-sm font-semibold">{achievement.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{achievement.description}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
