import { describe, expect, it } from 'vitest';
import { LEVELS, bareSpots, type Level } from '../world/levels';
import { bridge, covers, shadowPoint, type Thing } from '../world/shadow';
import { timeOfDay } from '../world/clock';
import { brightness } from '../world/colors';
import { SHEET_H, partsOf, turn } from '../world/shapes';
import { challenge, generate, problem, stepsTo } from '../world/generate';
import { along, openings, ways } from '../world/paths';
import { TITLE } from '../world/title';
import { World } from '../world/world';

const tree: Thing = { kind: 'arbol', x: 300, y: 300, w: 80, h: 120 };
const DT = 1 / 60;
/** A level where the shadows of two trees and a tower join in the morning. */
const JOINED: Level = {
  sun: -0.25,
  things: [
    { kind: 'arbol', x: 301, y: 327, w: 152, h: 202 },
    { kind: 'arbol', x: 436, y: 336, w: 148, h: 197 },
    { kind: 'torre', x: 645, y: 421, w: 115, h: 205 },
  ],
  spots: [
    { x: 263, y: 361 },
    { x: 171, y: 442 },
    { x: 436, y: 336 },
    { x: 645, y: 421 },
    { x: 899, y: 528, treat: true },
    { x: 390, y: 525 },
  ],
};
const still = { dir: 0, target: null } as const;

describe('shadows', () => {
  it('fall away from the sun, towards the player', () => {
    expect(shadowPoint(tree, -1, 100).x).toBeGreaterThan(300);
    expect(shadowPoint(tree, 1, 100).x).toBeLessThan(300);
    expect(shadowPoint(tree, 0, 100)).toEqual({ x: 300, y: 360 });
  });
  it('get longer the further the sun is from the middle', () => {
    const length = (sun: number) => Math.hypot(shadowPoint(tree, sun, 120).x - 300, shadowPoint(tree, sun, 120).y - 300);
    expect(length(0.5)).toBeGreaterThan(length(0));
    expect(length(1)).toBeGreaterThan(length(0.5));
  });
  it('end at the top of the thing', () => {
    expect(covers(tree, 0, { x: 300, y: 365 })).toBe(true);
    expect(covers(tree, 0, { x: 300, y: 400 })).toBe(false);
  });
});

describe('the title', () => {
  it('plays by itself: the letters give Copo a way home, but only when the sun moves', () => {
    const w = new World(-1, TITLE);
    for (let t = 0; t < 3; t += DT) w.step(DT, still);
    expect(w.walk).toBeNull();
    for (let t = 0; t < 8 && !w.done; t += DT) w.step(DT, { dir: 0, target: -0.6 });
    expect(w.done).toBe(true);
  });
});

describe('the clock', () => {
  it('goes from morning to evening with the sun', () => {
    expect([-1, -0.5, 0, 0.26, 1].map(timeOfDay)).toEqual(['06:00', '09:00', '12:00', '13:35', '18:00']);
  });
});

describe('the picture and the rules agree', () => {
  it('things are as high as the rules say, and their pieces run clockwise', () => {
    for (const kind of ['arbol', 'casa', 'torre', 'seta', 'M', 'U', 'E', 'V', 'L', 'S', 'O'] as const) {
      const solid = partsOf(kind).filter((p) => !p.deco);
      expect(Math.min(...solid.flatMap((p) => p.pts.map(([, y]) => y))), kind).toBeCloseTo(-SHEET_H, 0);
      for (const p of solid) expect(turn(p.pts), kind).toBeGreaterThan(0);
    }
  });
  it('a wide shadow that clearly reaches the igloo is a bridge', () => {
    const { things, spots } = LEVELS[0];
    for (const sun of [-0.46, -0.55, -0.7, -0.8]) expect(bridge(things, sun, spots[0], spots[1]), `${sun}`).not.toBeNull();
  });
  it('misty ground is clearly lighter than a shadow', () => {
    expect(brightness('#385f6e') - brightness('#0b1c2f')).toBeGreaterThan(0.2);
  });
});

describe('levels', () => {
  LEVELS.forEach((level, n) => {
    it(`${n + 1}: every spot can be reached, with room for unsteady hands`, () => {
      const { spots, things } = level;
      expect(stepsTo(level, spots.length - 1).every(Number.isFinite)).toBe(true);
      for (let a = 0; a < spots.length; a++) {
        for (let b = a + 1; b < spots.length; b++) {
          let open = 0;
          for (let s = -100; s <= 100; s++) if (bridge(things, s / 100, spots[a], spots[b])) open++;
          if (open) expect(open, `${a}-${b}`).toBeGreaterThanOrEqual(16); // 8 % of the sky
        }
      }
    });

    it(`${n + 1}: doesn't solve itself, but trying one sun position after another gets there`, () => {
      const w = new World(n);
      for (let t = 0; t < 5; t += DT) w.step(DT, still);
      expect(w.at).toBe(0);
      expect(w.walk).toBeNull();
      // -1, -0.8 ... 1 and again, waiting 6 seconds at each
      for (let t = 0; t < 400 && !w.done; t += DT) w.step(DT, { dir: 0, target: (Math.floor(t / 6) % 11) / 5 - 1 });
      expect(w.done).toBe(true);
    });
  });
});

describe('made-up levels', () => {
  const numbers = Array.from({ length: 40 }, (_, i) => i + LEVELS.length);
  it('are the same every time', () => {
    expect(generate(12)).toEqual(generate(12));
    expect(generate(12)).not.toEqual(generate(13));
  });
  it('are as hard as planned and pass all the checks', () => {
    for (const n of numbers) {
      const level = generate(n);
      expect(problem(level), `level ${n + 1}`).toBeNull();
      expect(stepsTo(level, level.spots.length - 1)[0], `level ${n + 1}`).toBeGreaterThanOrEqual(challenge(n).hops);
      expect(stepsTo(level, level.spots.length - 1, openings(level), 0.001)[0], `short cut in level ${n + 1}`).toBeGreaterThanOrEqual(challenge(n).hops);
      expect(level.spots.filter((s) => s.treat).length, `level ${n + 1}`).toBe(challenge(n).treats);
    }
  });
  it('have something standing at every shady spot, and no mushroom hides another spot', () => {
    for (const n of [0, 1, 2, ...numbers]) {
      const level = n < LEVELS.length ? LEVELS[n] : generate(n);
      const bare = bareSpots(level);
      for (const s of level.spots.slice(0, -1)) {
        const thing = level.things.some((t) => Math.hypot(t.x - s.x, t.y - s.y) < 34);
        expect(thing || bare.includes(s), `level ${n + 1}`).toBe(true);
        for (const m of bare) if (m !== s && m.y > s.y) expect(Math.abs(m.x - s.x) > 60 || m.y - s.y > 60, `level ${n + 1}`).toBe(true);
      }
    }
  });
  it('can be finished by trying one sun position after another', () => {
    for (const n of numbers) {
      const w = new World(n);
      for (let t = 0; t < 900 && !w.done; t += DT * 2) w.step(DT * 2, { dir: 0, target: (Math.floor(t / 6) % 17) / 8 - 1 });
      expect(w.done, `level ${n + 1}`).toBe(true);
    }
  });
});

describe('the creature', () => {
  it('runs back when the shadow moves away, and never gets lost', () => {
    const w = new World(0);
    let t = 0;
    while (!w.walk && t++ < 600) w.step(DT, { dir: 0, target: -0.6 });
    for (let i = 0; i < 40; i++) w.step(DT, { dir: 0, target: -0.6 });
    expect(w.walk!.p).toBeGreaterThan(0);
    const events = [];
    for (let i = 0; i < 180; i++) events.push(...w.step(DT, { dir: 0, target: 1 }));
    expect(events).toContain('hot');
    expect(w.walk).toBeNull();
    expect(w.at).toBe(0);
  });
  it('goes back over a bridge made for it, but not when the sun only passes by', () => {
    const w = new World(1);
    const go = (seconds: number, target: number) => {
      for (let t = 0; t < seconds; t += DT) w.step(DT, { dir: 0, target });
    };
    go(6, -0.7);
    expect(w.at).toBe(1); // over to the house...
    go(10, -0.7);
    expect(w.at).toBe(1); // ...where it stays while the sun rests
    go(3, 0);
    expect(w.at).toBe(1); // no shadow links the two here
    go(6, -0.7);
    expect(w.at).toBe(0); // back again
    go(3, 0);
    go(6, -0.7);
    expect(w.at).toBe(1);
    go(3, -1);
    for (let t = 0; t < 1; t += DT) {
      w.step(DT, { dir: 0, target: 0.7 });
      expect(w.walk?.to).not.toBe(0); // swept past: straight on to the igloo
    }
    go(6, 0.7);
    expect(w.done).toBe(true);
  });
  it('walks along joined shadows, without a jump', () => {
    expect(bridge(JOINED.things, -0.78, JOINED.spots[0], JOINED.spots[4])).toBeNull(); // no single shadow reaches that far
    const way = ways(JOINED, -0.78, 0)[4]!;
    expect(way.length).toBeGreaterThan(2);
    expect(along(way, 0)).toEqual(JOINED.spots[0]);
    expect(along(way, 1)).toMatchObject({ x: 899, y: 528 });
    expect(ways(JOINED, -0.78, 1).every((x) => x === null)).toBe(true); // the lower mushroom lies in the light

    const w = new World(20, JOINED);
    for (let t = 0; t < 20 && !w.taken.size; t += DT) {
      const { x, y } = w.creature;
      w.step(DT, { dir: 0, target: -0.78 + 0.04 * Math.sin(t * 3) }); // with an unsteady hand
      expect(Math.hypot(w.creature.x - x, w.creature.y - y)).toBeLessThan(10);
    }
    expect(w.taken.has(4)).toBe(true);
  });
  it('settles down when the sun rests, wherever that is', () => {
    for (const n of [2, 8, 16, 20, 21]) {
      const w = new World(n);
      for (const target of [-0.9, 0.7, -0.6, 0.4, -0.3, 0.9, -0.7, 0.55]) {
        for (let t = 0; t < 25; t += DT) w.step(DT, { dir: 0, target });
        expect(w.walk, `level ${n + 1}, sun ${target}`).toBeNull();
      }
    }
  });
  it('picks up a treat and comes back', () => {
    const w = new World(2);
    for (let t = 0; t < 20 && !w.taken.size; t += DT) w.step(DT, { dir: 0, target: 0.67 });
    expect(w.taken.size).toBe(1);
    for (let t = 0; t < 20 && w.at !== 0; t += DT) w.step(DT, { dir: 0, target: 0.67 });
    expect(w.at).toBe(0);
  });
});
