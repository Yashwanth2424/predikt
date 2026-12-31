import { expect, test, type Page } from '@playwright/test';

async function startGame(page: Page) {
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
}

test('the home screen shows every way to play', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Predikt' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play with friends' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play with computer' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Trick helper' })).toBeVisible();
});

test('a player can start a game against the computer and predict', async ({ page }) => {
  await startGame(page);

  const numbers = page.getByRole('group', { name: 'Your prediction' });
  await numbers.getByRole('button', { name: '1' }).click();
  await page.getByRole('button', { name: 'Predict 1' }).click();
  await expect(page.getByText('You predicted 1')).toBeVisible();
});

test('hidden cards stay hidden until the player opens them', async ({ page }) => {
  await startGame(page);
  const faces = page.locator('.fan [data-face]');
  const closed = page.getByRole('button', { name: 'Tap to see your cards' });
  await expect(faces).toHaveCount(1);

  await page.getByRole('button', { name: 'Hide my cards' }).click();
  await expect(closed).toBeVisible();
  await expect(faces).toHaveCount(0);

  await page.reload();
  await expect(closed).toBeVisible();
  await expect(faces).toHaveCount(0);

  await closed.click();
  await expect(faces).toHaveCount(1);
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
