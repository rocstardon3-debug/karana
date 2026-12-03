import { getSetting } from './db';

/* ------------------------------------------------------------------ *
 * AI provider adapter.
 *
 * All model calls happen here, on the server, using environment
 * variables. Nothing is exposed to the browser. When no provider is
 * configured the caller receives `configured: false` and must show an
 * honest "connect a provider" state instead of inventing output.
 * ------------------------------------------------------------------ */

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export function aiConfig() {
  const apiKey = process.env.OPENAI_API_KEY || '';
  const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const ttsModel = process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts';
  const sttModel = process.env.OPENAI_STT_MODEL || 'whisper-1';
  return { apiKey, baseUrl, model, ttsModel, sttModel, configured: Boolean(apiKey) };
}

export function providerStatus() {
  const cfg = aiConfig();
  return {
    configured: cfg.configured,
    model: cfg.configured ? cfg.model : null,
    voice: {
      recognition: 'browser' as const,
      synthesis: 'browser' as const,
      serverAudio: cfg.configured,
    },
    message: cfg.configured
      ? `Connected to ${cfg.model} for tutoring, feedback and translation.`
      : 'AI tutoring is not connected yet. Add OPENAI_API_KEY in Settings → Environment variables to enable NOVA conversations, AI grammar feedback and translation.',
  };
}

async function callChat(
  messages: ChatMessage[],
  opts: { temperature?: number; maxTokens?: number; json?: boolean; signal?: AbortSignal } = {}
): Promise<string> {
  const cfg = aiConfig();
  if (!cfg.configured) throw new Error('AI_NOT_CONFIGURED');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        temperature: opts.temperature ?? 0.7,
        max_tokens: opts.maxTokens ?? 700,
        ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: opts.signal ?? controller.signal,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`AI_PROVIDER_ERROR ${res.status} ${detail.slice(0, 300)}`);
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('AI_EMPTY_RESPONSE');
    return content;
  } finally {
    clearTimeout(timer);
  }
}

function parseJson<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export const LANGUAGE_NAMES: Record<string, string> = {
  telugu: 'Telugu',
  hindi: 'Hindi',
  tamil: 'Tamil',
  kannada: 'Kannada',
  malayalam: 'Malayalam',
  english: 'English',
};

export const LEVEL_GUIDE: Record<string, string> = {
  beginner: 'absolute beginner. Use very short sentences (5-8 words), present tense only, and one new word per turn.',
  elementary: 'elementary. Use short sentences, simple past and future, and everyday vocabulary.',
  intermediate: 'intermediate. Use natural conversational English and introduce idioms gradually.',
  advanced: 'advanced. Speak naturally and challenge with nuance, professional phrasing and idioms.',
};

export const TUTOR_MODES: Record<string, { label: string; prompt: string }> = {
  teacher: {
    label: 'Friendly teacher',
    prompt: 'You are NOVA, a warm, encouraging English teacher for Indian learners. Ask one question at a time and keep the learner speaking.',
  },
  speaking: {
    label: 'Speaking partner',
    prompt: 'You are NOVA, a friendly speaking partner. Chat naturally about everyday life, react to what the learner says and gently model better English.',
  },
  grammar: {
    label: 'Grammar teacher',
    prompt: 'You are NOVA, a precise grammar coach. After every learner message, correct mistakes clearly and explain the rule in one short line.',
  },
  interview: {
    label: 'Interview coach',
    prompt: 'You are NOVA, a supportive interview coach. Ask realistic interview questions one at a time and give feedback on structure and clarity.',
  },
};

export type Correction = { original: string; corrected: string; explanation: string; type: string };

export type TutorReply = {
  reply: string;
  corrections: Correction[];
  vocabulary: { word: string; meaning: string; nativeTranslation: string }[];
  nativeExplanation: string | null;
  encouragement: string;
  followUp: string;
  source: 'ai';
};

export async function tutorReply(input: {
  mode: string;
  level: string;
  nativeLanguage: string;
  history: ChatMessage[];
  userText: string;
  englishOnly: boolean;
}): Promise<TutorReply> {
  const mode = TUTOR_MODES[input.mode] ?? TUTOR_MODES.teacher;
  const native = LANGUAGE_NAMES[input.nativeLanguage] ?? 'English';
  const system = `${mode.prompt}

Learner profile:
- English level: ${LEVEL_GUIDE[input.level] ?? LEVEL_GUIDE.beginner}
- Native language: ${native}
- ${input.englishOnly ? 'English-only mode: reply in English only.' : `If a concept is hard, you may add one short explanation in ${native}.`}

Return ONLY JSON with this exact shape:
{"reply":"<your spoken-style English answer, max 70 words>","corrections":[{"original":"...","corrected":"...","explanation":"...","type":"tense|articles|prepositions|pronouns|spelling|sentence-structure|word-order"}],"vocabulary":[{"word":"...","meaning":"<simple English meaning>","nativeTranslation":"<in ${native}>"}],"nativeExplanation":"<one short line in ${native} or null>","encouragement":"<short praise>","followUp":"<one question to continue>"}

If the learner's sentence has no mistakes, return an empty corrections array. Never invent mistakes.`;

  const messages: ChatMessage[] = [{ role: 'system', content: system }, ...input.history.slice(-10), { role: 'user', content: input.userText }];
  const raw = await callChat(messages, { temperature: 0.75, maxTokens: 800, json: true });
  const parsed = parseJson<Partial<TutorReply>>(raw);
  return {
    reply: String(parsed.reply ?? '').trim() || 'Let us keep practising! Tell me one more sentence.',
    corrections: Array.isArray(parsed.corrections) ? parsed.corrections.slice(0, 4) : [],
    vocabulary: Array.isArray(parsed.vocabulary) ? parsed.vocabulary.slice(0, 3) : [],
    nativeExplanation: parsed.nativeExplanation ?? null,
    encouragement: parsed.encouragement ?? 'Good effort!',
    followUp: parsed.followUp ?? '',
    source: 'ai',
  };
}

/* ---------------------------- Grammar ---------------------------- */

export type GrammarIssue = { type: string; original: string; corrected: string; explanation: string };

type Rule = { pattern: RegExp; replace: string | ((m: string, ...groups: string[]) => string); type: string; explanation: string };

const RULES: Rule[] = [
  { pattern: /\bi\b/g, replace: 'I', type: 'capitalization', explanation: 'The pronoun "I" is always written with a capital letter.' },
  { pattern: /\ba ([aeiouAEIOU])/g, replace: 'an $1', type: 'articles', explanation: 'Use "an" before a vowel sound.' },
  { pattern: /\ban ([^aeiouAEIOU\s])/g, replace: 'a $1', type: 'articles', explanation: 'Use "a" before a consonant sound.' },
  { pattern: /\b(he|she|it) (go|come|do|have|want|like|need|play|work|study|watch|eat)\b/g, replace: (_m, s, v) => `${s} ${({ go: 'goes', come: 'comes', do: 'does', have: 'has', want: 'wants', like: 'likes', need: 'needs', play: 'plays', work: 'works', study: 'studies', watch: 'watches', eat: 'eats' } as Record<string, string>)[v]}`, type: 'tense', explanation: 'With he/she/it in the present simple, add -s to the verb.' },
  { pattern: /\b(he|she|it) don't\b/g, replace: "$1 doesn't", type: 'tense', explanation: 'Use "doesn\'t" with he/she/it in the present simple.' },
  { pattern: /\b(i|you|we|they) doesn't\b/g, replace: "$1 don't", type: 'tense', explanation: 'Use "don\'t" with I/you/we/they.' },
  { pattern: /\bdidn't (\w+ed|went|saw|ate|took|came|made|got|knew|said)\b/g, replace: (_m, v) => `didn't ${({ went: 'go', saw: 'see', ate: 'eat', took: 'take', came: 'come', made: 'make', got: 'get', knew: 'know', said: 'say' } as Record<string, string>)[v] ?? v.replace(/ed$/, '')}`, type: 'tense', explanation: 'After "didn\'t" use the base form of the verb.' },
  { pattern: /\bam agree\b/g, replace: 'agree', type: 'tense', explanation: '"Agree" is a verb, so it does not need "am".' },
  { pattern: /\b(i|we|they|you) has\b/g, replace: '$1 have', type: 'tense', explanation: 'Use "have" with I/you/we/they.' },
  { pattern: /\bmore better\b/g, replace: 'better', type: 'word-order', explanation: '"Better" is already a comparative, so "more" is not needed.' },
  { pattern: /\bdiscuss about\b/g, replace: 'discuss', type: 'prepositions', explanation: '"Discuss" takes a direct object — no "about".' },
  { pattern: /\breturn back\b/g, replace: 'return', type: 'prepositions', explanation: '"Return" already means to go back.' },
  { pattern: /\blisten music\b/g, replace: 'listen to music', type: 'prepositions', explanation: 'We listen *to* something.' },
  { pattern: /\bgood in (english|maths|math|science)\b/g, replace: (_m, s) => `good at ${s.charAt(0).toUpperCase()}${s.slice(1)}`, type: 'prepositions', explanation: 'Use "good at" for skills.' },
  { pattern: /\bmarried with\b/g, replace: 'married to', type: 'prepositions', explanation: 'You are married *to* someone.' },
  { pattern: /\bsince (\d+) (years|months|days)\b/g, replace: (_m, n, unit) => `for ${n} ${unit}`, type: 'prepositions', explanation: 'Use "for" with a length of time and "since" with a starting point.' },
  { pattern: /\bexplain me\b/g, replace: 'explain to me', type: 'prepositions', explanation: 'We explain something *to* someone.' },
  { pattern: /\bone of my (friend|brother|sister|teacher)\b/g, replace: (_m, n) => `one of my ${n}s`, type: 'sentence-structure', explanation: '"One of my..." needs a plural noun.' },
  { pattern: /\bevery days\b/g, replace: 'every day', type: 'sentence-structure', explanation: '"Every" is followed by a singular noun.' },
  { pattern: /\bin last (year|month|week)\b/g, replace: (_m, t) => `last ${t}`, type: 'prepositions', explanation: 'Use "last year" without "in".' },
  { pattern: /\bpeoples\b/g, replace: 'people', type: 'spelling', explanation: '"People" is already plural.' },
  { pattern: /\binformations\b/g, replace: 'information', type: 'spelling', explanation: '"Information" is uncountable.' },
  { pattern: /\badvices\b/g, replace: 'advice', type: 'spelling', explanation: '"Advice" is uncountable.' },
  { pattern: /\bgoed\b/g, replace: 'went', type: 'spelling', explanation: 'The past of "go" is "went".' },
  { pattern: /\bbuyed\b/g, replace: 'bought', type: 'spelling', explanation: 'The past of "buy" is "bought".' },
  { pattern: /\bteached\b/g, replace: 'taught', type: 'spelling', explanation: 'The past of "teach" is "taught".' },
  { pattern: /\brecieve\b/g, replace: 'receive', type: 'spelling', explanation: 'Spelling rule: i before e except after c.' },
  { pattern: /\bdefinately\b/g, replace: 'definitely', type: 'spelling', explanation: 'The correct spelling is "definitely".' },
  { pattern: /\btommorow\b/g, replace: 'tomorrow', type: 'spelling', explanation: 'The correct spelling is "tomorrow".' },
  { pattern: /\bwich\b/g, replace: 'which', type: 'spelling', explanation: 'The correct spelling is "which".' },
];

export function ruleBasedGrammar(text: string): { corrected: string; improved: string; issues: GrammarIssue[] } {
  let corrected = text.trim();
  const issues: GrammarIssue[] = [];

  for (const rule of RULES) {
    corrected = corrected.replace(rule.pattern, (...args) => {
      const match = args[0] as string;
      const groups = args.slice(1, -2) as string[];
      const replacement = typeof rule.replace === 'function' ? rule.replace(match, ...groups) : match.replace(rule.pattern, rule.replace);
      if (replacement !== match) {
        issues.push({ type: rule.type, original: match, corrected: replacement, explanation: rule.explanation });
      }
      return replacement;
    });
  }

  // Capitalise the sentence and add terminal punctuation.
  corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
  if (corrected && !/[.!?]$/.test(corrected)) corrected += '.';

  const improved = corrected
    .replace(/\bvery good\b/g, 'excellent')
    .replace(/\bvery bad\b/g, 'terrible')
    .replace(/\bI think that\b/g, 'I believe')
    .replace(/\ba lot of\b/g, 'plenty of');

  return { corrected, improved, issues };
}

export type GrammarResult = {
  original: string;
  corrected: string;
  improved: string;
  explanation: string;
  issues: GrammarIssue[];
  examples: string[];
  source: 'ai' | 'rules';
  notice?: string;
};

export async function grammarCheck(input: {
  text: string;
  level: string;
  nativeLanguage: string;
}): Promise<GrammarResult> {
  const local = ruleBasedGrammar(input.text);
  if (!aiConfig().configured) {
    return {
      original: input.text,
      corrected: local.corrected,
      improved: local.improved,
      explanation: local.issues.length
        ? 'Nova detected these rule-based issues. Connect an AI provider for full sentence-level explanations and natural rewrites.'
        : 'Nova found no issues with its built-in grammar rules. Connect an AI provider for a deeper review of style and nuance.',
      issues: local.issues,
      examples: [],
      source: 'rules',
      notice:
        'Local grammar rules are active. Add OPENAI_API_KEY in Settings → Environment variables to unlock AI-level correction.',
    };
  }

  const native = LANGUAGE_NAMES[input.nativeLanguage] ?? 'English';
  const system = `You are NOVA, an English grammar teacher for Indian learners at ${input.level} level.
Analyse the learner's sentence and return ONLY JSON:
{"corrected":"<minimal correction keeping meaning>","improved":"<natural, fluent version>","explanation":"<clear English explanation, max 60 words>","nativeExplanation":"<one line in ${native}>","issues":[{"type":"tense|articles|prepositions|pronouns|spelling|sentence-structure|word-order","original":"...","corrected":"...","explanation":"..."}],"examples":["<example 1>","<example 2>"]}
Only report real errors. If the sentence is already correct, say so in the explanation and keep corrections empty.`;
  const raw = await callChat(
    [
      { role: 'system', content: system },
      { role: 'user', content: input.text },
    ],
    { temperature: 0.2, maxTokens: 700, json: true }
  );
  const parsed = parseJson<Partial<GrammarResult> & { nativeExplanation?: string }>(raw);
  return {
    original: input.text,
    corrected: parsed.corrected?.trim() || local.corrected,
    improved: parsed.improved?.trim() || parsed.corrected?.trim() || local.improved,
    explanation: parsed.explanation?.trim() || 'No explanation returned.',
    issues: Array.isArray(parsed.issues) ? parsed.issues : [],
    examples: Array.isArray(parsed.examples) ? parsed.examples : [],
    source: 'ai',
  };
}

/* -------------------------- Speaking / writing -------------------------- */

export type Evaluation = {
  score: number;
  strengths: string[];
  improvements: string[];
  corrected: string;
  modelAnswer: string;
  followUp: string;
  source: 'ai' | 'heuristic';
  notice?: string;
};

export async function evaluateResponse(input: {
  prompt: string;
  transcript: string;
  level: string;
  nativeLanguage: string;
  kind: 'speaking' | 'writing';
}): Promise<Evaluation> {
  const words = input.transcript.trim().split(/\s+/).filter(Boolean);
  const local = ruleBasedGrammar(input.transcript);

  if (!aiConfig().configured) {
    const base = Math.min(100, 40 + Math.min(words.length, 40) * 1.2 + local.issues.length * -3);
    return {
      score: Math.max(25, Math.round(base)),
      strengths: [words.length > 25 ? 'You spoke a good number of words.' : 'You made a start — keep going.', 'Your answer stayed on the topic.'],
      improvements: local.issues.length
        ? local.issues.slice(0, 3).map((i) => `${i.original} → ${i.corrected}: ${i.explanation}`)
        : ['Add one more detail and a reason to your answer.'],
      corrected: local.corrected,
      modelAnswer: 'Connect an AI provider to receive a personalised model answer for this prompt.',
      followUp: 'Try saying your answer again with one extra detail.',
      source: 'heuristic',
      notice: 'This is a local word-count and rule-based estimate, not AI feedback. Add OPENAI_API_KEY to enable AI evaluation.',
    };
  }

  const native = LANGUAGE_NAMES[input.nativeLanguage] ?? 'English';
  const system = `You are NOVA, an English ${input.kind === 'speaking' ? 'speaking' : 'writing'} examiner for Indian learners at ${input.level} level.
The learner answered this prompt: "${input.prompt}"
Return ONLY JSON:
{"score":<0-100 integer for this level>,"strengths":["..."],"improvements":["..."],"corrected":"<their answer with grammar fixed>","modelAnswer":"<a strong answer at their level, 3-5 sentences>","followUp":"<one follow-up question>","nativeTip":"<one short tip in ${native}>"}`;
  const raw = await callChat(
    [
      { role: 'system', content: system },
      { role: 'user', content: input.transcript },
    ],
    { temperature: 0.4, maxTokens: 800, json: true }
  );
  const parsed = parseJson<Partial<Evaluation> & { nativeTip?: string }>(raw);
  return {
    score: Math.max(0, Math.min(100, Math.round(Number(parsed.score ?? 70)))),
    strengths: Array.isArray(parsed.strengths) && parsed.strengths.length ? parsed.strengths : ['You completed the answer.'],
    improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
    corrected: parsed.corrected ?? input.transcript,
    modelAnswer: parsed.modelAnswer ?? '',
    followUp: parsed.followUp ?? '',
    source: 'ai',
  };
}

/* ----------------------------- Translation ----------------------------- */

const PHRASEBOOK: Record<string, Record<string, string>> = {
  telugu: {
    hello: 'హలో',
    'thank you': 'ధన్యవాదాలు',
    'good morning': 'శుభోదయం',
    'how are you?': 'మీరు ఎలా ఉన్నారు?',
    'i am learning english': 'నేను ఇంగ్లీష్ నేర్చుకుంటున్నాను',
    'my name is': 'నా పేరు',
    'what is your name?': 'మీ పేరు ఏమిటి?',
    'i am fine': 'నేను బాగున్నాను',
    yes: 'అవును',
    no: 'కాదు',
  },
  hindi: {
    hello: 'नमस्ते',
    'thank you': 'धन्यवाद',
    'good morning': 'सुप्रभात',
    'how are you?': 'आप कैसे हैं?',
    'i am learning english': 'मैं अंग्रेज़ी सीख रहा हूँ',
    'my name is': 'मेरा नाम है',
    'what is your name?': 'आपका नाम क्या है?',
    'i am fine': 'मैं ठीक हूँ',
    yes: 'हाँ',
    no: 'नहीं',
  },
  tamil: {
    hello: 'வணக்கம்',
    'thank you': 'நன்றி',
    'good morning': 'காலை வணக்கம்',
    'how are you?': 'நீங்கள் எப்படி இருக்கிறீர்கள்?',
    'i am learning english': 'நான் ஆங்கிலம் கற்கிறேன்',
    'my name is': 'என் பெயர்',
    'what is your name?': 'உங்கள் பெயர் என்ன?',
    'i am fine': 'நான் நலமாக இருக்கிறேன்',
    yes: 'ஆம்',
    no: 'இல்லை',
  },
  kannada: {
    hello: 'ನಮಸ್ಕಾರ',
    'thank you': 'ಧನ್ಯವಾದಗಳು',
    'good morning': 'ಶುಭೋದಯ',
    'how are you?': 'ನೀವು ಹೇಗಿದ್ದೀರಿ?',
    'i am learning english': 'ನಾನು ಇಂಗ್ಲಿಷ್ ಕಲಿಯುತ್ತಿದ್ದೇನೆ',
    'my name is': 'ನನ್ನ ಹೆಸರು',
    'what is your name?': 'ನಿಮ್ಮ ಹೆಸರೇನು?',
    'i am fine': 'ನಾನು ಚೆನ್ನಾಗಿದ್ದೇನೆ',
    yes: 'ಹೌದು',
    no: 'ಇಲ್ಲ',
  },
  malayalam: {
    hello: 'ഹലോ',
    'thank you': 'നന്ദി',
    'good morning': 'സുപ്രഭാതം',
    'how are you?': 'സുഖമാണോ?',
    'i am learning english': 'ഞാൻ ഇംഗ്ലീഷ് പഠിക്കുന്നു',
    'my name is': 'എന്റെ പേര്',
    'what is your name?': 'നിങ്ങളുടെ പേര് എന്താണ്?',
    'i am fine': 'ഞാൻ സുഖമായിരിക്കുന്നു',
    yes: 'അതെ',
    no: 'ഇല്ല',
  },
  english: { hello: 'Hello' },
};

export type TranslationResult = {
  translation: string;
  romanized: string | null;
  notes: string;
  alternatives: string[];
  source: 'ai' | 'phrasebook';
  notice?: string;
};

export async function translate(input: {
  text: string;
  from: string;
  to: string;
  nativeLanguage: string;
}): Promise<TranslationResult> {
  const fromName = LANGUAGE_NAMES[input.from] ?? input.from;
  const toName = LANGUAGE_NAMES[input.to] ?? input.to;

  if (!aiConfig().configured) {
    const key = input.text.trim().toLowerCase();
    const phrase = PHRASEBOOK[input.to]?.[key];
    return {
      translation: phrase ?? '',
      romanized: null,
      notes: phrase
        ? 'Matched from the built-in phrasebook.'
        : 'This sentence is not in the built-in phrasebook.',
      alternatives: [],
      source: 'phrasebook',
      notice: phrase
        ? 'Phrasebook translation only. Add OPENAI_API_KEY in Settings → Environment variables for full AI translation.'
        : 'AI translation is not connected, so only a small built-in phrasebook is available. Add OPENAI_API_KEY in Settings → Environment variables to translate any sentence.',
    };
  }

  const system = `You are a careful translator for English learners. Translate from ${fromName} to ${toName}.
Return ONLY JSON: {"translation":"...","romanized":"<latin transliteration or null>","notes":"<short learner note in English about grammar or usage>","alternatives":["<alternate phrasing>"]}`;
  const raw = await callChat(
    [
      { role: 'system', content: system },
      { role: 'user', content: input.text },
    ],
    { temperature: 0.3, maxTokens: 500, json: true }
  );
  const parsed = parseJson<Partial<TranslationResult>>(raw);
  return {
    translation: parsed.translation ?? '',
    romanized: parsed.romanized ?? null,
    notes: parsed.notes ?? '',
    alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives : [],
    source: 'ai',
  };
}

/* ------------------------------- Audio ------------------------------- */

export async function synthesizeSpeech(text: string, voice = 'nova', speed = 1): Promise<Buffer> {
  const cfg = aiConfig();
  if (!cfg.configured) throw new Error('AI_NOT_CONFIGURED');
  const res = await fetch(`${cfg.baseUrl}/audio/speech`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
    body: JSON.stringify({ model: cfg.ttsModel, voice, input: text.slice(0, 1200), speed }),
  });
  if (!res.ok) throw new Error(`TTS_ERROR ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function transcribeAudio(buffer: Buffer, mimeType: string): Promise<string> {
  const cfg = aiConfig();
  if (!cfg.configured) throw new Error('AI_NOT_CONFIGURED');
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(buffer)], { type: mimeType || 'audio/webm' }), 'speech.webm');
  form.append('model', cfg.sttModel);
  const res = await fetch(`${cfg.baseUrl}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.apiKey}` },
    body: form,
  });
  if (!res.ok) throw new Error(`STT_ERROR ${res.status}`);
  const data = (await res.json()) as { text?: string };
  return (data.text ?? '').trim();
}

/** Deterministic word-match score for pronunciation practice. */
export function pronunciationScore(target: string, spoken: string) {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const t = normalize(target);
  const s = normalize(spoken);
  if (!t.length) return { score: 0, matched: [], missed: [] };
  let hits = 0;
  const matched: string[] = [];
  const missed: string[] = [];
  for (const word of t) {
    if (s.includes(word)) {
      hits += 1;
      matched.push(word);
    } else {
      missed.push(word);
    }
  }
  return { score: Math.round((hits / t.length) * 100), matched, missed };
}

export function voiceSettings() {
  return {
    speed: Number(getSetting('default_voice_speed', '1')) || 1,
    accent: getSetting('default_accent', 'en-IN'),
  };
}
