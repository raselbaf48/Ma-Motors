import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        manifest: {
          id: '/',
          name: 'Ma Motors',
          short_name: 'Ma Motors',
          description:
            'Ma Motors - Quality Pre-Owned & Reconditioned Motorcycle Showroom. Real-time stock inventory, purchases, sales and customer inquiries.',
          theme_color: '#020617',
          background_color: '#020617',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          // Lets Chrome detect the installed Android app
          // (navigator.getInstalledRelatedApps) so the download block can
          // hide itself on devices that already have the app. Verified
          // through /.well-known/assetlinks.json.
          prefer_related_applications: false,
          related_applications: [
            {
              platform: 'play',
              id: 'baf.mamotors.app',
              url: 'https://play.google.com/store/apps/details?id=baf.mamotors.app',
            },
          ],
          icons: [
            {src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any'},
            {src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any'},
            {src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'},
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          // Prompt mode: the new SW waits until the user taps
          // "Update Now" on the full-screen overlay (see main.tsx).
          skipWaiting: false,
          clientsClaim: true,
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,svg,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365},
                cacheableResponse: {statuses: [0, 200]},
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365},
                cacheableResponse: {statuses: [0, 200]},
              },
            },
          ],
        },
        devOptions: {enabled: false, type: 'module'},
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
