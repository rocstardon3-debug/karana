import { useEffect, useState } from 'react';
import { Award, BookOpen, Clock, Flame, Mic, Target, TrendingUp } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { labelForLevel } from '../lib/constants';
import { Badge, Card, EmptyState, ErrorBanner, Progress, SectionTitle, Spinner } from '../components/ui';

type ProgressData = {
  profile: { level?: string; streak?: number; longest_streak?: number; xp?: number; daily_minutes?: number; plan?: string };
  summary: {
    lessonsCompleted: number;
    totalLessons: number;
    wordsSaved: number;
    speakingSessions: number;
    speakingScore: number;
    grammarChecks: number;
    quizzesTaken: number;
    quizAverage: number;
    weeklyMinutes: number;
    monthlyMinutes: number;
    monthlyActivities: number;
    streak: number;
    longestStreak: number;
    xp: number;
    dailyTarget: number;
  };
  weekly: { date?: string; label?: string; minutes: number }[];
  bySkill: { item_type: string; count: number; avg: number }[];
  recent: { item_type: string; item_id: number; score?: number; minutes?: number; created_at: string }[];
  achievements: { code: string; title: string; description: string; icon?: string; threshold?: number; earned: boolean }[];
};

const SKILL_LABEL: Record<string, string> = {
  lesson: 'Lessons',
  speaking: 'Speaking',
  pronunciation_word: 'Pronunciation',
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  quiz: 'Quizzes',
};

export default function ProgressPage() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setData(await api<ProgressData>('/progress'));
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Card><Spinner label="Loading your progress…" /></Card>;
  if (error && !data) return <ErrorBanner message={error} onDismiss={() => setError(null)} />;
  if (!data) return null;

  const { summary } = data;
  const weeklyMax = Math.max(...data.weekly.map((day) => day.minutes), 10);
  const earned = data.achievements.filter((achievement) => achievement.earned).length;

  const tiles = [
    { icon: <Clock className="h-4 w-4" />, label: 'This week', value: `${summary.weeklyMinutes} min`, hint: `${summary.monthlyMinutes} min this month` },
    { icon: <Flame className="h-4 w-4" />, label: 'Current streak', value: `${summary.streak} days`, hint: `Best: ${summary.longestStreak} days` },
    { icon: <Mic className="h-4 w-4" />, label: 'Speaking', value: `${summary.speakingSessions}`, hint: summary.speakingSessions ? `Avg score ${summary.speakingScore}%` : 'No sessions yet' },
    { icon: <BookOpen className="h-4 w-4" />, label: 'Vocabulary', value: `${summary.wordsSaved}`, hint: 'words saved' },
    { icon: <Target className="h-4 w-4" />, label: 'Quizzes', value: `${summary.quizzesTaken}`, hint: summary.quizzesTaken ? `Avg ${summary.quizAverage}%` : 'Take your first quiz' },
    { icon: <TrendingUp className="h-4 w-4" />, label: 'XP earned', value: `${summary.xp}`, hint: labelForLevel(data.profile.level) },
  ];

  return (
    <div className="space-y-5">
      <SectionTitle title="Your progress" subtitle="Everything you have practised with Nova." action={<Badge tone="nova">{earned}/{data.achievements.length} achievements</Badge>} />
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((tile) => (
          <Card key={tile.label} className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {tile.icon} {tile.label}
            </p>
            <p className="mt-1 text-xl font-black">{tile.value}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{tile.hint}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <p className="font-semibold">Weekly learning minutes</p>
          <div className="mt-4 flex h-40 items-end gap-2">
            {data.weekly.map((day, index) => (
              <div key={day.date ?? index} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-nova-500 to-violet-400"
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

        <Card>
          <p className="font-semibold">Lessons completed</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {summary.lessonsCompleted} of {summary.totalLessons} lessons
          </p>
          <Progress value={(summary.lessonsCompleted / Math.max(summary.totalLessons, 1)) * 100} className="mt-2" />
          <p className="mt-5 font-semibold">Skill breakdown</p>
          <div className="mt-3 space-y-2.5">
            {data.bySkill.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">No activity recorded yet.</p>}
            {data.bySkill.map((skill) => (
              <div key={skill.item_type}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">{SKILL_LABEL[skill.item_type] ?? skill.item_type}</span>
                  <span className="text-slate-400">{skill.count} · avg {Math.round(skill.avg)}%</span>
                </div>
                <Progress value={Math.min(100, skill.avg)} className="mt-1" />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <p className="font-semibold">Recent activity</p>
          {data.recent.length === 0 ? (
            <EmptyState icon={<Clock className="h-6 w-6" />} title="Nothing here yet" description="Finish a lesson or speaking practice to see your activity." />
          ) : (
            <ul className="mt-3 space-y-2">
              {data.recent.map((row, index) => (
                <li key={`${row.item_type}-${row.item_id}-${index}`} className="flex items-center justify-between rounded-xl bg-slate-100/70 px-3 py-2 text-xs dark:bg-white/5">
                  <span className="font-medium">{SKILL_LABEL[row.item_type] ?? row.item_type} #{row.item_id}</span>
                  <span className="text-slate-400">
                    {row.score != null ? `${Math.round(row.score)}%` : `${row.minutes ?? 0} min`} ·{' '}
                    {new Date(row.created_at).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <p className="flex items-center gap-2 font-semibold"><Award className="h-4 w-4 text-amber-500" /> Achievements</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {data.achievements.map((achievement) => (
              <div
                key={achievement.code}
                className={`rounded-2xl border p-3 text-center ${achievement.earned ? 'border-amber-300/60 bg-amber-50/60 dark:border-amber-400/30 dark:bg-amber-400/10' : 'border-slate-200/70 opacity-60 dark:border-white/10'}`}
              >
                <p className="text-xl">{achievement.icon ?? '🏅'}</p>
                <p className="mt-1 text-xs font-semibold">{achievement.title}</p>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">{achievement.description}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
