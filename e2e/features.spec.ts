import { expect, test, type Page } from '@playwright/test';

/** Start with Kural 1 Levels 1 and 2 cleared, so Master is open. */
async function openMaster(page: Page) {
  await page.addInitScript(() => {
    if (localStorage.getItem('valluvam:v1')) return;
    // the shape saved by the first release: no diamonds, no language, no quality
    const saved = { stars: { 1: { 1: 3, 2: 3 } }, best: {}, settings: { sound: false, haptics: false } };
    localStorage.setItem('valluvam:v1', JSON.stringify(saved));
  });
  await page.goto('/');
}

test('the language toggle changes labels, keeps saved progress and is remembered', async ({ page }) => {
  await openMaster(page);
  await expect(page.getByText('⭐ 6 /')).toBeVisible();

  await page.getByRole('button', { name: 'தமிழ்' }).click();
  await expect(page.getByRole('button', { name: 'விளையாடு ▶' })).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'விளையாடு ▶' }).click();
  await expect(page.getByRole('heading', { name: 'குறள் பயணம்' })).toBeVisible();
});

test('Master: one peek per run shows the whole Kural for 2 seconds', async ({ page }) => {
  await openMaster(page);
  await page.getByRole('button', { name: /Play/ }).click();
  await page.locator('.kcard').first().locator('.lv').nth(2).click();

  const peek = page.getByRole('button', { name: /Peek/ });
  await expect(page.locator('.w.hidden')).toHaveCount(7);
  await peek.click();
  await expect(page.locator('.w.peek')).toHaveCount(7);
  await expect(peek).toBeDisabled();
  await expect(page.locator('.w.hidden')).toHaveCount(7, { timeout: 15_000 });
  await expect(peek).toBeDisabled();
});

test('a needed word that falls past is pointed out without costing a life', async ({ page }) => {
  await openMaster(page);
  await page.getByRole('button', { name: /Play/ }).click();
  await page.locator('.kcard').first().locator('.lv').nth(2).click();

  // hold Valluvar clear of every falling word until the needed one gets past him
  await page.evaluate(() => {
    interface Hooked {
      state: { status: string };
      cards: { x: number; state: string }[];
      mascot: { x: number; tx: number; limit: number };
    }
    const engine = (window as unknown as { __engine: Hooked }).__engine;
    const step = () => {
      if (engine.state.status !== 'play') return;
      const { mascot } = engine;
      const falling = engine.cards.filter((c) => c.state === 'fall');
      const spots = [-mascot.limit, 0, mascot.limit];
      const room = (s: number) => Math.min(99, ...falling.map((c) => Math.abs(c.x - s)));
      mascot.x = mascot.tx = spots.reduce((a, b) => (room(b) > room(a) ? b : a));
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  await expect(page.locator('.w.missed')).toHaveText('அகர', { timeout: 90_000 });
});
