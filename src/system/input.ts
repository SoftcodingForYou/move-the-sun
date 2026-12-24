// One tiny input system for keyboard, touch buttons and gamepads (a shorter version of Vozimón's:
// no key rebinding and no text typing).

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { buttonForKey, normalizeKey, type Btn, type DirBtn } from './keys';

export type { Btn, DirBtn } from './keys';

export interface InputEvt {
  btn: Btn;
  repeat: boolean;
}

type Handler = (e: InputEvt) => void;
export type InputSource = 'keyboard' | 'touch' | 'pad';

const DIRS: string[] = ['up', 'down', 'left', 'right'] satisfies DirBtn[];
const held = new Set<Btn>();
let handlers: { h: Handler; layer: number; seq: number }[] = [];
let seq = 0;
let started = false;
const firstInteraction: (() => void)[] = [];

// ------------------------------------------------------------ keyboard, touch or gamepad?

const isTouchDevice = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
let source: InputSource = isTouchDevice() ? 'touch' : 'keyboard';
const sourceListeners = new Set<() => void>();

function setSource(s: InputSource) {
  if (s === source) return;
  source = s;
  sourceListeners.forEach((l) => l());
}

const subscribeSource = (l: () => void) => {
  sourceListeners.add(l);
  return () => void sourceListeners.delete(l);
};

/** Whether the player is using a keyboard, the touch screen or a gamepad. */
export const useInputSource = () => useSyncExternalStore(subscribeSource, () => source);

// ------------------------------------------------------------ dispatching

function dispatch(e: InputEvt) {
  if (!handlers.length) return;
  let top = handlers[0];
  for (const h of handlers) if (h.layer > top.layer || (h.layer === top.layer && h.seq > top.seq)) top = h;
  top.h(e);
}

function interacted() {
  while (firstInteraction.length) firstInteraction.shift()!();
}

/** Run something on the first key press / touch (e.g. to unlock audio). */
export function onFirstInteraction(fn: () => void) {
  firstInteraction.push(fn);
}

/** Virtual buttons (touch screen / gamepad). */
export function press(btn: Btn, src: InputSource = 'touch') {
  interacted();
  setSource(src);
  const repeat = held.has(btn);
  held.add(btn);
  dispatch({ btn, repeat });
}

export function release(btn: Btn) {
  held.delete(btn);
}

export const isHeld = (btn: Btn) => held.has(btn);

export function pushHandler(h: Handler, layer = 0): () => void {
  const entry = { h, layer, seq: ++seq };
  handlers.push(entry);
  return () => {
    handlers = handlers.filter((x) => x !== entry);
  };
}

/** Listen to input while mounted. Higher layers win (menus over the game). */
export function useInput(handler: Handler, layer = 0, active = true) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active) return;
    return pushHandler((e) => ref.current(e), layer);
  }, [active, layer]);
}

// ------------------------------------------------------------ keyboard and gamepad

const keyHeld = new Map<string, Btn>(); // physical key -> the button it pressed (released on keyup)

function onKeyDown(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  interacted();
  setSource('keyboard');
  const btn = buttonForKey(e.key);
  if (!btn) return;
  e.preventDefault();
  const wasHeld = held.has(btn);
  keyHeld.set(normalizeKey(e.key), btn);
  held.add(btn);
  if (!DIRS.includes(btn) && (e.repeat || wasHeld)) return; // only the arrows auto-repeat
  dispatch({ btn, repeat: e.repeat });
}

function onKeyUp(e: KeyboardEvent) {
  const k = normalizeKey(e.key);
  const btn = keyHeld.get(k);
  keyHeld.delete(k);
  if (btn) held.delete(btn);
}

function clearAll() {
  held.clear();
  keyHeld.clear();
}

// Standard mapping: A = button 0, B = button 1, menu = Start, d-pad / left stick.
const padPrev: Partial<Record<Btn, boolean>> = {};
function pollGamepads() {
  const gp = Array.from(navigator.getGamepads?.() ?? []).find((p) => p?.connected);
  if (gp) {
    const btn = (i: number) => !!gp.buttons[i]?.pressed;
    const ax = gp.axes[0] ?? 0;
    const ay = gp.axes[1] ?? 0;
    const now: Record<Btn, boolean> = {
      a: btn(0),
      b: btn(1),
      menu: btn(9),
      up: btn(12) || ay < -0.5,
      down: btn(13) || ay > 0.5,
      left: btn(14) || ax < -0.5,
      right: btn(15) || ax > 0.5,
    };
    for (const k of Object.keys(now) as Btn[]) {
      if (now[k] && !padPrev[k]) press(k, 'pad');
      if (!now[k] && padPrev[k]) release(k);
      padPrev[k] = now[k];
    }
  }
  requestAnimationFrame(pollGamepads);
}

export function startInput() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearAll);
  window.addEventListener('pointerdown', (e) => {
    interacted();
    if (e.pointerType === 'touch') setSource('touch');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearAll();
  });
  requestAnimationFrame(pollGamepads);
}
