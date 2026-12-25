import { MODES } from '../data/modes';
import type { ModeId } from '../types';

let sessionCounter = 0;

function loadVoices(timeout = 1600): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve([]);
  const current = window.speechSynthesis.getVoices();
  if (current.length > 0) return Promise.resolve(current);
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener('voiceschanged', finish);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener('voiceschanged', finish, { once: true });
    window.setTimeout(finish, timeout);
  });
}

function selectVoice(mode: ModeId, voices: SpeechSynthesisVoice[]) {
  const config = MODES[mode];
  const languagePrefix = config.speechLang.slice(0, 2).toLowerCase();
  const matching = voices.filter((voice) => voice.lang.toLowerCase().replace('_', '-').startsWith(languagePrefix));
  if (!matching.length) return undefined;
  for (const preferred of config.voice.preferred) {
    const exact = matching.find((voice) => voice.name.toLowerCase().includes(preferred.toLowerCase()));
    if (exact) return exact;
  }
  const local = matching.find((voice) => voice.localService);
  return local || matching[0];
}

function splitIntoChunks(text: string, maxLength = 150) {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  const sentences = normalized.match(/[^。！？.!?\n]+[。！？.!?\n]?/g) || [normalized];
  const chunks: string[] = [];
  let current = '';
  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (sentence.length > maxLength) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const pieces = sentence.match(new RegExp(`.{1,${maxLength}}`, 'g')) || [sentence];
      chunks.push(...pieces);
      continue;
    }
    if ((current + sentence).length > maxLength && current) {
      chunks.push(current);
      current = sentence;
    } else {
      current += sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function stopSpeaking() {
  sessionCounter += 1;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export async function speakText(text: string, mode: ModeId, options: SpeakOptions = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    options.onError?.('当前浏览器不支持语音朗读，请使用 Chrome、Edge 或 Safari。');
    return;
  }
  const chunks = splitIntoChunks(text);
  if (!chunks.length) return;
  stopSpeaking();
  const session = sessionCounter;
  const voices = await loadVoices();
  if (session !== sessionCounter) return;
  const voice = selectVoice(mode, voices);
  const config = MODES[mode].voice;
  let started = false;

  chunks.forEach((chunk, index) => {
    const utterance = new SpeechSynthesisUtterance(chunk);
    utterance.lang = MODES[mode].speechLang;
    if (voice) utterance.voice = voice;
    utterance.rate = config.rate;
    utterance.pitch = config.pitch;
    utterance.volume = 1;
    utterance.onstart = () => {
      if (session !== sessionCounter) return;
      if (!started) {
        started = true;
        options.onStart?.();
      }
    };
    utterance.onend = () => {
      if (session !== sessionCounter) return;
      if (index === chunks.length - 1) options.onEnd?.();
    };
    utterance.onerror = (event) => {
      if (session !== sessionCounter) return;
      if (event.error === 'canceled' || event.error === 'interrupted') return;
      options.onError?.('朗读刚刚被打断了，可以点小喇叭再听一遍。');
      options.onEnd?.();
    };
    window.speechSynthesis.speak(utterance);
  });
}

export function getSpeechSupport() {
  if (typeof window === 'undefined') return { tts: false, voices: 0 };
  return {
    tts: 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
    voices: 'speechSynthesis' in window ? window.speechSynthesis.getVoices().length : 0,
  };
}
