import { useLayoutEffect } from 'react';
import { HUES, themeOf, type ThemeId } from './themes';

const NAMES = ['--strong', '--strong-hover', '--soft', '--ground'] as const;

/** Gives the whole page the colors of a theme for as long as the component is there. */
export function useThemeColors(id: ThemeId | undefined): void {
  useLayoutEffect(() => {
    if (!id) return;
    const root = document.documentElement;
    const { still, hue } = themeOf(id);
    const bars = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const before = bars.map(({ content }) => content);
    if (still) {
      // The colors of mourning are in the stylesheet, so that a printed page stays white.
      root.dataset['still'] = '';
      bars.forEach((bar) => (bar.content = '#000000'));
    } else {
      const { strong, soft, ground } = HUES[hue];
      const values = [strong, strong, soft, ground];
      NAMES.forEach((name, i) =>
        root.style.setProperty(name, `light-dark(${values[i]!.join(', ')})`),
      );
      bars.forEach((bar) => (bar.content = ground[bar.media.includes('dark') ? 1 : 0]));
    }
    return () => {
      delete root.dataset['still'];
      NAMES.forEach((name) => root.style.removeProperty(name));
      bars.forEach((bar, i) => (bar.content = before[i]!));
    };
  }, [id]);
}
