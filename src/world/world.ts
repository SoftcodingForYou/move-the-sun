// The game itself: the sun follows the player, the creature walks by itself. No React, no DOM.
//
// The creature waits in a shady spot. When a shadow reaches the next spot on its way it walks
// across; if the shadow moves away meanwhile it runs back. Nobody can lose.

import { LEVELS, type Level } from './levels';
import { bridge, type Point } from './shadow';

const SUN_SPEED = 2.4; // how fast the sun follows a finger (the whole sky is 2 wide)
const KEY_SPEED = 0.8; // ...and how fast the arrow keys move it
const WALK = 85; // px per second
const RUN = 220;

export type WorldEvent = 'cross' | 'arrive' | 'hot' | 'treat' | 'home';

export interface Controls {
  dir: -1 | 0 | 1; // arrow keys
  target: number | null; // where the finger is, -1..1
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Steps from every spot to `goal`, over all the bridges some position of the sun can make. */
export function stepsTo(level: Level, goal: number): number[] {
  const { spots, things } = level;
  const linked = (a: number, b: number) => {
    for (let s = -100; s <= 100; s++) if (bridge(things, s / 100, spots[a], spots[b])) return true;
    return false;
  };
  const steps = spots.map(() => Infinity);
  steps[goal] = 0;
  const queue = [goal];
  while (queue.length) {
    const at = queue.shift()!;
    spots.forEach((_, i) => {
      if (steps[i] === Infinity && linked(at, i)) {
        steps[i] = steps[at] + 1;
        queue.push(i);
      }
    });
  }
  return steps;
}

export class World {
  readonly level: Level;
  sun: number;
  at = 0; // the spot the creature is on, or left
  walk: { to: number; p: number; back: boolean } | null = null; // on its way (p 0..1)
  taken = new Set<number>(); // treats picked up
  done = false;
  private toHome: number[];
  private toTreat: Map<number, number[]>;

  constructor(readonly index: number) {
    this.level = LEVELS[index % LEVELS.length];
    this.sun = this.level.sun;
    this.toHome = stepsTo(this.level, this.home);
    this.toTreat = new Map(this.level.spots.flatMap((s, i) => (s.treat ? [[i, stepsTo(this.level, i)] as [number, number[]]] : [])));
  }

  get home() {
    return this.level.spots.length - 1;
  }

  /** Where the creature is now. */
  get creature(): Point {
    const a = this.level.spots[this.at];
    if (!this.walk) return a;
    const b = this.level.spots[this.walk.to];
    return { x: a.x + (b.x - a.x) * this.walk.p, y: a.y + (b.y - a.y) * this.walk.p };
  }

  /** Is the next spot worth going to: closer to home, or to a treat that's still there? */
  private wants(to: number): boolean {
    if (this.toHome[to] < this.toHome[this.at]) return true;
    for (const [treat, steps] of this.toTreat) if (!this.taken.has(treat) && steps[to] < steps[this.at]) return true;
    return false;
  }

  step(dt: number, c: Controls): WorldEvent[] {
    const events: WorldEvent[] = [];
    if (c.dir) this.sun += c.dir * KEY_SPEED * dt;
    else if (c.target !== null) this.sun += clamp(c.target - this.sun, -SUN_SPEED * dt, SUN_SPEED * dt);
    this.sun = clamp(this.sun, -1, 1);
    if (this.done) return events;

    const { spots, things } = this.level;
    if (!this.walk) {
      const to = spots.findIndex((s, i) => i !== this.at && this.wants(i) && bridge(things, this.sun, spots[this.at], s));
      if (to < 0) return events;
      this.walk = { to, p: 0, back: false };
      events.push('cross');
    }

    const w = this.walk;
    const shady = bridge(things, this.sun, spots[this.at], spots[w.to]) !== null;
    if (!shady && !w.back) events.push('hot');
    w.back = !shady;
    const length = Math.hypot(spots[w.to].x - spots[this.at].x, spots[w.to].y - spots[this.at].y);
    w.p += ((w.back ? -RUN : WALK) / length) * dt;
    if (w.p <= 0 && w.back) this.walk = null;
    else if (w.p >= 1) {
      this.at = w.to;
      this.walk = null;
      if (spots[this.at].treat && !this.taken.has(this.at)) {
        this.taken.add(this.at);
        events.push('treat');
      }
      if (this.at === this.home) {
        this.done = true;
        events.push('home');
      } else events.push('arrive');
    }
    return events;
  }
}
