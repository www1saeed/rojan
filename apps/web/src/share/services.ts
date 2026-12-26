import type { Locale } from '@rojan/localization';

/**
 * Services that take a long link with a text. Missing on purpose: Viber cuts everything after 200
 * characters, Facebook and LinkedIn drop what is behind the "#", and Rubika and Signal have no address
 * for this. The list of the system knows them if they are installed.
 */
export const SHARE_SERVICES = [
  'whatsapp',
  'telegram',
  'bale',
  'eitaa',
  'threema',
  'sms',
  'mail',
] as const;
export type ShareService = (typeof SHARE_SERVICES)[number];

/** What is offered until the user chooses. */
export const usualServices = (locale: Locale): readonly ShareService[] =>
  locale === 'fa'
    ? ['whatsapp', 'telegram', 'bale', 'eitaa', 'mail']
    : ['whatsapp', 'telegram', 'mail'];

/** An address that opens the service with the link already filled in. */
export function hrefOf(service: ShareService, title: string, url: string): string {
  const [name, address] = [encodeURIComponent(title), encodeURIComponent(url)];
  switch (service) {
    case 'whatsapp':
      return `https://wa.me/?text=${name}%0A${address}`;
    case 'telegram':
      return `https://t.me/share/url?url=${address}&text=${name}`;
    case 'bale':
      return `https://ble.ir/share/url?url=${address}&text=${name}`;
    case 'eitaa':
      return `https://eitaa.com/share/url?url=${address}&text=${name}`;
    case 'threema':
      return `https://threema.id/compose?text=${name}%0A${address}`;
    case 'sms':
      // This form is understood by both Android and the iPhone.
      return `sms:?&body=${name}%0A${address}`;
    case 'mail':
      return `mailto:?subject=${name}&body=${name}%0D%0A${address}`;
  }
}

/** No address can carry a picture. On a computer it is pasted here; on Android the app takes it. */
export const PICTURE_PLACES: Partial<
  Record<ShareService, { readonly web: string; readonly app: string }>
> = {
  whatsapp: { web: 'https://web.whatsapp.com/', app: 'com.whatsapp' },
  telegram: { web: 'https://web.telegram.org/', app: 'org.telegram.messenger' },
  bale: { web: 'https://web.bale.ai/', app: 'ir.nasim' },
  eitaa: { web: 'https://web.eitaa.com/', app: 'ir.eitaa.messenger' },
  threema: { web: 'https://web.threema.com/', app: 'ch.threema.app' },
};
