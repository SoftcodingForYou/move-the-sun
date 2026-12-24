// Shared UI pieces: option lists and key hints (after Vozimón's `components/ui.tsx`).

import { useState, type ReactNode } from 'react';
import { press, release, useInput, useInputSource, type Btn } from '../system/input';
import { KEYS, keyLabel } from '../system/keys';
import { sfx } from '../system/audio';

export const LAYER = {
  game: 0,
  screen: 10,
  dialog: 60,
} as const;

export interface Opt {
  label: string;
  sub?: string;
}

interface MenuProps {
  options: Opt[];
  onSelect: (i: number) => void;
  onBack?: () => void;
  layer: number;
}

/** A list of options driven by arrows + A/B, mouse and touch. */
export function Menu({ options, onSelect, onBack, layer }: MenuProps) {
  const [idx, setIdx] = useState(0);

  const choose = (i: number) => {
    sfx('ok');
    onSelect(i);
  };

  useInput((e) => {
    if (e.btn === 'up' || e.btn === 'down') {
      sfx('move');
      setIdx((idx + (e.btn === 'up' ? options.length - 1 : 1)) % options.length);
    } else if (e.btn === 'a') choose(idx);
    else if ((e.btn === 'b' || e.btn === 'menu') && onBack) {
      sfx('back');
      onBack();
    }
  }, layer);

  return (
    <div className="menu">
      {options.map((o, i) => (
        <button
          key={i}
          tabIndex={-1} // the arrow keys move through the list
          className={'opt' + (i === idx ? ' sel' : '')}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setIdx(i)}
          onClick={() => {
            setIdx(i);
            choose(i);
          }}
        >
          <span className="cursor">{i === idx ? '▶' : ''}</span>
          <span>
            {o.label}
            {o.sub && <small>{o.sub}</small>}
          </span>
        </button>
      ))}
    </div>
  );
}

const Mark = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="0.9em" height="0.9em" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const CheckMark = () => <Mark d="M4 13l5 5L20 6" />;
/** The menu sign, drawn: as a letter (☰) it sits too low in its circle. */
export const Bars = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
    <path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);
export const CrossMark = () => <Mark d="M6 6l12 12M18 6L6 18" />;

/** The key to press; with a touch screen the round ✓ / ✗ / ☰ buttons are shown instead. */
export function KeyCap({ btn }: { btn: Btn }) {
  const source = useInputSource();
  if (source === 'keyboard') return <span className="keycap">{keyLabel(KEYS[btn])}</span>;
  if (btn === 'a') return <span className="round yes">{source === 'touch' ? <CheckMark /> : 'A'}</span>;
  if (btn === 'b') return <span className="round no">{source === 'touch' ? <CrossMark /> : 'B'}</span>;
  if (btn === 'menu') return <span className="round"><Bars /></span>;
  return <span className="keycap">{{ up: '▲', down: '▼', left: '◀', right: '▶' }[btn]}</span>;
}

export const A = () => <KeyCap btn="a" />;
export const Bb = () => <KeyCap btn="b" />;
export const Qq = () => <KeyCap btn="menu" />;
export const LeftRight = () => (
  <>
    <KeyCap btn="left" /> <KeyCap btn="right" />
  </>
);

/** The menu button in the top-right corner (the same as pressing the menu key). */
export function MenuButton() {
  return (
    <button
      className="menu-button"
      aria-label="Menú"
      tabIndex={-1}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        press('menu');
        release('menu');
      }}
    >
      <Bars />
    </button>
  );
}

/** A panel over the game. */
export function Dialog({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.stopPropagation()}>
      <div className="panel dialog" role="dialog" aria-label={title}>
        <p className="dialog-title">{title}</p>
        {children}
      </div>
    </div>
  );
}
