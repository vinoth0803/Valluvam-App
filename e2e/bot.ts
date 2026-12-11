import type { Page } from '@playwright/test';

/**
 * Plays the current run by steering Valluvar through the DEV-only `window.__engine` hook.
 * It parks away from wrong words and jumps under the needed one just before it arrives.
 */
export async function autoPlay(page: Page, words: string[]) {
  await page.evaluate((words) => {
    interface Card {
      text: string;
      state: string;
      x: number;
      y: number;
      h: number;
    }
    interface Hooked {
      state: { status: string; idx: number };
      cards: Card[];
      mascot: { x: number; tx: number; limit: number; catchY: number };
    }
    const engine = (window as unknown as { __engine: Hooked }).__engine;
    const step = () => {
      const { status, idx } = engine.state;
      if (status !== 'play') return;
      const { mascot } = engine;
      const falling = engine.cards.filter((c) => c.state === 'fall');
      const arriving = (c: Card) => c.y - c.h / 2 - mascot.catchY < 0.35;
      const need = falling.find((c) => c.text === words[idx] && arriving(c));
      let x = need?.x;
      if (x === undefined) {
        const threats = falling.filter((c) => c.text !== words[idx] && c.y - mascot.catchY < 2);
        const spots = [-mascot.limit, 0, mascot.limit];
        const room = (s: number) => Math.min(99, ...threats.map((c) => Math.abs(c.x - s)));
        x = spots.reduce((a, b) => (room(b) > room(a) ? b : a));
      }
      mascot.x = mascot.tx = x;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, words);
}
