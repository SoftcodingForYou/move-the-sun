import type { Settings } from '../game/save';
import { Dialog, LAYER, Menu, type Opt } from './ui';

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onClose: () => void;
  onExit?: () => void; // while playing: back to the title screen
}

type Item = Opt & { act: () => void };

const yesNo = (on: boolean) => (on ? 'Sí' : 'No');

export function SettingsPanel({ settings, onChange, onClose, onExit }: Props) {
  const items: Item[] = [
    { label: onExit ? 'Seguir' : 'Volver', act: onClose },
    { label: `Sonido: ${yesNo(settings.sound)}`, act: () => onChange({ ...settings, sound: !settings.sound }) },
    { label: `Mayúsculas: ${yesNo(settings.upper)}`, act: () => onChange({ ...settings, upper: !settings.upper }) },
  ];
  if (onExit) items.push({ label: 'Salir', act: onExit });
  return (
    <Dialog title="Ajustes">
      <Menu options={items} layer={LAYER.dialog} onSelect={(i) => items[i].act()} onBack={onClose} />
    </Dialog>
  );
}
