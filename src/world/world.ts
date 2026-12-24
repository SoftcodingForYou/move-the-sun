// The game itself: the sun follows the player, the creature walks by itself. No React, no DOM.
//
// The creature waits in a shady spot. When a shadow, or several joined ones, reach the next spot on its way
// it walks across; if the shadow moves away meanwhile it runs back. It also follows a bridge that leads elsewhere,
// even back, when the player has made it while the creature was waiting. Nobody can lose.

import { levelAt, stepsTo } from './generate';
import type { Level } from './levels';
import { along, lengthOf, ways } from './paths';
import type { Point } from './shadow';

const SUN_SPEED = 2.4; // how fast the sun follows a finger (the whole sky is 2 wide)
const KEY_SPEED = 0.8; // ...and how fast the arrow keys move it
const WALK = 110; // px per second
const RUN = 280;
const CATCH_UP = 420; // when the way itself moves with the sun
const HESITATE = 0.4; // seconds a bridge has to last before the creature takes a detour; four times as long after each

export type WorldEvent = 'cross' | 'arrive' | 'hot' | 'treat' | 'home';

export interface Controls {
  dir: -1 | 0 | 1; // arrow keys
  target: number | null; // where the finger is, -1..1
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class World {
  readonly level: Level;
  sun: number;
  at = 0; // the spot the creature is on, or left
  walk: { to: number; p: number; back: boolean; path: Point[] } | null = null; // on its way (p 0..1)
  creature: Point; // where it is now
  heading = 1; // -1: to the left
  private came: number | null = null; // where it just came from
  /** For how long there have been bridges from here to other spots; endless for those it found on arrival. */
  private open = new Map<number, number>();
  private detours = 0; // in this level
  taken = new Set<number>(); // treats picked up
  done = false;
  private toHome: number[];
  private toTreat: Map<number, number[]>;

  constructor(readonly index: number, level: Level = levelAt(index)) {
    this.level = level;
    this.sun = this.level.sun;
    this.creature = { ...level.spots[0] };
    this.toHome = stepsTo(this.level, this.home);
    this.toTreat = new Map(this.level.spots.flatMap((s, i) => (s.treat ? [[i, stepsTo(this.level, i)] as [number, number[]]] : [])));
  }

  get home() {
    return this.level.spots.length - 1;
  }

  /** Is the next spot worth going to: closer to home, or to a treat that's still there? */
  private wants(to: number): boolean {
    if (this.toHome[to] < this.toHome[this.at]) return true;
    for (const [treat, steps] of this.toTreat) if (!this.taken.has(treat) && steps[to] < steps[this.at]) return true;
    return false;
  }

  private seen = { sun: NaN, at: -1, ways: [] as (Point[] | null)[] };
  /** The ways from here; looked for again only when the sun has moved. */
  private waysNow() {
    const { sun, at } = this;
    if (this.seen.sun !== sun || this.seen.at !== at) this.seen = { sun, at, ways: ways(this.level, sun, at) };
    return this.seen.ways;
  }

  step(dt: number, c: Controls): WorldEvent[] {
    const events = this.play(dt, c);
    // The creature follows its place on the way, never in a jump.
    const goal = this.walk ? along(this.walk.path, this.walk.p) : this.level.spots[this.at];
    const [dx, dy] = [goal.x - this.creature.x, goal.y - this.creature.y];
    const u = Math.min(1, (CATCH_UP * dt) / (Math.hypot(dx, dy) || 1));
    this.creature = { x: this.creature.x + dx * u, y: this.creature.y + dy * u };
    if (Math.abs(dx) > 0.2) this.heading = Math.sign(dx);
    return events;
  }

  private play(dt: number, c: Controls): WorldEvent[] {
    const events: WorldEvent[] = [];
    if (c.dir) this.sun += c.dir * KEY_SPEED * dt;
    else if (c.target !== null) this.sun += clamp(c.target - this.sun, -SUN_SPEED * dt, SUN_SPEED * dt);
    this.sun = clamp(this.sun, -1, 1);
    if (this.done) return events;

    const { spots } = this.level;
    const now = this.waysNow();
    // It doesn't turn round at once on the same bridge, or it might go to and fro between a treat and home.
    if (this.came !== null && !now[this.came]) this.came = null;
    now.forEach((way, i) => {
      if (way) this.open.set(i, (this.open.get(i) ?? 0) + dt);
      else this.open.delete(i);
    });
    if (!this.walk) {
      const open = [...this.open.keys()].filter((i) => i !== this.came);
      // Longer and longer, or a sun that swings to and fro could keep it from ever getting home.
      const patience = HESITATE * 4 ** this.detours;
      const to = open.find((i) => this.wants(i)) ?? open.find((i) => this.open.get(i)! > patience && this.open.get(i)! < Infinity) ?? -1;
      if (to < 0) return events;
      this.walk = { to, p: 0, back: false, path: now[to]! };
      events.push('cross');
    }

    const w = this.walk;
    const way = now[w.to];
    const shady = way !== null;
    if (way) w.path = way; // it moves with the sun; without one the creature runs back the way it came
    if (!shady && !w.back) events.push('hot');
    w.back = !shady;
    w.p += ((w.back ? -RUN : WALK) / lengthOf(w.path)) * dt;
    if (w.p <= 0 && w.back) this.walk = null;
    else if (w.p >= 1) {
      if (!this.wants(w.to)) this.detours++;
      this.came = this.at;
      this.at = w.to;
      this.walk = null;
      // Bridges that are there already are no invitation: with the sun at rest it would never settle.
      this.open = new Map(this.waysNow().flatMap((way, i) => (way ? [[i, Infinity] as [number, number]] : [])));
      if (spots[this.at].treat && !this.taken.has(this.at)) {
        this.taken.add(this.at);
        this.came = null;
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
