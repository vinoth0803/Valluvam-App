import type { Page } from '@playwright/test';

/** Home → Map → அறத்துப்பால் → chapter → select a Kural */
export async function openKural(page: Page, kural: number) {
  await page.getByRole('button', { name: /Play/ }).click();
  await page.locator('.land-1').click();
  const chapter = Math.ceil(kural / 10);
  await page.locator(`.stop[aria-label^="Adhikaram ${chapter}:"]`).click();
  await page.locator(`.stop[aria-label="Kural ${kural}"]`).click();
}
