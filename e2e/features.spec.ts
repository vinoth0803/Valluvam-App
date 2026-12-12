import { expect, test, type Page } from '@playwright/test';
import { autoPlay } from './bot';
import { openKural } from './journey';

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
  await expect(page.getByText('⭐ 6')).toBeVisible();

  await page.getByRole('button', { name: 'தமிழ்' }).click();
  await expect(page.getByRole('button', { name: 'விளையாடு ▶' })).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'விளையாடு ▶' }).click();
  await expect(page.getByRole('heading', { name: 'குறள் பயணம்' })).toBeVisible();
});

test('Master: one peek per run shows the whole Kural for 2 seconds', async ({ page }) => {
  await openMaster(page);
  await openKural(page, 1);
  await page.locator('.kcard .lv').nth(2).click();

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
  await openKural(page, 1);
  await page.locator('.kcard .lv').nth(2).click();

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

test('every button is at least 44px and the game announces catches', async ({ page }) => {
  await openMaster(page);
  const check = async () => {
    for (const button of await page.locator('button:visible').all()) {
      const box = (await button.boundingBox())!;
      const name = (await button.getAttribute('aria-label')) ?? (await button.innerText());
      expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(43.5);
    }
  };
  await expect(page.getByRole('button', { name: /Play/ })).toBeVisible();
  await check();
  await page.getByRole('button', { name: /Play/ }).click();
  await check();
  await page.locator('.land-1').click();
  await check();
  await page.locator('.stop[aria-label^="Adhikaram 1:"]').click();
  await check();
  await page.locator('.stop[aria-label^="Kural 1"]').first().click();
  await page.locator('.kcard .lv').first().click();
  await check();
  await autoPlay(page, ['அகர', 'முதல', 'எழுத்தெல்லாம்', 'ஆதி', 'பகவன்', 'முதற்றே', 'உலகு']);
  await expect(page.getByRole('status')).toContainText('Correct: அகர', { timeout: 60_000 });
});

test('graphics quality can be chosen and survives a reload', async ({ page }) => {
  await openMaster(page);
  await page.getByRole('button', { name: 'Low', exact: true }).click();
  await expect(page.locator('canvas')).toHaveAttribute('data-quality', 'low');
  await page.getByRole('button', { name: 'High', exact: true }).click();
  await expect(page.locator('canvas')).toHaveAttribute('data-quality', 'high');
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('button', { name: 'High', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

/** the smallest valid GLB: one empty node, no clips */
function tinyGlb() {
  const gltf = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'root' }] };
  let json = JSON.stringify(gltf);
  json = json.padEnd(Math.ceil(json.length / 4) * 4, ' ');
  const header = Buffer.alloc(20);
  header.write('glTF', 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(20 + json.length, 8);
  header.writeUInt32LE(json.length, 12);
  header.write('JSON', 16);
  return Buffer.concat([header, Buffer.from(json)]);
}

const mascotType = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { __engine: { mascot: object } }).__engine.mascot.constructor.name as string,
  );

test('a GLB model replaces the mascot when present', async ({ page }) => {
  await page.route('**/models/valluvar.glb', (r) => r.fulfill({ body: tinyGlb(), contentType: 'model/gltf-binary' }));
  await openMaster(page);
  await expect.poll(() => mascotType(page)).toContain('GltfMascot');
});

test('the Valluvar picture, cut into moving parts, is the mascot when there is no model', async ({ page }) => {
  await openMaster(page);
  await expect.poll(() => mascotType(page)).toContain('PuppetMascot');
});

test('the whole Valluvar picture is used if the parts cannot be loaded', async ({ page }) => {
  await page.route('**/mascot/puppet/puppet.json', (r) => r.fulfill({ status: 404, body: 'not found' }));
  await openMaster(page);
  await expect.poll(() => mascotType(page)).toContain('SpriteMascot');
});

test('the built-in mascot is used when neither can be loaded', async ({ page }) => {
  const asked = page.waitForResponse('**/mascot/valluvar.webp');
  await page.route('**/mascot/valluvar.webp', (r) => r.fulfill({ status: 404, body: 'not found' }));
  await page.route('**/mascot/puppet/puppet.json', (r) => r.fulfill({ status: 404, body: 'not found' }));
  await page.route('**/models/valluvar.glb', (r) => r.fulfill({ status: 404, body: 'not found' }));
  await openMaster(page);
  await asked;
  await expect(page.getByRole('button', { name: /Play/ })).toBeVisible();
  expect(await mascotType(page)).toBe('Mascot');
});

test('reduced motion thins out particles and stops pop animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openMaster(page);
  await expect(page.getByRole('button', { name: /Play/ })).toBeVisible();
  const density = await page.evaluate(
    () => (window as unknown as { __engine: { particles: { density: number } } }).__engine.particles.density,
  );
  expect(density).toBeLessThan(1);
  await expect(page.locator('.home-card')).toHaveCSS('animation-name', 'none');
});

test('the About page states the privacy facts', async ({ page }) => {
  await openMaster(page);
  await page.getByRole('button', { name: 'About' }).click();
  await expect(page.getByText('No ads.')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: /Play/ })).toBeVisible();
});

test('the journey goes Paal → Adhikaram → Kural and back, with love poetry hidden by default', async ({ page }) => {
  await openMaster(page);
  await page.getByRole('button', { name: /Play/ }).click();
  await expect(page.locator('.land')).toHaveCount(2);
  await page.getByRole('switch', { name: /love poetry/ }).click();
  await expect(page.locator('.land')).toHaveCount(3);

  await page.locator('.land-2').click();
  await expect(page.locator('.stop')).toHaveCount(70);
  await page.locator('.stop[aria-label^="Adhikaram 40:"]').click();
  await expect(page.locator('.stop')).toHaveCount(10);
  await expect(page.locator('.kcard .knum')).toHaveText('391');
  await page.locator('.stop[aria-label^="Kural 392"]').click();
  await expect(page.locator('.kcard .lv').first()).toBeDisabled();

  const back = page.getByRole('button', { name: 'Back' });
  await back.click();
  await expect(page.locator('.stop')).toHaveCount(70);
  await back.click();
  await expect(page.locator('.land')).toHaveCount(3);
});

for (const sound of [true, false]) {
  test(`a recording ${sound ? 'plays by itself' : 'stays quiet with Sound off'} when the Kural is completed`, async ({
    page,
  }) => {
    await page.route('**/audio/kural-1.mp3', (r) => r.fulfill({ body: 'test', contentType: 'audio/mpeg' }));
    await page.addInitScript((sound) => {
      const settings = { sound, haptics: false };
      localStorage.setItem('valluvam:v1', JSON.stringify({ stars: {}, best: {}, settings }));
      const w = window as unknown as { plays: number };
      w.plays = 0;
      HTMLMediaElement.prototype.play = async () => {
        w.plays++;
      };
    }, sound);
    await page.goto('/');
    await openKural(page, 1);
    await page.locator('.kcard .lv').first().click();
    await autoPlay(page, ['அகர', 'முதல', 'எழுத்தெல்லாம்', 'ஆதி', 'பகவன்', 'முதற்றே', 'உலகு']);

    const readAloud = page.getByRole('button', { name: /Read aloud/ });
    await expect(readAloud).toBeVisible({ timeout: 120_000 });
    const plays = () => page.evaluate(() => (window as unknown as { plays: number }).plays);
    expect(await plays()).toBe(sound ? 1 : 0);
    await readAloud.click();
    expect(await plays()).toBe(sound ? 2 : 1);
  });
}
