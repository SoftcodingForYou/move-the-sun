// Puts the picture together. The world lies in blue-grey mist and the sun paints it: the scene is drawn
// once in mist colours and once in full colour, and the second picture only shows where the sunlight falls.
//
// A shadow is the thing's own outline laid on the ground, so it always fits. Night flowers open inside
// shadows: the way is marked by lights, not only by being darker.

import { WORLD_H, WORLD_W, ZOOM } from '../system/stage';
import { GREY, LIT, alpha, dice, mix, type Ink } from './colors';
import { paintCopo, paintIgloo, paintTreat } from './copo';
import { blob, glow, haze, outlineOf, paintThing, type Picture } from './paint';
import { HORIZON, distance, drift, front, ground, lightColor, near, paintSun, sky } from './scenery';
import { DROP, SLIDE } from './shadow';
import { bareSpots } from './levels';
import type { World } from './world';

type Ctx = CanvasRenderingContext2D;

const SUN_REACH = 440; // px from the middle of the sky to where the sun can go

/** Where the sun is drawn. */
export const sunOnStage = (sun: number) => ({ x: WORLD_W / 2 + sun * SUN_REACH, y: 208 - 98 * Math.cos((sun * Math.PI) / 2) });
/** The sun position (-1..1) for a finger at stage x. */
export const sunAt = (x: number) => Math.max(-1, Math.min(1, (x * ZOOM - WORLD_W / 2) / SUN_REACH));

interface Flower {
  x: number;
  y: number;
  size: number;
  open: number; // 0..1
  shady: boolean;
}

/** What the picture remembers from one frame to the next. */
interface Looks {
  flowers: Flower[];
  bloom: number; // 0..1: Copo is home and the colours spread
  age: number; // seconds since the level began
  last: number;
}
const looks = new WeakMap<World, Looks>();

function looksOf(world: World, time: number): Looks {
  let l = looks.get(world);
  if (!l) {
    const d = dice(world.index + 41);
    const flowers: Flower[] = [];
    for (let y = HORIZON + 22; y < WORLD_H - 70; y += 19) {
      for (let x = 12; x < WORLD_W; x += 32) {
        const f = { x: x + d() * 26 - 13, y: y + d() * 14 - 7, size: (0.75 + d() * 0.5) * (0.7 + (y - HORIZON) / 560) * 1.2, open: 0, shady: false };
        if (!world.level.spots.some((s) => Math.hypot(s.x - f.x, (s.y - f.y) * 1.8) < 26)) flowers.push(f);
      }
    }
    looks.set(world, (l = { flowers, bloom: 0, age: 0, last: time }));
  }
  return l;
}

/** One path for all shadows: where two overlap it doesn't get darker. */
function shadowsOf({ level, sun }: World): Path2D {
  const all = new Path2D();
  for (const t of level.things) all.addPath(outlineOf(t), new DOMMatrix([1, 0, sun * SLIDE, -DROP, t.x, t.y]));
  for (const p of level.spots) {
    const shade = new Path2D();
    shade.ellipse(p.x, p.y, 54, 26, 0, 0, Math.PI * 2, true); // (the shadows are mirrored: anticlockwise)
    all.addPath(shade);
  }
  return all;
}

/** Is it dark here? Looks the point up on the thing itself: which part of it throws its shadow here? */
function shady(ctx: Ctx, { level, sun }: World, f: Flower): boolean {
  if (level.spots.some((s) => ((s.x - f.x) / 52) ** 2 + ((s.y - f.y) / 24) ** 2 < 1)) return true;
  return level.things.some((t) => {
    const up = (f.y - t.y) / DROP;
    const x = f.x - t.x + sun * SLIDE * up;
    if (up < 0 || up > t.h || Math.abs(x) > t.w * 0.62) return false;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // isPointInPath takes the point as canvas pixels
    const inside = ctx.isPointInPath(outlineOf(t), x, -up);
    ctx.restore();
    return inside;
  });
}

const margin = (sun: number) => 3 + 11 * Math.abs(sun);

function nightFlower(ctx: Ctx, f: Flower, time: number) {
  const r = 4.6 * f.size * f.open;
  const y = f.y - 5 * f.open;
  ctx.strokeStyle = '#4f86a8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(f.x, f.y);
  ctx.lineTo(f.x, y);
  ctx.stroke();
  const shine = 1 + Math.sin(time * 2 + f.x) * 0.12;
  for (const size of [2.6, 1.9, 1.3]) blob(ctx, `rgba(142, 226, 244, ${0.09 * f.open})`, f.x, y, r * size * shine);
  ctx.fillStyle = '#c9f4ff';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.moveTo(f.x, y);
    ctx.quadraticCurveTo(f.x + Math.cos(a - 0.6) * r * 0.8, y + Math.sin(a - 0.6) * r * 0.7, f.x + Math.cos(a) * r, y + Math.sin(a) * r * 0.85);
    ctx.quadraticCurveTo(f.x + Math.cos(a + 0.6) * r * 0.8, y + Math.sin(a + 0.6) * r * 0.7, f.x, y);
  }
  ctx.fill();
  blob(ctx, '#fff3b0', f.x, y, r * 0.26);
}

// ---------------------------------------------------------------- layers
// The parts of the landscape that hardly move are painted ahead, each on a canvas of its own. They are
// repainted in turn all the time, so if the browser wipes one (iOS does when memory runs short) it is
// back within a second or two.

interface Layer {
  ctx: Ctx | null;
  key: string; // what it was painted for
  frame: number;
}
const layer = (): Layer => ({ ctx: null, key: '', frame: 0 });
const layers = { grey: layer(), lit: layer(), near: layer(), front: layer(), sunlit: layer(), shade: layer() };
let frames = 0;

/** The layer's canvas, as large as the game's. */
function canvasOf(l: Layer, like: Ctx): Ctx {
  const { width, height } = like.canvas;
  l.ctx ??= document.createElement('canvas').getContext('2d')!;
  if (l.ctx.canvas.width !== width || l.ctx.canvas.height !== height) {
    Object.assign(l.ctx.canvas, { width, height });
    l.key = '';
  }
  l.ctx.setTransform(like.getTransform());
  return l.ctx;
}

/** Paints the layer again if it is for something else, or older than `every` frames. */
function refresh(l: Layer, like: Ctx, key: string, every: number, paint: (ctx: Ctx) => void) {
  const c = canvasOf(l, like);
  if (l.key === key && frames - l.frame < every) return;
  c.clearRect(0, 0, WORLD_W, WORLD_H);
  paint(c);
  l.key = key;
  l.frame = frames;
}

function stamp(ctx: Ctx, l: Layer) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(l.ctx!.canvas, 0, 0);
  ctx.restore();
}

function larger(ctx: Ctx, k: number, paint: () => void) {
  ctx.save();
  ctx.scale(k, k);
  paint();
  ctx.restore();
}

// ---------------------------------------------------------------- cards
// Things, the igloo, treats and Copo are painted on small canvases ("cards") that both pictures use, and
// again only when they look different. Like the layers, cards are painted anew now and then in any case.

interface Card {
  ctx: Ctx;
  look: string;
  frame: number;
}
const cards = new Map<string, Card>();
let repaints = 0; // things painted anew in this frame

/** Shows a card with its origin at `x`, `y`. `box`: how far it reaches to each side, up and down. */
function card(ctx: Ctx, name: string, look: string, every: number, x: number, y: number, [side, up, down]: [number, number, number], paint: (ctx: Ctx) => void, waits = false) {
  const k = ctx.canvas.width / WORLD_W;
  const full = `${look} ${k}`;
  let c = cards.get(name);
  // A thing whose light has changed a little can wait for its turn: never many in one frame.
  if (!c || !c.look.endsWith(` ${k}`) || (c.frame !== frames && (c.look !== full || frames - c.frame >= every) && !(waits && repaints >= 2))) {
    c ??= { ctx: document.createElement('canvas').getContext('2d')!, look: '', frame: 0 };
    cards.set(name, c);
    const [width, height] = [Math.ceil(2 * side * k), Math.ceil((up + down) * k)];
    if (c.ctx.canvas.width !== width || c.ctx.canvas.height !== height) Object.assign(c.ctx.canvas, { width, height });
    c.ctx.setTransform(1, 0, 0, 1, 0, 0);
    c.ctx.clearRect(0, 0, width, height);
    c.ctx.setTransform(k, 0, 0, k, side * k, up * k);
    paint(c.ctx);
    c.look = full;
    c.frame = frames;
    if (waits) repaints++;
  }
  ctx.drawImage(c.ctx.canvas, x - side, y - up, c.ctx.canvas.width / k, c.ctx.canvas.height / k);
}

/** A thing with its foot at 0,0. Its light follows the sun in small steps. */
function thingCard(ctx: Ctx, name: string, t: Picture & { x: number }, ink: Ink, sun: number) {
  const step = Math.round(sun * 12) / 12;
  const side = Math.max(-1, Math.min(1, (sunOnStage(step).x - t.x) / 220));
  const rim = ink(lightColor(step), '#8db4be');
  const lit = ink === LIT;
  card(ctx, `${name} ${lit}`, `${side} ${lit ? step : ''}`, 240, 0, 0, [t.w * 0.62 + 6, t.h + 6, 8], (c) => paintThing(c, t, ink, side, rim), true);
}

/** Cards of earlier levels are thrown away. */
function forget(world: World) {
  for (const [name, c] of cards) {
    if (!/^-?\d/.test(name) || name.startsWith(`${world.index} `)) continue;
    c.ctx.canvas.width = c.ctx.canvas.height = 0; // iOS frees the memory at once
    cards.delete(name);
  }
}

function scene(ctx: Ctx, world: World, time: number, ink: Ink, pop: number) {
  const { level, sun } = world;
  const at = sunOnStage(sun);
  const c = world.creature;
  sky(ctx, ink, sun, at.x);
  if (ink === LIT) paintSun(ctx, at.x, at.y, sun, time, c);
  stamp(ctx, ink === LIT ? layers.lit : layers.grey);

  stamp(ctx, layers.shade);

  // Things, home, treats and Copo, from back to front
  const items: { y: number; paint: () => void }[] = level.things.map((t, i) => ({
    y: t.y,
    paint: () => {
      ctx.save();
      ctx.translate(t.x, t.y);
      if (t.kind === 'arbol') ctx.transform(1, 0, Math.sin(time * 1.1 + t.x) * 0.012, 1, 0, 0);
      thingCard(ctx, `${world.index} thing ${i}`, t, ink, sun);
      ctx.restore();
    },
  }));
  bareSpots(level).forEach((p, i) => {
    items.push({
      y: p.y - 6,
      paint: () => {
        ctx.save();
        ctx.translate(p.x, p.y - 9);
        thingCard(ctx, `${world.index} mushroom ${i}`, { kind: 'seta', x: p.x, w: 114, h: 112 }, ink, sun);
        ctx.restore();
      },
    });
  });
  level.spots.forEach((p, i) => {
    if (i === world.home) items.push({ y: p.y - 40, paint: () => card(ctx, 'igloo', `${world.done}`, 3, p.x, p.y - 16, [176, 196, 180], (c) => larger(c, 1.15, () => paintIgloo(c, 0, 0, time, world.done))) });
    else if (p.treat && !world.taken.has(i)) items.push({ y: p.y, paint: () => card(ctx, 'treat', '', 3, p.x, p.y, [64, 104, 32], (c) => larger(c, 1.25, () => paintTreat(c, 0, 0, time))) });
  });
  const w = world.walk;
  const dir = w ? Math.sign(level.spots[w.to].x - level.spots[world.at].x) * (w.back ? -1 : 1) || 1 : Math.max(-1, Math.min(1, (at.x - c.x) / 200));
  items.push({
    y: c.y + 8,
    paint: () => card(ctx, 'copo', '', 1, c.x, c.y + 9, [62, 108, 14], (x) => larger(x, 1.22 * pop, () => paintCopo(x, 0, 0, { time, walking: !!w, hot: !!w?.back, happy: world.done, dir }))),
  });
  items.sort((a, b) => a.y - b.y).forEach((i) => i.paint());
}

const BEAMS = 4; // times smaller
let small: Ctx | null = null;

/** Soft beams from the sun over everything: painted small and enlarged, which also makes them softer. */
function beams(screen: Ctx, sun: number, time: number) {
  const s = sunOnStage(sun);
  if (!small) {
    small = document.createElement('canvas').getContext('2d')!;
    Object.assign(small.canvas, { width: WORLD_W / BEAMS, height: WORLD_H / BEAMS });
  }
  const ctx = small;
  ctx.clearRect(0, 0, WORLD_W, WORLD_H);
  ctx.save();
  ctx.scale(1 / BEAMS, 1 / BEAMS);
  ctx.translate(s.x, s.y);
  const g = ctx.createRadialGradient(0, 0, 70, 0, 0, 760);
  g.addColorStop(0, alpha(lightColor(sun), 0));
  g.addColorStop(0.12, alpha(lightColor(sun), 0.23));
  g.addColorStop(1, alpha(lightColor(sun), 0));
  ctx.fillStyle = g;
  // Each beam is two beams, one inside the other, so its edges are soft.
  for (let i = 0; i < 7; i++) {
    const a = Math.PI / 2 + sun * 0.55 + (i - 3) * 0.3 + Math.sin(time * 0.17 + i * 2) * 0.07;
    const w = (0.05 + (i % 3) * 0.03) * (1 + 0.25 * Math.sin(time * 0.3 + i * 3));
    for (const n of [1, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - w * n) * 760, Math.sin(a - w * n) * 760);
      ctx.lineTo(Math.cos(a + w * n) * 760, Math.sin(a + w * n) * 760);
      ctx.fill();
    }
  }
  ctx.restore();
  screen.save();
  screen.globalCompositeOperation = 'screen';
  screen.drawImage(ctx.canvas, 0, 0, WORLD_W, WORLD_H);
  screen.restore();
}

/** Where the sunlight falls: `at(0..1)` gives the colour for how sunny it is. */
function sunshine(ctx: Ctx, sun: number, bloom: number, at: (sunny: number) => string): CanvasGradient {
  const s = sunOnStage(sun);
  const g = ctx.createRadialGradient(s.x, s.y + 70, 0, s.x, s.y + 70, 540 + 1200 * bloom ** 2);
  for (const [stop, sunny] of [[0, 1], [0.35, 0.92], [0.7, 0.4], [1, 0]]) g.addColorStop(stop, at(sunny));
  return g;
}

/** The shadows with their flowers: painted once, with the colours of mist and sunlight already mixed. */
function paintShadows(ctx: Ctx, world: World, time: number, shadows: Path2D, look: Looks) {
  const { sun } = world;
  ctx.clearRect(0, 0, WORLD_W, WORLD_H);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(166, 222, 230, 0.4)';
  // A little wider than the outline when the sun is low, so that a bridge always looks safe to walk on.
  ctx.lineWidth = margin(sun) + 4;
  ctx.stroke(shadows);
  ctx.fillStyle = ctx.strokeStyle = sunshine(ctx, sun, look.bloom, (sunny) => mix('#0b1c2f', '#1b2a56', sunny));
  ctx.lineWidth = margin(sun);
  ctx.fill(shadows);
  ctx.stroke(shadows);
  for (const f of look.flowers) if (f.open > 0.05) nightFlower(ctx, f, time);
}

export function draw(ctx: Ctx, world: World, time: number) {
  const { sun } = world;
  const look = looksOf(world, time);
  const dt = Math.max(0, Math.min(0.05, time - look.last));
  look.last = time;
  look.age += dt;
  if (world.done) look.bloom = Math.min(1, look.bloom + dt / 1.6);

  frames++;
  repaints = 0;
  forget(world);
  const place = `${world.index}`;
  refresh(layers.grey, ctx, place, 97, (c) => landscape(c, world, GREY));
  refresh(layers.lit, ctx, place, 113, (c) => landscape(c, world, LIT));
  refresh(layers.near, ctx, 'near', 131, near);
  refresh(layers.front, ctx, 'front', look.bloom > 0 && look.bloom < 1 ? 1 : 4, (c) => {
    const edge = c.createRadialGradient(WORLD_W / 2, 360, 330, WORLD_W / 2, 380, 760);
    edge.addColorStop(0, 'rgba(3, 11, 19, 0)');
    edge.addColorStop(1, `rgba(3, 11, 19, ${0.78 - 0.4 * look.bloom})`);
    c.fillStyle = edge;
    c.fillRect(0, 0, WORLD_W, WORLD_H);
    front(c, time, look.bloom);
  });

  const shadows = shadowsOf(world);
  look.flowers.forEach((f, i) => {
    if (i % 4 === frames % 4) f.shady = shady(ctx, world, f);
    f.open = Math.max(0, Math.min(1, f.open + (f.shady ? dt * 3.5 : -dt * 6)));
  });

  paintShadows(canvasOf(layers.shade, ctx), world, time, shadows, look);

  const u = Math.min(1, look.age / 0.45);
  const pop = Math.max(0.01, u + Math.sin(u * Math.PI) * 0.25); // Copo pops up when a level begins

  scene(ctx, world, time, GREY, pop);

  // The picture in full colour, cut out where the sunlight falls
  const sunlit = canvasOf(layers.sunlit, ctx);
  sunlit.globalCompositeOperation = 'source-over';
  scene(sunlit, world, time, LIT, pop);
  sunlit.globalCompositeOperation = 'destination-in';
  sunlit.fillStyle = sunshine(sunlit, sun, look.bloom, (sunny) => `rgba(0, 0, 0, ${sunny})`);
  sunlit.fillRect(0, 0, WORLD_W, WORLD_H);
  stamp(ctx, layers.sunlit);

  drift(ctx, sun, time);
  beams(ctx, sun, time);
  motes(ctx, time);
  stamp(ctx, layers.near);
  stamp(ctx, layers.front);
  if (world.done) flakes(ctx, time, look.bloom);
}

function landscape(ctx: Ctx, world: World, ink: Ink) {
  distance(ctx, ink);
  ground(ctx, ink, world.level.spots);
}

/** Seeds floating in the light, and a few fireflies. */
function motes(ctx: Ctx, time: number) {
  const d = dice(77);
  for (let i = 0; i < 38; i++) {
    const [px, py, v, r] = [d() * WORLD_W, d() * 620, 3 + d() * 8, 1 + d() * 1.6];
    const x = (px + time * v) % WORLD_W;
    const y = 80 + ((((py - time * v * 0.5) % 620) + 620) % 620) + Math.sin(time * 0.8 + i) * 9;
    const shine = 0.45 + 0.4 * Math.sin(time * 1.1 + i * 2);
    if (i % 4 === 0) haze(ctx, '#ffe9a8', x, y, 18, 18, shine);
    blob(ctx, `rgba(255, 248, 214, ${shine})`, x, y, r);
  }
}

/** Snow made of light, when Copo is home. */
function flakes(ctx: Ctx, time: number, strength: number) {
  const d = dice(99);
  const colors = ['#ffffff', '#ffe27a', '#ffb3cf', '#a6ecff'];
  for (let i = 0; i < 46; i++) {
    const [x, y, v] = [d() * WORLD_W, d() * WORLD_H, 50 + d() * 60];
    const c = colors[i % 4];
    const [fx, fy] = [x + Math.sin(time * 2 + i) * 14, (y + time * v) % WORLD_H];
    if (i % 5 === 0) glow(ctx, c, fx, fy, 13, 0.5 * strength);
    blob(ctx, alpha(c, 0.9 * strength), fx, fy, 2 + d() * 2.6);
  }
}
