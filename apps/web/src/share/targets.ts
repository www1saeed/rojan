export interface ShareTarget {
  readonly id: 'WhatsApp' | 'Telegram' | 'mail';
  readonly href: string;
}

/** Addresses that open an app or its website with the link already filled in. */
export function targetsFor(title: string, url: string): readonly ShareTarget[] {
  const [name, address] = [encodeURIComponent(title), encodeURIComponent(url)];
  return [
    { id: 'WhatsApp', href: `https://wa.me/?text=${name}%0A${address}` },
    { id: 'Telegram', href: `https://t.me/share/url?url=${address}&text=${name}` },
    { id: 'mail', href: `mailto:?subject=${name}&body=${name}%0D%0A${address}` },
  ];
}
