// The levels: things that throw shadows and shady spots to walk between. Three samples for now.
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

export const LEVELS: Level[] = [
  {
    // one shadow, one way
    sun: 0.5,
    things: [{ kind: 'arbol', x: 268, y: 312, w: 132, h: 176 }],
    spots: [
      { x: 268, y: 312 },
      { x: 471, y: 407 },
    ],
  },
  {
    // first one side, then the other
    sun: 0,
    things: [
      { kind: 'arbol', x: 230, y: 292, w: 122, h: 162 },
      { kind: 'casa', x: 428, y: 382, w: 126, h: 162 },
    ],
    spots: [
      { x: 230, y: 292 },
      { x: 428, y: 382 },
      { x: 230, y: 472 },
    ],
  },
  {
    // a treat on the way: there and back again
    sun: 0,
    things: [
      { kind: 'torre', x: 380, y: 282, w: 100, h: 180 },
      { kind: 'arbol', x: 584, y: 378, w: 122, h: 162 },
    ],
    spots: [
      { x: 380, y: 282 },
      { x: 176, y: 378, treat: true },
      { x: 584, y: 378 },
      { x: 392, y: 468 },
    ],
  },
];
