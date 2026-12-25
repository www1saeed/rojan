import { badgeAt, nextDayStart } from './badge';
import { zoneOf } from './settings';
import { loadSettings } from './storage';

async function update(): Promise<void> {
  const settings = await loadSettings();
  const now = new Date();
  const { text, color, title } = badgeAt(now, settings);
  await Promise.all([
    chrome.action.setBadgeText({ text }),
    chrome.action.setBadgeBackgroundColor({ color }),
    chrome.action.setBadgeTextColor({ color: '#ffffff' }),
    chrome.action.setTitle({ title }),
    chrome.alarms.create('day', { when: nextDayStart(now, zoneOf(settings)) }),
    // No event tells that the time zone of the device or its clock has changed.
    chrome.alarms.create('check', { periodInMinutes: 30 }),
  ]);
}

/** One after the other, so that an older one cannot finish last. */
let running = Promise.resolve();
const renew = () => {
  running = running.then(update).catch((error: unknown) => console.error(error));
};

// The browser stops this program when it has nothing to do, and starts it again for these events.
chrome.runtime.onInstalled.addListener(renew);
chrome.runtime.onStartup.addListener(renew);
chrome.alarms.onAlarm.addListener(renew);
chrome.storage.onChanged.addListener(renew);
// Also when the extension has been turned on again, for which there is no event.
renew();
