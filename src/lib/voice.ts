import { MODES } from '../data/modes';
import type { AISettings, ModeId, VoiceSettings } from '../types';

export const DEFAULT_TTS_MODEL = 'gpt-4o-mini-tts';
export const DEFAULT_STT_MODEL = 'gpt-4o-mini-transcribe';

export const OPENAI_VOICE_OPTIONS = [
  'nova',
  'shimmer',
  'sage',
  'echo',
  'alloy',
  'ash',
  'ballad',
  'coral',
  'fable',
  'onyx',
  'verse',
];

export const DEFAULT_MODE_CLOUD_VOICES: Record<ModeId, string> = {
  explore: 'nova',
  english: 'shimmer',
  homework: 'sage',
  buddy: 'echo',
};

export function createDefaultVoiceSettings(): VoiceSettings {
  return {
    tts: {
      enabled: false,
      endpoint: '',
      apiKey: '',
      model: DEFAULT_TTS_MODEL,
      voices: { ...DEFAULT_MODE_CLOUD_VOICES },
    },
    stt: {
      enabled: false,
      endpoint: '',
      apiKey: '',
      model: DEFAULT_STT_MODEL,
    },
  };
}

export function normalizeVoiceSettings(stored: Partial<VoiceSettings> | null | undefined): VoiceSettings {
  const defaults = createDefaultVoiceSettings();
  const tts: Partial<VoiceSettings['tts']> = stored?.tts || {};
  const stt: Partial<VoiceSettings['stt']> = stored?.stt || {};
  return {
    tts: {
      enabled: Boolean(tts.enabled),
      endpoint: typeof tts.endpoint === 'string' ? tts.endpoint : defaults.tts.endpoint,
      apiKey: typeof tts.apiKey === 'string' ? tts.apiKey : defaults.tts.apiKey,
      model: typeof tts.model === 'string' && tts.model.trim() ? tts.model : defaults.tts.model,
      voices: {
        explore: tts.voices?.explore?.trim() || defaults.tts.voices.explore,
        english: tts.voices?.english?.trim() || defaults.tts.voices.english,
        homework: tts.voices?.homework?.trim() || defaults.tts.voices.homework,
        buddy: tts.voices?.buddy?.trim() || defaults.tts.voices.buddy,
      },
    },
    stt: {
      enabled: Boolean(stt.enabled),
      endpoint: typeof stt.endpoint === 'string' ? stt.endpoint : defaults.stt.endpoint,
      apiKey: typeof stt.apiKey === 'string' ? stt.apiKey : defaults.stt.apiKey,
      model: typeof stt.model === 'string' && stt.model.trim() ? stt.model : defaults.stt.model,
    },
  };
}

function trimBaseUrl(value: string) {
  return value.trim().replace(/\/+$/, '');
}

export function buildAudioApiUrl(endpoint: string, resource: 'speech' | 'transcriptions') {
  const base = trimBaseUrl(endpoint);
  if (!base) return '';
  if (base.endsWith('/audio/speech') || base.endsWith('/audio/transcriptions')) return base;
  return `${base}/audio/${resource}`;
}

export interface ResolvedCloudTTS {
  endpoint: string;
  apiKey: string;
  model: string;
  voice: string;
  speed: number;
  instructions: string;
}

export interface ResolvedCloudSTT {
  endpoint: string;
  apiKey: string;
  model: string;
}

export function resolveCloudTTS(settings: VoiceSettings, fallbackAI?: AISettings, mode?: ModeId): ResolvedCloudTTS | null {
  if (!settings.tts.enabled) return null;
  const endpoint = settings.tts.endpoint.trim() || fallbackAI?.endpoint?.trim() || '';
  const apiKey = settings.tts.apiKey.trim() || fallbackAI?.apiKey?.trim() || '';
  const model = settings.tts.model.trim() || DEFAULT_TTS_MODEL;
  if (!endpoint || !model) return null;
  const targetMode = mode || 'explore';
  return {
    endpoint: buildAudioApiUrl(endpoint, 'speech'),
    apiKey,
    model,
    voice: settings.tts.voices[targetMode]?.trim() || MODES[targetMode].voice.cloudVoice,
    speed: MODES[targetMode].voice.cloudSpeed,
    instructions: MODES[targetMode].voice.instructions,
  };
}

export function resolveCloudSTT(settings: VoiceSettings, fallbackAI?: AISettings): ResolvedCloudSTT | null {
  if (!settings.stt.enabled) return null;
  const endpoint = settings.stt.endpoint.trim() || fallbackAI?.endpoint?.trim() || '';
  const apiKey = settings.stt.apiKey.trim() || fallbackAI?.apiKey?.trim() || '';
  const model = settings.stt.model.trim() || DEFAULT_STT_MODEL;
  if (!endpoint || !model) return null;
  return {
    endpoint: buildAudioApiUrl(endpoint, 'transcriptions'),
    apiKey,
    model,
  };
}

export function getVoiceEngineSummary(settings: VoiceSettings, fallbackAI?: AISettings) {
  const cloudTTS = resolveCloudTTS(settings, fallbackAI);
  const cloudSTT = resolveCloudSTT(settings, fallbackAI);
  return {
    tts: cloudTTS ? ('cloud' as const) : ('browser' as const),
    stt: cloudSTT ? ('cloud' as const) : ('browser' as const),
    label:
      cloudTTS && cloudSTT
        ? '云端 STT + 高保真 TTS 已就绪'
        : cloudTTS
          ? '高保真 TTS 已就绪 · STT 浏览器识别'
          : cloudSTT
            ? '云端 STT 已就绪 · TTS 设备朗读'
            : 'STT 语音输入 · TTS 模式音色已就绪',
  };
}

export function sanitizeForSpeech(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/https?:\/\/\S+/g, '链接')
    .replace(/[*_#`>~|]/g, '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/……/g, '，')
    .replace(/[•●▪◦]/g, '，')
    .replace(/\r/g, '\n')
    .replace(/\n+/g, '。')
    .replace(/。{2,}/g, '。')
    .replace(/，{2,}/g, '，')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 4000);
}

const STT_PROMPTS: Record<ModeId, string> = {
  explore: '小学生向小芽提问天文、地理、历史、自然或科技知识。',
  english: 'A Chinese elementary school student practicing spoken English. Keep the original English words.',
  homework: '小学生读出一道数学题、方程、应用题、古诗或作业问题。',
  buddy: '小学生和小芽聊天、讲笑话、猜脑筋急转弯或分享学校生活。',
};

export function getSTTPrompt(mode: ModeId) {
  return STT_PROMPTS[mode];
}
