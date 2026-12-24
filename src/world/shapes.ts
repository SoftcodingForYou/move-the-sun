// What the things look like, as lists of parts. The parts that aren't `deco` are also the shadow. No DOM.
//
// Everything is drawn on a sheet 100 wide and 150 high, foot in the middle at 0,0 (y is negative upwards),
// and stretched to the thing's own size. The top of the picture has to be at -150: the rules
// (`shadow.ts`) count on the shadow being as long as the thing is high.

import type { LetterKind, ThingKind } from './shadow';

export const SHEET_W = 100;
export const SHEET_H = 150;

export type Pt = [number, number];

export interface Part {
  pts: Pt[];
  curve: boolean; // a smooth line through the points
  color: string; // in the sun; the mist colour follows from it
  deco: boolean; // painted on: no shadow of its own
  hole?: Pt[]; // cut out of the area (runs the other way round)
  bright?: boolean; // keeps its light colour against the sun
  line: number; // > 0: a line this wide instead of an area
}

/** Twice the area; positive when the points run clockwise on the screen. */
export const turn = (pts: Pt[]) => pts.reduce((sum, [x, y], i) => sum + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0);

// All pieces run clockwise, so that together they fill as one shape.
const solid = (color: string, pts: Pt[], curve = false): Part => ({ pts: turn(pts) < 0 ? [...pts].reverse() : pts, curve, color, deco: false, line: 0 });
const deco = (color: string, pts: Pt[], curve = false): Part => ({ ...solid(color, pts, curve), deco: true });
const line = (color: string, width: number, pts: Pt[]): Part => ({ pts, curve: true, color, deco: true, line: width });

const box = (x1: number, y1: number, x2: number, y2: number): Pt[] => [
  [x1, y1],
  [x2, y1],
  [x2, y2],
  [x1, y2],
];

/** A round shape; with `bumps` its edge is scalloped like leaves. */
function round(cx: number, cy: number, rx: number, ry: number, bumps = 0, depth = 0.09): Pt[] {
  const n = bumps ? bumps * 4 : 14;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const r = bumps ? 1 - depth * (1 - Math.abs(Math.cos((i / 4) * Math.PI))) : 1;
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r] as Pt;
  });
}

/** An arched window or door, standing on `y`. */
const arch = (x: number, y: number, w: number, h: number): Pt[] => [
  [x - w / 2, y],
  [x - w / 2, y - h * 0.6],
  [x - w * 0.36, y - h * 0.88],
  [x, y - h],
  [x + w * 0.36, y - h * 0.88],
  [x + w / 2, y - h * 0.6],
  [x + w / 2, y],
];

/** Small leaves (light strokes) along the upper edge of a round crown. */
function leaves(color: string, cx: number, cy: number, rx: number, ry: number, n: number): Part[] {
  return Array.from({ length: n }, (_, i) => {
    const a = Math.PI * (1.12 + (i / (n - 1)) * 0.76);
    const r = i % 2 ? 0.8 : 0.62;
    const [x, y] = [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
    return line(color, 1.3, [
      [x - 4, y + 2.5],
      [x, y - 1],
      [x + 4, y + 2.5],
    ]);
  });
}

const tree = (): Part[] => [
  solid('#6b4a3a', [[-21, 0], [-12, -7], [-9, -28], [-11, -62], [11, -62], [9, -28], [12, -7], [22, 0], [8, -1], [0, 1], [-8, -1]], true),
  line('#4a3029', 1.6, [[-3, -6], [-4, -24], [-1, -44]]),
  line('#93694c', 1.4, [[4, -10], [5, -26], [3, -46]]),
  line('#4a3029', 1.8, [[0, -29], [4, -31], [3, -35], [-1, -35], [-2, -31]]),
  solid('#2f7450', round(-27, -76, 23, 21, 9)),
  solid('#2a6a4c', round(27, -74, 23, 21, 9)),
  solid('#35804f', round(0, -78, 32, 24, 11)),
  solid('#469857', round(-20, -99, 27, 25, 10)),
  solid('#3d8d53', round(21, -101, 26, 25, 10)),
  solid('#62b160', round(0, -121, 29, 29, 11)),
  ...leaves('#7fc46a', -20, -99, 27, 25, 6),
  ...leaves('#6cb863', 21, -101, 26, 25, 6),
  ...leaves('#a5da7c', 0, -121, 29, 29, 7),
  ...leaves('#5aa85d', 0, -76, 40, 20, 7),
  ...([[-31, -84], [30, -86], [8, -97], [-9, -72], [13, -124]] as Pt[]).flatMap(([x, y]) => [
    deco('#e2574b', round(x, y, 4.2, 4)),
    deco('#ffb59a', round(x - 1.4, y - 1.4, 1.2, 1.1)),
  ]),
];

const house = (): Part[] => [
  solid('#9c5a4c', box(19, -140, 32, -98)),
  solid('#c98a70', box(17, -143, 34, -136)),
  solid('#f3dcb6', [[-40, 0], [-38, -88], [38, -88], [40, 0]]),
  deco('#d9b98d', box(-40, -9, 40, 0)),
  ...[-30, 28, -16].map((x, i) => line('#d9b98d', 1.4, [[x - 4, -20 - i * 22], [x + 4, -20 - i * 22]])),
  solid('#d8644c', [[-51, -80], [-34, -100], [-14, -128], [0, -150], [14, -128], [34, -100], [51, -80], [0, -85]], false),
  ...[-92, -105, -119].flatMap((y, row) => {
    const half = [36, 24, 12][row];
    return Array.from({ length: half / 6 + 1 }, (_, i) => {
      const x = -half + i * 12;
      return line('#a8433a', 1.5, [[x - 5, y - 3], [x, y + 2], [x + 5, y - 3]]);
    });
  }),
  deco('#7b4a3a', arch(0, 0, 25, 45)),
  deco('#a86a4c', arch(0, 0, 19, 40)),
  line('#7b4a3a', 1.2, [[0, 0], [0, -39]]),
  deco('#ffd66b', round(5.5, -18, 1.7, 1.7)),
  ...[-26, 26].flatMap((x) => [
    deco('#7b4a3a', arch(x, -34, 17, 27)),
    deco('#ffdf8c', arch(x, -36, 12, 21)),
    line('#7b4a3a', 1.4, [[x, -36], [x, -57]]),
    line('#7b4a3a', 1.4, [[x - 6, -44], [x + 6, -44]]),
    deco('#5fa65a', round(x, -32, 10, 4, 6, 0.2)),
    ...[-6, 0, 6].map((d) => deco('#f28fb0', round(x + d, -34, 2.2, 2))),
  ]),
  deco('#ffdf8c', round(0, -103, 6, 6)),
  line('#7b4a3a', 1.4, [[0, -109], [0, -97]]),
];

const tower = (): Part[] => [
  solid('#c9b594', [[-34, 0], [-27, -14], [-25, -96], [25, -96], [27, -14], [34, 0]]),
  ...([[-15, -20], [8, -28], [-6, -44], [15, -52], [-16, -64], [2, -78], [16, -84]] as Pt[]).map(([x, y]) => line('#9c8668', 1.5, [[x - 6, y], [x, y - 1], [x + 6, y]])),
  solid('#b39d7c', box(-34, -108, 34, -94)),
  ...[-25, -9, 7, 23].map((x) => deco('#8c7657', arch(x + 1, -94, 9, 10))),
  solid('#5277a8', [[-41, -105], [-20, -122], [-7, -138], [0, -150], [7, -138], [20, -122], [41, -105]]),
  line('#7fa3cc', 1.6, [[-24, -110], [-10, -124], [0, -142]]),
  line('#3d5c88', 1.6, [[20, -110], [9, -124], [2, -140]]),
  deco('#6d563f', arch(0, 0, 24, 36)),
  deco('#8f7050', arch(0, 0, 17, 31)),
  deco('#6d563f', arch(0, -56, 15, 25)),
  deco('#ffdf8c', arch(0, -58, 10, 19)),
];

/** Shades a stopping place where nothing else stands. */
const mushroom = (): Part[] => [
  solid('#e9d9bd', [[-12, 0], [-8, -30], [-9, -84], [9, -84], [8, -30], [12, 0], [0, 3]], true),
  line('#b99f7c', 1.6, [[-3, -8], [-2, -36], [-4, -66]]),
  deco('#c9b08c', [[-17, -72], [-9, -80], [9, -80], [17, -72], [8, -69], [0, -71], [-8, -69]], true),
  solid('#8e4a63', [[-50, -88], [-47, -110], [-28, -138], [0, -150], [28, -138], [47, -110], [50, -88], [28, -81], [0, -79], [-28, -81]], true),
  deco('#ffdf8c', [[-43, -88], [-22, -92], [0, -93], [22, -92], [43, -88], [24, -83], [0, -81], [-24, -83]], true),
  ...([[-26, -115, 7], [3, -132, 8], [28, -113, 6], [-4, -107, 5]] as const).map(([x, y, r]) => deco('#f3d9cf', round(x, y, r, r * 0.85))),
];

// The letters of the title: broad and a little soft, as if cut out of pale wood.
const CREAM = '#ffeec4';
const letter = (pts: Pt[], curve = false, hole?: Pt[]): Part[] => [{ ...solid(CREAM, pts, curve), hole, bright: true }];

/** A broad band along some points, for the S. */
function band(pts: Pt[], width: number): Pt[] {
  const sides: [Pt[], Pt[]] = [[], []];
  pts.forEach(([x, y], i) => {
    const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [((a[1] - b[1]) / l) * (width / 2), ((b[0] - a[0]) / l) * (width / 2)];
    sides[0].push([x + nx, y + ny]);
    sides[1].unshift([x - nx, y - ny]);
  });
  return [...sides[0], ...sides[1]];
}

const LETTERS: Record<LetterKind, Part[]> = {
  M: letter([[-49, 0], [-46, -150], [-22, -150], [0, -82], [22, -150], [46, -150], [49, 0], [22, 0], [21, -84], [8, -44], [-8, -44], [-21, -84], [-22, 0]]),
  U: letter([[-43, -150], [-16, -150], [-15, -50], [-13.5, -39], [-8.5, -31], [0, -28], [8.5, -31], [13.5, -39], [15, -50], [16, -150], [43, -150], [42, -46], [39.5, -29], [32, -14.5], [18, -4], [0, 0], [-18, -4], [-32, -14.5], [-39.5, -29], [-42, -46]]),
  E: letter([[-38, 0], [-38, -150], [36, -150], [34, -123], [-11, -123], [-11, -90], [27, -90], [26, -64], [-11, -64], [-11, -27], [36, -27], [38, 0]]),
  V: letter([[-49, -150], [-21, -150], [0, -50], [21, -150], [49, -150], [15, 0], [-15, 0]]),
  L: letter([[-36, 0], [-36, -150], [-9, -150], [-9, -27], [36, -27], [38, 0]]),
  O: letter(round(0, -75, 47, 75), true, round(0, -75, 20, 47)),
  S: letter(band([[30, -112], [19, -129], [0, -136], [-20, -130], [-28, -112], [-20, -94], [0, -80], [20, -64], [28, -42], [19, -21], [0, -14], [-20, -21], [-31, -39]], 28), true),
};

/** Everything that can be drawn: what throws shadows by the rules, and the mushroom. */
export type PictureKind = ThingKind | 'seta';

const PARTS: Record<PictureKind, Part[]> = { ...LETTERS, seta: mushroom(), arbol: tree(), casa: house(), torre: tower() };

export const partsOf = (kind: PictureKind) => PARTS[kind];
