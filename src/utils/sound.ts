// Lightweight Web Audio API sound effects — zero external audio files needed.

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
  freqEnd?: number,
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sound = {
  start(enabled: boolean) {
    if (!enabled) return;
    playTone(392, 0.11, 'triangle', 0.06, 0);
    playTone(523.25, 0.16, 'triangle', 0.07, 0.065);
  },

  flip(enabled: boolean) {
    if (!enabled) return;
    // Crisp tactile click-whoosh
    playTone(280, 0.085, 'triangle', 0.06, 0, 480);
  },

  link(enabled: boolean, chainDepth: number) {
    if (!enabled) return;
    // Gentle ascending pentatonic chime as chain grows
    const scale = [440, 493.88, 554.37, 659.25, 739.99, 880];
    const freq = scale[Math.min(chainDepth, scale.length - 1)];
    playTone(freq, 0.18, 'sine', 0.075, 0);
    playTone(freq * 1.5, 0.16, 'triangle', 0.035, 0.04);
  },

  miss(enabled: boolean) {
    if (!enabled) return;
    playTone(170, 0.14, 'sawtooth', 0.045, 0, 120);
  },

  win(enabled: boolean) {
    if (!enabled) return;
    // Warm rising major-9th arpeggio
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((n, i) => {
      playTone(n, 0.36, 'triangle', 0.07, i * 0.065);
    });
  },
};
