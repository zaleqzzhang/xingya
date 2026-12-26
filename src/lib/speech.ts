import { MODES } from '../data/modes';
import type { AISettings, ModeId, VoiceEngine, VoiceSettings } from '../types';
import { resolveCloudTTS, sanitizeForSpeech } from './voice';

let sessionCounter = 0;
let currentAudio: HTMLAudioElement | null = null;
let currentObjectUrl: string | null = null;
let currentAbort: AbortController | null = null;
let pendingSpeechSettle: (() => void) | null = null;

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

function rankVoice(mode: ModeId, voice: SpeechSynthesisVoice) {
  const config = MODES[mode];
  const languagePrefix = config.speechLang.slice(0, 2).toLowerCase();
  const voiceLang = voice.lang.toLowerCase().replace('_', '-');
  if (!voiceLang.startsWith(languagePrefix)) return -1;
  const normalizedName = voice.name.toLowerCase();
  let score = 0;
  config.voice.preferred.forEach((preferred, index) => {
    if (normalizedName.includes(preferred.toLowerCase())) {
      score = Math.max(score, 1000 - index * 35);
    }
  });
  if (voice.default) score += 25;
  if (voice.localService) score += 15;
  if (/natural|neural|online/i.test(voice.name)) score += 20;
  return score;
}

function selectVoice(mode: ModeId, voices: SpeechSynthesisVoice[]) {
  const ranked = voices
    .map((voice) => ({ voice, score: rankVoice(mode, voice) }))
    .filter((item) => item.score >= 0)
    .sort((left, right) => right.score - left.score);
  return ranked[0]?.voice;
}

function splitLongSentence(sentence: string, maxLength: number) {
  const containsCjk = /[\u3400-\u9fff]/.test(sentence);
  if (containsCjk) {
    return sentence.match(new RegExp(`.{1,${maxLength}}`, 'g')) || [sentence];
  }
  const words = sentence.split(/\s+/);
  const pieces: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxLength) {
      current += ` ${word}`;
    } else {
      pieces.push(current);
      current = word;
    }
  }
  if (current) pieces.push(current);
  return pieces;
}

function splitSentences(text: string) {
  const sentences: string[] = [];
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const isCjkBoundary = '。！？\n'.includes(char);
    const next = text[index + 1];
    const isLatinBoundary =
      '.!?'.includes(char) && (next === undefined || /\s/.test(next) || /["'”’）)]/.test(next));
    if (isCjkBoundary || isLatinBoundary) {
      const sentence = text.slice(start, index + 1).trim();
      if (sentence) sentences.push(sentence);
      start = index + 1;
    }
  }
  const tail = text.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences;
}

function splitIntoChunks(text: string, maxLength: number) {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  const sentences = splitSentences(normalized);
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
      chunks.push(...splitLongSentence(sentence, maxLength));
      continue;
    }
    const needsSpace =
      current && /[A-Za-z0-9]$/.test(current) && /^[A-Za-z0-9]/.test(sentence) ? ' ' : '';
    if ((current + needsSpace + sentence).length > maxLength && current) {
      chunks.push(current);
      current = sentence;
    } else {
      current += needsSpace + sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function releaseCurrentAudio() {
  if (currentAudio) {
    currentAudio.onplay = null;
    currentAudio.onended = null;
    currentAudio.onerror = null;
    currentAudio.pause();
    currentAudio.removeAttribute('src');
    currentAudio.load();
    currentAudio = null;
  }
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
}

function beginSession() {
  sessionCounter += 1;
  currentAbort?.abort();
  currentAbort = null;
  pendingSpeechSettle?.();
  pendingSpeechSettle = null;
  releaseCurrentAudio();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  return sessionCounter;
}

export function stopSpeaking() {
  beginSession();
}

export interface SpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
  onEngine?: (engine: VoiceEngine) => void;
  voiceSettings?: VoiceSettings;
  fallbackAI?: AISettings;
  preferCloud?: boolean;
}

function wait(ms: number, session: number) {
  return new Promise<void>((resolve) => {
    if (session !== sessionCounter) {
      resolve();
      return;
    }
    window.setTimeout(() => resolve(), ms);
  });
}

async function speakWithBrowser(
  text: string,
  mode: ModeId,
  options: SpeakOptions,
  session: number,
): Promise<VoiceEngine> {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    options.onError?.('当前浏览器不支持语音朗读，请使用 Chrome、Edge 或 Safari。');
    return 'none';
  }

  const maxLength = mode === 'english' ? 145 : 105;
  const chunks = splitIntoChunks(text, maxLength);
  if (!chunks.length) return 'none';
  const voices = await loadVoices();
  if (session !== sessionCounter) return 'none';
  const voice = selectVoice(mode, voices);
  const config = MODES[mode].voice;
  let started = false;
  options.onEngine?.('browser');

  const microRates = [0, -0.012, 0.008];
  const microPitches = [0, 0.012, -0.008];

  for (let index = 0; index < chunks.length; index += 1) {
    if (session !== sessionCounter) return 'none';
    const chunk = chunks[index];
    await new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = MODES[mode].speechLang;
      if (voice) utterance.voice = voice;
      utterance.rate = Math.max(0.65, Math.min(1.3, config.rate + microRates[index % microRates.length]));
      utterance.pitch = Math.max(0.75, Math.min(1.28, config.pitch + microPitches[index % microPitches.length]));
      utterance.volume = 1;

      let settled = false;
      const settle = () => {
        if (settled) return;
        settled = true;
        if (pendingSpeechSettle === settle) pendingSpeechSettle = null;
        resolve();
      };
      pendingSpeechSettle = settle;

      utterance.onstart = () => {
        if (session !== sessionCounter) return;
        if (!started) {
          started = true;
          options.onStart?.();
        }
      };
      utterance.onend = () => {
        if (session !== sessionCounter) {
          settle();
          return;
        }
        if (index === chunks.length - 1) options.onEnd?.();
        settle();
      };
      utterance.onerror = (event) => {
        if (session !== sessionCounter || event.error === 'canceled' || event.error === 'interrupted') {
          settle();
          return;
        }
        options.onError?.('朗读刚刚被打断了，可以点小喇叭再听一遍。');
        options.onEnd?.();
        settle();
      };
      window.speechSynthesis.speak(utterance);
    });
    if (index < chunks.length - 1) {
      await wait(config.breathPauseMs + (index % 2) * 18, session);
    }
  }
  return session === sessionCounter ? 'browser' : 'none';
}

async function readSpeechError(response: Response) {
  if (response.status === 401 || response.status === 403) return '密钥无效或没有权限';
  if (response.status === 429) return '请求太频繁或额度不足';
  if (response.status === 404) return '接口地址或模型名称不正确';
  if (response.status >= 500) return '语音服务暂时繁忙';
  try {
    const data = (await response.json()) as { error?: { message?: string } | string; message?: string };
    const detail = typeof data.error === 'string' ? data.error : data.error?.message || data.message;
    return detail ? detail.slice(0, 90) : `HTTP ${response.status}`;
  } catch {
    return `HTTP ${response.status}`;
  }
}

async function speakWithCloud(
  text: string,
  mode: ModeId,
  cloud: NonNullable<ReturnType<typeof resolveCloudTTS>>,
  options: SpeakOptions,
  session: number,
): Promise<'cloud' | 'fallback' | 'cancelled'> {
  const controller = new AbortController();
  currentAbort = controller;
  const timeout = window.setTimeout(() => controller.abort(), 30000);
  const basePayload: Record<string, unknown> = {
    model: cloud.model,
    voice: cloud.voice,
    input: text,
    response_format: 'mp3',
    speed: cloud.speed,
  };
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cloud.apiKey) headers.Authorization = `Bearer ${cloud.apiKey}`;

  try {
    let response = await fetch(cloud.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...basePayload, instructions: cloud.instructions }),
      signal: controller.signal,
    });
    if (!response.ok && (response.status === 400 || response.status === 422)) {
      response = await fetch(cloud.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: cloud.model,
          voice: cloud.voice,
          input: text,
          response_format: 'mp3',
        }),
        signal: controller.signal,
      });
    }
    if (!response.ok && (response.status === 400 || response.status === 422)) {
      response = await fetch(cloud.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: cloud.model,
          voice: cloud.voice,
          input: text,
        }),
        signal: controller.signal,
      });
    }
    if (!response.ok) {
      await readSpeechError(response);
      return 'fallback';
    }
    const blob = await response.blob();
    if (blob.size < 64) return 'fallback';
    if (session !== sessionCounter) return 'cancelled';
    if (currentAbort === controller) currentAbort = null;

    const objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    currentAudio = audio;
    currentObjectUrl = objectUrl;
    audio.preload = 'auto';

    return await new Promise<'cloud' | 'fallback' | 'cancelled'>((resolve) => {
      let settled = false;
      const settle = (value: 'cloud' | 'fallback' | 'cancelled') => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      audio.onplay = () => {
        if (session !== sessionCounter) return;
        options.onEngine?.('cloud');
        options.onStart?.();
      };
      audio.onended = () => {
        releaseCurrentAudio();
        if (session === sessionCounter) options.onEnd?.();
        settle(session === sessionCounter ? 'cloud' : 'cancelled');
      };
      audio.onerror = () => {
        releaseCurrentAudio();
        settle('fallback');
      };
      audio.play().catch(() => {
        releaseCurrentAudio();
        settle(session === sessionCounter ? 'fallback' : 'cancelled');
      });
    });
  } catch {
    if (session !== sessionCounter) return 'cancelled';
    return 'fallback';
  } finally {
    window.clearTimeout(timeout);
    if (currentAbort === controller) currentAbort = null;
  }
}

export async function speakText(
  text: string,
  mode: ModeId,
  options: SpeakOptions = {},
): Promise<VoiceEngine> {
  const session = beginSession();
  const sanitized = sanitizeForSpeech(text);
  if (!sanitized) return 'none';

  if (options.preferCloud !== false && options.voiceSettings) {
    const cloud = resolveCloudTTS(options.voiceSettings, options.fallbackAI, mode);
    if (cloud) {
      const cloudResult = await speakWithCloud(sanitized, mode, cloud, options, session);
      if (cloudResult === 'cloud' || cloudResult === 'cancelled' || session !== sessionCounter) {
        return cloudResult === 'cloud' ? 'cloud' : 'none';
      }
    }
  }

  if (session !== sessionCounter) return 'none';
  return speakWithBrowser(sanitized, mode, options, session);
}

export function getSpeechSupport() {
  if (typeof window === 'undefined') return { tts: false, voices: 0 };
  return {
    tts: 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
    voices: 'speechSynthesis' in window ? window.speechSynthesis.getVoices().length : 0,
  };
}
