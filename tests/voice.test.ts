import { describe, expect, it } from 'vitest';
import { MODES, MODE_ORDER } from '../src/data/modes';
import {
  buildAudioApiUrl,
  createDefaultVoiceSettings,
  getSTTPrompt,
  getVoiceEngineSummary,
  normalizeVoiceSettings,
  resolveCloudSTT,
  resolveCloudTTS,
  sanitizeForSpeech,
} from '../src/lib/voice';

describe('voice engine configuration', () => {
  it('defaults to browser STT/TTS with a distinct cloud voice for each mode', () => {
    const settings = createDefaultVoiceSettings();
    expect(settings.tts.enabled).toBe(false);
    expect(settings.stt.enabled).toBe(false);
    expect(settings.tts.model).toBe('gpt-4o-mini-tts');
    expect(settings.stt.model).toBe('gpt-4o-mini-transcribe');
    expect(new Set(MODE_ORDER.map((mode) => settings.tts.voices[mode])).size).toBe(4);
    expect(new Set(MODE_ORDER.map((mode) => MODES[mode].voice.cloudVoice)).size).toBe(4);
    expect(new Set(MODE_ORDER.map((mode) => MODES[mode].voice.instructions)).size).toBe(4);
  });

  it('normalizes partial stored settings without losing defaults', () => {
    const normalized = normalizeVoiceSettings({
      tts: {
        enabled: true,
        endpoint: '',
        apiKey: '',
        model: '',
        voices: { explore: 'coral' } as never,
      },
      stt: { enabled: true, endpoint: ' http://localhost:8000/v1 ', apiKey: '', model: '' },
    });
    expect(normalized.tts.model).toBe('gpt-4o-mini-tts');
    expect(normalized.tts.voices.explore).toBe('coral');
    expect(normalized.tts.voices.english).toBe('shimmer');
    expect(normalized.stt.model).toBe('gpt-4o-mini-transcribe');
    expect(normalized.stt.endpoint).toBe(' http://localhost:8000/v1 ');
  });

  it('builds OpenAI-compatible audio endpoints safely', () => {
    expect(buildAudioApiUrl('https://api.openai.com/v1/', 'speech')).toBe(
      'https://api.openai.com/v1/audio/speech',
    );
    expect(buildAudioApiUrl('https://api.openai.com/v1', 'transcriptions')).toBe(
      'https://api.openai.com/v1/audio/transcriptions',
    );
    expect(buildAudioApiUrl('https://voice.example.test/v1/audio/speech', 'speech')).toBe(
      'https://voice.example.test/v1/audio/speech',
    );
    expect(buildAudioApiUrl('', 'speech')).toBe('');
  });

  it('resolves TTS per mode and can reuse the AI endpoint and key', () => {
    const settings = createDefaultVoiceSettings();
    expect(resolveCloudTTS(settings, undefined, 'explore')).toBeNull();
    settings.tts.enabled = true;
    const fallbackAI = {
      enabled: true,
      endpoint: 'https://api.openai.com/v1',
      apiKey: 'test-key',
      model: 'gpt-4.1-mini',
    };
    const explore = resolveCloudTTS(settings, fallbackAI, 'explore');
    const homework = resolveCloudTTS(settings, fallbackAI, 'homework');
    expect(explore).toMatchObject({
      endpoint: 'https://api.openai.com/v1/audio/speech',
      apiKey: 'test-key',
      model: 'gpt-4o-mini-tts',
      voice: 'nova',
      speed: MODES.explore.voice.cloudSpeed,
      instructions: MODES.explore.voice.instructions,
    });
    expect(homework?.voice).toBe('sage');
    expect(homework?.instructions).toContain('老师');
  });

  it('resolves cloud STT and summarizes which engines are active', () => {
    const settings = createDefaultVoiceSettings();
    const fallbackAI = {
      enabled: false,
      endpoint: 'https://voice.example.test/v1/',
      apiKey: 'voice-test-key',
      model: '',
    };
    expect(resolveCloudSTT(settings, fallbackAI)).toBeNull();
    settings.stt.enabled = true;
    expect(resolveCloudSTT(settings, fallbackAI)).toEqual({
      endpoint: 'https://voice.example.test/v1/audio/transcriptions',
      apiKey: 'voice-test-key',
      model: 'gpt-4o-mini-transcribe',
    });
    expect(getVoiceEngineSummary(settings, fallbackAI).label).toContain('云端 STT');
    settings.tts.enabled = true;
    expect(getVoiceEngineSummary(settings, fallbackAI)).toMatchObject({ stt: 'cloud', tts: 'cloud' });
  });
});

describe('speech text helpers', () => {
  it('removes visual markdown and emoji before speaking', () => {
    const cleaned = sanitizeForSpeech('**小知识** 🌟\n看这里：https://example.com\n• 第一点……\n• 第二点');
    expect(cleaned).not.toContain('*');
    expect(cleaned).not.toContain('🌟');
    expect(cleaned).not.toContain('https://');
    expect(cleaned).toContain('链接');
    expect(cleaned).toContain('第一点');
    expect(cleaned).not.toContain('……');
  });

  it('provides mode-aware transcription prompts', () => {
    for (const mode of MODE_ORDER) {
      expect(getSTTPrompt(mode).length).toBeGreaterThan(8);
    }
    expect(getSTTPrompt('english')).toContain('English');
    expect(getSTTPrompt('homework')).toContain('数学');
  });
});
