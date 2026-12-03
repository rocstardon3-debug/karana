import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, Sparkles, Volume2 } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { speechLangFor, useSpeaker } from '../lib/speech';
import { Badge, Button, Card, ErrorBanner, Progress, SectionTitle, Spinner, cn } from '../components/ui';

type Section = { heading?: string; body?: string; examples?: string[] };
type QuizQuestion = { q: string; options: string[]; answer?: number; why?: string };

type LessonDetailData = {
  lesson: {
    id: number;
    slug: string;
    title: string;
    level: string;
    skill: string;
    summary?: string;
    duration_min?: number;
    course_title?: string;
    content?: { sections?: Section[] } | string;
  };
  quiz?: { id: number; title: string; questions: QuizQuestion[] } | null;
  progress?: { completed?: boolean; score?: number } | null;
};

export default function LessonDetail() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const profile = (user?.profile ?? {}) as Record<string, unknown>;
  const speaker = useSpeaker();

  const [data, setData] = useState<LessonDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [completing, setCompleting] = useState(false);
  const [completed, setCompleted] = useState(false);

  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<{ score: number; total: number; percent: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await api<LessonDetailData>(`/lessons/${encodeURIComponent(slug)}`);
        if (cancelled) return;
        setData(res);
        setCompleted(Boolean(res.progress?.completed));
      } catch (e) {
        if (!cancelled) setError(errorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const sections: Section[] =
    data && data.lesson?.content && typeof data.lesson.content === 'object' && Array.isArray(data.lesson.content.sections)
      ? data.lesson.content.sections
      : [];

  const complete = async () => {
    if (!data) return;
    setCompleting(true);
    try {
      await api(`/lessons/${data.lesson.id}/complete`, {
        method: 'POST',
        body: { minutes: data.lesson.duration_min ?? 5 },
      });
      setCompleted(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setCompleting(false);
    }
  };

  const submitQuiz = async () => {
    if (!data?.quiz) return;
    const ordered = data.quiz.questions.map((_, i) => answers[i] ?? -1);
    setSubmitting(true);
    try {
      const res = await api<{ score: number; total: number; percent: number }>(
        `/quizzes/${data.quiz.id}/submit`,
        { method: 'POST', body: { answers: ordered } }
      );
      setQuizResult(res);
      if (!completed) void complete();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner className="h-7 w-7" /></div>;
  }
  if (error && !data) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <ErrorBanner message={error} />
        <Link to="/lessons" className="text-sm text-brand-600 hover:underline">Back to lessons</Link>
      </div>
    );
  }
  if (!data) return null;

  const quizDone = quizResult !== null;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/lessons" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> All lessons
      </Link>

      {error && <ErrorBanner message={error} />}

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{data.lesson.level}</Badge>
          <Badge>{data.lesson.skill}</Badge>
          {completed && <Badge tone="success">Completed</Badge>}
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">{data.lesson.title}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted">
          {data.lesson.course_title && <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{data.lesson.course_title}</span>}
          <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{data.lesson.duration_min ?? 5} min</span>
        </p>
        {data.lesson.summary && <p className="mt-3 text-[15px] leading-relaxed text-muted">{data.lesson.summary}</p>}
      </div>

      <div className="space-y-4">
        {sections.map((section, i) => (
          <Card key={`${section.heading}-${i}`} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-lg font-semibold">{section.heading ?? `Part ${i + 1}`}</h2>
              {section.body && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Volume2 className="h-4 w-4" />}
                  onClick={() => speaker.speak(section.body ?? '')}
                >
                  Listen
                </Button>
              )}
            </div>
            {section.body && <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{section.body}</p>}
            {!!section.examples?.length && (
              <ul className="mt-3 space-y-2">
                {section.examples.map((ex) => (
                  <li key={ex} className="flex items-start gap-2 rounded-xl bg-surface-2 p-3 text-sm">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                    <span className="flex-1">{ex}</span>
                    <button
                      type="button"
                      onClick={() => speaker.speak(ex)}
                      className="text-muted transition hover:text-brand-600"
                      aria-label="Play example"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}

        {sections.length === 0 && (
          <Card className="p-5 text-sm text-muted">
            This lesson's content is being prepared. Try the practice sections meanwhile.
          </Card>
        )}
      </div>

      {data.quiz && (
        <Card className="p-5">
          <SectionTitle title={data.quiz.title} subtitle="Answer to finish the lesson and earn XP." />
          <ol className="space-y-4">
            {data.quiz.questions.map((q, qi) => (
              <li key={q.q}>
                <p className="text-sm font-medium">{qi + 1}. {q.q}</p>
                <div className="mt-2 grid gap-2">
                  {q.options.map((opt, oi) => {
                    const chosen = answers[qi] === oi;
                    const correct = quizDone && oi === q.answer;
                    const wrong = quizDone && chosen && oi !== q.answer;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={quizDone}
                        onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-left text-sm transition',
                          chosen && !quizDone ? 'border-brand-500 bg-brand-500/10' : 'border-line hover:bg-surface-2',
                          correct && 'border-emerald-500 bg-emerald-500/10',
                          wrong && 'border-rose-500 bg-rose-500/10'
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>

          {quizResult && (
            <div className="mt-4 rounded-xl bg-surface-2 p-3">
              <p className="text-sm font-semibold">
                You scored {quizResult.score}/{quizResult.total} ({Math.round(quizResult.percent)}%)
              </p>
              <Progress value={quizResult.percent} className="mt-2" />
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              loading={submitting}
              disabled={quizDone || Object.keys(answers).length !== data.quiz.questions.length}
              onClick={submitQuiz}
            >
              Submit answers
            </Button>
            {!completed && (
              <Button variant="secondary" loading={completing} onClick={complete}>
                Mark lesson complete
              </Button>
            )}
          </div>
        </Card>
      )}

      {!data.quiz && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-muted">
            {completed ? 'Nice work — this lesson is complete.' : 'Finished reading? Mark it complete to keep your streak.'}
          </p>
          {completed ? (
            <Badge tone="success"><CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Completed</Badge>
          ) : (
            <Button loading={completing} onClick={complete}>Mark lesson complete</Button>
          )}
        </Card>
      )}

      <p className="px-1 text-[11px] text-muted">
        Pronunciation audio uses your browser's voice ({speechLangFor(String(profile.accent ?? 'indian'))}).
      </p>
    </div>
  );
}
