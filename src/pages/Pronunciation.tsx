import { useCallback, useEffect, useState } from 'react';
import { Mic, Square, RotateCcw, Volume2, Sparkles, Info } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { speechLangFor, useSpeaker, useSpeechRecognition } from '../lib/speech';
import { Badge, Button, Card, ErrorBanner, Progress, SectionTitle, Select, Spinner, Textarea, cn } from '../components/ui';

type Word = { id: number; word: string; phonetic?: string; meaning?: string; level?: string };
type DifficultWord = { item_id: number; word: string; phonetic?: string; meaning?: string; level?: string; best?: number };
type Score = { score?: number; method?: string; note?: string; missed?: string[] };

const SENTENCES: { text: string; tip: string }[] = [
  { text: 'Could you please tell me where the nearest station is?', tip: 'Link "tell me" smoothly, stress "nearest".' },
  { text: 'I would like to book a table for two at seven o\'clock.', tip: 'Keep the "v" in "seven" voiced.' },
  { text: 'She has been working here since last December.', tip: 'Blend "has been" without a pause.' },
  { text: 'Thank you very much for your help today.', tip: 'Put the "th" tongue lightly between your teeth.' },
  { text: 'I am confident that I can explain my project clearly.', tip: 'Stress the content words: confident, explain, clearly.' },
];

export default function Pronunciation() {
  const { user } = useAuth();
  const profile = (user?.profile ?? {}) as Record<string, unknown>;
  const rate = Number(profile.voice_speed ?? 1) || 1;

  const [accent, setAccent] = useState<'american' | 'british'>(profile.accent === 'british' ? 'british' : 'american');
  const lang = speechLangFor(accent === 'british' ? 'en-GB' : 'en-US');
  const speaker = useSpeaker();

  const [tab, setTab] = useState<'words' | 'sentences' | 'difficult'>('words');
  const [words, setWords] = useState<Word[]>([]);
  const [index, setIndex] = useState(0);
  const [difficult, setDifficult] = useState<DifficultWord[]>([]);
  const [sentenceIndex, setSentenceIndex] = useState(0);

  const [spoken, setSpoken] = useState('');
  const [result, setResult] = useState<Score | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const recognition = useSpeechRecognition({
    lang,
    onFinal: (text) => setSpoken((prev) => (prev ? `${prev} ${text}` : text)),
  });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [v, d] = await Promise.all([
          api<{ vocabulary: Word[] }>('/vocabulary'),
          api<{ difficult: DifficultWord[] }>('/pronunciation/difficult-words').catch(() => ({ difficult: [] })),
        ]);
        if (cancelled) return;
        setWords(v.vocabulary ?? []);
        setDifficult(d.difficult ?? []);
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

  const currentWord = words[index];
  const currentSentence = SENTENCES[sentenceIndex];
  const difficultWord = difficult[0];

  const target =
    tab === 'words'
      ? currentWord?.word ?? ''
      : tab === 'sentences'
        ? currentSentence.text
        : difficultWord?.word ?? '';

  const targetMeaning =
    tab === 'words' ? currentWord?.meaning : tab === 'difficult' ? difficultWord?.meaning : currentSentence.tip;

  const score = useCallback(async () => {
    if (!target || !spoken.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await api<Score>('/pronunciation/score', {
        method: 'POST',
        body: { target, spoken },
      });
      setResult(res);
      if (tab === 'words' && currentWord) {
        void api('/pronunciation/word', {
          method: 'POST',
          body: { wordId: currentWord.id, score: Math.round(Number(res.score ?? 0)) || 0 },
        }).catch(() => undefined);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }, [target, spoken, tab, currentWord]);

  const reset = () => {
    setSpoken('');
    setResult(null);
    recognition.reset();
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-7 w-7" /></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Pronunciation</h1>
          <p className="mt-1 text-sm text-muted">Listen, repeat, and compare what the speech engine actually heard.</p>
        </div>
        <div className="w-40">
          <Select value={accent} onChange={(e) => { setAccent(e.target.value as 'american' | 'british'); reset(); }} aria-label="Accent">
            <option value="american">American English</option>
            <option value="british">British English</option>
          </Select>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="flex gap-1 rounded-xl bg-surface-2 p-1">
        {(['words', 'sentences', 'difficult'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setTab(t); reset(); }}
            className={cn(
              'flex-1 rounded-lg px-3 py-2 text-sm font-medium capitalize transition',
              tab === t ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            )}
          >
            {t === 'difficult' ? 'Difficult words' : t}
          </button>
        ))}
      </div>

      <Card className="p-6">
        {tab === 'difficult' && difficult.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            No difficult words yet. Practice some words first — the ones you score low on will appear here.
          </p>
        ) : (
          <>
            <SectionTitle
              title="Say this"
              subtitle={tab === 'sentences' ? 'Read the sentence naturally, at a normal speed.' : 'Say the word clearly, then check your score.'}
            />

            <div className="rounded-2xl bg-surface-2 p-5 text-center">
              <p className={cn('font-display font-bold', tab === 'sentences' ? 'text-xl leading-relaxed sm:text-2xl' : 'text-3xl sm:text-4xl')}>
                {target}
              </p>
              {(tab === 'words' || tab === 'difficult') && (currentWord?.phonetic || difficultWord?.phonetic) && (
                <p className="mt-1 text-sm text-muted">/{tab === 'words' ? currentWord?.phonetic : difficultWord?.phonetic}/</p>
              )}
              {targetMeaning && <p className="mt-2 text-sm text-muted">{targetMeaning}</p>}
              {tab === 'difficult' && typeof difficultWord?.best === 'number' && (
                <Badge className="mt-2" tone="warning">Best so far: {Math.round(difficultWord.best)}</Badge>
              )}
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button variant="secondary" size="sm" icon={<Volume2 className="h-4 w-4" />} onClick={() => speaker.speak(target, { rate, lang })}>
                Listen
              </Button>
              <Button
                size="sm"
                icon={recognition.listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                variant={recognition.listening ? 'danger' : 'primary'}
                disabled={!recognition.supported}
                onClick={() => (recognition.listening ? recognition.stop() : recognition.start())}
              >
                {recognition.listening ? 'Stop' : 'Record'}
              </Button>
              <Button variant="ghost" size="sm" icon={<RotateCcw className="h-4 w-4" />} onClick={reset}>Reset</Button>
            </div>

            {!recognition.supported && (
              <p className="mt-3 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
                This browser has no speech recognition engine. Chrome or Edge supports it; you can also type what you said below.
              </p>
            )}

            <div className="mt-4">
              <label className="mb-1 block text-xs font-medium text-muted">What the engine heard</label>
              <Textarea rows={3} value={spoken} onChange={(e) => setSpoken(e.target.value)} placeholder="Your speech appears here…" />
              {recognition.interim && <p className="mt-1 text-xs italic text-muted">{recognition.interim}</p>}
              {recognition.error && <p className="mt-1 text-xs text-rose-500">{recognition.error}</p>}
            </div>

            <Button className="mt-3" icon={<Sparkles className="h-4 w-4" />} loading={busy} disabled={!spoken.trim()} onClick={score}>
              Score my pronunciation
            </Button>

            {result && (
              <div className="mt-5 rounded-xl border border-line p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Match score</p>
                  <Badge tone={Number(result.score ?? 0) >= 75 ? 'success' : Number(result.score ?? 0) >= 50 ? 'warning' : 'danger'}>
                    {Math.round(Number(result.score ?? 0))}/100
                  </Badge>
                </div>
                <Progress className="mt-2" value={Number(result.score ?? 0)} />
                {result.note && <p className="mt-2 text-sm text-muted">{result.note}</p>}
                {!!result.missed?.length && (
                  <p className="mt-2 text-sm">
                    <span className="text-muted">Words the engine missed: </span>
                    {result.missed.join(', ')}
                  </p>
                )}
                <p className="mt-3 flex items-start gap-1.5 text-[11px] text-muted">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" />
                  Scoring compares your transcript with the target text. It measures word accuracy, not phonetic detail —
                  we do not claim pronunciation precision beyond what the speech engine reports.
                </p>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (tab === 'words') setIndex((i) => Math.max(0, i - 1));
                  else if (tab === 'sentences') setSentenceIndex((i) => Math.max(0, i - 1));
                  reset();
                }}
              >
                Previous
              </Button>
              <span className="text-xs text-muted">
                {tab === 'words' ? `${index + 1} / ${words.length}` : tab === 'sentences' ? `${sentenceIndex + 1} / ${SENTENCES.length}` : 'Lowest scores'}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (tab === 'words') setIndex((i) => Math.min(words.length - 1, i + 1));
                  else if (tab === 'sentences') setSentenceIndex((i) => Math.min(SENTENCES.length - 1, i + 1));
                  reset();
                }}
              >
                Next
              </Button>
            </div>
          </>
        )}
      </Card>

      {difficult.length > 1 && tab === 'difficult' && (
        <Card className="p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Words to revisit</p>
          <div className="flex flex-wrap gap-2">
            {difficult.slice(0, 12).map((d) => (
              <span key={d.item_id} className="rounded-full bg-surface-2 px-3 py-1 text-xs">
                {d.word} <span className="text-muted">{Math.round(Number(d.best ?? 0))}</span>
              </span>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
