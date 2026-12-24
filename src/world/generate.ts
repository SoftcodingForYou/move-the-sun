// Makes up levels. No React, no DOM.
//
// A level comes from its number alone: level 17 is the same for everyone, every time. The generator lays a
// way from the start to home, one shadow after the other, and hangs treats on side paths. Then the level has
// to pass the same checks as a handmade one (`problems`); if it doesn't, the dice roll again.

import { dice } from './colors';
import { LEVELS, type Level, type Spot } from './levels';
import { openings, opensAt } from './paths';
import { DROP, SLIDE, shadowPoint, type Point, type LetterKind, type Thing, type ThingKind } from './shadow';

/** Where things and spots may be: on the ground, and not behind the dark plants in the corners. */
const inside = ({ x, y }: Point) => x > 120 && x < 936 && y > 312 && y < 640 && (y < 560 || (x > 250 && x < 806));

/** Things may stand a little further out than spots. */
const stands = (t: Point) => inside(t) || (t.x > 90 && t.x < 966 && t.y > 285 && t.y < 560);

type LevelKind = Exclude<ThingKind, LetterKind>;
const WIDTH: Record<LevelKind, number> = { arbol: 0.75, casa: 0.78, torre: 0.56 };
export const HOME = { w: 122, h: 80 };
const COPO = 70; // its height

export interface Challenge {
  hops: number; // how often the way home stops at a spot
  treats: number;
  turn: number; // how often the sun has to change sides
}

// Bridges and treats: first a slow climb, then a rhythm of harder and easier levels without end.
const CLIMB = [[2, 1], [2, 1], [3, 1], [3, 1], [2, 2], [3, 2], [4, 1]];
const RHYTHM = [[4, 1], [3, 2], [5, 1], [2, 2], [4, 2]];

export const challenge = (index: number): Challenge => {
  const step = Math.max(0, index - LEVELS.length);
  const [hops, treats] = CLIMB[step] ?? RHYTHM[(step - CLIMB.length) % RHYTHM.length];
  return { hops, treats, turn: Math.min(0.9, 0.6 + step * 0.03) };
};

/** A way counts for the plan of a level when it is open on at least this much of the sun's way (0..1). */
export const STEADY = 0.09;

const known = new WeakMap<Level, number[][]>();
function linksOf(level: Level) {
  if (!known.has(level)) known.set(level, openings(level));
  return known.get(level)!;
}

/** Steps from every spot to `goal`, over all the ways that don't need a steady hand. */
export function stepsTo(level: Level, goal: number, open = linksOf(level), least = STEADY): number[] {
  const { spots } = level;
  const steps = spots.map(() => Infinity);
  steps[goal] = 0;
  const queue = [goal];
  while (queue.length) {
    const at = queue.shift()!;
    spots.forEach((_, i) => {
      if (steps[i] === Infinity && open[at][i] >= least) {
        steps[i] = steps[at] + 1;
        queue.push(i);
      }
    });
  }
  return steps;
}

/** Would something standing at `p` (this high) be hidden by a thing in front of it? */
const hidden = (p: Point, high: number, front: Point & { w: number; h: number }) =>
  front.y > p.y + 4 && front.y - front.h < p.y - high * 0.25 && Math.abs(front.x - p.x) < front.w / 2 + 14;

const crowded = (a: Thing, b: Thing) => Math.abs(a.x - b.x) < (a.w + b.w) * 0.42 && Math.abs(a.y - b.y) < 90;

/** Is anything in the way of anything else? `home`: the igloo, once it has a place. */
function clash(things: Thing[], spots: Spot[], home?: Spot): string | null {
  for (let i = 0; i < spots.length; i++) {
    for (let j = 0; j < i; j++) if (Math.hypot(spots[i].x - spots[j].x, (spots[i].y - spots[j].y) * 1.5) < 125) return 'spots too close';
    if (things.some((t) => hidden(spots[i], COPO, t))) return 'a spot is hidden';
    if (home && spots[i] !== home && hidden(spots[i], COPO, { ...home, ...HOME })) return 'a spot is behind the igloo';
  }
  if (home && things.some((t) => hidden(home, HOME.h, t) || Math.hypot(t.x - home.x, (t.y - home.y) * 1.5) < 60 + t.w / 2)) return 'something stands in the igloo';
  for (let i = 0; i < things.length; i++) for (let j = 0; j < i; j++) if (crowded(things[i], things[j])) return 'things too close';
  return null;
}

/** What is wrong with a level, or null. */
export function problem(level: Level): string | null {
  const { spots, things } = level;
  const wrong = clash(things, spots, spots[spots.length - 1]);
  if (wrong) return wrong;
  if (opensAt(level, level.sun)) return 'solves itself';
  if (!stepsTo(level, spots.length - 1).every(Number.isFinite)) return 'a spot out of reach';
  return null;
}

/** One throw of the dice. */
function attempt(roll: () => number, { hops, treats, turn }: Challenge): Level | null {
  const between = (a: number, b: number) => a + roll() * (b - a);
  const things: Thing[] = [];
  const spots: Spot[] = [];
  let side = roll() < 0.5 ? -1 : 1;

  const put = (at: Point, h: number): Thing => {
    const r = roll();
    const kind: LevelKind = r < 0.5 ? 'arbol' : r < 0.78 ? 'casa' : 'torre';
    const t = { kind, x: Math.round(at.x), y: Math.round(at.y), w: Math.round(h * WIDTH[kind]), h: Math.round(h) };
    things.push(t);
    return t;
  };
  const at = (p: Point) => things.find((t) => Math.hypot(t.x - p.x, t.y - p.y) < 3);

  /** A spot one shadow away from `from`, with whatever is needed to throw it. */
  const hop = (from: Point, sideways: number): Point => {
    const sun = -sideways * between(0.35, 0.85); // shadows fall away from the sun
    const h = between(140, 212);
    const up = h * between(0.68, 0.94);
    const way = roll();
    if (way < 0.5) {
      // Down: from the foot of a thing to the end of its shadow
      const t = at(from);
      return shadowPoint(t ?? put(from, h), sun, t ? t.h * between(0.68, 0.94) : up);
    }
    if (way < 0.85) {
      // Up: along the shadow of a thing standing further back
      const foot = { x: from.x - sun * SLIDE * up, y: from.y - DROP * up };
      put(foot, h);
      return foot;
    }
    // Across: one long shadow from far away covers both
    const near = h * between(0.25, 0.35);
    const foot = { x: from.x + sun * SLIDE * near, y: from.y - DROP * near };
    return shadowPoint(put(foot, h), sun, h * 0.95);
  };
  const add = (p: Point, treat?: boolean) => {
    if (!inside(p)) return false;
    spots.push({ x: Math.round(p.x), y: Math.round(p.y), ...(treat && { treat }) });
    return true;
  };

  /** Tries a few times to add another spot that has room. */
  const grow = (from: () => Point, sideways: () => number, treat: boolean, home?: Spot) => {
    const count = things.length;
    for (let i = 0; i < 12; i++) {
      if (add(hop(from(), sideways()), treat) && things.every(stands) && !clash(things, home ? [...spots, home] : spots, home)) return true;
      things.length = count;
      spots.length = known;
    }
    return false;
  };
  let known = 1;

  if (!add({ x: between(180, 876), y: between(320, 560) })) return null;
  for (let i = 0; i < hops; i++) {
    if (roll() < turn) side = -side;
    if (!grow(() => spots[i], () => side, false)) return null;
    known++;
  }
  const home = spots.pop()!;
  known--;
  for (let i = 0; i < treats; i++) {
    if (!grow(() => spots[Math.floor(roll() * hops)], () => (roll() < 0.5 ? -1 : 1), true, home)) return null;
    known++;
  }
  spots.push(home);

  const level: Level = { sun: Math.round(between(-0.6, 0.6) * 20) / 20, things, spots };
  // First a rough look for short cuts: it sorts out most of the bad ones quickly.
  if (opensAt(level, level.sun) || stepsTo(level, spots.length - 1, openings(level, 8), 0.05)[0] < hops) return null;
  if (problem(level)) return null;
  // As many bridges as asked for: no short cut home, and it needs more than one position of the sun.
  // Short cuts that need a steady hand count here: at the edge of the sky anyone can hold the sun still.
  if (stepsTo(level, spots.length - 1, linksOf(level), 0.001)[0] < hops) return null;
  return level;
}

export function generate(index: number): Level {
  const wanted = challenge(index);
  const roll = dice(index * 31 + 7);
  for (let hops = wanted.hops; hops >= 2; hops--) {
    for (let treats = wanted.treats; treats >= 1; treats--) {
      for (let i = 0; i < 20000; i++) {
        const level = attempt(roll, { ...wanted, hops, treats });
        if (level) return level;
      }
    }
  }
  return LEVELS[index % LEVELS.length]; // never seen, but a child should always get a level
}

/** The handmade levels teach the game; after them they are made up as you go, without end. */
export const levelAt = (index: number): Level => LEVELS[index] ?? generate(index);
