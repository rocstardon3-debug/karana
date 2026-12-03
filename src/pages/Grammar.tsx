import { useCallback, useEffect, useState } from 'react';
import { Check, Clipboard, Mic, MicOff, PenLine, Sparkles, Square } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { speechLangFor, useSpeechRecognition, useSpeaker } from '../lib/speech';
import type { GrammarIssue, GrammarResult } from '../lib/types';
import { Badge, Button, Card, EmptyState, ErrorBanner, NoticeBanner, SectionTitle, Spinner, Textarea } from '../components/ui';

type HistoryRow = GrammarResult & { id: number; created_at?: string; source?: string };

const EXAMPLES = [
  'I am go to college every day.',
  'She don’t like coffee.',
  'Yesterday I eat rice and I am agree with you.',
];

export default function Grammar() {
  const { user } = useAuth();
  const profile = user?.profile;
  const [text, setText] = useState('');
  const [result, setResult] = useState<GrammarResult | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const speaker = useSpeaker();

  const recognition = useSpeechRecognition({
    lang: speechLangFor(profile?.accent),
    onFinal: (spoken) => setText(spoken),
  });

  const loadHistory = useCallback(async () => {
    try {
      const data = await api<{ history: HistoryRow[] }>('/grammar/history');
      setHistory(data.history ?? []);
    } catch {
      /* history is optional */
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function check(event?: React.FormEvent) {
    event?.preventDefault();
    if (text.trim().length < 2) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api<GrammarResult>('/ai/grammar', { method: 'POST', body: { text: text.trim() } });
      setResult(data);
      void loadHistory();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function copyCorrected() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.improved || result.corrected);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setError('Could not copy to the clipboard on this device.');
    }
  }

  const issues: GrammarIssue[] = result?.issues ?? [];

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Grammar correction"
        subtitle="Type or dictate a sentence and Nova explains every mistake."
        action={<Badge tone="nova"><PenLine className="h-3 w-3" /> {profile?.level ?? 'beginner'}</Badge>}
      />

      <Card>
        <form onSubmit={check} className="space-y-3">
          <Textarea
            value={recognition.listening ? `${text} ${recognition.interim}`.trim() : text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Write a sentence in English, for example: I am go to college every day."
            rows={4}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" loading={loading} icon={<Sparkles className="h-4 w-4" />}>
              Check grammar
            </Button>
            <Button
              type="button"
              variant={recognition.listening ? 'danger' : 'outline'}
              onClick={() => (recognition.listening ? recognition.stop() : recognition.start())}
              icon={recognition.listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            >
              {recognition.listening ? 'Stop' : 'Speak instead'}
            </Button>
            <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">{text.trim().length} characters</span>
          </div>
          {!recognition.supported && (
            <p className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-300">
              <MicOff className="h-3.5 w-3.5" /> Voice input is not available in this browser; typing works everywhere.
            </p>
          )}
          {recognition.error && <ErrorBanner message={recognition.error} onDismiss={recognition.reset} />}
          {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Try:</span>
          {EXAMPLES.map((example) => (
            <button
              key={example}
              onClick={() => setText(example)}
              className="rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-nova-400 hover:text-nova-600 dark:border-white/15 dark:text-slate-300"
            >
              {example}
            </button>
          ))}
        </div>
      </Card>

      {loading && <Card><Spinner label="Nova is reading your sentence…" /></Card>}

      {result && (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card className="space-y-4">
            {result.notice && <NoticeBanner title="How this was checked">{result.notice}</NoticeBanner>}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Original</p>
              <p className="mt-1 rounded-2xl bg-rose-500/5 px-4 py-3 text-sm text-rose-700 line-through decoration-rose-400/50 dark:text-rose-300">
                {result.original}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Correct sentence</p>
              <p className="mt-1 rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-200">
                {result.corrected}
              </p>
            </div>
            {result.improved && result.improved !== result.corrected && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">More natural</p>
                <p className="mt-1 rounded-2xl bg-nova-500/10 px-4 py-3 text-sm text-nova-700 dark:text-nova-200">{result.improved}</p>
              </div>
            )}
            {result.explanation && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Why</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{result.explanation}</p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                icon={<Clipboard className="h-4 w-4" />}
                onClick={() => void copyCorrected()}
              >
                {copied ? 'Copied' : 'Copy corrected'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                icon={<Check className="h-4 w-4" />}
                onClick={() => void speaker.speak(result.improved || result.corrected, { rate: 0.95, lang: speechLangFor(profile?.accent) })}
              >
                Listen
              </Button>
              <Badge tone={result.source === 'ai' ? 'nova' : 'slate'} className="self-center">
                {result.source === 'ai' ? 'Checked by AI' : 'Checked by rule engine'}
              </Badge>
            </div>
          </Card>

          <Card className="space-y-4">
            <div>
              <p className="mb-2 font-semibold">Mistakes found ({issues.length})</p>
              {issues.length === 0 ? (
                <p className="text-sm text-emerald-600 dark:text-emerald-300">No grammar mistakes detected. Nice work!</p>
              ) : (
                <ul className="space-y-2">
                  {issues.map((issue, index) => (
                    <li key={index} className="rounded-2xl border border-slate-200/80 p-3 text-xs dark:border-white/10">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="sun">{issue.type ?? 'grammar'}</Badge>
                      </div>
                      <p className="mt-2 text-slate-700 dark:text-slate-200">
                        <span className="line-through opacity-60">{issue.wrong ?? issue.original}</span> →{' '}
                        <span className="font-semibold">{issue.fix ?? issue.corrected}</span>
                      </p>
                      <p className="mt-1 text-slate-500 dark:text-slate-400">{issue.note ?? issue.explanation}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {result.examples && result.examples.length > 0 && (
              <div>
                <p className="mb-2 font-semibold">More examples</p>
                <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {result.examples.map((example, index) => (
                    <li key={index} className="rounded-xl bg-slate-100/70 px-3 py-2 dark:bg-white/5">{example}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      )}

      <div>
        <SectionTitle title="Recent checks" subtitle="Your last 20 corrections are saved to your account." />
        {history.length === 0 ? (
          <EmptyState icon={<PenLine className="h-6 w-6" />} title="No corrections yet" description="Check your first sentence above and it will appear here." />
        ) : (
          <div className="space-y-2">
            {history.map((row) => (
              <Card key={row.id} className="flex flex-wrap items-center gap-3 p-3.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-slate-500 line-through dark:text-slate-400">{row.original}</p>
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{row.corrected}</p>
                </div>
                <Badge tone={row.source === 'ai' ? 'nova' : 'slate'}>{row.source === 'ai' ? 'AI' : 'rules'}</Badge>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
