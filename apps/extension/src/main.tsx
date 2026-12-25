import '@fontsource-variable/vazirmatn';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Popup } from './Popup';
import './popup.css';
import { defaultSettings } from './settings';

const settings = defaultSettings(chrome.i18n.getUILanguage());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Popup settings={settings} now={new Date()} />
  </StrictMode>,
);
