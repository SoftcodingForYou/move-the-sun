// Small drawing helpers shared by the landscape, the things and Copo.

import { alpha, type Ink } from './colors';
import { SHEET_H, SHEET_W, partsOf, type Part, type Pt } from './shapes';
import type { Thing } from './shadow';

type Ctx = CanvasRenderingContext2D;

/** A smooth line through all the points (Catmull-Rom). */
export function trace(p: Path2D, pts: Pt[], curve: boolean, closed: boolean) {
  p.moveTo(...pts[0]);
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    if (curve) p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    else p.lineTo(...c);
  }
  if (closed) p.closePath();
}

export function shape(pts: Pt[], curve = true): Path2D {
  const p = new Path2D();
  trace(p, pts, curve, true);
  return p;
}

export function blob(ctx: Ctx, color: string | CanvasGradient, x: number, y: number, rx: number, ry = rx, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

/** A soft round light. */
export function glow(ctx: Ctx, color: string, x: number, y: number, r: number, strength: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, strength));
  g.addColorStop(0.4, alpha(color, strength * 0.42));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// ---------------------------------------------------------------- things

interface Ready {
  part: Part;
  path: Path2D;
}
const ready = new Map<string, { parts: Ready[]; outline: Path2D }>();

/** The parts of a thing at its own size, foot at 0,0, and all of its outline as one path. */
function build({ kind, w, h }: Thing) {
  const key = `${kind} ${w} ${h}`;
  let r = ready.get(key);
  if (!r) {
    const outline = new Path2D();
    const parts = partsOf(kind).map((part) => {
      const pts = part.pts.map(([x, y]) => [(x * w) / SHEET_W, (y * h) / SHEET_H] as Pt);
      const path = new Path2D();
      trace(path, pts, part.curve, !part.line);
      if (!part.deco) trace(outline, pts, part.curve, true);
      return { part, path };
    });
    ready.set(key, (r = { parts, outline }));
  }
  return r;
}

export const outlineOf = (t: Thing) => build(t).outline;

/** Draws a thing with its foot at 0,0. `side`: where the sun is from here, -1 (left) .. 1 (right). */
export function paintThing(ctx: Ctx, t: Thing, ink: Ink, side: number, rim: string) {
  const { parts, outline } = build(t);
  const k = t.w / SHEET_W;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink('#2c2a3c', '#0d2230');
  ctx.lineWidth = 4.5;
  ctx.stroke(outline);

  const edge = ctx.createLinearGradient(-side * t.w * 0.5, -t.h * 0.3, side * t.w * 0.5, -t.h * (1 - 0.3 * Math.abs(side)));
  edge.addColorStop(0.35, alpha(rim, 0));
  edge.addColorStop(1, alpha(rim, 0.95));
  for (const { part, path } of parts) {
    if (part.line) {
      ctx.strokeStyle = ink(part.color);
      ctx.lineWidth = part.line * k;
      ctx.stroke(path);
      continue;
    }
    ctx.fillStyle = ink(part.color);
    ctx.fill(path);
    if (part.deco) continue;
    ctx.save();
    ctx.clip(path);
    ctx.strokeStyle = 'rgba(12, 24, 44, 0.3)';
    ctx.lineWidth = 3;
    ctx.stroke(path);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 4;
    ctx.stroke(path);
    ctx.restore();
  }
  // Heavier towards the ground.
  ctx.save();
  ctx.clip(outline);
  const g = ctx.createLinearGradient(0, -t.h, 0, 0);
  g.addColorStop(0.3, 'rgba(12, 28, 52, 0)');
  g.addColorStop(1, 'rgba(12, 28, 52, 0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(-t.w, -t.h, 2 * t.w, t.h);
  ctx.restore();
}

// ---------------------------------------------------------------- plants

/** A curled fern: a tapering stem that ends in a spiral. */
export function fern(ctx: Ctx, x: number, y: number, h: number, dir: number, color: string, light: string, sway = 0) {
  const r = h * 0.17;
  const pts: Pt[] = [
    [0, 0],
    [-dir * h * 0.09, -h * 0.35],
    [-dir * h * 0.05 + sway * 0.5, -h * 0.68],
  ];
  for (let i = 0; i <= 13; i++) {
    const a = Math.PI + (i / 13) * Math.PI * 3.3;
    const q = r * (1 - i / 16);
    pts.push([dir * (r + Math.cos(a) * q) + sway, -h * 0.82 + Math.sin(a) * q]);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [from, to, width] of [[0, 4, h * 0.075], [2, 10, h * 0.055], [8, pts.length, h * 0.04]] as const) {
    const p = new Path2D();
    trace(p, pts.slice(from, to), true, false);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(p);
  }
  const p = new Path2D();
  trace(p, pts.slice(0, 11), true, false);
  ctx.translate(-dir * h * 0.012, -1);
  ctx.strokeStyle = light;
  ctx.lineWidth = Math.max(0.8, h * 0.01);
  ctx.stroke(p);
  ctx.restore();
}

/** A fan of broad pointed leaves, each with a fine light along its middle. */
export function leafFan(ctx: Ctx, x: number, y: number, size: number, n: number, color: string, light: string, sway = 0) {
  ctx.save();
  ctx.translate(x, y);
  // From the outside in, so the middle leaves lie on top.
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
  for (const i of order) {
    const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const len = size * (1 - 0.22 * Math.abs(u) + (i % 2) * 0.08);
    ctx.save();
    ctx.rotate(u * 1.25 + sway * 0.01);
    const bend = u * len * 0.22;
    const wide = len * 0.15;
    const leaf = new Path2D();
    leaf.moveTo(0, 0);
    leaf.bezierCurveTo(-wide * 1.3, -len * 0.35, -wide + bend * 0.4, -len * 0.7, bend, -len);
    leaf.bezierCurveTo(wide + bend * 0.4, -len * 0.7, wide * 1.3, -len * 0.35, 0, 0);
    ctx.fillStyle = color;
    ctx.fill(leaf);
    ctx.strokeStyle = light;
    ctx.lineWidth = Math.max(0.7, size * 0.011);
    ctx.stroke(leaf);
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.12);
    ctx.quadraticCurveTo(0, -len * 0.6, bend * 0.85, -len * 0.88);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** A dandelion clock: a round puff of light on a thin stem. */
export function dandelion(ctx: Ctx, x: number, y: number, h: number, r: number, stem: string, puff: string, sway = 0) {
  const [hx, hy] = [x + sway, y - h];
  ctx.strokeStyle = stem;
  ctx.lineWidth = Math.max(1, r * 0.2);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - h * 0.08, y - h * 0.5, hx, hy);
  ctx.stroke();
  glow(ctx, puff, hx, hy, r * 2.6, 0.45);
  ctx.strokeStyle = alpha(puff, 0.75);
  ctx.lineWidth = Math.max(0.6, r * 0.09);
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + x;
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r);
  }
  ctx.stroke();
  ctx.fillStyle = puff;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + x;
    ctx.moveTo(hx, hy);
    ctx.arc(hx + Math.cos(a) * r, hy + Math.sin(a) * r, r * 0.17, 0, Math.PI * 2);
  }
  ctx.fill();
  blob(ctx, puff, hx, hy, r * 0.28);
}
