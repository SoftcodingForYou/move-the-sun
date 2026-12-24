// Colours come in pairs: what the sun paints, and how the same thing looks in the mist. No DOM.
// Drawing code asks an `Ink` for a colour and so works for both pictures.

export type Ink = (lit: string, grey?: string) => string;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** Between two colours (`t` 0..1). */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return hex(x.map((v, i) => v + (y[i] - v) * t));
}

/** A colour with see-through. */
export const alpha = (color: string, a: number) => `rgba(${rgb(color).join(', ')}, ${a})`;

/** 0 (black) .. 1 (white), as the eye sees it. */
export const brightness = (color: string) => {
  const [r, g, b] = rgb(color);
  return (0.3 * r + 0.59 * g + 0.11 * b) / 255;
};

const RAMP = ['#081722', '#143140', '#2c5262', '#5c8693', '#b9d4d8'];
const known = new Map<string, string>();

/** The same colour in the mist: its brightness on a scale of blue-greys. */
export function mist(color: string): string {
  let m = known.get(color);
  if (!m) {
    const at = brightness(color) * (RAMP.length - 1);
    const i = Math.min(RAMP.length - 2, Math.floor(at));
    if (known.size > 500) known.clear();
    known.set(color, (m = mix(RAMP[i], RAMP[i + 1], at - i)));
  }
  return m;
}

// Sunlit things keep a little of the mist, so that the whole picture belongs together.
const dusk = new Map<string, string>();
export const LIT: Ink = (lit) => {
  if (!lit.startsWith('#')) return lit;
  let c = dusk.get(lit);
  if (!c) {
    if (dusk.size > 500) dusk.clear();
    dusk.set(lit, (c = mix(lit, mist(lit), 0.08)));
  }
  return c;
};
export const GREY: Ink = (lit, grey) => grey ?? mist(lit);

/** Morning (sun on the left), midday, evening. */
export const byTime = (sun: number, morning: string, noon: string, evening: string) =>
  mix(noon, sun < 0 ? morning : evening, Math.min(1, Math.abs(sun)) ** 1.5);

/** Always the same "random" numbers, so a landscape doesn't change from one frame to the next. */
export function dice(seed: number): () => number {
  let s = seed * 7919 + 13;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s % 100000) / 100000;
  };
}
