import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  History,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { speechLangFor, useSpeaker, useSpeechRecognition } from '../lib/speech';
import { labelForLanguage, labelForMode, TUTOR_MODES } from '../lib/constants';
import { Badge, Button, Card, EmptyState, ErrorBanner, NoticeBanner, SectionTitle, Select, Spinner, Textarea, cn } from '../components/ui';

type Correction = { original: string; corrected: string; explanation: string; type: string };
type Message = {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  corrections?: Correction[];
  nativeExplanation?: string | null;
};
type TutorResponse = {
  conversationId: number;
  reply: string;
  corrections?: Correction[];
  nativeExplanation?: string | null;
  encouragement?: string;
  followUp?: string;
  usage?: { used: number; limit: number };
};
type ConversationRow = { id: number; mode: string; title: string; updated_at?: string };

export default function Tutor() {
  const { user, ai } = useAuth();
  const profile = user?.profile;
  const [mode, setMode] = useState<string>('teacher');
  const [englishOnly, setEnglishOnly] = useState(Boolean(profile?.english_only));
  const [speed, setSpeed] = useState(Number(profile?.voice_speed ?? 1));
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const speaker = useSpeaker();

  const send = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || sending) return;
      setSending(true);
      setError(null);
      setDraft('');
      setMessages((previous) => [...previous, { role: 'user', content: clean }]);
      try {
        const data = await api<TutorResponse>('/ai/tutor', {
          method: 'POST',
          body: {
            message: clean,
            mode,
            conversationId: conversationId ?? undefined,
            englishOnly,
          },
        });
        setConversationId(data.conversationId);
        setUsage(data.usage ?? null);
        const assistant: Message = {
          role: 'assistant',
          content: data.reply,
          corrections: data.corrections ?? [],
          nativeExplanation: data.nativeExplanation,
        };
        setMessages((previous) => [...previous, assistant]);
        if (autoSpeak) void speaker.speak(data.reply, { rate: speed, lang: speechLangFor(profile?.accent) });
        void loadConversations();
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setSending(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversationId, englishOnly, mode, sending, autoSpeak, speed]
  );

  const recognition = useSpeechRecognition({
    lang: speechLangFor(profile?.accent),
    onFinal: (text) => setDraft(text),
  });

  const loadConversations = useCallback(async () => {
    try {
      const data = await api<{ conversations: ConversationRow[] }>('/conversations');
      setConversations(data.conversations ?? []);
    } catch {
      /* history is optional */
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function openConversation(id: number) {
    setError(null);
    try {
      const data = await api<{ conversation?: ConversationRow; messages?: Message[] }>(`/conversations/${id}`);
      setConversationId(id);
      setMessages((data.messages ?? []).map((message) => ({ ...message, role: message.role === 'user' ? 'user' : 'assistant' })));
      if (data.conversation?.mode) setMode(data.conversation.mode);
      setShowHistory(false);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function removeConversation(id: number) {
    try {
      await api(`/conversations/${id}`, { method: 'DELETE' });
      if (conversationId === id) startNew();
      void loadConversations();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function startNew() {
    setConversationId(null);
    setMessages([]);
    setDraft('');
    setError(null);
    setShowHistory(false);
  }

  const starter = [
    'Teach me how to introduce myself in English.',
    'Let’s talk about my daily routine.',
    'Explain the difference between "a" and "the".',
    'Ask me interview questions for a software job.',
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle title="Nova, your AI teacher" subtitle="Talk by voice or type. Nova corrects you as you go." />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" icon={<History className="h-4 w-4" />} onClick={() => setShowHistory((value) => !value)}>
            History
          </Button>
          <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={startNew}>
            New chat
          </Button>
        </div>
      </div>

      {!ai?.configured && (
        <NoticeBanner title="Live AI is not connected yet">
          The tutor needs an AI provider key on the server. Add <code className="font-mono">OPENAI_API_KEY</code> (and
          optionally <code className="font-mono">OPENAI_MODEL</code>) to your environment, then restart the server. Grammar
          checking keeps working without it using the built-in rule engine.
        </NoticeBanner>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="flex min-h-[65vh] flex-col p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/70 p-3 dark:border-white/10">
            {TUTOR_MODES.map((item) => (
              <button
                key={item.value}
                onClick={() => setMode(item.value)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-semibold transition',
                  mode === item.value
                    ? 'bg-nova-500 text-white shadow-md shadow-nova-500/30'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15'
                )}
              >
                {item.label}
              </button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <input
                type="checkbox"
                checked={englishOnly}
                onChange={(event) => setEnglishOnly(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-nova-500"
              />
              English only
            </label>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 && !sending && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-nova-500 to-violet-500 text-sm font-bold text-white">
                    N
                  </span>
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3 text-sm dark:bg-white/10">
                    Hi {user?.name?.split(' ')[0] ?? 'there'}! I’m Nova, your English teacher. You are at{' '}
                    <span className="font-semibold">{labelForMode(mode).toLowerCase()}</span> mode. Tell me about your day,
                    or pick a starter below.
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pl-12">
                  {starter.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => void send(prompt)}
                      className="rounded-full border border-nova-500/30 bg-nova-500/5 px-3 py-1.5 text-xs font-medium text-nova-600 transition hover:bg-nova-500/10 dark:text-nova-300"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message, index) => (
              <div key={message.id ?? index} className={cn('flex items-start gap-2.5', message.role === 'user' && 'flex-row-reverse')}>
                {message.role === 'assistant' ? (
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-nova-500 to-violet-500 text-xs font-bold text-white">
                    N
                  </span>
                ) : (
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-bold text-slate-600 dark:bg-white/15 dark:text-white">
                    {(user?.name ?? 'U').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className={cn('max-w-[85%] space-y-2', message.role === 'user' && 'items-end text-right')}>
                  <div
                    className={cn(
                      'whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed',
                      message.role === 'user'
                        ? 'rounded-tr-sm bg-nova-500 text-white'
                        : 'rounded-tl-sm bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-100'
                    )}
                  >
                    {message.content}
                  </div>
                  {message.role === 'assistant' && (
                    <div className={cn('flex gap-2', message.role === 'user' && 'justify-end')}>
                      <button
                        onClick={() => void speaker.speak(message.content, { rate: speed, lang: speechLangFor(profile?.accent) })}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300"
                      >
                        <Volume2 className="h-3 w-3" /> Repeat
                      </button>
                    </div>
                  )}
                  {message.corrections && message.corrections.length > 0 && (
                    <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 text-left dark:border-emerald-500/30 dark:bg-emerald-500/10">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                        Corrections
                      </p>
                      {message.corrections.map((correction, correctionIndex) => (
                        <div key={correctionIndex} className="text-xs text-emerald-900 dark:text-emerald-100">
                          <p>
                            <span className="line-through opacity-70">{correction.original}</span> →{' '}
                            <span className="font-semibold">{correction.corrected}</span>
                          </p>
                          <p className="mt-0.5 opacity-80">{correction.explanation}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {message.nativeExplanation && (
                    <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-3 text-left text-xs text-violet-900 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-100">
                      <p className="mb-0.5 font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                        In {labelForLanguage(profile?.native_language)}
                      </p>
                      {message.nativeExplanation}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 pl-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-nova-500" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-nova-500 [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-nova-500 [animation-delay:240ms]" />
                </span>
                Nova is thinking…
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-slate-200/70 p-3 dark:border-white/10">
            {error && <div className="mb-2"><ErrorBanner message={error} onDismiss={() => setError(null)} /></div>}
            {recognition.error && <div className="mb-2"><ErrorBanner message={recognition.error} onDismiss={recognition.reset} /></div>}
            {recognition.listening && (
              <div className="mb-2 flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" /> Listening… speak now
              </div>
            )}
            <div className="flex items-end gap-2">
              <Textarea
                value={recognition.listening ? `${draft} ${recognition.interim}`.trim() : draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void send(draft);
                  }
                }}
                placeholder="Type your answer, or tap the mic and speak…"
                className="min-h-12 flex-1 resize-none py-3"
                rows={1}
              />
              <Button
                variant={recognition.listening ? 'danger' : 'secondary'}
                onClick={() => (recognition.listening ? recognition.stop() : recognition.start())}
                icon={recognition.listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                aria-label="Record"
                className="h-12 w-12 shrink-0 px-0"
              />
              <Button
                onClick={() => void send(draft)}
                loading={sending}
                disabled={!draft.trim()}
                icon={<ArrowUp className="h-4 w-4" />}
                className="h-12 w-12 shrink-0 px-0"
                aria-label="Send"
              />
            </div>
            {!recognition.supported && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-300">
                <MicOff className="h-3 w-3" /> Voice input needs Chrome, Edge or Safari. You can still type.
              </p>
            )}
          </div>
        </Card>

        <div className="space-y-3">
          {showHistory ? (
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <p className="font-semibold">Your conversations</p>
                <button onClick={() => setShowHistory(false)} className="text-xs text-slate-500">Close</button>
              </div>
              {conversations.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No saved conversations yet.</p>
              ) : (
                <ul className="space-y-2">
                  {conversations.map((conversation) => (
                    <li key={conversation.id} className="flex items-center gap-2">
                      <button
                        onClick={() => void openConversation(conversation.id)}
                        className="flex-1 truncate rounded-xl bg-slate-100 px-3 py-2 text-left text-xs font-medium hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15"
                      >
                        {conversation.title || labelForMode(conversation.mode)}
                      </button>
                      <button
                        onClick={() => void removeConversation(conversation.id)}
                        aria-label="Delete conversation"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : (
            <>
              <Card>
                <p className="mb-3 flex items-center gap-2 font-semibold">
                  <Sparkles className="h-4 w-4 text-nova-500" /> Voice settings
                </p>
                <label className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-300">Speak replies aloud</span>
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={(event) => setAutoSpeak(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-nova-500"
                  />
                </label>
                <div className="mt-3">
                  <p className="mb-1 text-xs font-medium text-slate-500 dark:text-slate-400">Speaking speed · {speed.toFixed(1)}×</p>
                  <input
                    type="range"
                    min={0.6}
                    max={1.3}
                    step={0.1}
                    value={speed}
                    onChange={(event) => setSpeed(Number(event.target.value))}
                    className="w-full accent-nova-500"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 w-full"
                  icon={<Volume2 className="h-4 w-4" />}
                  onClick={() => void speaker.speak('Hello! I am Nova. Let us practise English together.', { rate: speed, lang: speechLangFor(profile?.accent) })}
                >
                  Test voice
                </Button>
              </Card>

              <Card>
                <p className="mb-2 text-sm font-semibold">Today’s AI usage</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {usage ? `${usage.used} of ${usage.limit} requests used` : `Free and premium plans include a daily AI allowance.`}
                </p>
                {usage && (
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-nova-500 to-violet-500"
                      style={{ width: `${Math.min(100, (usage.used / Math.max(usage.limit, 1)) * 100)}%` }}
                    />
                  </div>
                )}
                <div className="mt-3 flex items-center gap-2">
                  <Badge tone="mint"><Check className="h-3 w-3" /> Corrections on</Badge>
                  <Badge tone="slate">{labelForMode(mode)}</Badge>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
