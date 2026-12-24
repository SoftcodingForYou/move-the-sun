// A world on a canvas: runs it, draws it and hands it the finger. For the game and the title screen.

import { useEffect, useRef, useState } from 'react';
import { STAGE_H, STAGE_W, ZOOM } from '../system/stage';
import { draw, sunAt } from '../world/renderer';
import type { World } from '../world/world';

interface Props {
  scale: number;
  paused: boolean;
  /** Moves the world on by `dt` seconds and returns it. `finger`: where the sun should go, -1..1. */
  step: (dt: number, finger: number | null) => World;
}

export function WorldCanvas({ scale, paused, step }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const finger = useRef<number | null>(null);
  const now = useRef({ paused, step });
  now.current = { paused, step };
  const time = useRef(0);

  // Sharp on every screen, but never larger than needed, and less sharp where drawing is too slow.
  const [ease, setEase] = useState(1);
  const k = Math.max(1, Math.min(2, scale * window.devicePixelRatio) * ease);

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    let slow = 0; // slow frames in a row, more or less
    const frame = (t: number) => {
      const dt = Math.max(0, Math.min(0.05, (t - last) / 1000));
      last = t;
      slow = Math.max(0, slow + (dt > 0.028 ? 1 : -1));
      if (slow > 45 && k > 1) setEase((e) => e * 0.75);
      const world = now.current.step(now.current.paused ? 0 : dt, finger.current);
      if (!now.current.paused) time.current += dt;
      ctx.setTransform(k / ZOOM, 0, 0, k / ZOOM, 0, 0);
      draw(ctx, world, time.current);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [k]);

  // The finger can be anywhere: the sun goes to where it is, sideways.
  const follow = (e: React.PointerEvent<HTMLCanvasElement>) => {
    finger.current = sunAt((e.clientX - e.currentTarget.getBoundingClientRect().left) / scale);
  };
  const letGo = () => {
    finger.current = null;
  };

  return (
    <canvas
      ref={canvas}
      className="world"
      width={Math.round(STAGE_W * k)}
      height={Math.round(STAGE_H * k)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        follow(e);
      }}
      onPointerMove={(e) => finger.current !== null && follow(e)}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    />
  );
}
