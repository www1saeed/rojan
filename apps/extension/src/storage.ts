import { defaultSettings, parseSettings, type Settings } from './settings';

const KEY = 'settings';

/** Settings stay in this browser: "sync" would send them to the maker of the browser. */
export async function loadSettings(): Promise<Settings> {
  const defaults = defaultSettings(chrome.i18n.getUILanguage());
  try {
    return parseSettings((await chrome.storage.local.get(KEY))[KEY], defaults);
  } catch {
    return defaults;
  }
}

/** Returns whether the settings were stored. */
export const saveSettings = (settings: Settings): Promise<boolean> =>
  chrome.storage.local.set({ [KEY]: settings }).then(
    () => true,
    () => false,
  );
