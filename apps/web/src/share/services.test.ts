import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { hrefOf, SERVICE_APPS, SHARE_SERVICES } from './services';

it('hands the title and the whole link to every service', () => {
  const title = 'شام & "Dinner" #1';
  const url = 'https://rojan.1irani.com/fa/event/#eyJ2IjoxfQ_-';
  for (const service of SHARE_SERVICES) {
    const { searchParams, hash } = new URL(hrefOf(service, title, url));
    const all = [...searchParams.values()].join(' ');
    expect(all, service).toContain(title);
    expect(all, service).toContain(url);
    expect(hash).toBe('');
  }
});

it('looks only for apps that the manifest of the Android app names', () => {
  const path = '../../../android/android/app/src/main/AndroidManifest.xml';
  const manifest = readFileSync(new URL(path, import.meta.url), 'utf8');
  for (const name of Object.values(SERVICE_APPS).flat()) {
    expect(manifest).toContain(name.endsWith(':') ? `scheme="${name.slice(0, -1)}"` : `"${name}"`);
  }
});
