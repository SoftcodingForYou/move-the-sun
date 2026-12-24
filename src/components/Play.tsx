// The game screen: runs the world, draws it and hands it the finger or the arrow keys.

import { useEffect, useRef, useState } from 'react';
import { isHeld, useInput } from '../system/input';
import { sfx, type Sfx } from '../system/audio';
import { STAGE_H, STAGE_W } from '../system/stage';
import { loadValue, saveValue } from '../game/save';
import { LEVELS } from '../world/levels';
import { draw, sunAt } from '../world/renderer';
import { timeOfDay } from '../world/clock';
import { World, type WorldEvent } from '../world/world';
import { LAYER, MenuButton } from './ui';

interface Props {
  demo: URLSearchParams | null; // `&nivel=2`: start there
  paused: boolean;
  scale: number;
  onSettings: () => void;
  onExit: () => void;
}

const SOUND: Partial<Record<WorldEvent, Sfx>> = { arrive: 'ok', hot: 'oops', treat: 'good', home: 'win' };
const NEXT_AFTER = 3.6; // seconds at home before the next level

const startLevel = (demo: URLSearchParams | null) => {
  const n = demo ? Number(demo.get('nivel') ?? 1) - 1 : loadValue('nivel.v1');
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n % LEVELS.length : 0;
};

export function Play({ demo, paused, scale, onSettings }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World>();
  world.current ??= new World(startLevel(demo));
  const [level, setLevel] = useState(world.current.index);
  const clock = useRef<HTMLTimeElement>(null);
  const finger = useRef<number | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useInput((e) => {
    if (e.btn === 'menu') onSettings();
  }, LAYER.game);

  // Sharp on every screen, but never larger than needed, and less sharp where drawing is too slow.
  const [ease, setEase] = useState(1);
  const k = Math.max(1, Math.min(2, scale * window.devicePixelRatio) * ease);

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    let time = 0;
    let home = 0;
    let slow = 0; // slow frames in a row, more or less
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      slow = Math.max(0, slow + (dt > 0.028 ? 1 : -1));
      if (slow > 45 && k > 1) setEase((e) => e * 0.75);
      const w = world.current!;
      if (!pausedRef.current) {
        time += dt;
        const dir = isHeld('left') ? -1 : isHeld('right') ? 1 : 0;
        for (const e of w.step(dt, { dir, target: finger.current })) {
          const s = SOUND[e];
          if (s) sfx(s);
        }
        if (w.done && (home += dt) > NEXT_AFTER) {
          home = 0;
          const next = (w.index + 1) % LEVELS.length;
          world.current = new World(next);
          setLevel(next);
          if (!demo) saveValue('nivel.v1', next);
        }
      }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      draw(ctx, world.current!, time);
      const now24 = timeOfDay(world.current!.sun);
      if (clock.current && clock.current.textContent !== now24) clock.current.textContent = now24;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [demo, k]);

  // The finger can be anywhere: the sun goes to where it is, sideways.
  const follow = (e: React.PointerEvent<HTMLCanvasElement>) => {
    finger.current = sunAt((e.clientX - e.currentTarget.getBoundingClientRect().left) / scale);
  };
  const letGo = () => {
    finger.current = null;
  };

  return (
    <div className="screen">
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
      <p className="level" aria-label={`Nivel ${level + 1}`}>
        {level + 1}
      </p>
      <time className="clock" ref={clock} />
      <MenuButton />
    </div>
  );
}
