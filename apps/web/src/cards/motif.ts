import { WIDTH, type Context } from './draw';

/** The occasions, in the groups of the list. */
export const OCCASION_GROUPS = {
  personal: [
    'birthday',
    'anniversary',
    'wedding',
    'baby',
    'graduation',
    'thanks',
    'recovery',
    'condolence',
  ],
  persian: ['nowruz', 'mehregan', 'yalda'],
  religious: ['ramadan', 'fitr', 'adha', 'ghadir', 'mawlid', 'mahdi'],
  world: ['newyear', 'valentine', 'easter', 'mother', 'halloween', 'christmas'],
} as const;
export type OccasionGroup = keyof typeof OCCASION_GROUPS;
export type Occasion = (typeof OCCASION_GROUPS)[OccasionGroup][number];
export const OCCASIONS: readonly Occasion[] = Object.values(OCCASION_GROUPS).flat();

export const STYLES = ['persian', 'flowers', 'nature', 'religious', 'party'] as const;
export type Style = (typeof STYLES)[number];

export interface Palette {
  /** The paper, from top to bottom. */
  readonly paper: readonly string[];
  /** The colors of the drawing. What each one is for depends on the motif. */
  readonly parts: readonly string[];
  readonly ink: string;
  /** For the name and the lines that stand out. */
  readonly accent: string;
  /** The color behind the text, where that is not the paper. */
  readonly panel?: string;
}

export interface Motif {
  readonly styles: readonly Style[];
  /** The occasions that it is offered for first. */
  readonly fits: readonly Occasion[];
  readonly palettes: readonly [Palette, Palette, Palette];
  /** Where the text is: middle, top, width and height. */
  readonly text: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  paint(ctx: Context, palette: Palette): void;
}

export const MIDDLE = WIDTH / 2;
