import { describe, expect, it } from 'vitest';
import { KEYS, buttonForKey, keyLabel } from '../system/keys';
import { fitStage } from '../system/stage';
import { DEFAULT_SETTINGS, loadSettings, loadValue, saveSettings, saveValue } from '../game/save';

describe('keys', () => {
  it('gives every button its own key', () => {
    expect(new Set(Object.values(KEYS)).size).toBe(Object.keys(KEYS).length);
    expect(buttonForKey('Q')).toBe('menu');
    expect(buttonForKey('z')).toBeNull();
    expect(keyLabel(' ')).toBe('Espacio');
  });
});

describe('stage', () => {
  it('always fits into the window', () => {
    for (const [w, h] of [[390, 844], [844, 390], [768, 1024], [1920, 1080], [320, 568]]) {
      const s = fitStage(w, h);
      expect(s.w * s.scale).toBeLessThanOrEqual(w + 1);
      expect(s.h * s.scale).toBeLessThanOrEqual(h + 1);
    }
  });
});

describe('settings', () => {
  it('start with the defaults and are remembered', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    saveSettings({ sound: false, upper: true });
    expect(loadSettings()).toEqual({ sound: false, upper: true });
    saveValue('ajustes.v1', 'roto');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    expect(loadValue('nada')).toBeNull();
  });
});
