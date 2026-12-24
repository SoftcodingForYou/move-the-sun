// Sound effects made on the spot (Web Audio API), after Vozimón's `system/audio.ts` (which also
// has attack sounds and chiptune melodies, if this game ever wants music).
// Recorded or synthetic voices are not used: see "no voice-over" in CLAUDE.md.

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let soundOn = true;
let unlocked = false; // browsers only allow audio after a user gesture

/** The one audio context of the page (null until the first touch or key). */
export function audioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !unlocked) return null;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.2;
    out.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  return ctx;
}

/** Call from a user gesture so browsers allow sound. */
export function unlockAudio() {
  unlocked = true;
  audioContext();
}

export function setSoundEnabled(on: boolean) {
  soundOn = on;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'triangle', vol = 0.6, slideTo?: number) {
  if (!ctx || !out) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.008);
  g.gain.setValueAtTime(vol, start + Math.max(0.01, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(out);
  o.start(start);
  o.stop(start + dur + 0.03);
}

function noise(start: number, dur: number, vol: number, freq: number, freqTo?: number) {
  if (!ctx || !noiseBuf || !out) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(freq, start);
  if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, start + dur);
  f.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(out);
  src.start(start);
  src.stop(start + dur + 0.02);
}

export type Sfx = 'move' | 'ok' | 'back' | 'error' | 'good' | 'win' | 'oops' | 'whoosh';

/** How long each effect sounds, in seconds (a game that listens has to wait for it to end). */
export const SFX_SECONDS: Record<Sfx, number> = { move: 0.05, ok: 0.18, back: 0.12, error: 0.2, good: 0.35, win: 0.8, oops: 0.25, whoosh: 0.5 };

export function sfx(name: Sfx) {
  if (!soundOn) return;
  const c = audioContext();
  if (!c) return;
  const t = c.currentTime + 0.01;
  switch (name) {
    case 'move':
      tone(520, t, 0.05, 'triangle', 0.3);
      break;
    case 'ok':
      tone(660, t, 0.08);
      tone(990, t + 0.07, 0.11);
      break;
    case 'back':
      tone(440, t, 0.12, 'triangle', 0.5, 260);
      break;
    case 'error':
      tone(180, t, 0.2, 'square', 0.25);
      break;
    case 'good':
      [660, 880, 1100].forEach((f, i) => tone(f, t + i * 0.09, 0.15));
      break;
    case 'win':
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * 0.11, 0.2));
      break;
    case 'oops':
      tone(500, t, 0.25, 'triangle', 0.5, 180);
      break;
    case 'whoosh':
      noise(t, 0.5, 0.8, 400, 2200);
      break;
  }
}
