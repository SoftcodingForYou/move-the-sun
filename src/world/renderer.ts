// Puts the picture together. The world lies in blue-grey mist and the sun paints it: the scene is drawn
// once in mist colours and once in full colour, and the second picture only shows where the sunlight falls.
//
// A shadow is the thing's own outline laid on the ground, so it always fits. Night flowers open inside
// shadows: the way is marked by lights, not only by being darker.

import { STAGE_H, STAGE_W } from '../system/stage';
import { GREY, LIT, alpha, dice, type Ink } from './colors';
import { paintCopo, paintIgloo, paintTreat } from './copo';
import { blob, glow, outlineOf, paintThing } from './paint';
import { HORIZON, distance, front, ground, lightColor, paintSun, sky } from './scenery';
import { DROP, SLIDE } from './shadow';
import type { World } from './world';

type Ctx = CanvasRenderingContext2D;

const SUN_REACH = 320; // px from the middle of the sky to where the sun can go

/** Where the sun is drawn. */
export const sunOnStage = (sun: number) => ({ x: STAGE_W / 2 + sun * SUN_REACH, y: 150 - 82 * Math.cos((sun * Math.PI) / 2) });
/** The sun position (-1..1) for a finger at stage x. */
export const sunAt = (x: number) => Math.max(-1, Math.min(1, (x - STAGE_W / 2) / SUN_REACH));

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
  last: number;
}
const looks = new WeakMap<World, Looks>();

function looksOf(world: World, time: number): Looks {
  let l = looks.get(world);
  if (!l) {
    const d = dice(world.index + 41);
    const flowers: Flower[] = [];
    for (let y = HORIZON + 22; y < STAGE_H - 30; y += 15) {
      for (let x = 12; x < STAGE_W; x += 25) {
        const f = { x: x + d() * 20 - 10, y: y + d() * 11 - 5, size: (0.75 + d() * 0.5) * (0.7 + (y - HORIZON) / 500), open: 0, shady: false };
        if (!world.level.spots.some((s) => Math.hypot(s.x - f.x, (s.y - f.y) * 1.8) < 22)) flowers.push(f);
      }
    }
    looks.set(world, (l = { flowers, bloom: 0, last: time }));
  }
  return l;
}

/** One path for all shadows: where two overlap it doesn't get darker. */
function shadowsOf({ level, sun }: World): Path2D {
  const all = new Path2D();
  for (const t of level.things) all.addPath(outlineOf(t), new DOMMatrix([1, 0, sun * SLIDE, -DROP, t.x, t.y]));
  for (const p of level.spots) {
    const shade = new Path2D();
    shade.ellipse(p.x, p.y, 44, 21, 0, 0, Math.PI * 2, true); // (the shadows are mirrored: anticlockwise)
    all.addPath(shade);
  }
  return all;
}

/** Is it dark here? Looks the point up on the thing itself: which part of it throws its shadow here? */
function shady(ctx: Ctx, { level, sun }: World, f: Flower): boolean {
  if (level.spots.some((s) => ((s.x - f.x) / 42) ** 2 + ((s.y - f.y) / 19) ** 2 < 1)) return true;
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
const layers = { grey: layer(), lit: layer(), front: layer(), sunlit: layer() };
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
  c.clearRect(0, 0, STAGE_W, STAGE_H);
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

function scene(ctx: Ctx, world: World, time: number, ink: Ink, shadows: Path2D, look: Looks) {
  const { level, sun } = world;
  const at = sunOnStage(sun);
  const c = world.creature;
  sky(ctx, ink, sun, time);
  if (ink === LIT) paintSun(ctx, at.x, at.y, sun, time, c);
  stamp(ctx, ink === LIT ? layers.lit : layers.grey);

  // A little wider than the outline when the sun is low, so that a bridge always looks safe to walk on.
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink('rgba(196, 236, 224, 0.3)', 'rgba(150, 214, 230, 0.42)');
  ctx.lineWidth = margin(sun) + 4;
  ctx.stroke(shadows);
  ctx.fillStyle = ctx.strokeStyle = ink('#1b2a58', '#0b1c2f');
  ctx.lineWidth = margin(sun);
  ctx.fill(shadows);
  ctx.stroke(shadows);
  for (const f of look.flowers) if (f.open > 0.05) nightFlower(ctx, f, time);

  // Things, home, treats and Copo, from back to front
  const rim = ink(lightColor(sun), '#8db4be');
  const items: { y: number; paint: () => void }[] = level.things.map((t) => ({
    y: t.y,
    paint: () => {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.transform(1, 0, t.kind === 'arbol' ? Math.sin(time * 1.1 + t.x) * 0.012 : 0, 1, 0, 0);
      paintThing(ctx, t, ink, Math.max(-1, Math.min(1, (at.x - t.x) / 160)), rim);
      ctx.restore();
    },
  }));
  level.spots.forEach((p, i) => {
    if (i === world.home) items.push({ y: p.y - 40, paint: () => paintIgloo(ctx, p.x, p.y - 13, time, world.done) });
    else if (p.treat && !world.taken.has(i)) items.push({ y: p.y, paint: () => paintTreat(ctx, p.x, p.y, time) });
  });
  const w = world.walk;
  const dir = w ? Math.sign(level.spots[w.to].x - level.spots[world.at].x) * (w.back ? -1 : 1) || 1 : Math.max(-1, Math.min(1, (at.x - c.x) / 200));
  items.push({
    y: c.y + 8,
    paint: () => paintCopo(ctx, c.x, c.y + 8, { time, walking: !!w, hot: !!w?.back, happy: world.done, dir }),
  });
  items.sort((a, b) => a.y - b.y).forEach((i) => i.paint());
}

/** Soft beams from the sun over everything. */
function beams(ctx: Ctx, sun: number, time: number) {
  const s = sunOnStage(sun);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(s.x, s.y);
  const g = ctx.createRadialGradient(0, 0, 60, 0, 0, 460);
  g.addColorStop(0, alpha(lightColor(sun), 0.26));
  g.addColorStop(1, alpha(lightColor(sun), 0));
  ctx.fillStyle = g;
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + sun * 0.5 + (i - 2.5) * 0.36 + Math.sin(time * 0.25 + i * 2) * 0.05;
    const w = 0.05 + (i % 3) * 0.022;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - w) * 62, Math.sin(a - w) * 62);
    ctx.lineTo(Math.cos(a - w) * 480, Math.sin(a - w) * 480);
    ctx.lineTo(Math.cos(a + w) * 480, Math.sin(a + w) * 480);
    ctx.lineTo(Math.cos(a + w) * 62, Math.sin(a + w) * 62);
    ctx.fill();
  }
  ctx.restore();
}

export function draw(ctx: Ctx, world: World, time: number) {
  const { sun } = world;
  const look = looksOf(world, time);
  const dt = Math.max(0, Math.min(0.05, time - look.last));
  look.last = time;
  if (world.done) look.bloom = Math.min(1, look.bloom + dt / 1.6);

  frames++;
  const place = `${world.index}`;
  refresh(layers.grey, ctx, place, 97, (c) => landscape(c, world, GREY));
  refresh(layers.lit, ctx, place, 113, (c) => landscape(c, world, LIT));
  refresh(layers.front, ctx, '', look.bloom > 0 && look.bloom < 1 ? 1 : 4, (c) => {
    front(c, time, look.bloom);
    const edge = c.createRadialGradient(STAGE_W / 2, 250, 300, STAGE_W / 2, 270, 520);
    edge.addColorStop(0, 'rgba(4, 14, 24, 0)');
    edge.addColorStop(1, `rgba(4, 14, 24, ${0.6 - 0.3 * look.bloom})`);
    c.fillStyle = edge;
    c.fillRect(0, 0, STAGE_W, STAGE_H);
  });

  const shadows = shadowsOf(world);
  look.flowers.forEach((f, i) => {
    if (i % 4 === frames % 4) f.shady = shady(ctx, world, f);
    f.open = Math.max(0, Math.min(1, f.open + (f.shady ? dt * 3.5 : -dt * 6)));
  });

  scene(ctx, world, time, GREY, shadows, look);

  // The picture in full colour, cut out where the sunlight falls
  const sunlit = canvasOf(layers.sunlit, ctx);
  sunlit.globalCompositeOperation = 'source-over';
  scene(sunlit, world, time, LIT, shadows, look);
  const s = sunOnStage(sun);
  const reach = 400 + 900 * look.bloom ** 2;
  const pool = sunlit.createRadialGradient(s.x, s.y + 60, 0, s.x, s.y + 60, reach);
  pool.addColorStop(0, 'rgba(0, 0, 0, 1)');
  pool.addColorStop(0.45, 'rgba(0, 0, 0, 0.95)');
  pool.addColorStop(0.75, 'rgba(0, 0, 0, 0.45)');
  pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sunlit.globalCompositeOperation = 'destination-in';
  sunlit.fillStyle = pool;
  sunlit.fillRect(0, 0, STAGE_W, STAGE_H);
  stamp(ctx, layers.sunlit);

  beams(ctx, sun, time);
  motes(ctx, time);
  stamp(ctx, layers.front);
  if (world.done) flakes(ctx, time, look.bloom);
}

function landscape(ctx: Ctx, world: World, ink: Ink) {
  distance(ctx, ink, 0);
  ground(ctx, ink, world.level.spots);
}

/** Seeds and dust floating in the light. */
function motes(ctx: Ctx, time: number) {
  const d = dice(77);
  for (let i = 0; i < 26; i++) {
    const [px, py, v] = [d() * STAGE_W, d() * 430, 3 + d() * 7];
    const x = (px + time * v) % STAGE_W;
    const y = 60 + ((py - time * v * 0.5 + 4300) % 430) + Math.sin(time + i) * 6;
    blob(ctx, `rgba(255, 252, 226, ${0.3 + 0.3 * Math.sin(time * 1.3 + i * 2)})`, x, y, 0.9 + d() * 1.3);
  }
}

/** Snow made of light, when Copo is home. */
function flakes(ctx: Ctx, time: number, strength: number) {
  const d = dice(99);
  const colors = ['#ffffff', '#ffe27a', '#ffb3cf', '#a6ecff'];
  for (let i = 0; i < 46; i++) {
    const [x, y, v] = [d() * STAGE_W, d() * STAGE_H, 50 + d() * 60];
    const c = colors[i % 4];
    const [fx, fy] = [x + Math.sin(time * 2 + i) * 14, (y + time * v) % STAGE_H];
    if (i % 5 === 0) glow(ctx, c, fx, fy, 13, 0.5 * strength);
    blob(ctx, alpha(c, 0.9 * strength), fx, fy, 2 + d() * 2.6);
  }
}
