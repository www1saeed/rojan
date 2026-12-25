import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { BROWSERS, manifestFor, OLDEST, STORE_TEXTS, type BrowserName } from './src/manifest';

const extensionFiles = (browser: BrowserName): Plugin => ({
  name: 'rojan-extension-files',
  generateBundle() {
    const emit = (fileName: string, content: object) =>
      this.emitFile({ type: 'asset', fileName, source: JSON.stringify(content, null, 2) });
    emit('manifest.json', manifestFor(browser));
    for (const [locale, { name, description }] of Object.entries(STORE_TEXTS)) {
      emit(`_locales/${locale}/messages.json`, {
        name: { message: name },
        description: { message: description },
      });
    }
  },
});

export default defineConfig(({ mode }) => {
  const browser = BROWSERS.find((name) => name === mode) ?? 'chrome';
  return {
    // Files of an extension are not at the root of a website.
    base: './',
    build: {
      outDir: `dist/${browser}`,
      target: browser + OLDEST[browser],
      license: { fileName: 'licenses.md' },
      // Everything is on the device already, and the polyfill would only be more code to review.
      modulePreload: false,
      rolldownOptions: {
        input: { popup: 'popup.html', background: 'src/background.ts' },
        output: {
          // The manifest names this file.
          entryFileNames: ({ name }) =>
            name === 'background' ? 'background.js' : 'assets/[name]-[hash].js',
        },
      },
    },
    plugins: [react(), extensionFiles(browser)],
  };
});
