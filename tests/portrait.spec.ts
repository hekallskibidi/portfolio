import { test, expect, type Page } from '@playwright/test';
import { tones } from '../components/ascii';

test('tones: the wall is empty, brighter skin is denser, a dark suit and the hair in it still show', () => {
  const px = (list: number[][]) => new Uint8ClampedArray(list.flatMap(([v, a]) => [v, v, v, a]));
  const [wall, skin, suit, hair] = tones(px([[0, 0], [190, 255], [20, 255], [45, 255]]), px([[0, 0], [190, 255], [20, 255], [20, 255]]));
  expect(wall).toBe(-1);
  expect(skin).toBeGreaterThan(suit);
  expect(suit).toBeGreaterThan(0.07);
  expect(hair).toBeGreaterThan(suit + 0.25);
  expect(skin).toBeLessThanOrEqual(1);
});

const skip = (page: Page) => page.addInitScript(() => Object.defineProperty(document, 'referrer', { value: location.origin + '/' }));
/** Share of the picture where the photo shows through, in a box around a point (0 to 1 across and down). */
const open = (page: Page, x: number, y: number) => page.locator('.portrait canvas').evaluate((c: HTMLCanvasElement, [x, y]) => {
  const n = 40, d = c.getContext('2d')!.getImageData(Math.round(c.width * x) - n / 2, Math.round(c.height * y) - n / 2, n, n).data;
  let clear = 0; for (let i = 3; i < d.length; i += 4) if (!d[i]) clear++;
  return clear / (n * n);
}, [x, y] as const);
const show = async (page: Page) => {
  await skip(page); await page.goto('/');
  await page.locator('.portrait').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
};

test('the portrait is written in characters, and the button shows the photo and back', async ({ page }) => {
  await show(page);
  await expect(page.getByRole('img', { name: 'Haikal in a black suit and tie' })).toBeVisible();
  await expect.poll(() => open(page, 0.5, 0.4)).toBe(0);
  await page.getByRole('button', { name: 'See my photo' }).press('Enter');
  await expect.poll(() => open(page, 0.5, 0.4)).toBe(1);
  await expect.poll(() => open(page, 0.06, 0.95)).toBe(1);
  await page.getByRole('button', { name: 'Back to code' }).press('Enter');
  await expect.poll(() => open(page, 0.5, 0.4)).toBe(0);
});

test('the pointer opens the photo where it passes, and it closes again', async ({ page }) => {
  await show(page);
  await expect.poll(() => open(page, 0.5, 0.4)).toBe(0);
  const b = (await page.locator('.portrait canvas').boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.4, b.y + b.height * 0.4);
  await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.4, { steps: 6 });
  await expect.poll(() => open(page, 0.5, 0.4)).toBeGreaterThan(0.8);
  await page.mouse.move(b.x + b.width + 60, b.y + 10);
  await expect.poll(() => open(page, 0.5, 0.4)).toBe(0);
});

test('with less motion the portrait is there at once and the button still works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await show(page);
  await expect.poll(() => open(page, 0.5, 0.4)).toBe(0);
  await page.getByRole('button', { name: 'See my photo' }).click();
  await expect.poll(() => open(page, 0.06, 0.95)).toBe(1);
});

test('without JavaScript the photo itself is shown', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Haikal in a black suit and tie' })).toBeVisible();
  await expect(page.locator('.portrait canvas')).toBeHidden();
  await expect(page.locator('.told button')).toBeHidden();
});

test('the code lens stays off the button', async ({ page }) => {
  await show(page);
  const lens = () => page.locator('.lens').evaluate((e) => parseFloat(getComputedStyle(e).clipPath.slice(7)));
  await page.locator('.told p').hover();
  await expect.poll(lens).toBeGreaterThan(50);
  await page.getByRole('button', { name: 'See my photo' }).hover();
  await expect.poll(lens).toBe(0);
});
