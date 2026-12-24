// The landscape around the level. The mood comes from the air, not from details: one soft light, dark shapes
// in front of it, and mist between the layers that makes them paler the further away they are.
// Most functions draw with an `Ink`, once for the mist and once for the sunlight.

import { WORLD_H as H, WORLD_W as W } from '../system/stage';
import { GREY, alpha, byTime, dice, mix, type Ink } from './colors';
import { blob, blurred, dandelion, fern, glow, haze, leafFan, limb, shape } from './paint';
import type { Point } from './shadow';
import type { Pt } from './shapes';

type Ctx = CanvasRenderingContext2D;

export const HORIZON = 258;
const NIGHT = '#050f18';

/** The colour of the sunlight now: rose in the morning, pale gold at noon, amber in the evening. */
export const lightColor = (sun: number) => byTime(sun, '#ffbfae', '#ffeec2', '#ffa552');

function hills(ctx: Ctx, color: string, base: number, height: number, seed: number) {
  const d = dice(seed);
  const pts: Pt[] = [];
  for (let x = -60; x <= W + 60; x += 118) pts.push([x, base - height * (0.2 + 0.8 * d())]);
  ctx.fillStyle = color;
  ctx.fill(shape([[-190, HORIZON + 24], ...pts, [W + 190, HORIZON + 24]]));
}

function mistBand(ctx: Ctx, color: string, y: number, h: number, strength: number) {
  const g = ctx.createLinearGradient(0, y - h, 0, y + h);
  g.addColorStop(0, alpha(color, 0));
  g.addColorStop(0.5, alpha(color, strength));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, y - h, W, 2 * h);
}

export function sky(ctx: Ctx, ink: Ink, sun: number, x: number) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, ink(byTime(sun, '#5a6cb8', '#2f93c0', '#5a3a8e'), '#0b1f2b'));
  g.addColorStop(0.5, ink(byTime(sun, '#e08fae', '#86d0d4', '#e0606a'), '#1f4353'));
  g.addColorStop(1, ink(byTime(sun, '#ffc79c', '#f6f3c4', '#ffb04e'), '#527f8c'));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 30);
  if (ink === GREY) haze(ctx, '#a9ccd2', W / 2, HORIZON, 520, 190, 0.35);
  else haze(ctx, lightColor(sun), x, HORIZON - 30, 620, 230, 0.6);
}

/** The sun: a soft ball of light with a calm face that looks at `to`. */
export function paintSun(ctx: Ctx, x: number, y: number, sun: number, time: number, to: Point) {
  const warm = lightColor(sun);
  const breath = 1 + Math.sin(time * 0.9) * 0.025;
  glow(ctx, warm, x, y, 330 * breath, 0.7);
  glow(ctx, '#fff6dc', x, y, 125 * breath, 0.85);
  ctx.save();
  ctx.translate(x, y);
  for (const [r, a] of [[76, 0.13], [64, 0.2]] as const) blob(ctx, alpha('#fff3cf', a), 0, 0, r * breath);
  const g = ctx.createRadialGradient(-10, -14, 4, 0, 0, 54);
  g.addColorStop(0, '#fffdf0');
  g.addColorStop(0.65, mix('#ffefb8', warm, 0.25));
  g.addColorStop(1, mix('#ffd98a', warm, 0.6));
  blob(ctx, g, 0, 0, 52);
  const a = Math.atan2(to.y - y, to.x - x);
  const [lx, ly] = [Math.cos(a) * 6, Math.sin(a) * 6];
  const face = '#a5643f';
  const blink = time % 5.3 < 0.16 ? 0.12 : 1;
  for (const s of [-1, 1]) {
    haze(ctx, '#ff9d78', s * 27 + lx, 11 + ly, 13, 9, 0.6);
    blob(ctx, face, s * 15 + lx, -2 + ly, 3.7, 5.2 * blink);
  }
  ctx.strokeStyle = face;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(lx, 8 + ly, 8, 0.45, Math.PI - 0.45);
  ctx.stroke();
  ctx.restore();
}

/** A giant old tree whose crown is out of sight. `dir`: where its big branch reaches. */
function giant(ctx: Ctx, x: number, foot: number, w: number, dir: number, color: string, seed: number) {
  const d = dice(seed);
  const bend = (d() - 0.5) * w * 0.7;
  limb(ctx, [[x, foot + 12], [x - bend * 0.3, foot - 60], [x + bend, foot * 0.45], [x + bend * 0.4, -30]], w, w * 0.62, color);
  for (const s of [-1, 1]) {
    limb(ctx, [[x + s * w * 0.12, foot - w * 1.3], [x + s * w * 0.42, foot - w * 0.34], [x + s * w * (0.95 + d() * 0.3), foot + 8]], w * 0.5, w * 0.1, color);
  }
  const y = foot * (0.3 + d() * 0.14);
  limb(ctx, [[x + bend * 0.7, y + w * 0.6], [x + dir * w * 0.9, y - w * 0.25], [x + dir * w * 1.9, y - w * 0.95], [x + dir * w * 3.2, -24]], w * 0.42, w * 0.16, color);
  limb(ctx, [[x + dir * w * 1.1, y - w * 0.32], [x + dir * w * 1.9, y - w * 0.2], [x + dir * w * 2.5, y - w * 0.42]], w * 0.16, 1.5, color);
}

/** Everything between the sky and the ground. */
export function distance(ctx: Ctx, ink: Ink) {
  const fog = ink('#f3dfb4', '#6d98a4');
  hills(ctx, ink('#b4bf96', '#456f7d'), HORIZON, 120, 3);
  mistBand(ctx, fog, HORIZON - 30, 60, 0.5);
  hills(ctx, ink('#86b07a', '#33596a'), HORIZON, 70, 11);
  // Trees far away: only shapes in the mist
  const d = dice(21);
  const wood = ink('#6d9c70', '#2c5061');
  for (let i = 0; i < 26; i++) {
    const x = d() * W;
    const r = 11 + d() * 17;
    ctx.fillStyle = wood;
    ctx.fillRect(x - 1.5, HORIZON - 16, 3, 24);
    if (i % 3) blob(ctx, wood, x, HORIZON - 12 - r * 0.7, r * 0.85, r * 1.1);
    else {
      ctx.beginPath();
      ctx.moveTo(x, HORIZON - 16 - r * 3);
      ctx.quadraticCurveTo(x + r * 0.2, HORIZON - 20, x + r * 0.8, HORIZON + 4);
      ctx.lineTo(x - r * 0.8, HORIZON + 4);
      ctx.quadraticCurveTo(x - r * 0.2, HORIZON - 20, x, HORIZON - 16 - r * 3);
      ctx.fill();
    }
  }
  for (const [x, w, dir, seed] of [[270, 19, 1, 5], [806, 21, -1, 9], [690, 12, 1, 14]]) giant(ctx, x, HORIZON + 8, w, dir, ink('#8ba58c', '#3a6271'), seed);
  mistBand(ctx, fog, HORIZON - 10, 62, 0.62);
  for (const [x, w, dir, seed] of [[112, 62, 1, 2], [952, 70, -1, 6]]) giant(ctx, x, HORIZON + 22, w, dir, ink('#3f5f54', '#173747'), seed);
  // Undergrowth where the clearing begins
  const e = dice(8);
  const dark = ink('#35604f', '#143342');
  const edge = ink('#c9c98a', '#34606f');
  for (let i = 0; i < 24; i++) {
    const x = i * 46 + e() * 30 - 12;
    if (i % 4 === 1) fern(ctx, x, HORIZON + 22, 44 + e() * 38, e() < 0.5 ? 1 : -1, dark, edge);
    else leafFan(ctx, x, HORIZON + 24, 24 + e() * 24, 7, dark, edge);
  }
  mistBand(ctx, fog, HORIZON + 14, 34, 0.55);
}

export function ground(ctx: Ctx, ink: Ink, spots: Point[]) {
  const top = HORIZON + 14;
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, ink('#ecdf8e', '#65909b'));
  g.addColorStop(0.22, ink('#b4c66a', '#446f7c'));
  g.addColorStop(0.65, ink('#6fa65c', '#2f5665'));
  g.addColorStop(1, ink('#35744e', '#1b3c4b'));
  ctx.fillStyle = g;
  ctx.fill(shape([[-90, H + 60], [-60, top + 6], [190, top - 3], [540, top + 5], [850, top - 4], [W + 60, top + 5], [W + 90, H + 60]]));
  mistBand(ctx, ink('#f3e6b8', '#86aeb8'), top + 4, 40, 0.5);
  // Soft swells of the ground
  const d = dice(33);
  for (let i = 0; i < 12; i++) haze(ctx, ink('#e3dc98', '#7fa9b4'), d() * W, top + 40 + i * 36, 170 + d() * 190, 13 + i * 1.5, 0.3);
  // A little grass, and flowers that are only points of light
  ctx.lineCap = 'round';
  for (let i = 0; i < 120; i++) {
    const [x, v, kind] = [d() * W, d(), d()];
    const y = top + 16 + v * (H - top - 24);
    const k = 0.7 + v * 0.9;
    if (spots.some((s) => Math.hypot(s.x - x, (s.y - y) * 1.6) < 62)) continue;
    ctx.strokeStyle = ink('#40704f', '#244857');
    ctx.lineWidth = 1.5 * k;
    ctx.beginPath();
    for (const b of [-1.4, -0.5, 0.4, 1.3]) {
      ctx.moveTo(x + b * 2 * k, y);
      ctx.quadraticCurveTo(x + b * 3 * k, y - 7 * k, x + b * 6 * k, y - (13 - Math.abs(b) * 4) * k);
    }
    ctx.stroke();
    if (kind > 0.72) blob(ctx, ink(['#fff1c4', '#ffc9a0', '#f7b6c2'][i % 3], '#8fb6bf'), x, y - 14 * k, 2 * k);
  }
}

/** Large dark shapes right in front of the player, out of focus. They frame the picture. */
export function near(ctx: Ctx) {
  blurred(ctx, W, H, (c) => {
    limb(c, [[-34, H + 40], [-24, H * 0.6], [-46, H * 0.3], [-20, -40]], 150, 108, NIGHT);
    limb(c, [[W + 38, H + 40], [W + 22, H * 0.62], [W + 44, H * 0.32], [W + 16, -40]], 146, 116, NIGHT);
    limb(c, [[-30, 200], [60, 100], [170, 40], [330, -26]], 66, 24, NIGHT);
    limb(c, [[W + 30, 220], [W - 70, 104], [W - 190, 36], [W - 340, -30]], 68, 24, NIGHT);
    const d = dice(17);
    for (let i = 0; i < 26; i++) {
      const u = i / 25;
      const side = Math.abs(u - 0.5) * 2;
      blob(c, NIGHT, u * W, -20, 40 + d() * 30, 24 + side ** 2 * 74 + d() * 14);
      blob(c, NIGHT, u * W, H + 24, 60 + d() * 30, 38 + side ** 2 * 100 + d() * 18);
    }
  });
}

/** Dark plants close to the player, sharp and moving a little. They never reach the paths. */
export function front(ctx: Ctx, time: number, bloom: number) {
  const light = '#24505f';
  const s = (i: number) => Math.sin(time * 0.8 + i * 1.7) * 4;
  // Vines hanging from above
  const d = dice(61);
  for (const x of [118, 176, 206, 262, 318, 742, 806, 858, 884, 946]) {
    const l = 60 + d() * 90 - Math.max(0, 60 - Math.abs(x - W / 2) * 0.16);
    const sway = s(x) * 1.4;
    ctx.strokeStyle = NIGHT;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, -5);
    ctx.quadraticCurveTo(x + 5, l * 0.5, x + sway, l);
    ctx.stroke();
    for (let i = 2; i < l / 11; i++) {
      const u = (i * 11) / l;
      const side = i % 2 ? 1 : -1;
      blob(ctx, NIGHT, x + 5 * Math.sin(u * 3) + sway * u * u + side * 5, u * l, 6.5, 2.8, side * 0.7);
    }
    glow(ctx, '#bfeaf0', x + sway, l + 3, 17, 0.55);
    blob(ctx, '#d6f6f6', x + sway, l + 3, 2.6);
  }
  for (const [x, size] of [[232, 74], [394, 48], [528, 58], [668, 50], [826, 78]]) leafFan(ctx, x, H + 18, size, 7, '#0a1f2b', light, s(x));
  for (const [x, h, r] of [[222, 150, 12], [252, 104, 9], [312, 78, 7], [742, 76, 7], [806, 112, 9], [842, 156, 12]]) dandelion(ctx, x, H + 6, h, r, '#2d5b6a', '#e3f4f0', s(x) * 1.5);
  fern(ctx, 128, H + 8, 178, 1, NIGHT, light, s(1));
  fern(ctx, 282, H + 8, 88, -1, NIGHT, light, s(2));
  fern(ctx, 944, H + 8, 172, -1, NIGHT, light, s(3));
  fern(ctx, 786, H + 8, 98, 1, NIGHT, light, s(4));
  leafFan(ctx, 44, H + 24, 172, 9, NIGHT, light, s(5));
  leafFan(ctx, 180, H + 24, 98, 7, NIGHT, light, s(6));
  leafFan(ctx, W - 40, H + 24, 178, 9, NIGHT, light, s(7));
  leafFan(ctx, 878, H + 24, 104, 7, NIGHT, light, s(8));
  if (bloom > 0) haze(ctx, '#ffd894', W / 2, H, 620, 300, 0.22 * bloom);
}

/** Banks of mist that drift over the ground. Thin, so that shadows stay clear. */
export function drift(ctx: Ctx, sun: number, time: number) {
  const color = mix('#9fc6cf', lightColor(sun), 0.35);
  const d = dice(52);
  for (let i = 0; i < 6; i++) {
    const [x, y, r, v] = [d() * (W + 800), HORIZON + 10 + i * i * 15, 260 + d() * 160, (4 + d() * 7) * (i % 2 ? 1 : -1)];
    haze(ctx, color, ((((x + time * v) % (W + 800)) + W + 800) % (W + 800)) - 400, y, r, 30 + i * 5, 0.26 - i * 0.02);
  }
}
