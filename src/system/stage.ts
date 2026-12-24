// How the stage fits into the window. No React, no DOM.

export interface Stage {
  w: number;
  h: number;
  scale: number;
}

/** The world is laid out in these coordinates (as in Vozimón), so the stage keeps its shape. */
export const STAGE_W = 768;
export const STAGE_H = 576;

/** The world is larger than the stage and drawn smaller, so there is room for longer ways home. */
export const ZOOM = 1.375;
export const WORLD_W = STAGE_W * ZOOM;
export const WORLD_H = STAGE_H * ZOOM;

export function fitStage(winW: number, winH: number): Stage {
  return { w: STAGE_W, h: STAGE_H, scale: Math.min(winW / STAGE_W, winH / STAGE_H) };
}
