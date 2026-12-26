import { platform } from '@platform';
import { useEffect, useState } from 'react';
import { useApp } from '../context';
import { SERVICE_APPS, SHARE_SERVICES, USUAL_SERVICES, type ShareService } from './services';

const { apps } = platform;
/** What was found last, so that the list does not appear empty at first. */
let last: readonly string[] = [];

/** The services that can be offered here, and those of them that the user wants. */
export function useServices() {
  const { shareWith } = useApp().settings;
  const [found, setFound] = useState(last);
  useEffect(() => {
    if (!apps) return;
    let wanted = true;
    const look = () =>
      void apps.installed(Object.values(SERVICE_APPS).flat()).then(
        (names) => {
          last = names;
          if (wanted) setFound(names);
        },
        // Then only the list of the system is left.
        () => undefined,
      );
    look();
    // Somebody may come back from installing one.
    document.addEventListener('visibilitychange', look);
    return () => {
      wanted = false;
      document.removeEventListener('visibilitychange', look);
    };
  }, []);

  /** The app of a service, if there is one and it can be asked for by name. */
  const appOf = (service: ShareService): string | undefined =>
    SERVICE_APPS[service].find((name) => found.includes(name) && !name.endsWith(':'));
  // On Android, whoever has installed a messenger uses it; a browser does not know that.
  const wanted = shareWith ?? (apps ? SHARE_SERVICES : USUAL_SERVICES);
  const available = apps
    ? SHARE_SERVICES.filter((service) => SERVICE_APPS[service].some((name) => found.includes(name)))
    : SHARE_SERVICES;
  return {
    /** Also those that are not installed, so that a change of another one does not forget them. */
    wanted,
    available,
    offered: available.filter((service) => wanted.includes(service)),
    appOf,
  };
}
