import { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Play, XCircle } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { Badge, Button, Card, EmptyState, ErrorBanner, Progress, SectionTitle, Spinner, cn } from '../components/ui';

type Item = { id: number; slug: string; title: string; level: string; passage: string; questions: { q: string; options: string[] }[] };
type Review = { question: string; chosen: string | null; correctAnswer: string | null; correct: boolean; why: string | null };
type Result = { score: number; total: number; percent: number; review: Review[] };

export default function Reading() {
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState<Item | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api<{ items: Item[] }>('/reading');
        setItems(data.items ?? []);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function submit() {
    if (!active) return;
    setBusy(true);
    setError(null);
    try {
      const payload = active.questions.map((_, index) => Number(answers[index] ?? -1));
      const data = await api<Result>(`/reading/${active.id}/submit`, { method: 'POST', body: { answers: payload } });
      setResult(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Card><Spinner label="Loading reading passages…" /></Card>;

  if (!active) {
    return (
      <div className="space-y-5">
        <SectionTitle title="Reading practice" subtitle="Read a passage, then check your comprehension." />
        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        {items.length === 0 ? (
          <EmptyState icon={<BookOpen className="h-6 w-6" />} title="No passages yet" description="Reading passages added by an admin will appear here." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">{item.title}</h3>
                    <Badge tone="slate">{item.level}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.passage}</p>
                </div>
                <Button variant="secondary" onClick={() => { setActive(item); setAnswers({}); setResult(null); }} icon={<Play className="h-4 w-4" />}>Read</Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button onClick={() => setActive(null)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-nova-600 dark:text-nova-300">
        <ArrowLeft className="h-4 w-4" /> All passages
      </button>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{active.title}</h2>
          <Badge tone="slate">{active.level}</Badge>
        </div>
        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">{active.passage}</p>
      </Card>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <Card className="space-y-4">
        {active.questions.map((question, qIndex) => {
          const review = result?.review[qIndex];
          return (
            <div key={qIndex} className="space-y-2">
              <p className="text-sm font-semibold">{qIndex + 1}. {question.q}</p>
              <div className="grid gap-1.5">
                {question.options.map((option, oIndex) => {
                  const selected = answers[qIndex] === oIndex;
                  const isCorrect = review && review.correctAnswer === option;
                  const isWrongPick = review && review.chosen === option && !review.correct;
                  return (
                    <button
                      key={oIndex}
                      disabled={Boolean(result)}
                      onClick={() => setAnswers((prev) => ({ ...prev, [qIndex]: oIndex }))}
                      className={cn(
                        'flex items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition',
                        selected ? 'border-nova-500 bg-nova-500/10 font-medium' : 'border-slate-200 hover:border-nova-300 dark:border-white/10',
                        isCorrect && 'border-emerald-500 bg-emerald-500/10',
                        isWrongPick && 'border-rose-400 bg-rose-500/10'
                      )}
                    >
                      <span>{option}</span>
                      {isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                      {isWrongPick && <XCircle className="h-4 w-4 text-rose-500" />}
                    </button>
                  );
                })}
              </div>
              {review?.why && <p className="text-xs text-slate-500 dark:text-slate-400">Why: {review.why}</p>}
            </div>
          );
        })}

        {result ? (
          <div className="space-y-3 rounded-2xl bg-slate-100/70 p-4 dark:bg-white/5">
            <div className="flex items-center justify-between">
              <p className="font-semibold">Comprehension</p>
              <p className="font-black">{result.score}/{result.total} · {result.percent}%</p>
            </div>
            <Progress value={result.percent} tone={result.percent >= 60 ? 'mint' : 'sun'} />
            <Button variant="secondary" onClick={() => { setAnswers({}); setResult(null); }}>Try again</Button>
          </div>
        ) : (
          <Button className="w-full" loading={busy} disabled={Object.keys(answers).length < active.questions.length} onClick={() => void submit()}>
            Check answers
          </Button>
        )}
      </Card>
    </div>
  );
}
