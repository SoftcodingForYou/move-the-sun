// Where Copo can walk: any dark patch that hangs together, over as many shadows as it takes.
// The rules look at the same outlines as the picture, so a way that can be seen is there. No React, no DOM.

import type { Level } from './levels';
import { DROP, SHADE, SLIDE, bridge, covers, margin, type Point, type Thing, type ThingKind } from './shadow';
import { SHEET_H, SHEET_W, partsOf } from './shapes';

const NECK = 4; // px: two shadows hang together where they share at least this much
const ROW = 3; // px between the lines on the ground that are looked at
const ROWS = 50; // ...and up a thing

type Span = [number, number]; // from left to right
/** A dark patch: how far it reaches down the picture, and sideways at a height `y`. */
interface Patch {
  top: number;
  bottom: number;
  at: (y: number) => Span;
}

const outlines = new Map<ThingKind, Span[]>();

/** How far a thing reaches to both sides at each height, as a share of its width. */
function outline(kind: ThingKind): Span[] {
  let spans = outlines.get(kind);
  if (!spans) {
    const solid = partsOf(kind).filter((p) => !p.deco);
    spans = Array.from({ length: ROWS + 1 }, (_, i) => {
      const y = -SHEET_H * Math.min(0.995, Math.max(0.005, i / ROWS));
      const xs = solid.flatMap(({ pts }) =>
        pts.flatMap(([x1, y1], n) => {
          const [x2, y2] = pts[(n + 1) % pts.length];
          return y1 < y !== y2 < y ? [x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)] : [];
        }),
      );
      return xs.length ? [Math.min(...xs) / SHEET_W, Math.max(...xs) / SHEET_W] : [0, 0];
    });
    outlines.set(kind, spans);
  }
  return spans;
}

function shadowOf(t: Thing, sun: number): Patch {
  const spans = outline(t.kind);
  const edge = margin(sun) / 2;
  const side = edge * Math.hypot(1, (sun * SLIDE) / DROP); // the more a shadow leans, the further its edge reaches sideways
  return {
    top: t.y - edge,
    bottom: t.y + DROP * t.h + edge,
    at: (y) => {
      const up = (y - t.y) / DROP;
      const [l, r] = spans[Math.max(0, Math.min(ROWS, Math.round((up / t.h) * ROWS)))];
      const x = t.x - sun * SLIDE * up;
      return [x + l * t.w - side, x + r * t.w + side];
    },
  };
}

function shadeOf(p: Point, sun: number): Patch {
  const [rx, ry] = [SHADE.rx + margin(sun) / 2, SHADE.ry + margin(sun) / 2];
  return {
    top: p.y - ry,
    bottom: p.y + ry,
    at: (y) => {
      const half = rx * Math.sqrt(Math.max(0, 1 - ((y - p.y) / ry) ** 2));
      return [p.x - half, p.x + half];
    },
  };
}

/** Calls `found` with the middle of every place where two patches overlap, until it returns true. */
function meet(a: Patch, b: Patch, found: (p: Point) => boolean): boolean {
  const bottom = Math.min(a.bottom, b.bottom);
  for (let y = Math.max(a.top, b.top); y <= bottom; y += ROW) {
    const [l1, r1] = a.at(y);
    const [l2, r2] = b.at(y);
    const [l, r] = [Math.max(l1, l2), Math.min(r1, r2)];
    if (r - l >= NECK && found({ x: (l + r) / 2, y })) return true;
  }
  return false;
}
const touch = (a: Patch, b: Patch) => meet(a, b, () => true);

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The place where two patches meet that is the smallest detour from `a` to `b`. */
function joint(p: Patch, q: Patch, a: Point, b: Point): Point | null {
  let best: Point | null = null;
  let least = Infinity;
  meet(p, q, (m) => {
    const d = far(a, m) + far(m, b);
    if (d < least) [best, least] = [m, d];
    return false;
  });
  return best;
}

/** From `a` to `b` inside a patch: where it is narrow, through the narrow place. */
function through(p: Patch, a: Point, b: Point): Point[] {
  const steps = Math.floor(Math.abs(b.y - a.y) / 16);
  const points = [a];
  for (let i = 1; i < steps; i++) {
    const y = a.y + ((b.y - a.y) * i) / steps;
    if (y < p.top || y > p.bottom) continue;
    const [l, r] = p.at(y);
    const room = Math.min(12, (r - l) / 2);
    const x = a.x + ((b.x - a.x) * i) / steps;
    points.push({ x: Math.max(l + room, Math.min(r - room, x)), y });
  }
  return [...points.slice(1), b];
}

/** The ways from one spot to all the others right now: the points to walk along, or null. */
export function ways({ things, spots }: Level, sun: number, from: number): (Point[] | null)[] {
  const a = spots[from];
  const shadows = things.map((t) => shadowOf(t, sun));
  const start = shadeOf(a, sun);
  return spots.map((b, to) => {
    if (to === from) return null;
    if (bridge(things, sun, a, b)) return [a, b];
    // From shadow to shadow, those that take the fewest first
    const seen = new Set<number>();
    let edge: { i: number; path: Point[] }[] = [];
    things.forEach((t, i) => {
      const m = covers(t, sun, a) ? a : joint(start, shadows[i], a, b);
      if (m) edge.push({ i, path: m === a ? [a] : [a, m] });
      if (m) seen.add(i);
    });
    const end = shadeOf(b, sun);
    while (edge.length) {
      let best: Point[] | null = null;
      for (const { i, path } of edge) {
        const here = path[path.length - 1];
        const m = covers(things[i], sun, b) ? b : joint(shadows[i], end, here, b);
        const whole = m && ([...path, ...through(shadows[i], here, m), ...(m === b ? [] : [b])]);
        if (whole && (!best || lengthOf(whole) < lengthOf(best))) best = whole;
      }
      if (best) return best;
      const next: typeof edge = [];
      for (const { i, path } of edge) {
        shadows.forEach((s, j) => {
          const m = seen.has(j) ? null : joint(shadows[i], s, path[path.length - 1], b);
          if (!m) return;
          seen.add(j);
          next.push({ i: j, path: [...path, ...through(shadows[i], path[path.length - 1], m)] });
        });
      }
      edge = next;
    }
    return null;
  });
}

export const lengthOf = (path: Point[]) => path.reduce((sum, p, i) => sum + (i ? far(path[i - 1], p) : 0), 0);

/** The point at `u` (0..1) of a path. */
export function along(path: Point[], u: number): Point {
  let left = Math.max(0, Math.min(1, u)) * lengthOf(path);
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    const d = far(a, b);
    if (left <= d && d > 0) return { x: a.x + ((b.x - a.x) * left) / d, y: a.y + ((b.y - a.y) * left) / d };
    left -= d;
  }
  return path[path.length - 1];
}

/** Which dark patch every spot is part of: two spots are linked when they share one. */
function patches({ things, spots }: Level, sun: number): Set<number>[] {
  const group = things.map((_, i) => i);
  const top = (i: number): number => (group[i] === i ? i : top(group[i]));
  const shadows = things.map((t) => shadowOf(t, sun));
  for (let i = 0; i < things.length; i++) for (let j = 0; j < i; j++) if (top(i) !== top(j) && touch(shadows[i], shadows[j])) group[top(i)] = top(j);
  return spots.map((p) => {
    const shade = shadeOf(p, sun);
    return new Set(things.flatMap((t, i) => (covers(t, sun, p) || touch(shade, shadows[i]) ? [top(i)] : [])));
  });
}

/** Is there any way from the start right now? */
export function opensAt(level: Level, sun: number): boolean {
  const [first, ...rest] = patches(level, sun);
  return rest.some((s) => [...s].some((g) => first.has(g)));
}

/** On how much of the sun's way (0..1) there is a way between two spots, for all of them.
 *  `half`: how many positions of the sun to try on each side. */
export function openings(level: Level, half = 50): number[][] {
  const n = level.spots.length;
  const open = level.spots.map(() => Array<number>(n).fill(0));
  for (let s = -half; s <= half; s++) {
    const p = patches(level, s / half);
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < a; b++) {
        if (![...p[a]].some((g) => p[b].has(g))) continue;
        open[a][b] += 1 / (2 * half + 1);
        open[b][a] = open[a][b];
      }
    }
  }
  return open;
}
