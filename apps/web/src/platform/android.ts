import { App } from '@capacitor/app';
import { goBack } from './back';
import type { Platform } from './types';

export const platform: Platform = {
  showsOffline: false,
  start() {
    void App.addListener('backButton', ({ canGoBack }) =>
      goBack([...document.querySelectorAll('dialog')], canGoBack, {
        back: () => window.history.back(),
        leave: () => void App.minimizeApp(),
      }),
    );
  },
};
