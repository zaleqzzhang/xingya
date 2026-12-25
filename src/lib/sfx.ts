let audioContext: AudioContext | null = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioContext) audioContext = new AudioContextClass();
  if (audioContext.state === 'suspended') void audioContext.resume().catch(() => undefined);
  return audioContext;
}

function tone(context: AudioContext, frequency: number, start: number, duration: number, volume: number, type: OscillatorType = 'sine') {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, context.currentTime + start);
  gain.gain.setValueAtTime(0.0001, context.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(volume, context.currentTime + start + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(context.currentTime + start);
  oscillator.stop(context.currentTime + start + duration + 0.03);
}

export function playSendSound() {
  try {
    const context = getContext();
    if (!context) return;
    tone(context, 520, 0, 0.12, 0.035);
    tone(context, 700, 0.055, 0.14, 0.03);
  } catch {
    // Sound effects are optional.
  }
}

export function playRewardSound() {
  try {
    const context = getContext();
    if (!context) return;
    tone(context, 660, 0, 0.16, 0.032);
    tone(context, 880, 0.085, 0.2, 0.028);
    tone(context, 1100, 0.17, 0.24, 0.022);
  } catch {
    // Sound effects are optional.
  }
}

export function playSwitchSound() {
  try {
    const context = getContext();
    if (!context) return;
    tone(context, 440, 0, 0.1, 0.028);
    tone(context, 620, 0.06, 0.14, 0.026);
  } catch {
    // Sound effects are optional.
  }
}
