import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, Lightbulb, Mic, MicOff, RotateCcw, Sparkles, Square, Volume2 } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { speechLangFor, useSpeaker, useSpeechRecognition } from '../lib/speech';
import { Badge, Button, Card, EmptyState, ErrorBanner, Progress, SectionTitle, Spinner, Textarea, cn } from '../components/ui';

type Scenario = {
  id: number;
  title: string;
  level: string;
  prompt: string;
  tips?: string[];
  follow_ups?: string[];
};

type Evaluation = {
  score?: number;
  summary?: string;
  strengths?: string[];
  improvements?: string[];
  corrected?: string;
  corrected_sentence?: string;
};

type Session = {
  id: number;
  scenario_title?: string;
  transcript?: string;
  score?: number;
  created_at?: string;
};

export default function Speaking() {
  const { user } = useAuth();
  const profile = (user?.profile ?? {}) as Record<string, unknown>;
  const accent = String(profile.accent ?? 'indian');
  const nativeLanguage = String(profile.native_language ?? 'english');

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [answer, setAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  const speaker = useSpeaker();
  const speechRate = Number(profile.voice_speed ?? 1) || 1;

  const active = useMemo(
    () => scenarios.find((s) => s.id === activeId) ?? scenarios[0],
    [scenarios, activeId]
  );

  const evaluate = useCallback(
    async (text: string, scenario: Scenario) => {
      const clean = text.trim();
      if (!clean) return;
      setBusy(true);
      setError('');
      try {
        const data = await api<{ evaluation?: Evaluation } & Evaluation>('/ai/evaluate', {
          method: 'POST',
          body: { prompt: scenario.prompt, transcript: clean, kind: 'speaking' },
        });
        const ev = (data.evaluation ?? data) as Evaluation;
        setEvaluation(ev);
        void api('/speaking/sessions', {
          method: 'POST',
          body: {
            scenarioId: scenario.id,
            scenarioTitle: scenario.title,
            transcript: clean,
            score: Math.round(Number(ev.score ?? 0)) || 0,
            feedback: ev,
          },
        }).then(() =>
          api<{ sessions: Session[] }>('/speaking/sessions')
            .then((r) => setSessions(r.sessions ?? []))
            .catch(() => undefined)
        ).catch(() => undefined);
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setBusy(false);
      }
    },
    []
  );

  const recognition = useSpeechRecognition({
    lang: speechLangFor(accent),
    onFinal: (text) => {
      setAnswer((prev) => (prev ? `${prev} ${text}` : text));
    },
  });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [s, sess] = await Promise.all([
          api<{ scenarios: Scenario[] }>('/speaking/scenarios'),
          api<{ sessions: Session[] }>('/speaking/sessions').catch(() => ({ sessions: [] })),
        ]);
        if (cancelled) return;
        setScenarios(s.scenarios ?? []);
        setSessions(sess.sessions ?? []);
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

  const reset = () => {
    setEvaluation(null);
    setAnswer('');
    recognition.reset();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Speaking practice</h1>
        <p className="mt-1 text-sm text-muted">
          Real situations, real microphone. Nova scores what you actually said and shows how to say it better.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner className="h-7 w-7" /></div>
      ) : scenarios.length === 0 ? (
        <EmptyState title="No speaking scenarios yet" body="Ask an admin to add speaking scenarios." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-5">
            <Card className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">{active?.level}</Badge>
                <h2 className="font-display text-lg font-semibold">{active?.title}</h2>
              </div>
              <p className="mt-3 rounded-xl bg-surface-2 p-4 text-[15px] leading-relaxed">{active?.prompt}</p>

              {!!active?.tips?.length && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {active.tips.map((tip) => (
                    <span key={tip} className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1 text-xs text-muted">
                      <Lightbulb className="h-3 w-3" /> {tip}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Volume2 className="h-4 w-4" />}
                  onClick={() => speaker.speak(active?.prompt ?? '', { rate: speechRate, lang: speechLangFor(accent) })}
                >
                  Hear the prompt
                </Button>
                <Button variant="ghost" size="sm" icon={<RotateCcw className="h-4 w-4" />} onClick={reset}>
                  Start over
                </Button>
              </div>
            </Card>

            <Card className="p-5">
              <SectionTitle title="Your answer" subtitle="Speak with the microphone or type it out." />

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => (recognition.listening ? recognition.stop() : recognition.start())}
                  disabled={!recognition.supported || busy}
                  className={cn(
                    'grid h-14 w-14 shrink-0 place-items-center rounded-full text-white transition disabled:opacity-40',
                    recognition.listening ? 'animate-pulse bg-rose-500' : 'bg-brand-500 hover:bg-brand-600'
                  )}
                  aria-label={recognition.listening ? 'Stop recording' : 'Start recording'}
                >
                  {recognition.listening ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {recognition.listening ? 'Listening… speak now' : recognition.supported ? 'Tap the mic to answer' : 'Microphone not supported here'}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {recognition.error || recognition.interim || 'Your speech is transcribed in this browser, then sent for feedback.'}
                  </p>
                </div>
              </div>

              {!recognition.supported && (
                <p className="mt-3 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
                  This browser has no speech recognition engine. Use Chrome or Edge for voice, or type your answer below.
                </p>
              )}

              <Textarea
                className="mt-4"
                rows={4}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type what you would say…"
              />

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  icon={<Sparkles className="h-4 w-4" />}
                  loading={busy}
                  disabled={!answer.trim() || !active}
                  onClick={() => active && evaluate(answer, active)}
                >
                  Evaluate my answer
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={recognition.supported ? <MicOff className="h-4 w-4" /> : undefined}
                  onClick={() => setAnswer('')}
                >
                  Clear
                </Button>
              </div>
            </Card>

            {evaluation && (
              <Card className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold">Nova's feedback</h3>
                  <Badge tone={Number(evaluation.score ?? 0) >= 75 ? 'success' : Number(evaluation.score ?? 0) >= 50 ? 'warning' : 'danger'}>
                    {Math.round(Number(evaluation.score ?? 0))}/100
                  </Badge>
                </div>
                <Progress value={Number(evaluation.score ?? 0)} className="mt-3" />
                {evaluation.summary && <p className="mt-4 text-sm leading-relaxed">{evaluation.summary}</p>}

                {(evaluation.corrected || evaluation.corrected_sentence) && (
                  <div className="mt-4 rounded-xl border border-brand-500/30 bg-brand-500/5 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-300">Better version</p>
                    <p className="mt-1 text-sm">{evaluation.corrected || evaluation.corrected_sentence}</p>
                  </div>
                )}

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {!!evaluation.strengths?.length && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">What worked</p>
                      <ul className="space-y-1.5 text-sm">
                        {evaluation.strengths.map((s) => (
                          <li key={s} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {!!evaluation.improvements?.length && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">Next steps</p>
                      <ul className="space-y-1.5 text-sm">
                        {evaluation.improvements.map((s) => (
                          <li key={s} className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {!!active?.follow_ups?.length && (
                  <div className="mt-4 border-t border-line pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">Keep going — try answering these</p>
                    <ul className="mt-2 space-y-1 text-sm text-muted">
                      {active.follow_ups.map((f) => <li key={f}>• {f}</li>)}
                    </ul>
                  </div>
                )}

                <div className="mt-4 flex gap-2">
                  <Button variant="secondary" size="sm" icon={<RotateCcw className="h-4 w-4" />} onClick={reset}>
                    Try again
                  </Button>
                  {scenarios.length > 1 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const idx = scenarios.findIndex((s) => s.id === active?.id);
                        const next = scenarios[(idx + 1) % scenarios.length];
                        setActiveId(next.id);
                        reset();
                      }}
                    >
                      Next scenario
                    </Button>
                  )}
                </div>
              </Card>
            )}
          </div>

          <div className="space-y-4">
            <Card className="p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Scenarios</p>
              <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
                {scenarios.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { setActiveId(s.id); reset(); }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition',
                      s.id === active?.id ? 'bg-brand-500/10 font-semibold text-brand-600 dark:text-brand-300' : 'hover:bg-surface-2'
                    )}
                  >
                    <span className="truncate">{s.title}</span>
                    <span className="shrink-0 text-[10px] uppercase text-muted">{s.level}</span>
                  </button>
                ))}
              </div>
            </Card>

            <Card className="p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Recent sessions</p>
              {sessions.length === 0 ? (
                <p className="text-sm text-muted">Your evaluated answers will appear here.</p>
              ) : (
                <ul className="space-y-2">
                  {sessions.slice(0, 6).map((s) => (
                    <li key={s.id} className="rounded-lg bg-surface-2 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium">{s.scenario_title ?? 'Practice'}</span>
                        <span className="shrink-0 text-xs text-muted">{Math.round(Number(s.score ?? 0))}/100</span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted">{s.transcript}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <p className="px-1 text-[11px] leading-relaxed text-muted">
              Feedback language: {nativeLanguage === 'english' ? 'English' : 'English with native-language explanations'}.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
