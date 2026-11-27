import { Platform } from 'react-native';
import * as Speech from 'expo-speech';

export function speak(text: string, onDone?: () => void) {
  try {
    Speech.stop();
    Speech.speak(text, {
      language: 'en-US',
      rate: 0.97,
      pitch: 1.02,
      onDone: () => onDone?.(),
      onError: () => onDone?.(),
    });
  } catch {
    onDone?.();
  }
}

export function stopSpeaking() {
  try {
    Speech.stop();
  } catch {
    /* noop */
  }
}

export interface VoiceHandlers {
  onInterim: (t: string) => void;
  onFinal: (t: string) => void;
  onEnd: () => void;
}

export interface Recognizer {
  supported: boolean;
  start: () => void;
  stop: () => void;
}

/** Real speech recognition on web where available; graceful fallback elsewhere. */
export function createRecognizer(h: VoiceHandlers): Recognizer {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return { supported: false, start: () => {}, stop: () => {} };
  }
  const SR: any = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) return { supported: false, start: () => {}, stop: () => {} };
  let rec: any = null;
  let stopped = false;
  return {
    supported: true,
    start() {
      stopped = false;
      try {
        rec = new SR();
        rec.lang = 'en-US';
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (e: any) => {
          let interim = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const r = e.results[i];
            if (r.isFinal) h.onFinal(String(r[0].transcript).trim());
            else interim += r[0].transcript;
          }
          if (interim) h.onInterim(interim.trim());
        };
        rec.onend = () => {
          if (!stopped) h.onEnd();
        };
        rec.onerror = () => {};
        rec.start();
      } catch {
        /* mic permission denied or unsupported */
      }
    },
    stop() {
      stopped = true;
      try {
        rec?.stop();
      } catch {
        /* noop */
      }
    },
  };
}

export type VoiceCommand =
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'repeat' }
  | { type: 'ingredients' }
  | { type: 'timer'; minutes: number }
  | { type: 'startTimer' }
  | { type: 'answer'; query: string }
  | { type: 'convert' }
  | { type: 'finish' }
  | { type: 'unknown'; text: string };

export function parseCommand(raw: string): VoiceCommand {
  const t = raw.toLowerCase();
  const min = t.match(/(\d+)\s*(?:-|\s)?\s*(?:minute|min)/);
  if (min || (t.includes('timer') && !t.includes('start'))) {
    const m = min ? parseInt(min[1], 10) : t.includes('ten') ? 10 : t.includes('five') ? 5 : 10;
    return { type: 'timer', minutes: Math.min(180, Math.max(1, m)) };
  }
  if (t.includes('start') && t.includes('timer')) return { type: 'startTimer' };
  if (/how (much|many)/.test(t)) {
    const query = t
      .replace(/how (much|many)/g, '')
      .replace(/do i (need|use|add)|for this (step|recipe)|in this (step|recipe)|again/g, '')
      .trim();
    return { type: 'answer', query };
  }
  if (t.includes('convert') || t.includes('grams')) return { type: 'convert' };
  if (t.includes('next')) return { type: 'next' };
  if (t.includes('back') || t.includes('previous')) return { type: 'prev' };
  if (t.includes('ingredient')) return { type: 'ingredients' };
  if (t.includes('repeat') || t.includes('again') || t.includes('read step')) return { type: 'repeat' };
  if (t.includes('finish') || t.includes("cooked") || t.includes('done')) return { type: 'finish' };
  return { type: 'unknown', text: raw };
}
