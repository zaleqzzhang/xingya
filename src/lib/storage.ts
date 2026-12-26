import { createWelcomeMessage, MODE_ORDER, MODES } from '../data/modes';
import { normalizeVoiceSettings } from './voice';
import type {
  AISettings,
  CompanionSettings,
  CompanionStats,
  ConversationMap,
  Message,
  ModeId,
  Profile,
  VoiceSettings,
} from '../types';

const PREFIX = 'xingya.v1.';
const KEYS = {
  profile: `${PREFIX}profile`,
  settings: `${PREFIX}settings`,
  ai: `${PREFIX}ai`,
  voice: `${PREFIX}voice`,
  stats: `${PREFIX}stats`,
  conversations: `${PREFIX}conversations`,
  mode: `${PREFIX}mode`,
  onboarded: `${PREFIX}onboarded`,
} as const;

export const DEFAULT_PROFILE: Profile = { name: '', grade: 3 };

export const DEFAULT_SETTINGS: CompanionSettings = {
  autoSpeak: true,
  soundEffects: true,
  dailyGoal: 15,
  reduceMotion: false,
};

export const DEFAULT_AI: AISettings = {
  enabled: false,
  endpoint: '',
  apiKey: '',
  model: '',
};

export function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function previousDateKey(date = new Date()) {
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  return getDateKey(yesterday);
}

export function createDefaultStats(): CompanionStats {
  const today = getDateKey();
  return {
    stars: 0,
    streak: 0,
    lastActiveDate: '',
    totalChats: 0,
    voiceChats: 0,
    dailyDate: today,
    dailyChats: 0,
    modesUsedToday: [],
    modesEverUsed: [],
    badges: [],
  };
}

export function createDefaultConversations(): ConversationMap {
  return {
    explore: [createWelcomeMessage('explore')],
    english: [createWelcomeMessage('english')],
    homework: [createWelcomeMessage('homework')],
    buddy: [createWelcomeMessage('buddy')],
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private mode; the app still works for this session.
  }
}

export function loadProfile(): Profile {
  const stored = readJson<Partial<Profile>>(KEYS.profile, {});
  return {
    name: typeof stored.name === 'string' ? stored.name.slice(0, 12) : '',
    grade: Number.isFinite(stored.grade) ? Math.min(6, Math.max(1, Number(stored.grade))) : 3,
  };
}

export function saveProfile(profile: Profile) {
  writeJson(KEYS.profile, { ...profile, name: profile.name.slice(0, 12), grade: Math.min(6, Math.max(1, profile.grade)) });
}

export function loadSettings(): CompanionSettings {
  return { ...DEFAULT_SETTINGS, ...readJson<Partial<CompanionSettings>>(KEYS.settings, {}) };
}

export function saveSettings(settings: CompanionSettings) {
  writeJson(KEYS.settings, settings);
}

export function loadAISettings(): AISettings {
  return { ...DEFAULT_AI, ...readJson<Partial<AISettings>>(KEYS.ai, {}) };
}

export function saveAISettings(settings: AISettings) {
  writeJson(KEYS.ai, settings);
}

export function loadVoiceSettings(): VoiceSettings {
  return normalizeVoiceSettings(readJson<Partial<VoiceSettings> | null>(KEYS.voice, null));
}

export function saveVoiceSettings(settings: VoiceSettings) {
  writeJson(KEYS.voice, normalizeVoiceSettings(settings));
}

export function normalizeStats(stored: Partial<CompanionStats> | null): CompanionStats {
  const base = createDefaultStats();
  const today = getDateKey();
  const merged = { ...base, ...(stored || {}) };
  if (merged.dailyDate !== today) {
    merged.dailyDate = today;
    merged.dailyChats = 0;
    merged.modesUsedToday = [];
  }
  merged.modesUsedToday = Array.isArray(merged.modesUsedToday)
    ? merged.modesUsedToday.filter((mode): mode is ModeId => MODE_ORDER.includes(mode))
    : [];
  merged.modesEverUsed = Array.isArray(merged.modesEverUsed)
    ? merged.modesEverUsed.filter((mode): mode is ModeId => MODE_ORDER.includes(mode))
    : [];
  merged.badges = Array.isArray(merged.badges) ? merged.badges.filter((badge) => typeof badge === 'string') : [];
  return merged;
}

export function loadStats(): CompanionStats {
  return normalizeStats(readJson<Partial<CompanionStats> | null>(KEYS.stats, null));
}

export function saveStats(stats: CompanionStats) {
  writeJson(KEYS.stats, stats);
}

export function recordInteraction(stats: CompanionStats, mode: ModeId, isVoice: boolean, stars = 2): CompanionStats {
  const today = getDateKey();
  const next: CompanionStats = {
    ...stats,
    modesUsedToday: [...stats.modesUsedToday],
    modesEverUsed: [...stats.modesEverUsed],
    badges: [...stats.badges],
  };
  if (next.dailyDate !== today) {
    next.dailyDate = today;
    next.dailyChats = 0;
    next.modesUsedToday = [];
  }
  if (next.lastActiveDate !== today) {
    next.streak = next.lastActiveDate === previousDateKey() ? Math.max(1, next.streak + 1) : 1;
    next.lastActiveDate = today;
  }
  next.stars += stars;
  next.totalChats += 1;
  next.dailyChats += 1;
  if (isVoice) next.voiceChats += 1;
  if (!next.modesUsedToday.includes(mode)) next.modesUsedToday.push(mode);
  if (!next.modesEverUsed.includes(mode)) next.modesEverUsed.push(mode);

  const addBadge = (badge: string) => {
    if (!next.badges.includes(badge)) next.badges.push(badge);
  };
  if (next.totalChats >= 1) addBadge('first-chat');
  if (next.voiceChats >= 1) addBadge('voice-star');
  if (next.modesEverUsed.length >= 4) addBadge('four-modes');
  if (next.stars >= 20) addBadge('star-collector');
  if (next.streak >= 3) addBadge('three-day-streak');
  return next;
}

export function recordModeVisit(stats: CompanionStats, mode: ModeId): CompanionStats {
  const today = getDateKey();
  const modesUsedToday = stats.dailyDate === today ? [...stats.modesUsedToday] : [];
  if (!modesUsedToday.includes(mode)) modesUsedToday.push(mode);
  const modesEverUsed = stats.modesEverUsed.includes(mode) ? stats.modesEverUsed : [...stats.modesEverUsed, mode];
  const badges = [...stats.badges];
  if (modesEverUsed.length >= 4 && !badges.includes('four-modes')) badges.push('four-modes');
  return {
    ...stats,
    dailyDate: today,
    dailyChats: stats.dailyDate === today ? stats.dailyChats : 0,
    modesUsedToday,
    modesEverUsed,
    badges,
  };
}

export function loadConversations(): ConversationMap {
  const stored = readJson<Partial<ConversationMap>>(KEYS.conversations, {});
  const defaults = createDefaultConversations();
  const result = { ...defaults };
  for (const mode of MODE_ORDER) {
    const messages = stored[mode];
    if (Array.isArray(messages) && messages.length > 0 && messages.every((message) => message && typeof message.text === 'string')) {
      result[mode] = messages.slice(-40) as Message[];
    }
  }
  return result;
}

export function saveConversations(conversations: ConversationMap) {
  const trimmed = Object.fromEntries(
    MODE_ORDER.map((mode) => [mode, conversations[mode].slice(-40)]),
  ) as unknown as ConversationMap;
  writeJson(KEYS.conversations, trimmed);
}

export function loadMode(): ModeId {
  try {
    const stored = localStorage.getItem(KEYS.mode) as ModeId | null;
    return stored && MODE_ORDER.includes(stored) ? stored : 'explore';
  } catch {
    return 'explore';
  }
}

export function saveMode(mode: ModeId) {
  try {
    localStorage.setItem(KEYS.mode, mode);
  } catch {
    // Ignore storage failures.
  }
}

export function loadOnboarded() {
  try {
    return localStorage.getItem(KEYS.onboarded) === '1';
  } catch {
    return false;
  }
}

export function saveOnboarded(value = true) {
  try {
    localStorage.setItem(KEYS.onboarded, value ? '1' : '0');
  } catch {
    // Ignore storage failures.
  }
}

export function resetAllData() {
  try {
    Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage failures.
  }
}

export function exportLocalData() {
  const data = {
    exportedAt: new Date().toISOString(),
    profile: loadProfile(),
    settings: loadSettings(),
    stats: loadStats(),
    conversations: loadConversations(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `xingya-data-${getDateKey()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function getModeName(mode: ModeId) {
  return MODES[mode].name;
}
