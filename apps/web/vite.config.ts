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
        .replaceAll('%BRAND_DESCRIPTION%', brand.description)
        .replaceAll('%BRAND_THEME_COLOR%', brand.themeColor),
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

export default defineConfig({
  // Relative URLs work both on a custom domain and below a GitHub Pages project path.
  base: './',
  plugins: [
    react(),
    brandHtml(),
    VitePWA({
      // A new version waits until the user accepts it.
      registerType: 'prompt',
      injectRegister: null,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['notification-click.js'],
        importScripts: ['notification-click.js'],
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
});
