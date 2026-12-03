import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCcw,
  Search,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { LEVELS, labelForLanguage, labelForLevel } from '../lib/constants';
import { speechLangFor, useSpeaker } from '../lib/speech';
import { Badge, Button, Card, EmptyState, ErrorBanner, Input, Progress, SectionTitle, Select, Spinner, cn } from '../components/ui';

type Word = {
  id: number;
  word: string;
  phonetic?: string;
  meaning: string;
  example?: string;
  level?: string;
  category?: string;
  translations?: Record<string, string>;
  synonyms?: string[];
  antonyms?: string[];
  saved?: boolean;
};

type QuizQuestion = { id: number; word: string; options: string[] };
type QuizResult = {
  score: number;
  total: number;
  percent: number;
  review?: { word: string; correct: boolean; correctAnswer?: string }[];
};

const NATIVE_KEY: Record<string, string> = {
  telugu: 'te',
  hindi: 'hi',
  tamil: 'ta',
  kannada: 'kn',
  malayalam: 'ml',
};

export default function Vocabulary() {
  const { user } = useAuth();
  const profile = (user?.profile ?? {}) as Record<string, unknown>;
  const nativeLanguage = String(profile.native_language ?? 'english');
  const nativeKey = NATIVE_KEY[nativeLanguage];
  const speaker = useSpeaker();
  const rate = Number(profile.voice_speed ?? 1) || 1;
  const lang = speechLangFor(String(profile.accent ?? 'indian'));

  const [words, setWords] = useState<Word[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [level, setLevel] = useState('all');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [flashcards, setFlashcards] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [quizBusy, setQuizBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (level !== 'all') params.set('level', level);
      if (category !== 'all') params.set('category', category);
      if (search.trim()) params.set('q', search.trim());
      if (savedOnly) params.set('saved', '1');
      const res = await api<{ vocabulary: Word[]; categories: string[]; savedCount: number }>(
        `/vocabulary?${params.toString()}`
      );
      setWords(res.vocabulary ?? []);
      setCategories(res.categories ?? []);
      setSavedCount(res.savedCount ?? 0);
      setCardIndex(0);
      setRevealed(false);
      setError('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [level, category, search, savedOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleSave = async (word: Word) => {
    try {
      const res = await api<{ saved: boolean }>(`/vocabulary/${word.id}/save`, { method: 'POST' });
      setWords((prev) => prev.map((w) => (w.id === word.id ? { ...w, saved: res.saved } : w)));
      setSavedCount((c) => Math.max(0, c + (res.saved ? 1 : -1)));
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const startQuiz = async () => {
    setQuizBusy(true);
    setQuizResult(null);
    setAnswers({});
    try {
      const params = level !== 'all' ? `?level=${level}` : '';
      const res = await api<{ questions: QuizQuestion[] }>(`/vocabulary/quiz${params}`);
      setQuiz(res.questions ?? []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setQuizBusy(false);
    }
  };

  const submitQuiz = async () => {
    if (!quiz) return;
    setQuizBusy(true);
    try {
      const payload = {
        answers: quiz.map((q, i) => ({ id: q.id, choice: answers[i] ?? -1 })),
      };
      const res = await api<QuizResult>('/vocabulary/quiz/submit', { method: 'POST', body: payload });
      setQuizResult(res);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setQuizBusy(false);
    }
  };

  const card = words[cardIndex];
  const nativeTranslation = useMemo(() => {
    if (!nativeKey || !card?.translations) return '';
    return card.translations[nativeKey] ?? '';
  }, [card, nativeKey]);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Vocabulary</h1>
          <p className="mt-1 text-sm text-muted">
            {savedCount} saved word{savedCount === 1 ? '' : 's'} · translations in {labelForLanguage(nativeLanguage)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" icon={<Layers className="h-4 w-4" />} onClick={() => setFlashcards((v) => !v)}>
            {flashcards ? 'Card grid' : 'Flashcards'}
          </Button>
          <Button size="sm" icon={<BookMarked className="h-4 w-4" />} loading={quizBusy} onClick={startQuiz}>
            Quiz me
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px_160px_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              className="pl-9"
              placeholder="Search a word or meaning"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level">
            <option value="all">All levels</option>
            {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </Select>
          <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Button
            variant={savedOnly ? 'primary' : 'outline'}
            size="md"
            icon={<Star className="h-4 w-4" />}
            onClick={() => setSavedOnly((v) => !v)}
          >
            Saved
          </Button>
        </div>
      </Card>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner className="h-7 w-7" /></div>
      ) : words.length === 0 ? (
        <EmptyState title="No words match" body="Try a different level, category or search term." />
      ) : flashcards ? (
        <Card className="p-6">
          <div className="mx-auto max-w-lg text-center">
            <p className="text-xs uppercase tracking-wide text-muted">
              Card {cardIndex + 1} of {words.length}
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold">{card?.word}</h2>
            {card?.phonetic && <p className="mt-1 text-sm text-muted">/{card.phonetic}/</p>}

            <div className="mt-4 flex justify-center gap-2">
              <Button size="sm" variant="secondary" icon={<Volume2 className="h-4 w-4" />} onClick={() => speaker.speak(card?.word ?? '', { rate, lang })}>
                Hear it
              </Button>
              <Button size="sm" variant="ghost" icon={<RotateCcw className="h-4 w-4" />} onClick={() => setRevealed((v) => !v)}>
                {revealed ? 'Hide' : 'Reveal'}
              </Button>
            </div>

            {revealed && (
              <div className="mt-5 space-y-3 text-left">
                <div className="rounded-xl bg-surface-2 p-4">
                  <p className="text-sm font-medium">{card?.meaning}</p>
                  {nativeTranslation && <p className="mt-1 text-sm text-muted">{nativeTranslation}</p>}
                  {card?.example && <p className="mt-2 text-sm italic text-muted">"{card.example}"</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {card?.synonyms?.map((s) => <Badge key={s} tone="success">{s}</Badge>)}
                  {card?.antonyms?.map((a) => <Badge key={a} tone="danger">{a}</Badge>)}
                </div>
              </div>
            )}

            <div className="mt-6 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                icon={<ChevronLeft className="h-4 w-4" />}
                disabled={cardIndex === 0}
                onClick={() => { setCardIndex((i) => Math.max(0, i - 1)); setRevealed(false); }}
              >
                Prev
              </Button>
              <Button
                size="sm"
                icon={<ChevronRight className="h-4 w-4" />}
                disabled={cardIndex >= words.length - 1}
                onClick={() => { setCardIndex((i) => Math.min(words.length - 1, i + 1)); setRevealed(false); }}
              >
                Next
              </Button>
            </div>
            <Progress className="mt-4" value={((cardIndex + 1) / words.length) * 100} />
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {words.map((word) => {
            const translation = nativeKey ? word.translations?.[nativeKey] : '';
            return (
              <Card key={word.id} className="flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold">{word.word}</h3>
                    {word.phonetic && <p className="text-xs text-muted">/{word.phonetic}/</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSave(word)}
                    aria-label={word.saved ? 'Remove from saved' : 'Save word'}
                    className={cn('rounded-full p-1.5 transition', word.saved ? 'text-amber-500' : 'text-muted hover:text-amber-500')}
                  >
                    <Star className={cn('h-4 w-4', word.saved && 'fill-current')} />
                  </button>
                </div>

                <p className="mt-2 text-sm">{word.meaning}</p>
                {translation && <p className="mt-0.5 text-xs text-muted">{translation}</p>}
                {word.example && <p className="mt-2 text-xs italic text-muted">"{word.example}"</p>}

                {!!word.synonyms?.length && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {word.synonyms.slice(0, 3).map((s) => (
                      <span key={s} className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">{s}</span>
                    ))}
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <Badge>{word.level ?? word.category ?? 'core'}</Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Volume2 className="h-4 w-4" />}
                    onClick={() => speaker.speak(`${word.word}. ${word.meaning}`, { rate, lang })}
                  >
                    Play
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {quiz && (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <SectionTitle title="Vocabulary quiz" subtitle="Pick the correct meaning for each word." />
            <Button variant="ghost" size="sm" icon={<X className="h-4 w-4" />} onClick={() => { setQuiz(null); setQuizResult(null); }}>
              Close
            </Button>
          </div>

          <ol className="space-y-4">
            {quiz.map((q, qi) => (
              <li key={q.id}>
                <p className="text-sm font-medium">{qi + 1}. {q.word}</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oi) => {
                    const chosen = answers[qi] === oi;
                    const reviewItem = quizResult?.review?.[qi];
                    const isCorrect = Boolean(quizResult) && reviewItem?.correct && chosen;
                    const isWrong = Boolean(quizResult) && chosen && !reviewItem?.correct;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(quizResult)}
                        onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-left text-sm transition',
                          chosen && !quizResult ? 'border-brand-500 bg-brand-500/10' : 'border-line hover:bg-surface-2',
                          isCorrect && 'border-emerald-500 bg-emerald-500/10',
                          isWrong && 'border-rose-500 bg-rose-500/10'
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizResult?.review?.[qi] && !quizResult.review[qi].correct && quizResult.review[qi].correctAnswer && (
                  <p className="mt-1 text-xs text-muted">Answer: {quizResult.review[qi].correctAnswer}</p>
                )}
              </li>
            ))}
          </ol>

          {quizResult ? (
            <div className="mt-4 rounded-xl bg-surface-2 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Check className="h-4 w-4 text-emerald-500" />
                {quizResult.score}/{quizResult.total} correct ({Math.round(quizResult.percent)}%)
              </p>
              <Progress className="mt-2" value={quizResult.percent} />
              <Button className="mt-3" size="sm" variant="secondary" onClick={startQuiz}>New quiz</Button>
            </div>
          ) : (
            <Button
              className="mt-4"
              loading={quizBusy}
              disabled={Object.keys(answers).length !== quiz.length}
              onClick={submitQuiz}
            >
              Check answers
            </Button>
          )}
        </Card>
      )}

      {nativeLanguage !== 'english' && (
        <p className="px-1 text-[11px] text-muted">
          Native-language meanings are shown for {labelForLanguage(nativeLanguage)} where a translation is available.
        </p>
      )}
    </div>
  );
}
