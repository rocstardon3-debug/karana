import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ChevronRight, Clock, PlayCircle } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { LEVELS, labelForLevel } from '../lib/constants';
import type { Course } from '../lib/types';
import { Badge, Card, ErrorBanner, Progress, SectionTitle, Spinner, cn } from '../components/ui';

export default function Lessons() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [level, setLevel] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api<{ courses: Course[] }>('/courses');
        setCourses(data.courses ?? []);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const visible = useMemo(
    () => (level === 'all' ? courses : courses.filter((course) => course.level === level)),
    [courses, level]
  );

  const totalLessons = courses.reduce((sum, course) => sum + (course.lessons?.length ?? 0), 0);
  const completed = courses.reduce((sum, course) => sum + (course.completed ?? 0), 0);

  if (loading) return <Card><Spinner label="Loading courses…" /></Card>;

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Courses & lessons"
        subtitle={`${completed} of ${totalLessons} lessons completed across ${courses.length} courses.`}
        action={<Badge tone="nova"><BookOpen className="h-3 w-3" /> {labelForLevel(level === 'all' ? undefined : level)}</Badge>}
      />

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setLevel('all')}
          className={cn(
            'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
            level === 'all' ? 'bg-nova-500 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
          )}
        >
          All levels
        </button>
        {LEVELS.map((item) => (
          <button
            key={item.value}
            onClick={() => setLevel(item.value)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
              level === item.value ? 'bg-nova-500 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {visible.map((course) => (
          <Card key={course.id} className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold">{course.title}</h3>
                  <Badge tone="slate">{labelForLevel(course.level)}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{course.description}</p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-nova-500/10 text-lg">
                {course.icon ?? '📘'}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{course.completed ?? 0}/{course.lessons?.length ?? 0} lessons</span>
              <Progress value={course.progress ?? 0} className="flex-1" />
              <span>{course.progress ?? 0}%</span>
            </div>

            <ul className="space-y-1.5">
              {(course.lessons ?? []).slice(0, 6).map((lesson) => (
                <li key={lesson.id}>
                  <Link
                    to={`/lessons/${lesson.slug}`}
                    className="flex items-center gap-2.5 rounded-xl border border-transparent bg-slate-100/60 px-3 py-2 text-sm transition hover:border-nova-400/40 hover:bg-nova-500/5 dark:bg-white/5"
                  >
                    {lesson.completed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <PlayCircle className="h-4 w-4 shrink-0 text-nova-500" />
                    )}
                    <span className="min-w-0 flex-1 truncate font-medium">{lesson.title}</span>
                    <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" /> {lesson.duration_min ?? 8}m
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </Link>
                </li>
              ))}
              {(course.lessons?.length ?? 0) > 6 && (
                <li className="px-3 pt-1 text-[11px] text-slate-400">+ {(course.lessons?.length ?? 0) - 6} more lessons</li>
              )}
            </ul>
          </Card>
        ))}
      </div>

      {visible.length === 0 && (
        <Card><p className="text-sm text-slate-500 dark:text-slate-400">No courses at this level yet.</p></Card>
      )}
    </div>
  );
}
