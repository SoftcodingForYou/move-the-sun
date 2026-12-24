// The rules the browser enforces on the built page: it may load the game's own files and nothing
// else, and it may not open any connection (`connect-src 'none'`: no fetch, XHR, WebSocket, beacon).
// Children play this: no picture, sound or usage data may leave the device. Don't loosen it.

export const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self'",
  "manifest-src 'self'",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ');
