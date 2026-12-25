import '@fontsource-variable/vazirmatn/wght.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { platform } from '@platform';
import { App, prepare } from './App';
import { startRouting } from './browser-state';
import { placeOf } from './pages/addresses';
import { firstSettings } from './settings';
import './styles.css';

const here = () => placeOf(window.location.pathname, window.location.hash);
const read = () => firstSettings(() => window.localStorage, here().locale);

const settings = read();
platform.start();
startRouting(() => read().locale);
// Until then, the page shows the text that it was written with.
void prepare(here().view).then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App initial={settings} />
    </StrictMode>,
  ),
);
