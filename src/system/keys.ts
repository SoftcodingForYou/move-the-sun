// Game buttons and their keyboard keys (the same ones as in Vozimón). No React, no DOM.

export type Btn = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'menu';
export type DirBtn = 'up' | 'down' | 'left' | 'right';

/** Every button answers to exactly one key. */
export const KEYS: Record<Btn, string> = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  a: ' ',
  b: 'x',
  menu: 'q',
};

/** Letters are compared lower-case, so Shift doesn't matter. */
export const normalizeKey = (key: string) => (key.length === 1 ? key.toLowerCase() : key);

export function buttonForKey(key: string): Btn | null {
  const k = normalizeKey(key);
  return (Object.keys(KEYS) as Btn[]).find((b) => KEYS[b] === k) ?? null;
}

const KEY_LABELS: Record<string, string> = { ' ': 'Espacio', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };

/** What to print on screen for a key ("Q", "Espacio", "↑"...). */
export const keyLabel = (key: string) => KEY_LABELS[key] ?? key.toLocaleUpperCase('es');
