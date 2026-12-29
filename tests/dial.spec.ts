import { test, expect, type Page } from '@playwright/test';
import { awards } from '../content/life';

test.beforeEach(({ page }) => page.addInitScript(() => Object.defineProperty(document, 'referrer', { value: location.origin + '/' })));

const row = (page: Page, n: number) => page.locator('.award-list li').nth(n);
/** Scroll the page to the place where award n is on the pointer of the dial. */
const turnTo = (page: Page, n: number) => page.locator('.dial').evaluate((e, u) => {
  const pin = e.firstElementChild as HTMLElement;
  scrollTo({ top: e.getBoundingClientRect().top + scrollY + u * ((e as HTMLElement).offsetHeight - pin.offsetHeight), behavior: 'instant' });
}, n / (awards.length - 1));
const middle = async (page: Page, n: number) => { const b = (await row(page, n).locator('h3').boundingBox())!; return { x: b.x, y: b.y + b.height / 2 }; };

test('scrolling turns the dial, and the medal follows the award on the pointer', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/');
  for (const n of [0, 5, 13]) {
    await turnTo(page, n);
    await expect(row(page, n)).toHaveAttribute('data-on', 'true');
    await expect(page.locator('.award-list li[data-on=true]')).toHaveCount(1);
    await expect(page.locator('.medal span')).toHaveText(awards[n].front);
    expect(Math.abs((await middle(page, n)).y - 425)).toBeLessThan(6);
  }
  // The names lie on one circle around the medal.
  await turnTo(page, 6);
  await expect(row(page, 6)).toHaveAttribute('data-on', 'true');
  const m = (await page.locator('.medal').boundingBox())!, cx = m.x + m.width / 2, active = await middle(page, 6);
  expect(active.x).toBeGreaterThan(m.x + m.width);
  const gap = active.x - (await middle(page, 9)).x, other = active.x - (await middle(page, 3)).x;
  expect(gap).toBeGreaterThan(40);
  expect(Math.abs(gap - other)).toBeLessThan(3);
  expect(cx).toBeLessThan(720);
});

test('a click on a name brings it to the pointer, and the dial can be dragged', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/');
  await turnTo(page, 4);
  await expect(row(page, 4)).toHaveAttribute('data-on', 'true');
  await row(page, 6).locator('h3').click();
  await expect(row(page, 6)).toHaveAttribute('data-on', 'true');
  await expect.poll(async () => Math.abs((await middle(page, 6)).y - 425)).toBeLessThan(6);
  const a = await middle(page, 6);
  await page.mouse.move(a.x + 60, a.y); await page.mouse.down(); await page.mouse.move(a.x + 60, a.y - 260, { steps: 12 }); await page.mouse.up();
  const on = () => page.locator('.award-list li').evaluateAll((l) => l.findIndex((e) => (e as HTMLElement).dataset.on === 'true'));
  expect(await on()).toBeGreaterThanOrEqual(8);
  // It comes to rest on an award, never between two.
  await expect.poll(async () => Math.abs((await middle(page, await on())).y - 425)).toBeLessThan(6);
});

test('every award fits on the dial, on small and large screens', async ({ page }) => {
  test.setTimeout(90_000);
  for (const [width, height] of [[1920, 1080], [1440, 850], [1366, 660], [1024, 768], [768, 1024], [390, 844], [360, 640], [844, 390], [932, 430], [667, 375]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    for (const n of [1, 4, 7, 10, 13]) { // the longest names and details
      await turnTo(page, n);
      await expect(row(page, n)).toHaveAttribute('data-on', 'true');
      await page.waitForTimeout(650); // the letters have finished widening
      const at = `${width}x${height}: ${awards[n].title}`;
      const parts = await row(page, n).evaluate((e) => [...e.querySelectorAll('h3, p')].map((p) => { const r = document.createRange(); r.selectNodeContents(p); const b = r.getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom]; }));
      const next = await row(page, n < 13 ? n + 1 : n - 1).locator('h3').boundingBox(), medal = (await page.locator('.medal').boundingBox())!, dock = (await page.locator('[data-dock]').boundingBox())!;
      for (const [left, right, top, bottom] of parts) {
        expect(left, at).toBeGreaterThanOrEqual(12); expect(right, at).toBeLessThanOrEqual(width - 12);
        if (width > height) expect(left, at).toBeGreaterThan(medal.x + medal.width); else expect(top, at).toBeGreaterThan(medal.y + medal.height);
        if (n < 13) expect(bottom, at).toBeLessThanOrEqual(next!.y + 3);
        expect(bottom, at).toBeLessThan(dock.y);
      }
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('the result of every award in reach can be read, not only the chosen one', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/');
  await turnTo(page, 6);
  await expect(row(page, 6)).toHaveAttribute('data-on', 'true');
  for (const n of [3, 4, 5, 6, 7, 8, 9]) {
    const won = row(page, n).locator('.won');
    expect((await won.boundingBox())!.width, awards[n].title).toBeGreaterThan(15);
    expect(await won.evaluate((e) => Number(getComputedStyle(e).opacity) * Number(getComputedStyle(e.closest('li')!).opacity)), awards[n].title).toBeGreaterThan(0.35);
  }
});

test('the menu lands where the first award can be read', async ({ page }) => {
  for (const [width, height] of [[1440, 850], [1280, 720], [390, 844], [360, 640]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/#awards');
    await page.waitForTimeout(900);
    const name = (await row(page, 0).locator('h3').boundingBox())!, dock = (await page.locator('[data-dock]').boundingBox())!, title = (await page.locator('#awards-title').boundingBox())!;
    expect(name.y + name.height + 26, `${width}x${height}`).toBeLessThan(dock.y);
    expect(title.y, `${width}x${height}`).toBeGreaterThan(60);
  }
});

test('arrow keys turn the dial one award at a time, and a resize keeps your place', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await turnTo(page, 11);
  await expect(row(page, 11)).toHaveAttribute('data-on', 'true');
  await page.locator('.awards-in').focus();
  await page.keyboard.press('ArrowDown');
  await expect(row(page, 12)).toHaveAttribute('data-on', 'true');
  await expect.poll(async () => Math.abs((await middle(page, 12)).y - 360)).toBeLessThan(6);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await expect(row(page, 12)).toHaveAttribute('data-on', 'true');
});

test.describe('with less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('the awards are a plain list, and the medal still follows', async ({ page }) => {
    await page.goto('/');
    for (const n of [0, 7, 13]) {
      await row(page, n).evaluate((e) => { const r = e.getBoundingClientRect(); scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); });
      await expect(row(page, n)).toHaveAttribute('data-on', 'true');
      await expect(page.locator('.medal span')).toHaveText(awards[n].front);
      await expect(row(page, n).getByText(awards[n].detail)).toBeVisible();
    }
    expect((await row(page, 1).boundingBox())!.y).toBeGreaterThan((await row(page, 0).boundingBox())!.y + 40);
  });
});
