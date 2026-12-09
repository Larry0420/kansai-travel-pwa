import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    optimizeDeps: {
    exclude: ['maplibre-gl'],
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'pwa-icon.svg',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'assets/maps/*.png',
        'assets/docs/*.pdf',
        'map/*.pmtiles',
      ],
      manifest: {
        name: '關西自由行離線指南 2026',
        short_name: '關西旅伴',
        description: '2026/11/30–12/5 關西（大阪・京都・神戶六甲・和歌山）離線行程、互動地圖與預訂工具 PWA',
        theme_color: '#1B365D',
        background_color: '#F8F6F1',
        display: 'standalone',
        // @ts-expect-error orientation is valid in W3C manifest but missing from ManifestOptions
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        lang: 'zh-HK',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/pwa-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 100 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,pdf,woff2,pmtiles}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/tiles\.openfreemap\.org\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'openfreemap-vector-tiles',
              expiration: {
                maxEntries: 1200,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
});
