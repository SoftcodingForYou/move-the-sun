// The game screen: one level after the other, with the finger or the arrow keys.

import { useRef, useState } from 'react';
import { isHeld, useInput } from '../system/input';
import { sfx, type Sfx } from '../system/audio';
import { loadValue, saveValue } from '../game/save';
import { timeOfDay } from '../world/clock';
import { World, type WorldEvent } from '../world/world';
import { LAYER, MenuButton } from './ui';
import { WorldCanvas } from './WorldCanvas';

interface Props {
  demo: URLSearchParams | null; // `&nivel=2`: start there
  paused: boolean;
  scale: number;
  onSettings: () => void;
}

const SOUND: Partial<Record<WorldEvent, Sfx>> = { arrive: 'ok', hot: 'oops', treat: 'good', home: 'win' };
const NEXT_AFTER = 3.6; // seconds at home before the next level

const startLevel = (demo: URLSearchParams | null) => {
  const n = demo ? Number(demo.get('nivel') ?? 1) - 1 : loadValue('nivel.v1');
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : 0;
};

export function Play({ demo, paused, scale, onSettings }: Props) {
  const world = useRef<World>();
  world.current ??= new World(startLevel(demo));
  const [level, setLevel] = useState(world.current.index);
  const clock = useRef<HTMLTimeElement>(null);
  const home = useRef(0); // seconds since Copo got home

  useInput((e) => {
    if (e.btn === 'menu') onSettings();
  }, LAYER.game);

  const step = (dt: number, finger: number | null) => {
    const w = world.current!;
    if (dt > 0) {
      const dir = isHeld('left') ? -1 : isHeld('right') ? 1 : 0;
      for (const e of w.step(dt, { dir, target: finger })) {
        const s = SOUND[e];
        if (s) sfx(s);
      }
      if (w.done && (home.current += dt) > NEXT_AFTER) {
        home.current = 0;
        const next = w.index + 1;
        world.current = new World(next);
        setLevel(next);
        if (!demo) saveValue('nivel.v1', next);
      }
    }
    const now = timeOfDay(world.current!.sun);
    if (clock.current && clock.current.textContent !== now) clock.current.textContent = now;
    return world.current!;
  };

  return (
    <div className="screen">
      <WorldCanvas scale={scale} paused={paused} step={step} />
      <div className="hud">
        <span className="level" role="img" aria-label={`Nivel ${level + 1}`}>
          {level + 1}
        </span>
        <time className="clock" ref={clock} />
      </div>
      <MenuButton />
    </div>
  );
}
