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

/** What the website offers until the user chooses. */
export const USUAL_SERVICES: readonly ShareService[] = ['whatsapp', 'telegram', 'mail'];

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

/** No address can carry a picture, so on a computer it is pasted here. */
export const WEB_CHATS: Partial<Record<ShareService, string>> = {
  whatsapp: 'https://web.whatsapp.com/',
  telegram: 'https://web.telegram.org/',
  bale: 'https://web.bale.ai/',
  eitaa: 'https://web.eitaa.com/',
  threema: 'https://web.threema.com/',
};

/**
 * Their names on Android, the usual app first. The manifest of the app has to list them all. A name
 * with a colon stands for any app that takes such an address.
 */
export const SERVICE_APPS: Record<ShareService, readonly string[]> = {
  whatsapp: ['com.whatsapp', 'com.whatsapp.w4b'],
  telegram: ['org.telegram.messenger', 'org.telegram.messenger.web', 'org.thunderdog.challegram'],
  bale: ['ir.nasim'],
  eitaa: ['ir.eitaa.messenger'],
  threema: ['ch.threema.app', 'ch.threema.app.work'],
  sms: ['smsto:'],
  mail: ['mailto:'],
};
