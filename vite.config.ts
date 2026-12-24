import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { CSP } from './csp';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // `npm run dev:movil`: https on the home network, because phones only give the camera and
    // microphone to https pages (the certificate is self-made, so the phone shows a warning once).
    mode === 'movil' && basicSsl(),
    {
      // Only in the build: the development server needs its own live-reload connection.
      name: 'csp',
      apply: 'build' as const,
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' as const },
      ],
    },
  ],
  // Relative base so the production build works from any folder or static host.
  base: './',
  build: {
    assetsInlineLimit: 0, // no data: URLs, the policy above doesn't allow them
    modulePreload: false, // its fallback for old browsers uses fetch
  },
  test: {
    environment: 'node',
  },
}));
