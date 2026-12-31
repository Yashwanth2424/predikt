import { expect, test } from '@playwright/test';

test('the home screen shows every way to play', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Predikt' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play with friends' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play with computer' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Trick helper' })).toBeVisible();
});

test('a player can start a game against the computer and predict', async ({ page }) => {
  // The same cards every time, and the person predicts first.
  await page.addInitScript(() => {
    crypto.getRandomValues = (numbers) => {
      (numbers as unknown as Uint32Array).fill(3);
      return numbers;
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play with computer' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();

  const numbers = page.getByRole('group', { name: 'Your prediction' });
  await numbers.getByRole('button', { name: '1' }).click();
  await page.getByRole('button', { name: 'Predict 1' }).click();
  await expect(page.getByText('You predicted 1')).toBeVisible();
});

test('no page scrolls sideways on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const pages = {
    '#/': 'Predikt',
    '#/friends': 'Play with friends',
    '#/computer': 'Play with computer',
    '#/helper': "Who's playing?",
  };
  for (const [path, title] of Object.entries(pages)) {
    await page.goto(`/${path}`);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, path).toBe(375);
  }
});
