import { expect, test } from './extension';

test('shows the day on the icon and renews it', async ({ popup }) => {
  const badge = () => popup.evaluate(() => chrome.action.getBadgeText({}));
  const day = (calendar: string) =>
    popup.evaluate(
      (name) =>
        new Intl.DateTimeFormat(`en-u-ca-${name}-nu-latn`, { day: 'numeric' }).format(new Date()),
      calendar,
    );
  await expect.poll(badge).toBe(await day('persian'));

  await popup.getByRole('button', { name: 'Settings' }).click();
  await popup.getByLabel('Day on the icon').selectOption('Gregorian');
  await expect.poll(badge).toBe(await day('gregory'));
  expect(await popup.evaluate(() => chrome.action.getTitle({}))).toContain('\n');

  // As if a day had passed.
  await popup.evaluate(async () => {
    await chrome.action.setBadgeText({ text: 'old' });
    await chrome.alarms.create('day', { when: Date.now() + 200 });
  });
  await expect.poll(badge).toBe(await day('gregory'));
  const alarms = await popup.evaluate(() => chrome.alarms.getAll());
  expect(alarms.map(({ name }) => name).sort()).toEqual(['check', 'day']);

  await popup.getByLabel('Day on the icon').selectOption('None');
  await expect.poll(badge).toBe('');
});
