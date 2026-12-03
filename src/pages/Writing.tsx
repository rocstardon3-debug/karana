import { useEffect, useState } from 'react';
import { Check, ChevronRight, FileText, Lightbulb, Send, Sparkles } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { Badge, Button, Card, EmptyState, ErrorBanner, Progress, SectionTitle, Spinner, Textarea, cn } from '../components/ui';

type Prompt = { id: number; slug: string; title: string; level: string; prompt: string; tips?: string[] };
type Evaluation = {
  score?: number;
  summary?: string;
  strengths?: string[];
  improvements?: string[];
  corrected?: string;
  corrected_sentence?: string;
};

export default function Writing() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await api<{ prompts: Prompt[] }>('/writing');
        if (cancelled) return;
        setPrompts(res.prompts ?? []);
        setActiveId(res.prompts?.[0]?.id ?? null);
      } catch (e) {
        if (!cancelled) setError(errorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const active = prompts.find((p) => p.id === activeId) ?? null;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const submit = async () => {
    if (!active || !text.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await api<{ evaluation?: Evaluation } & Evaluation>(`/writing/${active.id}/submit`, {
        method: 'POST',
        body: { text },
      });
      setEvaluation((res.evaluation ?? res) as Evaluation);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-7 w-7" /></div>;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Writing practice</h1>
        <p className="mt-1 text-sm text-muted">Write a short answer, then get corrections and a natural rewrite.</p>
      </div>

      {error && <ErrorBanner message={error} />}

      {prompts.length === 0 ? (
        <EmptyState title="No writing prompts yet" body="Writing prompts will appear once they are added." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <Card className="p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Prompts</p>
            <div className="max-h-80 space-y-1 overflow-y-auto pr-1">
              {prompts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { setActiveId(p.id); setEvaluation(null); setText(''); }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition',
                    p.id === activeId ? 'bg-brand-500/10 font-semibold text-brand-600 dark:text-brand-300' : 'hover:bg-surface-2'
                  )}
                >
                  <span className="truncate">{p.title}</span>
                  <span className="shrink-0 text-[10px] uppercase text-muted">{p.level}</span>
                </button>
              ))}
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-brand-500" />
                <h2 className="font-display text-lg font-semibold">{active?.title}</h2>
              </div>
              <p className="mt-2 rounded-xl bg-surface-2 p-3 text-sm leading-relaxed">{active?.prompt}</p>
              {!!active?.tips?.length && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {active.tips.map((t) => (
                    <span key={t} className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] text-muted">
                      <Lightbulb className="h-3 w-3" /> {t}
                    </span>
                  ))}
                </div>
              )}

              <Textarea
                className="mt-4"
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write your answer in English…"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted">{words} words</span>
                <Button icon={<Send className="h-4 w-4" />} loading={busy} disabled={words < 5} onClick={submit}>
                  Check my writing
                </Button>
              </div>
            </Card>

            {evaluation && (
              <Card className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold">Feedback</h3>
                  <Badge tone={Number(evaluation.score ?? 0) >= 75 ? 'success' : Number(evaluation.score ?? 0) >= 50 ? 'warning' : 'danger'}>
                    {Math.round(Number(evaluation.score ?? 0))}/100
                  </Badge>
                </div>
                <Progress value={Number(evaluation.score ?? 0)} className="mt-3" />
                {evaluation.summary && <p className="mt-3 text-sm leading-relaxed">{evaluation.summary}</p>}
                {(evaluation.corrected || evaluation.corrected_sentence) && (
                  <div className="mt-3 rounded-xl border border-brand-500/30 bg-brand-500/5 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-300">Natural rewrite</p>
                    <p className="mt-1 text-sm">{evaluation.corrected || evaluation.corrected_sentence}</p>
                  </div>
                )}
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {!!evaluation.strengths?.length && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Strengths</p>
                      <ul className="space-y-1.5 text-sm">
                        {evaluation.strengths.map((s) => (
                          <li key={s} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {!!evaluation.improvements?.length && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">Fix next</p>
                      <ul className="space-y-1.5 text-sm">
                        {evaluation.improvements.map((s) => (
                          <li key={s} className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <Button variant="secondary" size="sm" className="mt-4" icon={<Sparkles className="h-4 w-4" />} onClick={() => setEvaluation(null)}>
                  Revise and try again
                </Button>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
