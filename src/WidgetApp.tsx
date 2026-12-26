import { useEffect, useRef, useState } from 'react';
import { Icon } from './components/Icon';
import { VoiceOverlay } from './components/VoiceOverlay';
import { DAILY_FACTS } from './data/knowledge';
import { MODES, MODE_ORDER, createWelcomeMessage } from './data/modes';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { answerCompanion, detectVoiceCommand, getDailyFactIndex } from './lib/engine';
import { playRewardSound, playSendSound, playSwitchSound } from './lib/sfx';
import { speakText, stopSpeaking } from './lib/speech';
import { getSTTPrompt, resolveCloudSTT } from './lib/voice';
import {
  loadAISettings,
  loadConversations,
  loadMode,
  loadProfile,
  loadSettings,
  loadStats,
  loadVoiceSettings,
  recordInteraction,
  recordModeVisit,
  saveConversations,
  saveMode,
  saveStats,
} from './lib/storage';
import type { Message, ModeId } from './types';

const modeIcons: Record<ModeId, string> = {
  explore: 'telescope',
  english: 'chat',
  homework: 'pencil',
  buddy: 'smile',
};

function initialMode(): ModeId {
  const queryMode = new URLSearchParams(window.location.search).get('mode') as ModeId | null;
  if (queryMode && MODE_ORDER.includes(queryMode)) {
    saveMode(queryMode);
    return queryMode;
  }
  return loadMode();
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function widgetTime() {
  return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}

export function WidgetApp() {
  const [mode, setMode] = useState<ModeId>(() => initialMode());
  const [conversations, setConversations] = useState(() => loadConversations());
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState('');

  const profile = useRef(loadProfile()).current;
  const settings = useRef(loadSettings()).current;
  const ai = useRef(loadAISettings()).current;
  const voiceSettings = useRef(loadVoiceSettings()).current;
  const statsRef = useRef(loadStats());
  const modeRef = useRef(mode);
  const conversationsRef = useRef(conversations);
  const loadingRef = useRef(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const toastTimer = useRef<number | null>(null);

  modeRef.current = mode;
  conversationsRef.current = conversations;
  loadingRef.current = loading;

  const speech = useSpeechRecognition({
    onFinal: handleVoiceFinal,
    onError: (message) => {
      setOverlayOpen(false);
      if (message) showToast(message);
    },
    cloudSTT: resolveCloudSTT(voiceSettings, ai),
    sttPrompt: getSTTPrompt(mode),
  });

  function showToast(message: string) {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(''), 3200);
  }

  function updateConversation(modeId: ModeId, updater: (messages: Message[]) => Message[]) {
    setConversations((previous) => {
      const next = { ...previous, [modeId]: updater(previous[modeId] || [createWelcomeMessage(modeId)]) };
      conversationsRef.current = next;
      saveConversations(next);
      return next;
    });
  }

  function switchMode(nextMode: ModeId, byVoice = false) {
    if (nextMode === modeRef.current) {
      if (byVoice) {
        showToast(`现在就是「${MODES[nextMode].name}」模式`);
        speakText(MODES[nextMode].welcome, nextMode, {
          voiceSettings,
          fallbackAI: ai,
        }).catch(() => undefined);
      }
      return;
    }
    speech.abort();
    setOverlayOpen(false);
    stopSpeaking();
    setMode(nextMode);
    saveMode(nextMode);
    statsRef.current = recordModeVisit(statsRef.current, nextMode);
    saveStats(statsRef.current);
    if (settings.soundEffects) playSwitchSound();
    showToast(`已切换到「${MODES[nextMode].name}」`);
    if (byVoice && settings.autoSpeak) {
      void speakText(MODES[nextMode].welcome, nextMode, {
        voiceSettings,
        fallbackAI: ai,
        onError: () => undefined,
      });
    }
  }

  function handleVoiceFinal(transcript: string) {
    const text = transcript.trim();
    setOverlayOpen(false);
    if (!text) return;
    const command = detectVoiceCommand(text, modeRef.current);
    if (command?.type === 'switch' && command.mode) {
      switchMode(command.mode, true);
      return;
    }
    if (command?.type === 'stop') {
      stopSpeaking();
      showToast('好，小芽安静啦');
      return;
    }
    if (command?.type === 'repeat') {
      const messages = conversationsRef.current[modeRef.current] || [];
      const last = [...messages].reverse().find((message) => message.role === 'assistant');
      if (last) {
        void speakText(last.text, last.mode, {
          voiceSettings,
          fallbackAI: ai,
          onError: () => showToast('朗读失败，请再试一次'),
        });
      }
      return;
    }
    void send(text, true);
  }

  function startVoice() {
    if (loadingRef.current) {
      showToast('等小芽回答完这一句再说话吧');
      return;
    }
    stopSpeaking();
    setOverlayOpen(true);
    const started = speech.start(MODES[modeRef.current].speechLang, {
      prompt: getSTTPrompt(modeRef.current),
    });
    if (!started) setOverlayOpen(false);
  }

  function finishVoice() {
    if (speech.transcribing) return;
    if (speech.engine === 'cloud') {
      if (speech.listening) speech.stop();
      return;
    }
    const pending = speech.interim.trim();
    speech.abort();
    if (pending) handleVoiceFinal(pending);
    else {
      setOverlayOpen(false);
      showToast('没有听清，再点一下话筒试试');
    }
  }

  async function send(text: string, fromVoice = false) {
    const value = text.trim();
    if (!value || loadingRef.current) return;
    const targetMode = modeRef.current;
    const existing = conversationsRef.current[targetMode] || [createWelcomeMessage(targetMode)];
    const userMessage: Message = { id: makeId('user'), role: 'user', text: value, time: widgetTime(), mode: targetMode };
    const history = [...existing, userMessage];
    updateConversation(targetMode, (messages) => [...messages, userMessage]);
    setDraft('');
    setLoading(true);
    stopSpeaking();
    if (settings.soundEffects) playSendSound();

    try {
      const reply = await answerCompanion({
        mode: targetMode,
        input: value,
        context: {
          profile,
          turnIndex: existing.filter((message) => message.role === 'user').length,
          lastAssistantText: [...existing].reverse().find((message) => message.role === 'assistant')?.text,
          history,
        },
        ai,
      });
      const assistantMessage: Message = {
        id: makeId('assistant'),
        role: 'assistant',
        text: reply.text,
        time: widgetTime(),
        mode: targetMode,
        extra: reply.extra,
        followUps: reply.followUps,
        source: reply.source || 'local',
      };
      updateConversation(targetMode, (messages) => [...messages, assistantMessage]);
      statsRef.current = recordInteraction(statsRef.current, targetMode, fromVoice, reply.source === 'ai' ? 3 : 2);
      saveStats(statsRef.current);
      if (settings.soundEffects) playRewardSound();
      if (settings.autoSpeak) {
        void speakText(assistantMessage.text, targetMode, {
          voiceSettings,
          fallbackAI: ai,
          onError: () => showToast('朗读失败，可点击消息重听'),
        }).catch(() => undefined);
      }
    } catch {
      const fallback: Message = {
        id: makeId('assistant'),
        role: 'assistant',
        text: '小芽刚刚走神了一下，再发一次试试吧。',
        time: widgetTime(),
        mode: targetMode,
        source: 'local',
        followUps: ['再试一次'],
      };
      updateConversation(targetMode, (messages) => [...messages, fallback]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [conversations, mode, loading]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      stopSpeaking();
    };
  }, []);

  const config = MODES[mode];
  const fact = DAILY_FACTS[getDailyFactIndex()];
  const messages = conversations[mode] || [createWelcomeMessage(mode)];
  const recentMessages = messages.slice(-6);
  const lastAssistant = [...messages].reverse().find((message) => message.role === 'assistant');
  const quickPrompts = (lastAssistant?.followUps?.length ? lastAssistant.followUps : config.suggestions.map((item) => item.text)).slice(0, 2);
  const displayName = profile.name.trim() || '小小探索家';

  const openFullApp = () => {
    saveMode(mode);
    window.location.href = './index.html';
  };

  return (
    <div className={`widget-page mode-${mode}`}>
      <header className="widget-header">
        <div className="widget-brand-lockup">
          <span className="widget-brand-icon">
            <img src="./images/mascot.png" alt="" aria-hidden="true" />
          </span>
          <div>
            <strong>星芽</strong>
            <small>桌面组件版</small>
          </div>
        </div>
        <button type="button" className="widget-open-full" onClick={openFullApp}>
          完整版
          <Icon name="arrowUpRight" size={15} />
        </button>
      </header>

      <nav className="widget-mode-tabs" aria-label="切换陪伴模式">
        {MODE_ORDER.map((modeId) => (
          <button
            key={modeId}
            type="button"
            className={`mode-${modeId} ${mode === modeId ? 'is-active' : ''}`}
            onClick={() => switchMode(modeId)}
            aria-pressed={mode === modeId}
          >
            <span>
              <Icon name={modeIcons[modeId]} size={17} />
            </span>
            {MODES[modeId].shortName}
          </button>
        ))}
      </nav>

      <section className={`widget-hero mode-${mode}`}>
        <div className="widget-hero-copy">
          <span className="widget-hero-kicker">
            <Icon name={modeIcons[mode]} size={13} />
            {config.roleName}
          </span>
          <h1>
            {displayName}，今天想聊
            <br />
            点什么？
          </h1>
          <p>{config.voice.label} · {config.voice.timbre}</p>
        </div>
        <img src="./images/mascot.png" alt="小芽" draggable={false} />
      </section>

      <button type="button" className="widget-fact-card" onClick={() => void send(fact.question)}>
        <span className="widget-fact-icon">
          <Icon name="bulb" size={16} />
        </span>
        <span className="widget-fact-copy">
          <small>今日冷知识 · {fact.tag}</small>
          <strong>{fact.title}</strong>
          <span>{fact.question}</span>
        </span>
        <Icon name="arrowUpRight" size={16} />
      </button>

      <section className="widget-chat" aria-label="和小芽的对话">
        <div className="widget-chat-scroll" ref={listRef} aria-live="polite">
          {recentMessages.map((message) => (
            <div key={message.id} className={`widget-message ${message.role === 'user' ? 'is-user' : 'is-assistant'}`}>
              {message.role === 'assistant' && (
                <span className="widget-message-avatar">
                  <img src="./images/mascot.png" alt="" />
                </span>
              )}
              <div className="widget-message-bubble">
                <p>{message.text.split('\n').slice(0, 4).join(' ')}</p>
                {message.role === 'assistant' && message.extra?.quiz && (
                  <details className="widget-quiz-details">
                    <summary>看答案</summary>
                    <span>{message.extra.quiz.answer}</span>
                  </details>
                )}
                {message.role === 'assistant' && message.extra?.answer && (
                  <span className="widget-answer-pill">答案：{message.extra.answer}</span>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="widget-message is-assistant">
              <span className="widget-message-avatar">
                <img src="./images/mascot.png" alt="" />
              </span>
              <div className="widget-message-bubble widget-typing">
                <i />
                <i />
                <i />
                小芽正在想…
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="widget-quick-prompts">
        {quickPrompts.map((prompt) => (
          <button key={prompt} type="button" onClick={() => void send(prompt)} disabled={loading}>
            {prompt}
          </button>
        ))}
      </div>

      <div className="widget-composer">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send(draft);
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={config.placeholder.split('，')[0]}
            aria-label="输入想和小芽说的话"
            disabled={loading}
          />
          <button type="submit" disabled={!draft.trim() || loading} aria-label="发送消息">
            <Icon name="send" size={17} />
          </button>
        </form>
        <button type="button" className="widget-mic-button" onClick={startVoice} aria-label="语音和小芽聊天">
          <span className="widget-mic-pulse" aria-hidden="true" />
          <Icon name="mic" size={26} strokeWidth={2.2} />
          <small>点一下说话</small>
        </button>
      </div>

      {toast && (
        <div className="widget-toast" role="status">
          {toast}
        </div>
      )}

      <VoiceOverlay
        open={overlayOpen}
        mode={mode}
        listening={speech.listening}
        transcribing={speech.transcribing}
        engine={speech.engine}
        interim={speech.interim}
        onFinish={finishVoice}
        onCancel={() => {
          speech.abort();
          setOverlayOpen(false);
        }}
      />
    </div>
  );
}
