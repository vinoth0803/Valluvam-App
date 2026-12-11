import { expect, test } from '@playwright/test';
import { autoPlay } from './bot';

const KURAL_1 = ['அகர', 'முதல', 'எழுத்தெல்லாம்', 'ஆதி', 'பகவன்', 'முதற்றே', 'உலகு'];

test('Home → Map → Kural 1 Level 1 → result → Level 2 unlocked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await page.getByRole('button', { name: /Play/ }).click();

  const first = page.locator('.kcard').first();
  await expect(first.locator('.lv').nth(1)).toBeDisabled();
  await first.locator('.lv').first().click();

  await autoPlay(page, KURAL_1);
  const modal = page.locator('.modal');
  await expect(modal.getByText('Kural complete!')).toBeVisible({ timeout: 120_000 });

  await modal.getByRole('button', { name: 'Map', exact: true }).click();
  await expect(page.locator('.kcard').first().locator('.lv').nth(1)).toBeEnabled();
  expect(errors).toEqual([]);
});
