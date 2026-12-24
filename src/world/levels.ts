// The first levels, made by hand to teach the game; `generate.ts` makes up the rest.
// `npm test` checks that each can be finished and that no bridge needs a steady hand.

import type { Point, Thing } from './shadow';

export interface Spot extends Point {
  treat?: boolean; // something nice to pick up on the way (never needed to finish)
}

export interface Level {
  sun: number; // where the sun starts
  things: Thing[];
  spots: Spot[]; // the first is the start, the last is home
}

/** Spots where nothing stands: a mushroom gives the shade there. Every shadow needs something that throws it. */
export const bareSpots = ({ spots, things }: Level): Spot[] =>
  spots.slice(0, -1).filter((s) => !things.some((t) => Math.abs(t.x - s.x) < 30 && Math.abs(t.y - s.y) < 14));

export const LEVELS: Level[] = [
  {
    // one shadow, one way
    sun: 0.5,
    things: [{ kind: 'arbol', x: 389, y: 350, w: 158, h: 211 }],
    spots: [
      { x: 389, y: 350 },
      { x: 632, y: 464 },
    ],
  },
  {
    // first one side, then the other
    sun: 0,
    things: [
      { kind: 'arbol', x: 343, y: 326, w: 146, h: 194 },
      { kind: 'casa', x: 581, y: 434, w: 151, h: 194 },
    ],
    spots: [
      { x: 343, y: 326 },
      { x: 581, y: 434 },
      { x: 343, y: 542 },
    ],
  },
  {
    // a treat on the way: there and back again
    sun: 0,
    things: [
      { kind: 'torre', x: 523, y: 314, w: 120, h: 216 },
      { kind: 'arbol', x: 768, y: 430, w: 146, h: 194 },
    ],
    spots: [
      { x: 523, y: 314 },
      { x: 278, y: 430, treat: true },
      { x: 768, y: 430 },
      { x: 538, y: 538 },
    ],
  },
];
