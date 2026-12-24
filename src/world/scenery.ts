// The landscape around the level: sky and sun, misty layers, the ground, and dark plants in front.
// Every function draws with an `Ink`, once for the mist and once for the sunlight.

import { STAGE_H, STAGE_W } from '../system/stage';
import { GREY, alpha, byTime, dice, type Ink } from './colors';
import { blob, dandelion, fern, glow, leafFan, shape } from './paint';
import type { Point } from './shadow';
import type { Pt } from './shapes';

type Ctx = CanvasRenderingContext2D;

export const HORIZON = 205;

/** The colour of the sunlight now. */
export const lightColor = (sun: number) => byTime(sun, '#ffc4c0', '#fff4c8', '#ffb861');

function hills(ctx: Ctx, color: string, base: number, height: number, seed: number, bottom = HORIZON + 14) {
  const d = dice(seed);
  const pts: Pt[] = [];
  for (let x = -60; x <= STAGE_W + 60; x += 74) pts.push([x, base - height * (0.25 + 0.75 * d())]);
  ctx.fillStyle = color;
  ctx.fill(shape([[-140, bottom], ...pts, [STAGE_W + 140, bottom]]));
}

function mistBand(ctx: Ctx, color: string, y: number, h: number, strength: number) {
  const g = ctx.createLinearGradient(0, y - h, 0, y + h);
  g.addColorStop(0, alpha(color, 0));
  g.addColorStop(0.5, alpha(color, strength));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, y - h, STAGE_W, 2 * h);
}

export function sky(ctx: Ctx, ink: Ink, sun: number, time: number) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, ink(byTime(sun, '#7086c4', '#479fd2', '#54549c'), '#102733'));
  g.addColorStop(0.55, ink(byTime(sun, '#f0b3c6', '#a5dcf0', '#ee9a86'), '#2d5362'));
  g.addColorStop(1, ink(byTime(sun, '#ffe0c4', '#eef8e6', '#ffd37e'), '#6b949f'));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STAGE_W, HORIZON + 20);
  glow(ctx, '#e2f1ee', STAGE_W / 2, HORIZON, 330, ink === GREY ? 0.2 : 0.3);
  // Long thin clouds
  const d = dice(5);
  for (let i = 0; i < 9; i++) {
    const w = 60 + d() * 90;
    const x = ((d() * 900 + time * (2 + d() * 3)) % (STAGE_W + 300)) - 150;
    blob(ctx, alpha(ink('#ffffff', '#86aab4'), 0.13 + d() * 0.14), x, 28 + d() * 115, w, 4 + d() * 6);
  }
}

/** The sun, with a friendly face that looks at `to`. */
export function paintSun(ctx: Ctx, x: number, y: number, sun: number, time: number, to: Point) {
  const warm = lightColor(sun);
  glow(ctx, warm, x, y, 190, 0.85);
  ctx.save();
  ctx.translate(x, y);
  for (const [n, r, color, speed] of [[12, 58, '#ffc64a', 0.12], [12, 51, '#ffe08a', -0.09]] as const) {
    ctx.save();
    ctx.rotate(time * speed);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const l = r + Math.sin(time * 2 + i * 2) * 2.5;
      ctx.moveTo(Math.cos(a - 0.2) * 37, Math.sin(a - 0.2) * 37);
      ctx.quadraticCurveTo(Math.cos(a - 0.06) * 46, Math.sin(a - 0.06) * 46, Math.cos(a + 0.05) * l, Math.sin(a + 0.05) * l);
      ctx.quadraticCurveTo(Math.cos(a + 0.12) * 46, Math.sin(a + 0.12) * 46, Math.cos(a + 0.2) * 37, Math.sin(a + 0.2) * 37);
    }
    ctx.fill();
    ctx.restore();
  }
  const g = ctx.createRadialGradient(-10, -14, 4, 0, 0, 40);
  g.addColorStop(0, '#fff6c4');
  g.addColorStop(0.6, '#ffd65c');
  g.addColorStop(1, '#ffab3d');
  blob(ctx, g, 0, 0, 39);
  const a = Math.atan2(to.y - y, to.x - x);
  const [lx, ly] = [Math.cos(a) * 3.5, Math.sin(a) * 3];
  const blink = time % 4.7 < 0.14 ? 0.12 : 1;
  for (const s of [-1, 1]) {
    blob(ctx, 'rgba(255, 126, 88, 0.45)', s * 22 + lx * 0.5, 9 + ly * 0.5, 7, 4.5);
    blob(ctx, '#5b3322', s * 13 + lx, -3 + ly, 4.2, 5.6 * blink);
    if (blink === 1) blob(ctx, '#fffdf0', s * 13 + lx - 1.3, -5.2 + ly, 1.6);
  }
  ctx.strokeStyle = '#5b3322';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(lx * 0.7, 6 + ly * 0.6, 8, 0.35, Math.PI - 0.35);
  ctx.stroke();
  ctx.restore();
}

/** Everything between the sky and the ground. */
export function distance(ctx: Ctx, ink: Ink, time: number) {
  const fog = ink('#fdf6da', '#6f98a3');
  hills(ctx, ink('#9cc4c4', '#4d7683'), HORIZON, 78, 3);
  mistBand(ctx, fog, HORIZON - 14, 34, 0.55);
  hills(ctx, ink('#86bd8c', '#3a6170'), HORIZON, 48, 11);
  // Round trees far away
  const d = dice(21);
  for (let i = 0; i < 15; i++) {
    const x = d() * STAGE_W;
    const r = 9 + d() * 10;
    ctx.fillStyle = ink('#5f9f76', '#2a4e5d');
    ctx.fillRect(x - 1.5, HORIZON - 16, 3, 20);
    blob(ctx, ink('#5f9f76', '#2a4e5d'), x, HORIZON - 14 - r * 0.6, r, r * 1.15);
    blob(ctx, ink('#79b683', '#375e6d'), x - r * 0.25, HORIZON - 17 - r * 0.8, r * 0.55, r * 0.6);
  }
  mistBand(ctx, fog, HORIZON - 2, 26, 0.6);
  // A hedge of big leaves and curled ferns where the meadow begins
  const e = dice(8);
  for (let i = 0; i < 17; i++) {
    const x = i * 49 + e() * 26 - 12;
    const s = Math.sin(time * 0.8 + i) * 2;
    if (i % 3 === 1) fern(ctx, x, HORIZON + 16, 46 + e() * 28, e() < 0.5 ? 1 : -1, ink('#3f8062', '#17394a'), ink('#a9d98c', '#58838f'), s);
    else leafFan(ctx, x, HORIZON + 18, 30 + e() * 20, 7, ink(i % 2 ? '#4c9166' : '#3f8062', i % 2 ? '#1f4454' : '#17394a'), ink('#9fd48a', '#4d7885'), s);
    if (i % 2) dandelion(ctx, x + 20, HORIZON + 16, 28 + e() * 26, 5 + e() * 3, ink('#6faa78', '#3a6170'), ink('#fff6cf', '#dceeee'), s);
  }
}

export function ground(ctx: Ctx, ink: Ink, spots: Point[]) {
  const top = HORIZON + 8;
  const g = ctx.createLinearGradient(0, top, 0, STAGE_H);
  g.addColorStop(0, ink('#bcd87c', '#648c98'));
  g.addColorStop(0.35, ink('#8dc063', '#4d7683'));
  g.addColorStop(1, ink('#4f914f', '#385f6e'));
  ctx.fillStyle = g;
  ctx.fill(shape([[-90, STAGE_H + 60], [-60, top + 6], [140, top - 3], [390, top + 5], [620, top - 4], [STAGE_W + 60, top + 5], [STAGE_W + 90, STAGE_H + 60]]));
  // Low swells in the meadow
  const d = dice(33);
  for (let i = 0; i < 9; i++) {
    const y = top + 24 + i * 38;
    blob(ctx, alpha(ink('#e6f0a0', '#8db1ba'), 0.15), d() * STAGE_W, y, 130 + d() * 150, 7 + i * 1.4);
  }
  // Tufts of grass and small flowers, not where Copo stops
  const petals = ['#ffffff', '#ffd34d', '#f59ac0', '#b79af0'];
  ctx.lineCap = 'round';
  for (let i = 0; i < 95; i++) {
    const [x, v, kind] = [d() * STAGE_W, d(), d()];
    const y = top + 14 + v * (STAGE_H - top - 20);
    const k = 0.6 + v * 0.8;
    if (spots.some((s) => Math.hypot(s.x - x, (s.y - y) * 1.6) < 46)) continue;
    if (kind < 0.62) {
      ctx.strokeStyle = ink('#5b9f57', '#2d5362');
      ctx.lineWidth = 1.6 * k;
      ctx.beginPath();
      for (const b of [-1, 0, 1]) {
        ctx.moveTo(x + b * 2 * k, y);
        ctx.quadraticCurveTo(x + b * 3 * k, y - 6 * k, x + b * 6 * k, y - (10 - Math.abs(b) * 3) * k);
      }
      ctx.stroke();
    } else {
      const c = ink(petals[i % 4], '#a5c5cb');
      ctx.strokeStyle = ink('#5b9f57', '#2d5362');
      ctx.lineWidth = 1.4 * k;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 7 * k);
      ctx.stroke();
      for (let p = 0; p < 5; p++) blob(ctx, c, x + Math.cos(p * 1.257) * 2.7 * k, y - 8 * k + Math.sin(p * 1.257) * 2.2 * k, 1.9 * k);
      blob(ctx, ink('#f5a623', '#9dbcc3'), x, y - 8 * k, 1.5 * k);
    }
  }
}

/** Dark plants close to the player. They frame the lower corners and never reach the paths. */
export function front(ctx: Ctx, time: number, colored: number) {
  const dark = '#071620';
  const light = GREY('', '#3d6f7f');
  const s = (i: number) => Math.sin(time * 0.9 + i * 1.7) * 3;
  const mid = '#0e2835';
  const floor = ctx.createLinearGradient(0, STAGE_H - 70, 0, STAGE_H);
  floor.addColorStop(0, 'rgba(6, 20, 30, 0)');
  floor.addColorStop(1, 'rgba(6, 20, 30, 0.75)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, STAGE_H - 70, STAGE_W, 70);

  for (const [x, size, n] of [[176, 62, 7], [300, 44, 7], [470, 46, 7], [606, 66, 7]]) leafFan(ctx, x, STAGE_H + 14, size, n, mid, '#35606f', s(x));
  const puff = '#eef8f2';
  for (const [x, h, r] of [[118, 118, 10], [150, 84, 7], [232, 60, 6], [262, 44, 5], [528, 58, 6], [566, 78, 7], [640, 122, 10], [668, 90, 8]]) {
    dandelion(ctx, x, STAGE_H + 6, h, r, '#3d6f7f', puff, s(x) * 1.5);
  }
  fern(ctx, 88, STAGE_H + 8, 168, 1, dark, light, s(1));
  fern(ctx, 214, STAGE_H + 8, 66, -1, dark, light, s(2));
  fern(ctx, 698, STAGE_H + 8, 176, -1, dark, light, s(3));
  fern(ctx, 586, STAGE_H + 8, 86, 1, dark, light, s(4));
  leafFan(ctx, 24, STAGE_H + 20, 138, 9, dark, light, s(5));
  leafFan(ctx, 122, STAGE_H + 20, 78, 7, dark, light, s(6));
  leafFan(ctx, 748, STAGE_H + 20, 142, 9, dark, light, s(7));
  leafFan(ctx, 652, STAGE_H + 20, 80, 7, dark, light, s(8));
  leafFan(ctx, 384, STAGE_H + 26, 52, 9, dark, light, s(9));
  if (colored > 0) glow(ctx, '#ffe9a8', STAGE_W / 2, STAGE_H, 420, 0.18 * colored);
}
