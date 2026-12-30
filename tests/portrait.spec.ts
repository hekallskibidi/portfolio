import { test, expect, chromium, type Page } from '@playwright/test';
import sharp from 'sharp';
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
/** What a box around a point shows (0 to 1 across and down): `skin` is the share of photo colours, `room` the share of empty green. */
const look = async (page: Page, x = 0.5, y = 0.45, half = 30) => {
  const b = (await page.locator('.portrait').boundingBox())!;
  const shot = await page.screenshot({ clip: { x: b.x + b.width * x - half, y: b.y + b.height * y - half, width: half * 2, height: half * 2 } });
  const px = await sharp(shot).removeAlpha().raw().toBuffer(), n = px.length / 3;
  let skin = 0, room = 0;
  for (let k = 0; k < px.length; k += 3) { if (px[k] - px[k + 1] > 22) skin++; if (px[k] < 14 && px[k + 1] < 46) room++; }
  return { skin: skin / n, room: room / n };
};
const skin = async (page: Page) => (await look(page)).skin, room = async (page: Page) => (await look(page)).room;
const show = async (page: Page) => {
  await skip(page); await page.goto('/');
  await page.locator('.portrait').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
};

test('the portrait is made of dots, and the button shows the photo and back', async ({ page }) => {
  await show(page);
  await expect(page.getByRole('img', { name: 'Haikal in a black suit and tie' })).toBeVisible();
  await expect.poll(async () => { const l = await look(page); return l.skin < 0.02 && l.room < 0.6; }).toBe(true);
  await page.getByRole('button', { name: 'See my photo' }).press('Enter');
  await expect.poll(() => skin(page)).toBeGreaterThan(0.7);
  await page.getByRole('button', { name: 'Back to dots' }).press('Enter');
  await expect.poll(() => skin(page)).toBeLessThan(0.02);
});

test('with a graphics card the dots scatter under the pointer and come back, and a lost card leaves a still picture', async () => {
  const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ baseURL: 'http://localhost:3100', viewport: { width: 1280, height: 850 } });
  try {
    await show(page);
    const moving = () => page.locator('.portrait canvas').evaluate((c: HTMLCanvasElement) => !!c.getContext('webgl2'));
    test.skip(!(await moving()), 'no graphics card here, so the still picture is used');
    await page.waitForTimeout(3000);
    const rest = await room(page), b = (await page.locator('.portrait').boundingBox())!, at = [b.x + b.width * 0.5, b.y + b.height * 0.45];
    await page.mouse.move(at[0] - 120, at[1]); await page.mouse.move(at[0], at[1], { steps: 10 });
    await expect.poll(() => room(page)).toBeGreaterThan(rest + 0.3);
    await page.mouse.move(b.x + b.width + 80, at[1]);
    await expect.poll(() => room(page)).toBeLessThan(rest + 0.08);
    await page.locator('.portrait canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
    await expect.poll(moving).toBe(false);
    await expect.poll(() => room(page)).toBeLessThan(0.6);
    expect(await skin(page)).toBeLessThan(0.02);
  } finally { await browser.close(); }
});

test('with less motion the portrait is there at once and the button still works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await show(page);
  await expect.poll(() => room(page)).toBeLessThan(0.6);
  await page.getByRole('button', { name: 'See my photo' }).click();
  await expect.poll(() => skin(page)).toBeGreaterThan(0.7);
});

test('without JavaScript the photo itself is shown', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Haikal in a black suit and tie' })).toBeVisible();
  await expect(page.locator('.portrait canvas')).toBeHidden();
  await expect(page.locator('.told button')).toBeHidden();
});

test('the photo stays on the screen next to the text and never covers the big word', async ({ page }) => {
  await show(page);
  for (const part of [0, 0.3, 0.6]) {
    const [photo, word, text] = await page.evaluate(async (k) => {
      const s = document.querySelector('#about')!; scrollTo({ top: s.getBoundingClientRect().top + scrollY + s.clientHeight * k, behavior: 'instant' });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return ['.portrait', '.big', '.told'].map((q) => { const b = document.querySelector(q)!.getBoundingClientRect(); return { top: b.top, right: b.right, bottom: b.bottom, left: b.left }; });
    }, part);
    expect(photo.top).toBeGreaterThanOrEqual(word.bottom); expect(photo.right).toBeLessThanOrEqual(text.left); expect(photo.top).toBeLessThan(720); expect(photo.bottom).toBeGreaterThan(200);
  }
});

test('the lens shows the code of each line on its own line, and gets smaller near a button', async ({ page }) => {
  await show(page);
  for (const width of [1440, 900]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => page.locator('.lens code').first().evaluate((e) => e.getBoundingClientRect().right < innerWidth)).toBe(true);
    const code = await page.locator('.lens code').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent!, left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }));
    expect(code.map((c) => c.text).join(' ')).toMatch(/<p>I am a student.*<a>robot boat<\/a>.*<h2>I build<\/h2> <b>[A-Z]+<\/b>/i);
    code.forEach((a, i) => code.slice(i + 1).forEach((b) => expect(a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, `${a.text} runs into ${b.text}`).toBe(false)));
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.locator('.told .btn').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const size = () => page.locator('.lens').evaluate((e) => parseFloat(getComputedStyle(e).clipPath.slice(7))), full = Math.min(170, Math.max(80, 0.11 * 1280));
  const b = (await page.locator('.told .btn').boundingBox())!, [x, y] = [b.x + b.width / 2, b.y];
  await page.mouse.move(x, y - 330, { steps: 3 }); await expect.poll(size).toBeGreaterThan(full * 0.8);
  await page.mouse.move(x, y - 60, { steps: 3 }); await expect.poll(size).toBeLessThan(full * 0.45);
  await page.mouse.move(x, y + 10, { steps: 3 }); await expect.poll(size).toBeLessThan(full * 0.15);
  await page.mouse.move(x, y - 330, { steps: 3 }); await expect.poll(size).toBeGreaterThan(full * 0.8);
  expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)!.closest('.told') !== null, [x, y - 330])).toBe(true); // the text is on top
});
