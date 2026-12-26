import { expect, it } from 'vitest';
import { targetsFor } from './targets';

it('hands the title and the whole link to every service', () => {
  const title = 'شام & "Dinner" #1';
  const url = 'https://rojan.1irani.com/fa/event/#eyJ2IjoxfQ_-';
  const [whatsApp, telegram, mail] = targetsFor(title, url).map(({ href }) => new URL(href));
  expect(whatsApp!.searchParams.get('text')).toBe(`${title}\n${url}`);
  expect(telegram!.searchParams.get('url')).toBe(url);
  expect(telegram!.searchParams.get('text')).toBe(title);
  expect(mail!.searchParams.get('subject')).toBe(title);
  expect(mail!.searchParams.get('body')).toBe(`${title}\r\n${url}`);
});
