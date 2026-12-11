import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Layer 3 — PWA shell.
// base './' keeps every asset path relative, so the same `dist/` works
// on any web host AND inside the Capacitor Android WebView.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // the app shows an "Update available" toast
      injectRegister: null, // registered manually in src/platform/pwa.ts (web only)
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'VALLUVAM – Catch the Kural',
        short_name: 'VALLUVAM',
        description: 'Learn Thirukkural by catching the words in the right order.',
        lang: 'ta',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#2a1a0c',
        background_color: '#2a1a0c',
        categories: ['education', 'games', 'kids'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Everything (JS, Tamil fonts, icons) is precached → fully playable offline.
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,glb}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // 1330 narrations are too much to download up front: keep each one once it has been heard
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('.mp3'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'narration',
              // never remember a "file not found" page as audio
              cacheableResponse: { statuses: [200], headers: { 'content-type': 'audio/mpeg' } },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
  },
});
