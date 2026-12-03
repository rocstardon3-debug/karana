import { useState } from 'react';
import { ArrowLeftRight, Languages, Volume2 } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { LANGUAGES } from '../lib/constants';
import { speechLangFor, useSpeaker } from '../lib/speech';
import { Button, Card, ErrorBanner, Field, SectionTitle, Select, Textarea, Badge } from '../components/ui';

type TranslationResult = {
  translation?: string;
  translated?: string;
  literal?: string;
  notes?: string;
  examples?: string[];
  source?: string;
  from?: string;
  to?: string;
};

export default function Translation() {
  const { user } = useAuth();
  const profile = user?.profile;
  const [from, setFrom] = useState<string>('english');
  const [to, setTo] = useState<string>(profile?.native_language && profile.native_language !== 'english' ? profile.native_language : 'telugu');
  const [text, setText] = useState('');
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const speaker = useSpeaker();

  async function translate(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api<TranslationResult>('/ai/translate', {
        method: 'POST',
        body: { text: text.trim(), from, to },
      });
      setResult(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function swap() {
    setFrom(to);
    setTo(from);
    setResult(null);
  }

  const output = result?.translation ?? result?.translated ?? '';

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Translation"
        subtitle="Understand English in your language, or say it in English first."
        action={<Badge tone="nova"><Languages className="h-3 w-3" /> {LANGUAGES.length} languages</Badge>}
      />

      <Card>
        <form onSubmit={translate} className="space-y-4">
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <Field label="From">
              <Select value={from} onChange={(event) => setFrom(event.target.value)}>
                {LANGUAGES.map((language) => (
                  <option key={language.value} value={language.value}>{language.label}</option>
                ))}
              </Select>
            </Field>
            <Button type="button" variant="secondary" onClick={swap} icon={<ArrowLeftRight className="h-4 w-4" />} aria-label="Swap languages" className="mb-0.5" />
            <Field label="To">
              <Select value={to} onChange={(event) => setTo(event.target.value)}>
                {LANGUAGES.map((language) => (
                  <option key={language.value} value={language.value}>{language.label}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={4}
            placeholder={from === 'english' ? 'Type or paste an English sentence…' : 'Type a sentence in your language…'}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={loading}>Translate</Button>
            <Button
              type="button"
              variant="outline"
              icon={<Volume2 className="h-4 w-4" />}
              disabled={!output}
              onClick={() => void speaker.speak(output, { lang: to === 'english' ? speechLangFor(profile?.accent) : 'en-IN' })}
            >
              Listen
            </Button>
          </div>
          {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        </form>
      </Card>

      {result && (
        <Card className="space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Translation</p>
            <p className="mt-1 rounded-2xl bg-nova-500/10 px-4 py-3 text-base text-slate-800 dark:text-slate-100">{output || '—'}</p>
          </div>
          {result.literal && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Word by word</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{result.literal}</p>
            </div>
          )}
          {result.notes && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Note</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{result.notes}</p>
            </div>
          )}
          {result.examples && result.examples.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Examples</p>
              <ul className="mt-1 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                {result.examples.map((example, index) => (
                  <li key={index}>• {example}</li>
                ))}
              </ul>
            </div>
          )}
          <Badge tone="slate">{result.source === 'ai' ? 'AI translation' : 'Translation service'}</Badge>
        </Card>
      )}
    </div>
  );
}
