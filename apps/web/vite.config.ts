import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import brand from '../../config/brand.json' with { type: 'json' };

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const brandHtml = (): Plugin => ({
  name: 'rojan-brand-html',
  transformIndexHtml: {
    order: 'pre',
    handler: (html, { server }) => ({
      html: html
        .replaceAll('%BRAND_NAME%', brand.name)
        .replaceAll('%BRAND_DESCRIPTION%', brand.description),
      // The dev server needs inline scripts, so the policy applies to builds only.
      tags: server
        ? []
        : [
            {
              tag: 'meta',
              attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
              injectTo: 'head-prepend',
            },
          ],
    }),
  },
});

export default defineConfig(({ mode, isSsrBuild }) => ({
  // The pages of the website are in folders, so they need to know where it begins. BASE_PATH is for a
  // website below a path, such as "/rojan/". The app has one page only.
  base: mode === 'android' ? './' : (process.env.BASE_PATH ?? '/'),
  resolve: {
    alias: {
      '@platform': fileURLToPath(
        new URL(`./src/platform/${mode === 'android' ? 'android' : 'web'}.ts`, import.meta.url),
      ),
    },
  },
  build: {
    outDir: mode === 'android' ? 'dist-android' : 'dist',
    // Shown on the page about Rojan.
    license: isSsrBuild ? false : { fileName: 'licenses/libraries.md' },
    copyPublicDir: !isSsrBuild,
    // Tells the program that writes the pages which files they need.
    manifest: mode !== 'android' && !isSsrBuild,
  },
  plugins: [
    react(),
    brandHtml(),
    VitePWA({
      // The Android app contains all files and is updated as a whole.
      disable: mode === 'android' || Boolean(isSsrBuild),
      // A new version waits until the user accepts it.
      registerType: 'prompt',
      injectRegister: null,
      workbox: {
        // Without a connection, and on the next visit, every address gets this empty page. The start
        // page already has a text, in Persian.
        manifestTransforms: [
          (entries) => ({
            manifest: entries.map((entry) =>
              entry.url === 'index.html' ? { ...entry, url: 'app.html' } : entry,
            ),
          }),
        ],
        navigateFallback: 'app.html',
        // Files such as the map of the website are not views of the app.
        // A shared text behind the "?" can end like the name of a file.
        navigateFallbackDenylist: [/^[^?]*\.\w+$/],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'licenses/*'],
        globIgnores: [
          'notification-click.js',
          'leave-old-version.js',
          'share.png',
          'apple-touch-icon.png',
          // Only the greeting cards need these.
          '**/{noto-nastaliq,markazi,lalezar,playfair,dancing}*.woff2',
        ],
        importScripts: ['notification-click.js', 'leave-old-version.js'],
        // The pictures of the history are large, so each is kept only after it has been shown.
        runtimeCaching: [
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.endsWith('.webp'),
            handler: 'CacheFirst',
            options: { cacheName: 'pictures', expiration: { maxEntries: 40 } },
          },
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.endsWith('.woff2'),
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 20 } },
          },
        ],
      },
      manifest: {
        name: `${brand.name} · ${brand.nativeName}`,
        short_name: brand.nativeName,
        lang: 'fa',
        dir: 'rtl',
        // The same in all languages, so that the browser takes them for one app.
        id: process.env.BASE_PATH ?? '/',
        description: brand.description,
        theme_color: brand.themeColor,
        background_color: brand.backgroundColor,
        display: 'standalone',
        start_url: '.',
        scope: '.',
        // The service worker answers, so the text does not leave the device. See into/shared.ts.
        share_target: {
          action: '.',
          method: 'GET',
          params: { title: 'shared-title', text: 'shared-text', url: 'shared-url' },
        },
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}));
