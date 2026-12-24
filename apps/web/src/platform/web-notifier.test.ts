import { afterEach, expect, it, vi } from 'vitest';
import { webNotifier } from './web-notifier';

afterEach(() => vi.unstubAllGlobals());

function browser(registration: object | undefined) {
  const plain = vi.fn();
  class FakeNotification {
    static permission = 'granted';
    constructor(title: string) {
      plain(title);
    }
  }
  vi.stubGlobal('window', { Notification: FakeNotification });
  vi.stubGlobal('Notification', FakeNotification);
  vi.stubGlobal('navigator', {
    serviceWorker: { getRegistration: () => Promise.resolve(registration) },
  });
  return plain;
}

it('uses the service worker once it is active', async () => {
  const show = vi.fn(() => Promise.resolve());
  const plain = browser({ active: {}, showNotification: show });
  await webNotifier.show('A', {});
  expect(show).toHaveBeenCalledWith('A', {});
  expect(plain).not.toHaveBeenCalled();
});

it('uses a plain notification while the service worker is not active yet', async () => {
  const plain = browser({ active: null, showNotification: () => Promise.reject(new TypeError()) });
  await webNotifier.show('A', {});
  expect(plain).toHaveBeenCalledWith('A');
});

it('does not fail if the browser refuses a notification', async () => {
  browser({ active: {}, showNotification: () => Promise.reject(new TypeError()) });
  await expect(webNotifier.show('A', {})).resolves.toBeUndefined();
});
