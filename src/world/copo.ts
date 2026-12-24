// Copo, a small ball of snow on its way home, and its igloo. Always in full colour, so they are easy to find.

import { alpha } from './colors';
import { blob, glow, shape } from './paint';
import type { Pt } from './shapes';

type Ctx = CanvasRenderingContext2D;

export interface Mood {
  time: number;
  walking: boolean;
  hot: boolean; // the shadow went away: run!
  happy: boolean; // at home
  dir: number; // where it walks, or where the sun is: -1..1
}

const INK = '#22304a';

/** `x`, `y`: between its feet. */
export function paintCopo(ctx: Ctx, x: number, y: number, m: Mood) {
  const { time } = m;
  const pace = time * (m.hot ? 22 : 11);
  const jump = m.happy ? Math.abs(Math.sin(time * 5)) * 20 : m.walking ? Math.abs(Math.sin(pace)) * 5 : 0;
  const breath = m.walking || m.happy ? Math.sin(pace * 2) * 0.04 : Math.sin(time * 2.2) * 0.02;
  const lean = m.walking ? m.dir * 0.1 : 0;

  blob(ctx, 'rgba(6, 14, 34, 0.35)', x, y + 1, 19 - jump * 0.3, 6 - jump * 0.1);
  ctx.save();
  ctx.translate(x, y - jump);

  // Boots
  for (const s of [-1, 1]) {
    const step = m.walking ? Math.sin(pace + (s > 0 ? Math.PI : 0)) : 0;
    blob(ctx, INK, s * 8 + step * 4 * m.dir, -3 - Math.max(0, step) * 4, 7.5, 5);
    blob(ctx, '#4e6fa8', s * 8 + step * 4 * m.dir, -4 - Math.max(0, step) * 4, 5.5, 3.4);
  }
  ctx.rotate(lean);
  ctx.scale(1 - breath, 1 + breath);

  // The end of the scarf flies behind
  const back = m.dir > 0 ? -1 : 1;
  const wave = Math.sin(time * (m.walking ? 12 : 3)) * (m.walking ? 4 : 2);
  const tail: Pt[] = [
    [back * 13, -21],
    [back * 25, -23 + wave * 0.6],
    [back * 36, -18 - wave],
    [back * 37, -10 - wave],
    [back * 25, -14 + wave * 0.6],
    [back * 12, -13],
  ];
  const scarf = shape(tail);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.stroke(scarf);
  ctx.fillStyle = '#c9333f';
  ctx.fill(scarf);

  // A fluffy ball
  const body = shape(
    Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2 - Math.PI / 2;
      const r = 23.5 + Math.cos(i * Math.PI * 0.5) * 1.1;
      return [Math.cos(a) * r, -27 + Math.sin(a) * r * 0.96] as Pt;
    }),
  );
  const tuft = shape([[-8, -46], [-8, -53], [-2, -58], [6, -60], [9, -56], [4, -54], [8, -47]]);
  for (const p of [tuft, body]) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke(p);
  }
  const snow = ctx.createRadialGradient(m.dir * 7, -36, 4, 0, -26, 27);
  snow.addColorStop(0, '#ffffff');
  snow.addColorStop(0.62, m.hot ? '#ffe9e4' : '#eef7ff');
  snow.addColorStop(1, m.hot ? '#f2b4ae' : '#a9cbea');
  ctx.fillStyle = snow;
  ctx.fill(tuft);
  ctx.fill(body);

  // Scarf
  const wrap = shape([[-21, -21], [-10, -16], [0, -15], [10, -16], [21, -21], [20, -12], [10, -7], [0, -6], [-10, -7], [-20, -12]]);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke(wrap);
  ctx.fillStyle = '#ea4b52';
  ctx.fill(wrap);
  ctx.strokeStyle = '#ffc9b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const sx of [-13, -4, 5, 14]) {
    ctx.moveTo(sx, -15.5);
    ctx.lineTo(sx - 1.5, -9);
  }
  ctx.stroke();

  // Face
  const look = m.dir * 4.5;
  const blink = time % 3.9 < 0.13 ? 0.1 : 1;
  for (const s of [-1, 1]) {
    blob(ctx, m.hot ? 'rgba(244, 92, 84, 0.65)' : 'rgba(255, 140, 150, 0.45)', s * 15 + look * 0.5, -26, 4.4, 3);
    if (m.happy) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s * 8 + look, -31, 3.6, Math.PI, 0);
      ctx.stroke();
      continue;
    }
    blob(ctx, INK, s * 8 + look, -33, 3.7, 5.2 * blink);
    if (blink === 1) blob(ctx, '#ffffff', s * 8 + look - 1.2, -35, 1.5);
    if (m.hot) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s * 11 + look, -40);
      ctx.lineTo(s * 5 + look, -42.5);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (m.hot) ctx.ellipse(look, -24, 2.6, 3, 0, 0, Math.PI * 2);
  else ctx.arc(look, -28, 3.6, 0.3, Math.PI - 0.3);
  ctx.stroke();

  if (m.hot) {
    for (let i = 0; i < 4; i++) {
      const t = (time * 1.8 + i / 4) % 1;
      const side = i % 2 ? 1 : -1;
      blob(ctx, alpha('#7cc8f4', 1 - t), side * (22 + t * 10), -42 + t * 34 - Math.sin(t * Math.PI) * 10, 2.4, 3.6);
    }
  }
  ctx.restore();
}

/** Home. `open`: Copo is there, the light is on. */
export function paintIgloo(ctx: Ctx, x: number, y: number, time: number, open: boolean) {
  ctx.save();
  ctx.translate(x, y);
  glow(ctx, '#ffd98a', 0, -18, open ? 150 : 90, open ? 0.7 : 0.35);
  const dome = new Path2D('M-52 0 C-52 -34 -30 -57 0 -57 C30 -57 52 -34 52 0 Z');
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke(dome);
  const g = ctx.createLinearGradient(-40, -50, 40, 0);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, '#e2f1fb');
  g.addColorStop(1, '#9fc4e2');
  ctx.fillStyle = g;
  ctx.fill(dome);
  ctx.save();
  ctx.clip(dome);
  ctx.strokeStyle = '#8db4d6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  [-15, -29, -42].forEach((by, row) => {
    ctx.moveTo(-54, by + 3);
    ctx.quadraticCurveTo(0, by - 6, 54, by + 3);
    for (let i = -3; i <= 3; i++) {
      const bx = (i + (row % 2 ? 0.5 : 0)) * (17 - row * 2);
      ctx.moveTo(bx, by - 2);
      ctx.lineTo(bx * 1.12, by + 13);
    }
  });
  ctx.stroke();
  ctx.restore();
  // Porch with a warm light inside
  const porch = new Path2D('M-25 3 L-25 -14 C-25 -40 25 -40 25 -14 L25 3 Z');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke(porch);
  ctx.fillStyle = '#f4fbff';
  ctx.fill(porch);
  const door = new Path2D('M-16 3 L-16 -12 C-16 -29 16 -29 16 -12 L16 3 Z');
  const w = ctx.createRadialGradient(0, -4, 2, 0, -8, 22);
  w.addColorStop(0, '#fff3b8');
  w.addColorStop(1, '#f59b45');
  ctx.fillStyle = w;
  ctx.fill(door);
  // A little flag, the red of the scarf
  const f = Math.sin(time * 3) * 2;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -57);
  ctx.lineTo(0, -82);
  ctx.stroke();
  const flag = shape([[1, -82], [11, -80 + f], [22, -76 - f], [11, -71 + f], [1, -69]]);
  ctx.stroke(flag);
  ctx.fillStyle = '#ea4b52';
  ctx.fill(flag);
  ctx.restore();
}

/** An ice lolly. */
export function paintTreat(ctx: Ctx, x: number, y: number, time: number) {
  ctx.save();
  ctx.translate(x, y - 14 + Math.sin(time * 2.5) * 4);
  glow(ctx, '#ffd9ec', 0, -16, 48, 0.75);
  ctx.rotate(Math.sin(time * 1.7) * 0.12);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  const stick = new Path2D('M-3 -8 L-3 5 C-3 9 3 9 3 5 L3 -8 Z');
  const ice = new Path2D('M-11 -8 L-11 -29 C-11 -44 11 -44 11 -29 L11 -8 Z');
  ctx.stroke(stick);
  ctx.stroke(ice);
  ctx.fillStyle = '#e8bf86';
  ctx.fill(stick);
  ctx.fillStyle = '#ff7fae';
  ctx.fill(ice);
  ctx.save();
  ctx.clip(ice);
  ctx.fillStyle = '#ffd45e';
  ctx.fillRect(-12, -22, 24, 7);
  ctx.fillStyle = '#7fdcd0';
  ctx.fillRect(-12, -15, 24, 9);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -29);
  ctx.lineTo(-6, -14);
  ctx.stroke();
  ctx.restore();
}
