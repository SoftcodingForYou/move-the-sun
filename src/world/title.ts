// The title as a level: its letters stand in the clearing and throw shadows by the same rules as trees.
// No React, no DOM.

import type { Level } from './levels';
import type { LetterKind, Thing } from './shadow';

const row = (word: string, y: number, h: number, step: number): Thing[] => {
  const wide = [...word].reduce((sum, c) => sum + (c === ' ' ? 0.55 : 1), 0) - 1;
  let x = 492 - (wide * step) / 2;
  const letters: Thing[] = [];
  for (const c of word) {
    if (c !== ' ') letters.push({ kind: c as LetterKind, x: Math.round(x), y, w: Math.round(h * 0.68), h });
    x += c === ' ' ? step * 0.55 : step;
  }
  return letters;
};

const things = [...row('MUEVE', 338, 160, 128), ...row('EL SOL', 526, 166, 126)];
const last = things[things.length - 1];

export const TITLE: Level = {
  sun: 0.7,
  things,
  spots: [
    { x: last.x, y: last.y },
    { x: last.x + 128, y: 598 },
  ],
};
