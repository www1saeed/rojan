import '@fontsource-variable/vazirmatn';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Popup } from './Popup';
import './popup.css';
import { loadSettings } from './storage';

// Without the settings, the popup would first appear in another language.
const initial = await loadSettings();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Popup initial={initial} now={new Date()} />
  </StrictMode>,
);
