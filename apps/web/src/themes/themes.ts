import type { Occasion } from '../cards/motif';
import type { MotifId } from '../cards/motifs';
import type { ThemeGroup } from './groups';

/** For a light and a dark screen. */
type Pair = readonly [light: string, dark: string];
interface Hue {
  /** What can be used or is chosen. */
  readonly strong: Pair;
  readonly soft: Pair;
  readonly ground: Pair;
}
const hue = (strong: Pair, soft: Pair, ground: Pair): Hue => ({ strong, soft, ground });
export const HUES = {
  orange: hue(['#a34700', '#ffab5c'], ['#ffe6cf', '#42260f'], ['#fff6ec', '#17101a']),
  pink: hue(['#a8265f', '#ff9cc2'], ['#fde4ee', '#43202f'], ['#fff6fa', '#1a1016']),
  red: hue(['#a81f2d', '#ff9a94'], ['#fbe3e2', '#451c20'], ['#fdf6f4', '#190f11']),
  green: hue(['#1f6b34', '#8ddb98'], ['#def3e0', '#1b3a22'], ['#f6fbf3', '#0f1711']),
  blue: hue(['#1f5494', '#93bdf8'], ['#e1ecfb', '#1b3253'], ['#f5f9fe', '#0e151f']),
  violet: hue(['#6740a6', '#c5aaf6'], ['#ece4fa', '#33254e'], ['#faf7fe', '#14101c']),
  gold: hue(['#7d5600', '#f0c05a'], ['#fbeccb', '#3b2d10'], ['#fefaf0', '#17130b']),
} as const;

interface Hero {
  /** From the text to the picture. */
  readonly from: string;
  readonly to: string;
  readonly ink: string;
  readonly accent: string;
}
const hero = (from: string, to: string, ink = '#ffffff', accent = '#ffe08a'): Hero => ({
  from,
  to,
  ink,
  accent,
});

/** When a theme applies. Holidays come from the calendar data, by their IDs. */
export interface Days {
  readonly events?: readonly string[];
  /** Days that are not in the calendar data, because they are customs: month and day. */
  readonly gregorian?: readonly (readonly [month: number, day: number])[];
  /** Month, first and last day. */
  readonly solar?: readonly [month: number, first: number, last: number];
  /** A whole month. */
  readonly lunar?: number;
  /** Birthdays or anniversaries among the user's own events. */
  readonly person?: 'birthday' | 'anniversary';
}

export interface Theme {
  readonly group: ThemeGroup;
  readonly days: Days;
  /** Black instead of a color, without anything festive. */
  readonly still?: true;
  /** Lasts for weeks. Outside its own holidays, a single day comes first, whatever its group is. */
  readonly season?: true;
  /** Has a title of its own instead of the name in the calendar. */
  readonly titled?: true;
  readonly hue: keyof typeof HUES;
  readonly hero: Hero;
  /** Part of a card motif, from this height on. */
  readonly art: readonly [motif: MotifId, palette: number, top: number] | 'bonfire';
  readonly card?: Occasion;
  readonly page?: 'nowruz' | 'ramadan';
}

const STILL = hero('#0b0b0d', '#17181d', '#f1f1f3', '#d9c9a3');

export const THEMES = {
  ashura: {
    group: 'mourning',
    days: { events: ['ir-tasua', 'ir-ashura'] },
    still: true,
    hue: 'red',
    hero: STILL,
    art: ['candle', 0, 700],
  },
  mourning: {
    group: 'mourning',
    days: {
      events: [
        'ir-arbaeen',
        'ir-safar-28',
        'ir-imam-reza-martyrdom',
        'ir-imam-askari-martyrdom',
        'ir-fatima-martyrdom',
        'ir-martyrdom-of-fatima-al-zahra-another-tradition',
        'ir-wounding-of-imam-ali',
        'ir-imam-ali-martyrdom',
        'ir-imam-sadiq-martyrdom',
        'ir-martyrdom-of-imam-sajjad',
        'ir-martyrdom-of-imam-sajjad-another-tradition',
        'ir-martyrdom-of-imam-hasan-another-tradition',
        'ir-martyrdom-of-imam-hadi',
        'ir-martyrdom-of-imam-kazim',
        'ir-martyrdom-of-imam-jawad',
        'ir-martyrdom-of-imam-baqir',
        'ir-death-of-fatima-masumeh',
        'ir-death-of-zaynab',
        'ir-death-of-umm-al-banin',
        'ir-death-of-khadija',
      ],
    },
    still: true,
    hue: 'gold',
    hero: STILL,
    art: ['candle', 0, 700],
  },
  qadr: {
    group: 'religious',
    days: {
      events: ['ir-qadr-night-19-ramadan', 'ir-qadr-night-21-ramadan', 'ir-qadr-night-23-ramadan'],
    },
    hue: 'blue',
    hero: hero('#0a1230', '#1b2757'),
    art: ['mosque', 0, 560],
    page: 'ramadan',
  },
  fitr: {
    group: 'religious',
    days: { events: ['ir-eid-al-fitr', 'ir-eid-al-fitr-2'] },
    hue: 'green',
    hero: hero('#06332c', '#0d5647'),
    art: ['mosque', 2, 560],
    card: 'fitr',
  },
  adha: {
    group: 'religious',
    days: { events: ['ir-eid-al-adha'] },
    hue: 'blue',
    hero: hero('#0b1f45', '#17427a'),
    art: ['mosque', 0, 560],
    card: 'adha',
  },
  ghadir: {
    group: 'religious',
    days: { events: ['ir-eid-al-ghadir', 'ir-day-of-mubahala'] },
    hue: 'green',
    hero: hero('#0a3b34', '#14604f'),
    art: ['mosque', 2, 560],
    card: 'ghadir',
  },
  holyBirth: {
    group: 'religious',
    days: {
      events: [
        'ir-prophet-birthday',
        'ir-birth-of-the-prophet-muhammad-sunni-tradition',
        'ir-mabath',
        'ir-mid-shaban',
        'ir-imam-ali-birthday',
        'ir-birth-of-imam-hasan',
        'ir-birth-of-imam-husayn',
        'ir-birth-of-imam-sajjad',
        'ir-birth-of-imam-baqir',
        'ir-birth-of-imam-baqir-another-tradition',
        'ir-birth-of-imam-kazim',
        'ir-birth-of-imam-reza',
        'ir-birth-of-imam-jawad',
        'ir-birth-of-imam-hadi',
        'ir-birth-of-imam-hasan-al-askari',
        'ir-birth-of-abbas-ibn-ali',
        'ir-birth-of-ali-al-akbar',
        'ir-birth-of-zaynab',
        'ir-birth-of-fatima-masumeh',
        'ir-birth-of-abd-al-azim-al-hasani',
        'ir-marriage-of-imam-ali-and-fatima-al-zahra',
      ],
    },
    hue: 'green',
    hero: hero('#0a3a36', '#126058'),
    art: ['lanterns', 1, 0],
  },
  ramadan: {
    group: 'religious',
    days: { lunar: 9 },
    season: true,
    titled: true,
    hue: 'violet',
    hero: hero('#24104f', '#40257d'),
    art: ['lanterns', 0, 0],
    page: 'ramadan',
  },
  birthday: {
    group: 'birthday',
    days: { person: 'birthday' },
    hue: 'violet',
    hero: hero('#2a1f63', '#6a3a86'),
    art: ['balloons', 2, 0],
    card: 'birthday',
  },
  anniversary: {
    group: 'birthday',
    days: { person: 'anniversary' },
    hue: 'red',
    hero: hero('#4b0f1f', '#7d1a30'),
    art: ['rings', 0, 60],
    card: 'anniversary',
  },
  nowruz: {
    group: 'persian',
    days: {
      events: ['ir-nowruz-1', 'ir-nowruz-2', 'ir-nowruz-3', 'ir-nowruz-4'],
      solar: [1, 1, 12],
    },
    season: true,
    titled: true,
    hue: 'pink',
    hero: hero('#fff0b8', '#ffd3e0', '#3a1430', '#8c1246'),
    art: ['spring', 0, 590],
    card: 'nowruz',
    page: 'nowruz',
  },
  sizdah: {
    group: 'persian',
    days: { events: ['ir-nature-day'] },
    hue: 'green',
    hero: hero('#e7f6cf', '#bfe6b5', '#16361d', '#1c5a2b'),
    art: ['meadow', 0, 590],
  },
  tirgan: {
    group: 'persian',
    days: { events: ['ir-tirgan', 'ir-ab-pashounak-water-festival'] },
    hue: 'blue',
    hero: hero('#d9f1fb', '#a7dcf0', '#0b2c44', '#0b4a70'),
    art: ['sea', 1, 500],
  },
  mehregan: {
    group: 'persian',
    days: { events: ['ir-mehregan'] },
    hue: 'orange',
    hero: hero('#4a1c0c', '#8a3a12'),
    art: ['sunflowers', 1, 590],
    card: 'mehregan',
  },
  yalda: {
    group: 'persian',
    days: { events: ['ir-yalda-night'] },
    hue: 'red',
    hero: hero('#33050f', '#6e0f22'),
    art: ['pomegranates', 0, 590],
    card: 'yalda',
  },
  fire: {
    group: 'persian',
    days: { events: ['ir-chaharshanbe-suri', 'ir-sadeh', 'ir-azargan'] },
    hue: 'orange',
    hero: hero('#2a0c0a', '#7a2408'),
    art: 'bonfire',
  },
  sepandarmazgan: {
    group: 'persian',
    days: { events: ['ir-sepandarmazgan'] },
    hue: 'pink',
    hero: hero('#4d0f2b', '#8a1f4c'),
    art: ['lacquer', 1, 590],
  },
  ancient: {
    group: 'persian',
    days: {
      events: [
        'ir-birthday-of-zoroaster',
        'ir-farvardinegan',
        'ir-ordibeheshtegan',
        'ir-khordadegan',
        'ir-amordadegan',
        'ir-shahrivaregan',
        'ir-khorram-ruz',
        'ir-cyrus-the-great-day',
      ],
    },
    hue: 'gold',
    hero: hero('#10254d', '#1f4080'),
    art: ['orosi', 1, 0],
  },
  nation: {
    group: 'national',
    days: {
      events: ['ir-national-persian-gulf-day', 'ir-oil-nationalisation', 'ir-flag-day'],
    },
    hue: 'blue',
    hero: hero('#0c2f56', '#14608a'),
    art: ['sea', 2, 500],
  },
  poetry: {
    group: 'national',
    days: {
      events: [
        'ir-ferdowsi-day',
        'ir-persian-language-day',
        'ir-saadi-day',
        'ir-hafez-day',
        'ir-rumi-day',
        'ir-omar-khayyam-day',
        'ir-attar-of-nishapur-day',
        'ir-nezami-ganjavi-day',
        'ir-rudaki-day',
        'ir-persian-poetry-and-literature-day',
      ],
    },
    hue: 'gold',
    hero: hero('#123f3c', '#1d6459'),
    art: ['miniature', 0, 560],
  },
  parents: {
    group: 'national',
    days: {
      events: [
        'ir-womens-day-and-mothers-day',
        'ir-fathers-day',
        'ir-girls-day',
        'ir-boys-day',
        'ir-teachers-day',
        'ir-nurses-day',
        'ir-physicians-day',
      ],
    },
    hue: 'pink',
    hero: hero('#ffe9ef', '#ffd0dc', '#43112a', '#8c1246'),
    art: ['roses', 0, 590],
  },
  goodFriday: {
    group: 'christian',
    days: { events: ['christian-good-friday', 'christian-all-souls-day'] },
    still: true,
    hue: 'violet',
    hero: STILL,
    art: ['candle', 2, 700],
  },
  advent: {
    group: 'christian',
    days: {
      events: [
        'christian-first-sunday-of-advent',
        'christian-second-sunday-of-advent',
        'christian-third-sunday-of-advent',
        'christian-fourth-sunday-of-advent',
        'christian-saint-nicholas-day',
      ],
    },
    hue: 'green',
    hero: hero('#0f2f4d', '#1d4f78'),
    art: ['fir', 0, 480],
  },
  christmas: {
    group: 'christian',
    days: {
      events: [
        'christian-christmas-eve',
        'christian-christmas',
        'christian-second-day-of-christmas',
        'christian-orthodox-christmas',
        'christian-epiphany-and-armenian-christmas',
      ],
    },
    hue: 'red',
    hero: hero('#6b0d16', '#991c25'),
    art: ['fir', 1, 480],
    card: 'christmas',
  },
  easter: {
    group: 'christian',
    days: {
      events: ['christian-easter-sunday', 'christian-easter-monday', 'christian-orthodox-easter'],
    },
    hue: 'green',
    hero: hero('#e6f7f4', '#c9ecd2', '#16382c', '#1a5a3c'),
    art: ['eggs', 0, 590],
    card: 'easter',
  },
  newYearsEve: {
    group: 'international',
    days: { gregorian: [[12, 31]] },
    titled: true,
    hue: 'gold',
    hero: hero('#070c26', '#23265c'),
    art: ['fireworks', 0, 60],
    card: 'newyear',
  },
  newYear: {
    group: 'international',
    days: { gregorian: [[1, 1]] },
    titled: true,
    hue: 'gold',
    hero: hero('#070c26', '#23265c'),
    art: ['fireworks', 0, 60],
    card: 'newyear',
  },
  valentine: {
    group: 'international',
    days: { gregorian: [[2, 14]] },
    titled: true,
    hue: 'pink',
    hero: hero('#5c0f2e', '#96204c'),
    art: ['roses', 1, 590],
    card: 'valentine',
  },
  women: {
    group: 'international',
    days: { events: ['intl-international-womens-day', 'intl-mothers-day-international'] },
    hue: 'violet',
    hero: hero('#f1ebff', '#ddd0fb', '#2c1a52', '#5a2f9c'),
    art: ['tulips', 1, 590],
  },
  workers: {
    group: 'international',
    days: { events: ['intl-workers-day'] },
    hue: 'red',
    hero: hero('#5a0f1a', '#8f1f2c'),
    art: ['tulips', 2, 590],
  },
  earth: {
    group: 'international',
    days: {
      events: [
        'intl-international-mother-earth-day',
        'intl-world-environment-day',
        'intl-world-water-day',
        'intl-international-day-of-forests',
      ],
    },
    hue: 'green',
    hero: hero('#d8eef4', '#b4dcdc', '#0d3138', '#0d4f4c'),
    art: ['mountains', 1, 480],
  },
  children: {
    group: 'international',
    days: { events: ['intl-world-childrens-day', 'intl-childrens-day-iran'] },
    hue: 'blue',
    hero: hero('#2b2a68', '#4a4a96'),
    art: ['lullaby', 1, 0],
  },
  peace: {
    group: 'international',
    days: {
      events: [
        'intl-international-day-of-peace',
        'intl-human-rights-day',
        'intl-world-teachers-day',
      ],
    },
    hue: 'blue',
    hero: hero('#12305c', '#2a5b93'),
    art: ['sea', 1, 500],
  },
  halloween: {
    group: 'international',
    days: { gregorian: [[10, 31]] },
    titled: true,
    hue: 'orange',
    hero: hero('#1d0a2e', '#4a1c4f', '#ffffff', '#ffb04d'),
    art: ['pumpkins', 0, 590],
    card: 'halloween',
  },
} as const satisfies Record<string, Theme>;
export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const themeOf = (id: ThemeId): Theme => THEMES[id];
