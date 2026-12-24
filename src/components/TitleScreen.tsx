import { useInput } from '../system/input';
import { sfx } from '../system/audio';
import { A, LAYER, LeftRight, MenuButton } from './ui';

export function TitleScreen({ onStart, onSettings }: { onStart: () => void; onSettings: () => void }) {
  const start = () => {
    sfx('ok');
    onStart();
  };
  useInput((e) => {
    if (e.btn === 'a') start();
    else if (e.btn === 'menu') onSettings();
  }, LAYER.screen);

  return (
    <div className="screen title-screen" onClick={start}>
      <MenuButton />
      <h1>Mueve el sol</h1>
      <p className="press">
        <A /> Jugar
      </p>
      <p className="keys-help">
        Arrastra el sol o usa <LeftRight />
      </p>
    </div>
  );
}
