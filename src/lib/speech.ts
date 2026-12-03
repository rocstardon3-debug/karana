import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAudio } from './api';

/* ------------------------------------------------------------------ *
 * Real browser speech APIs. Nothing here fabricates transcripts or
 * audio: if the browser has no speech engine we report that honestly
 * and fall back to server-side TTS when the AI provider supports it.
 * ------------------------------------------------------------------ */

type RecognitionResultLike = {
  isFinal: boolean;
  0: { transcript: string };
};

type RecognitionEventLike = {
  resultIndex: number;
  results: { length: number; [index: number]: RecognitionResultLike };
};

type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
};

type RecognitionCtor = new () => RecognitionLike;

function getRecognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type UseRecognition = {
  supported: boolean;
  listening: boolean;
  transcript: string;
  interim: string;
  error: string | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
};

export function useSpeechRecognition(options: { lang?: string; onFinal?: (text: string) => void } = {}): UseRecognition {
  const { lang = 'en-IN', onFinal } = options;
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const finalRef = useRef(onFinal);
  finalRef.current = onFinal;

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError('Speech recognition is not available in this browser. Use Chrome or Edge, or type your answer.');
      return;
    }
    setError(null);
    setInterim('');
    setTranscript('');
    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      let finalText = '';
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) finalText += text;
        else interimText += text;
      }
      if (finalText) {
        setTranscript((previous) => {
          const next = `${previous} ${finalText}`.trim();
          finalRef.current?.(next);
          return next;
        });
      }
      setInterim(interimText);
    };
    recognition.onerror = (event) => {
      const messages: Record<string, string> = {
        'not-allowed': 'Microphone permission was blocked. Allow microphone access in your browser settings and try again.',
        'service-not-allowed': 'Microphone permission was blocked. Allow microphone access and try again.',
        'no-speech': 'We did not hear anything. Tap the microphone and speak a little louder.',
        'audio-capture': 'No microphone was found. Connect a microphone and try again.',
        network: 'The speech service could not be reached. Check your connection and try again.',
        aborted: '',
      };
      const message = messages[event.error] ?? `Speech recognition stopped: ${event.error}`;
      if (message) setError(message);
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      setInterim('');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setError('The microphone is already in use. Wait a moment and try again.');
    }
  }, [lang]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    setInterim('');
    setError(null);
  }, []);

  return { supported, listening, transcript, interim, error, start, stop, reset };
}

/* ------------------------------ Speaking ------------------------------ */

export type Speaker = {
  speaking: boolean;
  supported: boolean;
  mode: 'browser' | 'server' | 'none';
  speak: (text: string, options?: { rate?: number; lang?: string }) => Promise<void>;
  stop: () => void;
};

export function useSpeaker(): Speaker {
  const [speaking, setSpeaking] = useState(false);
  const [mode, setMode] = useState<'browser' | 'server' | 'none'>('none');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    setMode(supported ? 'browser' : 'server');
    return () => {
      if (supported) window.speechSynthesis.cancel();
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setSpeaking(false);
  }, []);

  const speak = useCallback(async (text: string, options: { rate?: number; lang?: string } = {}) => {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    stop();

    if ('speechSynthesis' in window) {
      await new Promise<void>((resolve) => {
        const utterance = new SpeechSynthesisUtterance(clean);
        utterance.rate = Math.min(1.5, Math.max(0.5, options.rate ?? 1));
        utterance.lang = options.lang ?? 'en-IN';
        utterance.pitch = 1;
        const voices = window.speechSynthesis.getVoices();
        const match =
          voices.find((voice) => voice.lang === utterance.lang) ??
          voices.find((voice) => voice.lang.startsWith('en')) ??
          null;
        if (match) utterance.voice = match;
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => {
          setSpeaking(false);
          resolve();
        };
        utterance.onerror = () => {
          setSpeaking(false);
          resolve();
        };
        window.speechSynthesis.speak(utterance);
      });
      return;
    }

    // Server-side neural audio when the browser has no speech engine.
    try {
      setSpeaking(true);
      const { url, revoke } = await fetchAudio('/ai/tts', { text: clean, speed: options.rate ?? 1 });
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        setSpeaking(false);
        revoke();
      };
      audio.onerror = () => {
        setSpeaking(false);
        revoke();
      };
      await audio.play();
    } catch {
      setSpeaking(false);
    }
  }, [stop]);

  return { speaking, supported: mode !== 'none', mode, speak, stop };
}

export function speechLangFor(accent: string | undefined): string {
  if (accent === 'en-US' || accent === 'american') return 'en-US';
  if (accent === 'en-GB' || accent === 'british') return 'en-GB';
  return 'en-IN';
}
