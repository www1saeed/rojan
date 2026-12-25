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

export default defineConfig(({ mode }) => ({
  // Relative URLs work both on a custom domain and below a GitHub Pages project path.
  base: './',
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
    license: { fileName: 'licenses/libraries.md' },
  },
  plugins: [
    react(),
    brandHtml(),
    VitePWA({
      // The Android app contains all files and is updated as a whole.
      disable: mode === 'android',
      // A new version waits until the user accepts it.
      registerType: 'prompt',
      injectRegister: null,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'licenses/*'],
        globIgnores: ['notification-click.js'],
        importScripts: ['notification-click.js'],
        // The pictures of the history are large, so each is kept only after it has been shown.
        runtimeCaching: [
          {
            urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.endsWith('.webp'),
            handler: 'CacheFirst',
            options: { cacheName: 'pictures', expiration: { maxEntries: 40 } },
          },
        ],
      },
      manifest: {
        name: `${brand.name} · ${brand.nativeName}`,
        short_name: brand.name,
        description: brand.description,
        theme_color: brand.themeColor,
        background_color: brand.backgroundColor,
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}));
