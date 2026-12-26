import { deviceOf } from '../install/device';
import type { Installer } from './types';

/** Chrome, Edge and others hand this over when they can install the website. Safari never does. */
interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

let prompt: InstallPrompt | undefined;
const listeners = new Set<() => void>();
const changed = (next: InstallPrompt | undefined) => {
  prompt = next;
  for (const listener of listeners) listener();
};

/** Has to run early, because the browser says it only once. */
export function listenForPrompt(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    changed(event as InstallPrompt);
  });
  window.addEventListener('appinstalled', () => changed(undefined));
}

export const webInstaller: Installer = {
  device: () => deviceOf(navigator.userAgent, navigator.maxTouchPoints),
  installed: () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    // Older versions of iOS
    (navigator as { standalone?: boolean }).standalone === true,
  canAsk: () => prompt !== undefined,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  async ask() {
    const current = prompt;
    // It can be used once only.
    changed(undefined);
    await current?.prompt();
  },
};
