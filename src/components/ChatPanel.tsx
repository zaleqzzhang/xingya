import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { MODES } from '../data/modes';
import type { Message, ModeId, QuizExtra } from '../types';
import { Icon } from './Icon';

interface ChatPanelProps {
  mode: ModeId;
  messages: Message[];
  loading: boolean;
  autoSpeak: boolean;
  speakingMessageId: string | null;
  onSend: (text: string) => void;
  onSuggestion: (text: string) => void;
  onSpeak: (message: Message) => void;
  onStopSpeak: () => void;
  onToggleAutoSpeak: () => void;
  onClear: () => void;
  onStartVoice: () => void;
  voiceStatus?: string;
}

const notePrefixes = ['打个比方：', '冷知识：', '小任务：', '小提醒：', '举个例子：', '诗意：', '品一品：', '提示：'];

function QuizCard({ quiz }: { quiz: QuizExtra }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className={`quiz-card ${revealed ? 'is-revealed' : ''}`}>
      <div className="quiz-card-head">
        <span className="quiz-icon">
          <Icon name="bulb" size={17} />
        </span>
        <div>
          <strong>先猜一猜，再看答案</strong>
          <small>想不出来也没关系，脑筋急转弯就爱拐个弯</small>
        </div>
      </div>
      {revealed ? (
        <div className="quiz-answer">
          <span>答案</span>
          <strong>{quiz.answer}</strong>
        </div>
      ) : (
        <button type="button" className="quiz-reveal-button" onClick={() => setRevealed(true)}>
          看答案
          <Icon name="eye" size={16} />
        </button>
      )}
    </div>
  );
}

function MessageText({ text }: { text: string }) {
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  return (
    <div className="message-text">
      {lines.map((line, index) => {
        const notePrefix = notePrefixes.find((prefix) => line.startsWith(prefix));
        if (notePrefix) {
          return (
            <p key={index} className="message-note-line">
              <span>{notePrefix}</span>
              {line.slice(notePrefix.length)}
            </p>
          );
        }
        if (/^(A|B|Waiter|You|Waiter|Customer):/.test(line)) {
          return (
            <p key={index} className="message-dialogue-line">
              {line}
            </p>
          );
        }
        if (/^……/.test(line)) {
          return (
            <p key={index} className="message-pause-line">
              {line}
            </p>
          );
        }
        return <p key={index}>{line}</p>;
      })}
    </div>
  );
}

function AssistantAvatar() {
  return (
    <span className="message-avatar assistant-avatar" aria-hidden="true">
      <img src="./images/mascot.png" alt="" draggable={false} />
    </span>
  );
}

interface MessageBubbleProps {
  message: Message;
  speaking: boolean;
  onSpeak: (message: Message) => void;
  onStopSpeak: () => void;
}

function MessageBubble({ message, speaking, onSpeak, onStopSpeak }: MessageBubbleProps) {
  const config = MODES[message.mode];
  if (message.role === 'user') {
    return (
      <div className="message-row user-row">
        <div className="user-bubble-wrap">
          <div className="message-bubble user-bubble">
            <MessageText text={message.text} />
          </div>
          <span className="message-time user-time">{message.time}</span>
        </div>
      </div>
    );
  }

  const { extra } = message;
  const showSteps = Boolean(extra?.steps?.length) && extra?.source !== '星芽古诗卡';
  const showAnswer = Boolean(extra?.answer) && extra?.source !== '星芽古诗卡';
  return (
    <div className="message-row assistant-row">
      <AssistantAvatar />
      <div className="assistant-bubble-wrap">
        <div className="message-meta">
          <strong>小芽</strong>
          <span className="message-role">{config.roleName}</span>
          <span className="message-time">{message.time}</span>
          {message.source === 'ai' && (
            <span className="source-pill source-ai">
              <Icon name="brain" size={11} />
              AI 增强
            </span>
          )}
          {extra?.source === '星芽知识库' && (
            <span className="source-pill">
              <Icon name="sparkles" size={11} />
              星芽知识库
            </span>
          )}
          {extra?.source === '维基百科' && (
            <span className="source-pill">
              <Icon name="globe" size={11} />
              百科小侦探
            </span>
          )}
        </div>
        <div className="message-bubble assistant-bubble">
          <MessageText text={message.text} />

          {showSteps && (
            <div className="message-steps">
              <div className="message-extra-label">
                <Icon name={extra?.correction ? 'pencil' : 'list'} size={14} />
                {extra?.correction ? '为什么这样改' : '一步一步看'}
              </div>
              <ol>
                {extra?.steps?.map((step, index) => (
                  <li key={`${index}-${step.slice(0, 10)}`}>
                    <span>{index + 1}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {extra?.correction && (
            <div className="correction-card">
              <span className="correction-label">
                <Icon name="wand" size={14} />
                更自然的说法
              </span>
              <strong>{extra.correction}</strong>
            </div>
          )}

          {extra?.vocab && extra.vocab.length > 0 && (
            <div className="vocab-list">
              {extra.vocab.map((item) => (
                <div className="vocab-card" key={`${item.word}-${item.meaning}`}>
                  <div className="vocab-word-row">
                    <strong>{item.word}</strong>
                    {item.phonetic && <span>{item.phonetic}</span>}
                  </div>
                  <p>{item.meaning}</p>
                </div>
              ))}
            </div>
          )}

          {extra?.quiz && <QuizCard quiz={extra.quiz} />}

          {showAnswer && (
            <div className="answer-card">
              <span>
                <Icon name="check" size={14} />
                答案
              </span>
              <strong>{extra?.answer}</strong>
            </div>
          )}

          {extra?.encouragement && (
            <div className="encouragement-line">
              <Icon name="star" size={15} />
              {extra.encouragement}
            </div>
          )}

          {extra?.tip && (
            <div className="tip-card">
              <span className="tip-icon">
                <Icon name="bulb" size={15} />
              </span>
              <p>
                <strong>小芽提醒：</strong>
                {extra.tip}
              </p>
            </div>
          )}
        </div>
        <div className="message-footer">
          <button
            type="button"
            className={`message-speak-button ${speaking ? 'is-speaking' : ''}`}
            onClick={() => (speaking ? onStopSpeak() : onSpeak(message))}
          >
            <Icon name={speaking ? 'stop' : 'volume'} size={14} />
            {speaking ? '停止朗读' : '听小芽读'}
          </button>
          {speaking && (
            <span className="speaking-indicator" aria-label="正在朗读">
              <i />
              <i />
              <i />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function ChatPanel({
  mode,
  messages,
  loading,
  autoSpeak,
  speakingMessageId,
  onSend,
  onSuggestion,
  onSpeak,
  onStopSpeak,
  onToggleAutoSpeak,
  onClear,
  onStartVoice,
  voiceStatus = 'STT 语音输入 · TTS 模式音色已就绪',
}: ChatPanelProps) {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const config = MODES[mode];

  const quickPrompts = useMemo(() => {
    const lastAssistant = [...messages].reverse().find((message) => message.role === 'assistant');
    if (lastAssistant?.followUps?.length) return lastAssistant.followUps.slice(0, 4);
    return config.suggestions.map((suggestion) => suggestion.text).slice(0, 4);
  }, [messages, config.suggestions]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ top: list.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    setDraft('');
  }, [mode]);

  const resizeTextarea = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 112)}px`;
  };

  const submit = () => {
    const value = draft.trim();
    if (!value || loading) return;
    onSend(value);
    setDraft('');
    window.requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.focus();
      }
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <section className={`chat-panel mode-${mode}`} aria-label={`${config.name}聊天区`}>
      <div className="chat-header">
        <div className="chat-header-left">
          <div className="chat-avatar-stack">
            <AssistantAvatar />
            <span className="chat-online-dot" />
          </div>
          <div>
            <div className="chat-title-row">
              <h3>和小芽聊天</h3>
              <span className="chat-mode-tag">{config.name}</span>
              <span className="chat-voice-status" title="语音输入 STT 与语音朗读 TTS 已就绪">
                <i aria-hidden="true" />
                {voiceStatus}
              </span>
            </div>
            <p>{loading ? '小芽正在组织语言…' : `在线 · ${config.roleName}正在陪你`}</p>
          </div>
        </div>
        <div className="chat-header-actions">
          <button
            type="button"
            className={`chat-tool-button auto-speak-toggle ${autoSpeak ? 'is-on' : ''}`}
            onClick={onToggleAutoSpeak}
            title={autoSpeak ? '自动朗读已开启，点击关闭' : '自动朗读已关闭，点击开启'}
          >
            <Icon name={autoSpeak ? 'volume' : 'volumeOff'} size={15} />
            <span>{autoSpeak ? '自动朗读' : '手动朗读'}</span>
            <i aria-hidden="true" />
          </button>
          <button type="button" className="chat-tool-button icon-only" onClick={onClear} title="重新开始这段对话" aria-label="清空当前对话">
            <Icon name="refresh" size={16} />
          </button>
        </div>
      </div>

      <div className="message-list" ref={listRef} aria-live="polite">
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            speaking={speakingMessageId === message.id}
            onSpeak={onSpeak}
            onStopSpeak={onStopSpeak}
          />
        ))}
        {loading && (
          <div className="message-row assistant-row typing-row">
            <AssistantAvatar />
            <div className="assistant-bubble-wrap">
              <div className="message-bubble assistant-bubble typing-bubble">
                <span className="typing-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>小芽正在认真想，马上就好…</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="composer-zone">
        {quickPrompts.length > 0 && (
          <div className="quick-prompts" aria-label="可以这样问">
            <span className="quick-prompts-label">
              <Icon name="sparkles" size={13} />
              接着聊
            </span>
            <div className="quick-prompts-scroll">
              {quickPrompts.map((prompt) => (
                <button key={prompt} type="button" className="quick-prompt-chip" onClick={() => onSuggestion(prompt)} disabled={loading}>
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="composer">
          <div className="composer-input-wrap">
            <textarea
              ref={textareaRef}
              value={draft}
              rows={1}
              placeholder={config.placeholder}
              onChange={(event) => {
                setDraft(event.target.value);
                resizeTextarea();
              }}
              onKeyDown={onKeyDown}
              aria-label="输入想和小芽说的话"
            />
            <button type="button" className="composer-send-button" onClick={submit} disabled={!draft.trim() || loading} aria-label="发送消息">
              <Icon name="send" size={18} />
            </button>
          </div>
          <button type="button" className="composer-mic-button" onClick={onStartVoice} aria-label="按下开始语音聊天">
            <span className="composer-mic-rings" aria-hidden="true" />
            <Icon name="mic" size={24} strokeWidth={2.2} />
            <span className="composer-mic-label">点一下说话</span>
          </button>
        </div>
        <p className="composer-hint">
          <Icon name="shield" size={12} />
          支持 STT 语音输入与 TTS 模式音色朗读 · 不索要真实姓名、学校、住址或照片
        </p>
      </div>
    </section>
  );
}
