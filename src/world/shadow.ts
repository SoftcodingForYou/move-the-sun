// Where shadows fall. The sun stands behind the scene and moves from left (-1) to right (+1); every
// shadow falls towards the player and away from the sun, longer the further the sun is from the
// middle. The tip of a shadow moves along a straight line, like on a sundial. No React, no DOM.
//
// Ground points are plain stage coordinates (y grows towards the player). `up` is a height above the ground.

/** How far a point 1 px above the ground throws its shadow sideways when the sun is at ±1. */
export const SLIDE = 1.9;
/** ...and how far towards the player (always the same). */
export const DROP = 0.6;
/** The round shade at every spot. */
export const SHADE = { rx: 54, ry: 26 };
/** How wide the line around the shadows is drawn: half of it makes them larger. */
export const margin = (sun: number) => 3 + 11 * Math.abs(sun);
/** How close the middle of a shadow has to be to a spot to cover it. Generous, because small children play,
 *  and more so for wide things: where the picture shows a bridge, there has to be one. */
export const tolerance = (t: Thing) => Math.max(30, t.w * 0.55);

/** The letters of the title are things, too. */
export type LetterKind = 'M' | 'U' | 'E' | 'V' | 'L' | 'S' | 'O';
export type ThingKind = 'arbol' | 'casa' | 'torre' | LetterKind;

export interface Thing {
  kind: ThingKind;
  x: number; // middle of its foot
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Where the shadow of the thing's middle line falls, for a point `up` px above the ground. */
export const shadowPoint = (t: Point, sun: number, up: number): Point => ({ x: t.x - sun * SLIDE * up, y: t.y + DROP * up });

/** Does the thing's shadow cover this ground point? (Its foot always does: it's shady there.) */
export function covers(t: Thing, sun: number, p: Point): boolean {
  const up = (p.y - t.y) / DROP;
  if (up < -1 || up > t.h + 8) return false;
  return Math.abs(shadowPoint(t, sun, up).x - p.x) <= tolerance(t);
}

/** The thing whose shadow is a bridge between two points right now, if any. */
export const bridge = (things: Thing[], sun: number, a: Point, b: Point): Thing | null =>
  things.find((t) => covers(t, sun, a) && covers(t, sun, b)) ?? null;
