import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { manifest, STORE_TEXTS } from './src/manifest';

const extensionFiles = (): Plugin => ({
  name: 'rojan-extension-files',
  generateBundle() {
    const emit = (fileName: string, content: object) =>
      this.emitFile({ type: 'asset', fileName, source: JSON.stringify(content, null, 2) });
    emit('manifest.json', manifest);
    for (const [locale, { name, description }] of Object.entries(STORE_TEXTS)) {
      emit(`_locales/${locale}/messages.json`, {
        name: { message: name },
        description: { message: description },
      });
    }
  },
});

export default defineConfig({
  // Files of an extension are not at the root of a website.
  base: './',
  build: {
    outDir: 'dist',
    target: 'chrome123',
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
  plugins: [react(), extensionFiles()],
});
