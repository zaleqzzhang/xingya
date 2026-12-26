import { useEffect } from 'react';
import { MODES } from '../data/modes';
import type { ModeId, VoiceEngine } from '../types';
import { Icon } from './Icon';

interface VoiceOverlayProps {
  open: boolean;
  mode: ModeId;
  listening: boolean;
  transcribing?: boolean;
  engine?: VoiceEngine | null;
  interim: string;
  onFinish: () => void;
  onCancel: () => void;
}

const switchHints: Record<ModeId, string> = {
  explore: '试试说：“切换到英语模式”',
  english: '试试说：Switch to explore mode',
  homework: '试试说：“切换到伙伴模式”',
  buddy: '试试说：“我想练英语”',
};

export function VoiceOverlay({
  open,
  mode,
  listening,
  transcribing = false,
  engine,
  interim,
  onFinish,
  onCancel,
}: VoiceOverlayProps) {
  const config = MODES[mode];
  const statusLabel = transcribing
    ? '小芽正在识别语音'
    : listening
      ? '小芽正在认真听'
      : '正在打开小话筒…';
  const placeholder = transcribing
    ? '正在把声音变成文字…'
    : engine === 'cloud'
      ? '慢慢说，说完后点一下“说完了”'
      : '慢慢说，我在听…';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="voice-overlay-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <section className={`voice-overlay mode-${mode}`} role="dialog" aria-modal="true" aria-label="语音聊天">
        <div className="voice-overlay-top">
          <span className="voice-mode-pill">
            <span className="voice-mode-dot" />
            {config.name} · {config.voice.label}
          </span>
          <span className="voice-engine-pill">
            {engine === 'cloud' ? '云端 STT' : engine === 'browser' ? '浏览器 STT' : 'STT 语音输入'}
          </span>
          <button type="button" className="voice-close-button" onClick={onCancel} aria-label="关闭语音聊天">
            <Icon name="x" size={20} />
          </button>
        </div>

        <div className="voice-orb-stage">
          <span className="voice-ring voice-ring-one" aria-hidden="true" />
          <span className="voice-ring voice-ring-two" aria-hidden="true" />
          <span className="voice-ring voice-ring-three" aria-hidden="true" />
          <div className="voice-mascot-wrap">
            <img src="./images/mascot.png" alt="小芽正在听你说话" draggable={false} />
            <span className="voice-mascot-badge">
              <span className="voice-mini-bars" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
            </span>
          </div>
        </div>

        <div className="voice-status-copy">
          <span className={`voice-listening-label ${transcribing ? 'is-transcribing' : ''}`}>
            <span className="voice-live-dot" />
            {statusLabel}
          </span>
          <div className={`voice-transcript ${interim ? 'has-text' : ''}`} aria-live="polite">
            {interim || placeholder}
          </div>
        </div>

        <div className={`voice-wave ${transcribing ? 'is-transcribing' : ''}`} aria-hidden="true">
          {Array.from({ length: 25 }).map((_, index) => (
            <i key={index} style={{ '--bar-index': index } as React.CSSProperties} />
          ))}
        </div>

        <div className="voice-overlay-actions">
          <button
            type="button"
            className="voice-finish-button"
            onClick={onFinish}
            disabled={transcribing || !listening}
          >
            <span>
              <Icon name={transcribing ? 'sparkles' : 'check'} size={20} strokeWidth={2.5} />
            </span>
            {transcribing ? '正在识别…' : '说完了'}
          </button>
          <p>
            <Icon name="sparkles" size={14} />
            {switchHints[mode]}，也能直接切模式
          </p>
        </div>
      </section>
    </div>
  );
}
