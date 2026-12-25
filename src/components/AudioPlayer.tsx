import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

interface AudioPlayerProps {
  src: string;
  title: string;
  subtitle: string;
  onPlay?: () => void;
  onPlayingChange?: (playing: boolean) => void;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function AudioPlayer({ src, title, subtitle, onPlay, onPlayingChange }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError('');
    onPlayingChange?.(false);
    audio.load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      onPlayingChange?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      return;
    }
    try {
      setError('');
      onPlay?.();
      await audio.play();
    } catch {
      setError('原声加载失败，点一下再试');
    }
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className={`audio-player ${playing ? 'is-playing' : ''}`}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onDurationChange={(event) => setDuration(event.currentTarget.duration)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => {
          setPlaying(true);
          onPlayingChange?.(true);
        }}
        onPause={() => {
          setPlaying(false);
          onPlayingChange?.(false);
        }}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
          onPlayingChange?.(false);
        }}
        onError={() => setError('原声加载失败，点一下再试')}
      />
      <button type="button" className="audio-play-button" onClick={toggle} aria-label={playing ? '暂停原声' : `播放${title}`}>
        <Icon name={playing ? 'pause' : 'play'} size={18} />
      </button>
      <div className="audio-meta">
        <div className="audio-heading">
          <span className="audio-title">{title}</span>
          <span className="audio-subtitle">{subtitle}</span>
        </div>
        <div className="audio-track-row">
          <div className="audio-wave" aria-hidden="true">
            {Array.from({ length: 19 }).map((_, index) => (
              <i key={index} style={{ '--wave-index': index } as React.CSSProperties} />
            ))}
          </div>
          <div className="audio-progress-wrap">
            <div className="audio-progress" style={{ width: `${progress}%` }} />
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              onChange={(event) => seek(Number(event.target.value))}
              aria-label="原声播放进度"
            />
          </div>
          <span className="audio-time">{formatTime(playing || currentTime > 0 ? currentTime : duration)}</span>
        </div>
      </div>
      {error && <span className="audio-error">{error}</span>}
    </div>
  );
}
