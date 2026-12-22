import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'icon.svg',
          'offline.html',
          'sitemap.xml',
          'robots.txt',
          'screenshots/wide-home.png',
          'screenshots/wide-catalog.png',
          'screenshots/narrow-mobile.png',
          '.well-known/assetlinks.json',
          '.well-known/apple-app-site-association',
          'privacy-policy.html',
        ],
        manifest: {
          id: '/',
          name: 'قطعة | بوصلة قطع غيار السيارات والتشاليح',
          short_name: 'قطعة',
          description: 'سوق إعلانات التشاليح وسكراب المعادن والشاحنات والسيارات مع البحث الصوتي والضمان وخدمة أسعفني',
          theme_color: '#0c0d12',
          background_color: '#0c0d12',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone'],
          prefer_related_applications: false,
          related_applications: [
            {
              platform: 'play',
              url: 'https://play.google.com/store/apps/details?id=app.run.europe_west2.ais_pre_sd6cv2b4z5hu6hs3umq6jy_830735652794.twa',
              id: 'app.run.europe_west2.ais_pre_sd6cv2b4z5hu6hs3umq6jy_830735652794.twa',
            },
          ],
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          scope_extensions: [
            {
              origin: 'https://remix-remix-remix-qitah-parts-compass-8459.ai.studio',
              type: 'origin',
            },
            {
              origin: 'https://ais-pre-sd6cv2b4z5hu6hs3umq6jy-830735652794.europe-west2.run.app',
              type: 'origin',
            },
            {
              origin: 'https://qitahpartscompass.cloud',
              type: 'origin',
            },
          ],
          lang: 'ar',
          dir: 'rtl',
          categories: ['shopping', 'business', 'navigation', 'utilities', 'travel', 'lifestyle'],
          handle_links: 'preferred',
          launch_handler: {
            client_mode: ['navigate-existing', 'auto'],
          },
          edge_side_panel: {
            preferred_width: 440,
          },
          share_target: {
            action: '/',
            method: 'GET',
            params: {
              title: 'title',
              text: 'q',
              url: 'url',
            },
          },
          protocol_handlers: [
            {
              protocol: 'web+qitah',
              url: '/?q=%s',
            },
          ],
          file_handlers: [
            {
              action: '/',
              accept: {
                'application/json': ['.json'],
                'text/plain': ['.txt', '.csv'],
              },
            },
          ],
          screenshots: [
            {
              src: '/screenshots/wide-home.png',
              sizes: '1280x720',
              type: 'image/png',
              form_factor: 'wide',
              label: 'الواجهة الرئيسية وبوصلة قطع الغيار في منصة قطعة',
            },
            {
              src: '/screenshots/wide-catalog.png',
              sizes: '1280x720',
              type: 'image/png',
              form_factor: 'wide',
              label: 'سوق إعلانات التشاليح والسكراب وقطع الغيار المفحوصة',
            },
            {
              src: '/screenshots/narrow-mobile.png',
              sizes: '720x1280',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'تصفح منصة قطعة من الجوال مع البحث الصوتي وخدمة أسعفني',
            },
          ],
          shortcuts: [
            {
              name: 'أسعفني والبوصلة',
              short_name: 'أسعفني',
              description: 'طلب سطحة أو أقرب بنشر وورشة عبر البوصلة الحية',
              url: '/#rescue-compass',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'سوق الإعلانات',
              short_name: 'الإعلانات',
              description: 'تصفح إعلانات التشاليح والسكراب والسيارات',
              url: '/#classifieds',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'كتالوج القطع المفحوصة',
              short_name: 'القطع',
              description: 'استعراض قطع الغيار المفحوصة برقم الهيكل',
              url: '/#catalog',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['assets/aistudio/**'],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//, /^\/\.well-known\//, /^\/__\//, /^\/offline\.html$/, /^\/privacy-policy/, /^\/privacy$/, /^\/delete-account/],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
