import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** Opens each page in both color schemes, both directions of writing, and on two screens. */
export function checkAccessibility(pages: readonly string[]): void {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const language of ['English', 'Persian']) {
      test.describe(`${colorScheme} ${language}`, () => {
        test.use({
          colorScheme,
          ...(language === 'Persian' ? { storageState: { cookies: [], origins: [] } } : {}),
        });
        for (const width of [1280, 360]) {
          test(`has no detectable accessibility problems and does not scroll sideways at ${width}px`, async ({
            page,
          }) => {
            await page.setViewportSize({ width, height: 800 });
            for (const name of pages) {
              await page.goto(`./#${name}`);
              // The address counts from the next frame on, and some views are loaded only then.
              await page.evaluate(
                () => new Promise((done) => requestAnimationFrame(() => setTimeout(done))),
              );
              await expect(page.getByRole('status').filter({ hasText: /^…$/ })).toHaveCount(0);
              await expect(page.locator('h1').first()).toBeVisible();
              const { violations } = await new AxeBuilder({ page }).analyze();
              const found = violations.map(
                ({ id, nodes }) => `${name} ${width} ${id}: ${nodes[0]?.html}`,
              );
              expect(found).toEqual([]);
              const overflow = await page.evaluate(
                () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
              );
              expect(overflow, `${name} at ${width}px`).toBe(0);
            }
          });
        }
      });
    }
  }
}
