// The title screen plays by itself: the sun wanders over the letters, their shadows sweep over the ground,
// and Copo runs home over one of them. Whoever drags the sun is already playing.

import { useRef } from 'react';
import { isHeld, useInput } from '../system/input';
import { sfx } from '../system/audio';
import { TITLE } from '../world/title';
import { World } from '../world/world';
import { A, LAYER, LeftRight, MenuButton } from './ui';
import { WorldCanvas } from './WorldCanvas';

interface Props {
  paused: boolean;
  scale: number;
  onStart: () => void;
  onSettings: () => void;
}

const AGAIN_AFTER = 4.5; // seconds at home before Copo starts anew
const HANDS_OFF = 2.5; // seconds after the last touch before the sun wanders again

export function TitleScreen({ paused, scale, onStart, onSettings }: Props) {
  const world = useRef<World>();
  world.current ??= new World(-1, TITLE);
  const s = useRef({ home: 0, wander: 0, idle: HANDS_OFF });

  const start = () => {
    sfx('ok');
    onStart();
  };
  useInput((e) => {
    if (e.btn === 'a') start();
    else if (e.btn === 'menu') onSettings();
  }, LAYER.screen);

  const step = (dt: number, finger: number | null) => {
    const w = world.current!;
    if (dt === 0) return w;
    const dir = isHeld('left') ? -1 : isHeld('right') ? 1 : 0;
    const t = s.current;
    t.idle = finger !== null || dir ? 0 : t.idle + dt;
    if (t.idle < HANDS_OFF) w.step(dt, { dir, target: finger });
    else {
      // From where it is, slowly to and fro
      t.wander += dt;
      const target = Math.cos(t.wander * 0.42) * 0.72;
      w.step(dt, { dir: 0, target: w.sun + Math.max(-0.42 * dt, Math.min(0.42 * dt, target - w.sun)) });
    }
    if (w.done && (t.home += dt) > AGAIN_AFTER) {
      t.home = 0;
      world.current = new World(w.index - 1, { ...TITLE, sun: w.sun });
    }
    return world.current!;
  };

  return (
    <div className="screen">
      <WorldCanvas scale={scale} paused={paused} step={step} />
      <h1 className="unseen">Mueve el sol</h1>
      <MenuButton />
      <div className="title-foot">
        <button className="play" tabIndex={-1} onClick={start}>
          Jugar <A />
        </button>
        <p>
          Arrastra el sol o usa <LeftRight />
        </p>
      </div>
    </div>
  );
}
