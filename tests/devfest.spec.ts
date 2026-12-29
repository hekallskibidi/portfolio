import { test, expect, chromium, type Page } from '@playwright/test';
import sharp from 'sharp';

const show = async (page: Page) => {
  await page.addInitScript(() => Object.defineProperty(document, 'referrer', { value: location.origin + '/' }));
  await page.goto('/');
  await page.locator('#devfest .pass').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
};
const photo = (page: Page) => page.locator('#devfest figure[data-on=true] figcaption');
/** Waits until the badge hangs still, then gives a point on it. */
const middle = async (page: Page) => {
  const card = page.locator('#devfest .pass');
  await expect.poll(() => card.evaluate((e) => e.style.transform), { timeout: 15000 }).toBe('translate(0px, 0px) rotate(0rad)');
  const b = (await card.boundingBox())!;
  return [b.x + b.width / 2, b.y + b.height / 2];
};
const drag = async (page: Page, dy: number) => {
  const [x, y] = await middle(page);
  await page.mouse.move(x, y); await page.mouse.down();
  await page.mouse.move(x, y + dy, { steps: 8 }); await page.mouse.up();
};

test('the button goes through all photos and starts again', async ({ page }) => {
  await show(page);
  for (const text of ['My name on the wall', 'My badge', 'Setting up Google Cloud', 'The DevFest banners', 'My name on the wall']) {
    await expect(photo(page)).toHaveText(text);
    await page.getByRole('button', { name: 'Next photo' }).press('Enter');
  }
});

test('pulling the badge turns it, a small pull does not, and it swings back', async ({ page }) => {
  await show(page);
  await drag(page, 40);
  await expect(photo(page)).toHaveText('My name on the wall');
  await drag(page, 150);
  await expect(photo(page)).toHaveText('My badge');
  await middle(page);
});

test('a tap turns the badge', async ({ page }) => {
  await show(page);
  const [x, y] = await middle(page);
  await page.mouse.click(x, y);
  await expect(photo(page)).toHaveText('My badge');
});

test('with less motion the badge hangs still and still turns', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await show(page);
  await drag(page, 150);
  await expect(photo(page)).toHaveText('My badge');
  await middle(page);
});

test('with a graphics card the badge is a solid thing that spins when you throw it and then hangs still again', async () => {
  test.setTimeout(60000);
  const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ baseURL: 'http://localhost:3100', viewport: { width: 1280, height: 850 } });
  try {
    await show(page); await page.waitForTimeout(1500);
    test.skip(!(await page.locator('.devfest[data-solid]').count()), 'no graphics card here, so the card of the page itself hangs there');
    const [x, y] = await middle(page), box = (await page.locator('#devfest .pass').boundingBox())!;
    // The page's own card is hidden, so what is seen here comes from the canvas.
    const look = async () => sharp(await page.screenshot({ clip: box })).resize(40, 56, { fit: 'fill' }).greyscale().raw().toBuffer();
    const apart = (a: Buffer, b: Buffer) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
    const first = await look(); expect((await sharp(first, { raw: { width: 40, height: 56, channels: 1 } }).stats()).channels[0].stdev).toBeGreaterThan(20); // a photo and words, not an empty sheet
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 120, y + 30, { steps: 8 }); await page.mouse.move(x + 110, y, { steps: 4 }); await page.mouse.up();
    await page.waitForTimeout(250); const thrown = await look(); expect(apart(first, thrown)).toBeGreaterThan(10);
    await expect(photo(page)).toHaveText('My badge');
    await page.mouse.move(5, 400); await middle(page); expect(apart(first, await look())).toBeGreaterThan(10); // the other photo
    for (let i = 0; i < 3; i++) { await page.getByRole('button', { name: 'Next photo' }).press('Enter'); await page.waitForTimeout(500); }
    await middle(page); await expect.poll(async () => apart(first, await look()), { timeout: 8000 }).toBeLessThan(5); // once around, it is the first one again
  } finally { await browser.close(); }
});

test('without JavaScript all photos and the certificate link are there', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto('/');
  await expect(page.locator('#devfest figure:visible')).toHaveCount(4);
  await expect(page.getByRole('link', { name: /Check my certificate/ })).toHaveAttribute('href', /tickets\.gdgbandung\.com\/certificates\//);
  await expect(page.getByRole('button', { name: 'Next photo' })).toBeHidden();
});

for (const [width, height] of [[390, 844], [1366, 657], [844, 390]])
  test(`title, badge and button fit on one screen of ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await show(page);
    await middle(page);
    const [top, end] = await page.locator('#devfest').evaluate((e) => {
      const from = e.getBoundingClientRect().top, at = (q: string) => e.querySelector(q)!.getBoundingClientRect();
      return [at('h2').bottom - from, at('.fest-next .btn').bottom - from];
    });
    expect(top).toBeLessThan(height);
    expect(end).toBeLessThan(height);
  });
