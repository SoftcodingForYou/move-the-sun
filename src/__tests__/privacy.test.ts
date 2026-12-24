// Children play this game: no picture, sound or usage data may leave the device.
// The built page can't open connections at all (csp.ts). These checks also keep the means out of the code.

import { describe, expect, it } from 'vitest';
import { CSP } from '../../csp';
import html from '../../index.html?raw';

const sources = import.meta.glob<string>(['../**/*.{ts,tsx,css}', '!../__tests__/**'], { query: '?raw', import: 'default', eager: true });

const FORBIDDEN: [string, RegExp][] = [
  ['network requests', /\bfetch\s*\(|XMLHttpRequest|WebSocket|WebTransport|EventSource|sendBeacon|RTCPeerConnection/],
  ['speech recognition (it may send the voice to Google or Apple)', /SpeechRecognition/],
  ['recording', /MediaRecorder|captureStream|ImageCapture/],
  ['turning a canvas into a file', /toDataURL|toBlob|convertToBlob|createObjectURL/],
  ['addresses on the internet', /https?:\/\/(?!www\.w3\.org)/],
];

describe('privacy', () => {
  it('looks at the source files', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(8);
  });

  for (const [what, pattern] of FORBIDDEN) {
    it(`has no ${what}`, () => {
      const found = Object.entries(sources).filter(([, code]) => pattern.test(code));
      expect(found.map(([file]) => file)).toEqual([]);
    });
  }

  it('stores things in one place only', () => {
    const found = Object.entries(sources).filter(([, code]) => /\blocalStorage\s*[.;[]|sessionStorage|indexedDB|document\.cookie/.test(code));
    expect(found.map(([file]) => file)).toEqual(['../game/save.ts']);
  });

  it('loads nothing from other sites', () => {
    expect(html).not.toMatch(/(src|href)="(https?:)?\/\//);
  });

  it('lets the built page open no connection', () => {
    expect(CSP).toContain("connect-src 'none'");
    expect(CSP).toContain("default-src 'none'");
    expect(CSP).not.toMatch(/https?:|\*|unsafe/);
  });
});
