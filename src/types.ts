export type ModeId = 'explore' | 'english' | 'homework' | 'buddy';

export interface Suggestion {
  text: string;
  label?: string;
  icon?: string;
}

export interface ModeConfig {
  id: ModeId;
  name: string;
  shortName: string;
  roleName: string;
  kicker: string;
  title: string;
  description: string;
  badge: string;
  image: string;
  welcomeAudio: string;
  audioTitle: string;
  audioSubtitle: string;
  welcome: string;
  suggestions: Suggestion[];
  speechLang: string;
  voice: {
    rate: number;
    pitch: number;
    preferred: string[];
    label: string;
    timbre: string;
    cloudVoice: string;
    cloudSpeed: number;
    instructions: string;
    breathPauseMs: number;
    previewText: string;
  };
  placeholder: string;
  systemPrompt: string;
  imagePosition?: string;
}

export interface VocabItem {
  word: string;
  phonetic?: string;
  meaning: string;
}

export interface QuizExtra {
  question: string;
  answer: string;
  options?: string[];
}

export interface MessageExtra {
  title?: string;
  steps?: string[];
  answer?: string;
  tip?: string;
  vocab?: VocabItem[];
  quiz?: QuizExtra;
  source?: string;
  correction?: string;
  encouragement?: string;
}

export interface Message {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  time: string;
  mode: ModeId;
  extra?: MessageExtra;
  followUps?: string[];
  source?: 'local' | 'ai' | 'curated';
}

export interface EngineReply {
  text: string;
  extra?: MessageExtra;
  followUps?: string[];
  speakText?: string;
  source?: 'local' | 'ai';
}

export interface Profile {
  name: string;
  grade: number;
}

export interface AISettings {
  enabled: boolean;
  endpoint: string;
  apiKey: string;
  model: string;
}

export interface CompanionSettings {
  autoSpeak: boolean;
  soundEffects: boolean;
  dailyGoal: number;
  reduceMotion: boolean;
}

export interface CloudTTSSettings {
  enabled: boolean;
  endpoint: string;
  apiKey: string;
  model: string;
  voices: Record<ModeId, string>;
}

export interface CloudSTTSettings {
  enabled: boolean;
  endpoint: string;
  apiKey: string;
  model: string;
}

export interface VoiceSettings {
  tts: CloudTTSSettings;
  stt: CloudSTTSettings;
}

export type VoiceEngine = 'cloud' | 'browser' | 'none';

export interface CompanionStats {
  stars: number;
  streak: number;
  lastActiveDate: string;
  totalChats: number;
  voiceChats: number;
  dailyDate: string;
  dailyChats: number;
  modesUsedToday: ModeId[];
  modesEverUsed: ModeId[];
  badges: string[];
}

export interface ConversationMap {
  explore: Message[];
  english: Message[];
  homework: Message[];
  buddy: Message[];
}

export interface VoiceCommand {
  type: 'switch' | 'stop' | 'repeat';
  mode?: ModeId;
}

export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};
