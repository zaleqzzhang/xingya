import { MODES } from '../data/modes';
import type { ModeId } from '../types';
import { AudioPlayer } from './AudioPlayer';
import { Icon } from './Icon';

interface ModeHeroProps {
  mode: ModeId;
  profileName: string;
  onStartVoice: () => void;
  onAudioPlay: () => void;
  onAudioPlayingChange: (playing: boolean) => void;
}

const modeIcons: Record<ModeId, string> = {
  explore: 'telescope',
  english: 'chat',
  homework: 'pencil',
  buddy: 'smile',
};

export function ModeHero({ mode, profileName, onStartVoice, onAudioPlay, onAudioPlayingChange }: ModeHeroProps) {
  const config = MODES[mode];
  const name = profileName.trim();
  const headline =
    mode === 'explore' && name
      ? `${name}，把“为什么”变成“原来如此”！`
      : mode === 'english' && name
        ? `${name}，大胆开口，每一句都算数！`
        : mode === 'homework' && name
          ? `${name}，不直接给答案，陪你想明白。`
          : mode === 'buddy' && name
            ? `${name}，快乐的事、烦恼的事都能聊。`
            : config.title;

  return (
    <section className={`mode-hero mode-${mode}`} aria-labelledby="mode-hero-title">
      <div className="hero-copy">
        <div className="hero-kicker">
          <span className="hero-kicker-icon">
            <Icon name={modeIcons[mode]} size={15} />
          </span>
          {config.kicker}
        </div>
        <h2 id="mode-hero-title">{headline}</h2>
        <p className="hero-description">{config.description}</p>
        <div className="hero-badges" aria-label="模式内容">
          {config.badge.split(' · ').map((badge) => (
            <span key={badge}>{badge}</span>
          ))}
        </div>
        <div className="hero-actions">
          <button type="button" className="hero-talk-button" onClick={onStartVoice}>
            <span className="hero-talk-icon">
              <Icon name="mic" size={18} />
            </span>
            直接和我说
            <Icon name="arrowRight" size={17} />
          </button>
          <AudioPlayer
            src={config.welcomeAudio}
            title={config.audioTitle}
            subtitle={config.audioSubtitle}
            onPlay={onAudioPlay}
            onPlayingChange={onAudioPlayingChange}
          />
        </div>
      </div>

      <div className="hero-visual">
        <div className="hero-image-frame">
          <img src={config.image} alt={`${config.name}场景插画`} draggable={false} />
          <div className="hero-image-shade" aria-hidden="true" />
          <div className="hero-floating-tag hero-floating-tag-top">
            <span className="tag-icon">
              <Icon name="sparkles" size={14} />
            </span>
            {mode === 'explore' && '今日发现：钻石雨星球'}
            {mode === 'english' && 'Today’s phrase: I like…'}
            {mode === 'homework' && '思路比答案更重要'}
            {mode === 'buddy' && '快乐补给中 · 100%'}
          </div>
          <div className="hero-floating-tag hero-floating-tag-bottom">
            <span className="voice-mini-bars" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span>
              <small>小芽音色</small>
              <strong>{config.voice.label}</strong>
            </span>
          </div>
        </div>
        <img className="hero-mascot-peek" src="./images/mascot.png" alt="" aria-hidden="true" draggable={false} />
      </div>
    </section>
  );
}
