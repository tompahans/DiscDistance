let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  } catch (error) {
    console.warn('Web Audio API is not supported or was blocked:', error);
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  type: OscillatorType,
  duration: number,
  startTime: number,
  volume: number = 0.15
) {
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  
  // Audio envelope to make a smooth sound transition and avoid clicking
  gainNode.gain.setValueAtTime(0, startTime);
  gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.02);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  
  osc.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  osc.start(startTime);
  osc.stop(startTime + duration);
}

export function playPinStartSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 440, 'sine', 0.08, now); // A4
  playTone(ctx, 880, 'sine', 0.15, now + 0.08); // A5
}

export function playPinEndSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 523.25, 'sine', 0.08, now); // C5
  playTone(ctx, 659.25, 'sine', 0.08, now + 0.08); // E5
  playTone(ctx, 783.99, 'sine', 0.18, now + 0.16); // G5
}

export function playSaveSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  
  // A pleasant major arpeggio
  const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5]; // C4, E4, G4, C5, E5, G5, C6
  notes.forEach((freq, idx) => {
    playTone(ctx, freq, 'sine', 0.12, now + idx * 0.06, 0.1);
  });
}

export function playDeleteSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 280, 'triangle', 0.1, now, 0.15);
  playTone(ctx, 180, 'triangle', 0.2, now + 0.08, 0.15);
}
