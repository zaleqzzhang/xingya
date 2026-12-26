import { useEffect, useRef, useState } from 'react';
import { ChatPanel } from './components/ChatPanel';
import { Header } from './components/Header';
import { InstallModal } from './components/InstallModal';
import { ModeHero } from './components/ModeHero';
import { OnboardingModal } from './components/OnboardingModal';
import { RightRail } from './components/RightRail';
import { SettingsModal } from './components/SettingsModal';
import { MobileNav, Sidebar } from './components/Sidebar';
import { VoiceOverlay } from './components/VoiceOverlay';
import { MODES, createWelcomeMessage } from './data/modes';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { answerCompanion, detectVoiceCommand } from './lib/engine';
import { playRewardSound, playSendSound, playSwitchSound } from './lib/sfx';
import { getSpeechSupport, speakText, stopSpeaking } from './lib/speech';
import { getSTTPrompt, getVoiceEngineSummary, resolveCloudSTT } from './lib/voice';
import {
  exportLocalData,
  loadAISettings,
  loadConversations,
  loadMode,
  loadOnboarded,
  loadProfile,
  loadSettings,
  loadStats,
  loadVoiceSettings,
  recordInteraction,
  recordModeVisit,
  resetAllData,
  saveAISettings,
  saveConversations,
  saveMode,
  saveOnboarded,
  saveProfile,
  saveSettings,
  saveStats,
  saveVoiceSettings,
} from './lib/storage';
import type {
  AISettings,
  CompanionSettings,
  CompanionStats,
  ConversationMap,
  InstallPromptEvent,
  Message,
  ModeId,
  Profile,
  VoiceSettings,
} from './types';

type ModalName = 'install' | 'settings' | null;
type ToastTone = 'info' | 'success' | 'error';

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

function nowTime() {
  return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function initialMode(): ModeId {
  const queryMode = new URLSearchParams(window.location.search).get('mode') as ModeId | null;
  if (queryMode && MODES[queryMode]) {
    saveMode(queryMode);
    return queryMode;
  }
  return loadMode();
}

export function App() {
  const [mode, setMode] = useState<ModeId>(() => initialMode());
  const [conversations, setConversations] = useState<ConversationMap>(() => loadConversations());
  const [profile, setProfile] = useState<Profile>(() => loadProfile());
  const [settings, setSettings] = useState<CompanionSettings>(() => loadSettings());
  const [aiSettings, setAiSettings] = useState<AISettings>(() => loadAISettings());
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(() => loadVoiceSettings());
  const [stats, setStats] = useState<CompanionStats>(() => loadStats());
  const [showOnboarding, setShowOnboarding] = useState(() => !loadOnboarded());
  const [modal, setModal] = useState<ModalName>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [loadingModes, setLoadingModes] = useState<ModeId[]>([]);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [voiceOverlayOpen, setVoiceOverlayOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

  const modeRef = useRef(mode);
  const conversationsRef = useRef(conversations);
  const profileRef = useRef(profile);
  const settingsRef = useRef(settings);
  const aiRef = useRef(aiSettings);
  const voiceRef = useRef(voiceSettings);
  const loadingModesRef = useRef<ModeId[]>([]);
  const programmaticAudioRef = useRef<HTMLAudioElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  modeRef.current = mode;
  conversationsRef.current = conversations;
  profileRef.current = profile;
  settingsRef.current = settings;
  aiRef.current = aiSettings;
  voiceRef.current = voiceSettings;

  const speech = useSpeechRecognition({
    onFinal: handleVoiceFinal,
    onError: handleVoiceError,
    cloudSTT: resolveCloudSTT(voiceSettings, aiSettings),
    sttPrompt: getSTTPrompt(mode),
  });

  function addToast(message: string, tone: ToastTone = 'info') {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  }

  function stopProgrammaticAudio() {
    if (programmaticAudioRef.current) {
      programmaticAudioRef.current.pause();
      programmaticAudioRef.current = null;
    }
  }

  function stopAllAudio() {
    stopProgrammaticAudio();
    document.querySelectorAll('audio').forEach((audio) => audio.pause());
    stopSpeaking();
    setSpeakingMessageId(null);
  }

  function playModeWelcome(modeId: ModeId) {
    stopAllAudio();
    const audio = new Audio(MODES[modeId].welcomeAudio);
    audio.volume = 0.95;
    programmaticAudioRef.current = audio;
    audio.onended = () => {
      if (programmaticAudioRef.current === audio) programmaticAudioRef.current = null;
    };
    audio.onerror = () => {
      if (programmaticAudioRef.current === audio) programmaticAudioRef.current = null;
      addToast('开场原声暂时没有加载出来，点“听小芽开场”可以重试。', 'info');
    };
    void audio.play().catch(() => {
      if (programmaticAudioRef.current === audio) programmaticAudioRef.current = null;
    });
  }

  function switchMode(nextMode: ModeId, options: { byVoice?: boolean; playWelcome?: boolean } = {}) {
    if (nextMode === modeRef.current) {
      if (options.byVoice) {
        addToast(`现在就是「${MODES[nextMode].name}」模式，小芽已经准备好啦。`, 'info');
        if (options.playWelcome) playModeWelcome(nextMode);
      }
      return;
    }
    speech.abort();
    setVoiceOverlayOpen(false);
    stopAllAudio();
    setMode(nextMode);
    saveMode(nextMode);
    setStats((previous) => recordModeVisit(previous, nextMode));
    if (settingsRef.current.soundEffects) playSwitchSound();
    addToast(`已切换到「${MODES[nextMode].name}」，小芽换上了${MODES[nextMode].voice.label}。`, 'success');
    if (options.playWelcome) {
      window.setTimeout(() => playModeWelcome(nextMode), 180);
    }
  }

  function handleModeChange(nextMode: ModeId) {
    if (nextMode === modeRef.current) return;
    switchMode(nextMode);
  }

  function handleVoiceError(message: string) {
    setVoiceOverlayOpen(false);
    if (message) addToast(message, 'error');
  }

  function handleVoiceFinal(transcript: string) {
    const text = transcript.trim();
    setVoiceOverlayOpen(false);
    if (!text) return;
    const command = detectVoiceCommand(text, modeRef.current);
    if (command?.type === 'switch' && command.mode) {
      switchMode(command.mode, { byVoice: true, playWelcome: true });
      return;
    }
    if (command?.type === 'stop') {
      stopAllAudio();
      addToast('好，小芽安静啦。想聊的时候再叫我。', 'info');
      return;
    }
    if (command?.type === 'repeat') {
      replayLast();
      return;
    }
    void sendMessage(text, { fromVoice: true });
  }

  function startVoice() {
    if (loadingModesRef.current.includes(modeRef.current)) {
      addToast('等小芽回答完这一句，再开口说好吗？', 'info');
      return;
    }
    stopAllAudio();
    setVoiceOverlayOpen(true);
    const started = speech.start(MODES[modeRef.current].speechLang, {
      prompt: getSTTPrompt(modeRef.current),
    });
    if (!started) setVoiceOverlayOpen(false);
  }

  function finishVoice() {
    if (speech.transcribing) return;
    if (speech.engine === 'cloud') {
      if (speech.listening) speech.stop();
      return;
    }
    const pending = speech.interim.trim();
    speech.abort();
    if (pending) {
      handleVoiceFinal(pending);
    } else {
      setVoiceOverlayOpen(false);
      addToast('没有听清，再点一下小话筒试试吧。', 'info');
    }
  }

  function cancelVoice() {
    speech.abort();
    setVoiceOverlayOpen(false);
  }

  function speakMessage(message: Message) {
    if (speakingMessageId === message.id) {
      stopSpeaking();
      setSpeakingMessageId(null);
      return;
    }
    stopProgrammaticAudio();
    document.querySelectorAll('audio').forEach((audio) => audio.pause());
    stopSpeaking();
    setSpeakingMessageId(message.id);
    void speakText(message.text, message.mode, {
      voiceSettings: voiceRef.current,
      fallbackAI: aiRef.current,
      onEnd: () => setSpeakingMessageId((current) => (current === message.id ? null : current)),
      onError: (errorMessage) => {
        setSpeakingMessageId((current) => (current === message.id ? null : current));
        addToast(errorMessage, 'error');
      },
    });
  }

  function replayLast() {
    const messages = conversationsRef.current[modeRef.current] || [];
    const lastAssistant = [...messages].reverse().find((message) => message.role === 'assistant');
    if (!lastAssistant) {
      addToast('小芽还没有说话呢，先问我一个问题吧。', 'info');
      return;
    }
    stopAllAudio();
    setSpeakingMessageId(lastAssistant.id);
    void speakText(lastAssistant.text, lastAssistant.mode, {
      voiceSettings: voiceRef.current,
      fallbackAI: aiRef.current,
      onEnd: () => setSpeakingMessageId((current) => (current === lastAssistant.id ? null : current)),
      onError: (errorMessage) => {
        setSpeakingMessageId(null);
        addToast(errorMessage, 'error');
      },
    });
  }

  function setModeLoading(modeId: ModeId, value: boolean) {
    const next = value
      ? Array.from(new Set([...loadingModesRef.current, modeId]))
      : loadingModesRef.current.filter((item) => item !== modeId);
    loadingModesRef.current = next;
    setLoadingModes(next);
  }

  async function sendMessage(text: string, options: { fromVoice?: boolean; modeOverride?: ModeId } = {}) {
    const value = text.trim();
    if (!value) return;
    const targetMode = options.modeOverride || modeRef.current;
    if (loadingModesRef.current.includes(targetMode)) return;

    stopAllAudio();
    speech.abort();
    setVoiceOverlayOpen(false);

    const existing = conversationsRef.current[targetMode] || [createWelcomeMessage(targetMode)];
    const userMessage: Message = {
      id: makeId('user'),
      role: 'user',
      text: value,
      time: nowTime(),
      mode: targetMode,
    };
    const history = [...existing, userMessage];
    setConversations((previous) => ({
      ...previous,
      [targetMode]: [...(previous[targetMode] || []), userMessage],
    }));
    setModeLoading(targetMode, true);
    if (settingsRef.current.soundEffects) playSendSound();

    const lastAssistantText = [...existing].reverse().find((message) => message.role === 'assistant')?.text;
    const context = {
      profile: profileRef.current,
      turnIndex: existing.filter((message) => message.role === 'user').length,
      lastAssistantText,
      history,
    };

    try {
      const reply = await answerCompanion({
        mode: targetMode,
        input: value,
        context,
        ai: aiRef.current,
      });
      const assistantMessage: Message = {
        id: makeId('assistant'),
        role: 'assistant',
        text: reply.text,
        time: nowTime(),
        mode: targetMode,
        extra: reply.extra,
        followUps: reply.followUps,
        source: reply.source || 'local',
      };
      setConversations((previous) => ({
        ...previous,
        [targetMode]: [...(previous[targetMode] || []), assistantMessage],
      }));
      setStats((previous) => recordInteraction(previous, targetMode, Boolean(options.fromVoice), reply.source === 'ai' ? 3 : 2));
      if (settingsRef.current.soundEffects) playRewardSound();

      if (modeRef.current === targetMode) {
        if (settingsRef.current.autoSpeak) speakMessage(assistantMessage);
      } else {
        addToast(`「${MODES[targetMode].name}」的小芽已经回复好啦，切回去就能看到。`, 'success');
      }
    } catch (error) {
      const fallbackMessage: Message = {
        id: makeId('assistant'),
        role: 'assistant',
        text: '小芽刚刚走神了一下，没有把回答接住。你可以再发一次，或者换一种说法试试看。',
        time: nowTime(),
        mode: targetMode,
        extra: { tip: error instanceof Error ? error.message : '请稍后再试一次。' },
        followUps: ['再试一次', '我们换个话题吧'],
        source: 'local',
      };
      setConversations((previous) => ({
        ...previous,
        [targetMode]: [...(previous[targetMode] || []), fallbackMessage],
      }));
      addToast('刚才没有收到回答，小芽已经准备好了，再试一次吧。', 'error');
    } finally {
      setModeLoading(targetMode, false);
    }
  }

  function clearCurrentConversation() {
    const currentMode = modeRef.current;
    const currentMessages = conversationsRef.current[currentMode] || [];
    if (currentMessages.length <= 1) {
      addToast('这段对话还是崭新的，直接问小芽吧。', 'info');
      return;
    }
    if (!window.confirm(`要重新开始「${MODES[currentMode].name}」的对话吗？之前的聊天记录会被清空。`)) return;
    stopAllAudio();
    setConversations((previous) => ({
      ...previous,
      [currentMode]: [createWelcomeMessage(currentMode)],
    }));
    addToast('已经重新开始对话，小芽又带着满满元气来啦。', 'success');
  }

  function toggleAutoSpeak() {
    const next = !settingsRef.current.autoSpeak;
    setSettings((previous) => ({ ...previous, autoSpeak: next }));
    if (!next) {
      stopSpeaking();
      setSpeakingMessageId(null);
    }
    addToast(next ? '自动朗读已开启，小芽会用专属声音读出回答。' : '已切换为手动朗读，点消息下方的“听小芽读”即可播放。', 'info');
  }

  async function handleInstall() {
    if (!installPrompt) {
      addToast('请按照弹窗中的浏览器步骤手动添加到桌面。', 'info');
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      addToast('星芽正在安装到你的桌面，很快就能见到小芽啦！', 'success');
    } else {
      addToast('没关系，想安装的时候随时可以从“安装到桌面”再打开。', 'info');
    }
    setInstallPrompt(null);
  }

  function openWidget() {
    setModal(null);
    const url = `./widget.html?mode=${modeRef.current}`;
    const opened = window.open(url, 'xingya-widget', 'popup=yes,width=440,height=760,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes');
    if (!opened) {
      window.location.href = url;
    }
  }

  function completeOnboarding(nextProfile: Profile) {
    setProfile(nextProfile);
    saveProfile(nextProfile);
    saveOnboarded(true);
    setShowOnboarding(false);
    addToast(`欢迎你，${nextProfile.name || '小小探索家'}！小芽已经准备好陪你啦。`, 'success');
  }

  function skipOnboarding() {
    saveProfile(profileRef.current);
    saveOnboarded(true);
    setShowOnboarding(false);
    addToast('欢迎来到星芽！想聊什么都可以，小芽一直都在。', 'success');
  }

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveAISettings(aiSettings);
  }, [aiSettings]);

  useEffect(() => {
    saveVoiceSettings(voiceSettings);
  }, [voiceSettings]);

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  useEffect(() => {
    setStats((previous) => recordModeVisit(previous, mode));
  }, [mode]);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      addToast('星芽已经安装好啦，可以从桌面图标直接打开。', 'success');
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      stopProgrammaticAudio();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentLoading = loadingModes.includes(mode);
  const currentMessages = conversations[mode] || [createWelcomeMessage(mode)];
  const voiceSummary = getVoiceEngineSummary(voiceSettings, aiSettings);
  const speechSupport = getSpeechSupport();
  const sttReady = speech.supported;
  const ttsReady = voiceSummary.tts === 'cloud' || speechSupport.tts;
  const voiceStatus =
    sttReady && ttsReady
      ? voiceSummary.label
      : sttReady
        ? 'STT 已就绪 · 当前浏览器不支持 TTS'
        : ttsReady
          ? 'TTS 已就绪 · 当前浏览器不支持 STT'
          : '文字聊天可用 · 当前浏览器不支持 STT/TTS';

  return (
    <div className={`app-shell mode-theme-${mode} ${settings.reduceMotion ? 'reduce-motion' : ''}`}>
      <Sidebar
        mode={mode}
        stats={stats}
        onModeChange={handleModeChange}
        onOpenInstall={() => setModal('install')}
        onOpenSettings={() => setModal('settings')}
      />

      <div className="main-column">
        <Header
          profileName={profile.name}
          isOnline={isOnline}
          isStandalone={isStandalone}
          onOpenInstall={() => setModal('install')}
          onOpenWidget={openWidget}
          onOpenSettings={() => setModal('settings')}
        />
        <div className="workspace">
          <main className="stage">
            <ModeHero
              mode={mode}
              profileName={profile.name}
              onStartVoice={startVoice}
              onAudioPlay={() => {
                stopProgrammaticAudio();
                stopSpeaking();
                setSpeakingMessageId(null);
              }}
              onAudioPlayingChange={() => undefined}
            />
            <ChatPanel
              mode={mode}
              messages={currentMessages}
              loading={currentLoading}
              autoSpeak={settings.autoSpeak}
              speakingMessageId={speakingMessageId}
              onSend={(text) => void sendMessage(text)}
              onSuggestion={(text) => void sendMessage(text)}
              onSpeak={speakMessage}
              onStopSpeak={() => {
                stopSpeaking();
                setSpeakingMessageId(null);
              }}
              onToggleAutoSpeak={toggleAutoSpeak}
              onClear={clearCurrentConversation}
              onStartVoice={startVoice}
              voiceStatus={voiceStatus}
            />
          </main>
          <RightRail
            mode={mode}
            stats={stats}
            dailyGoal={settings.dailyGoal}
            onPrompt={(text) => void sendMessage(text)}
            onOpenSettings={() => setModal('settings')}
          />
        </div>
      </div>

      <MobileNav mode={mode} onModeChange={handleModeChange} onOpenSettings={() => setModal('settings')} />

      <VoiceOverlay
        open={voiceOverlayOpen}
        mode={mode}
        listening={speech.listening}
        transcribing={speech.transcribing}
        engine={speech.engine}
        interim={speech.interim}
        onFinish={finishVoice}
        onCancel={cancelVoice}
      />

      <OnboardingModal open={showOnboarding} initialProfile={profile} onComplete={completeOnboarding} onSkip={skipOnboarding} />

      <InstallModal
        open={modal === 'install'}
        mode={mode}
        installPrompt={installPrompt}
        isStandalone={isStandalone}
        onClose={() => setModal(null)}
        onInstall={handleInstall}
        onOpenWidget={openWidget}
      />

      <SettingsModal
        open={modal === 'settings'}
        settings={settings}
        ai={aiSettings}
        voice={voiceSettings}
        profile={profile}
        stats={stats}
        onClose={() => setModal(null)}
        onChangeSettings={setSettings}
        onSaveAI={(next) => {
          setAiSettings(next);
          addToast(next.enabled ? `AI 大脑已开启，当前模型：${next.model}` : '已切回离线探索引擎。', 'success');
        }}
        onSaveVoice={(next) => {
          setVoiceSettings(next);
          const summary = getVoiceEngineSummary(next, aiRef.current);
          addToast(`语音引擎已更新：${summary.label}。`, 'success');
        }}
        onUpdateProfile={setProfile}
        onResetData={() => {
          resetAllData();
          window.location.reload();
        }}
        onExportData={() => {
          exportLocalData();
          addToast('本机数据已导出为 JSON 文件。', 'success');
        }}
      />

      {toast && (
        <div key={toast.id} className={`app-toast tone-${toast.tone}`} role="status" aria-live="polite">
          <span className="toast-icon">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              {toast.tone === 'success' ? (
                <path d="m5 12.5 4.5 4.5L19 6.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              ) : toast.tone === 'error' ? (
                <path d="M12 7v6M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              ) : (
                <path d="m12 3-1.5 4.5L6 9l4.5 1.5L12 15l1.5-4.5L18 9l-4.5-1.5Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
              )}
            </svg>
          </span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
