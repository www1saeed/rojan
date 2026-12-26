import { expect, it } from 'vitest';
import { hrefOf, SHARE_SERVICES } from './services';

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
