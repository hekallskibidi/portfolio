import { test, expect, chromium, type Page } from '@playwright/test';
import { rules } from '../content/site';

const jump = (page: Page, share: number) => page.evaluate((s) => {
  const range = document.querySelector<HTMLElement>('.stage')!.offsetHeight - innerHeight;
  scrollTo({ top: range * s, behavior: 'instant' });
}, share);
const applied = (page: Page) => page.evaluate(() => document.documentElement.className.match(/\br\d\b/g)?.length ?? 0);
const centre = (page: Page, id: string) => page.evaluate((i) => {
  const el = document.getElementById(i)!;
  scrollTo({ top: el.offsetTop + 120, behavior: 'instant' });
}, id);

// The greeting has its own tests (greeting.spec.ts). Coming from inside the site skips it.
const greeted = (page: Page) => page.addInitScript(() => Object.defineProperty(document, 'referrer', { value: location.origin + '/' }));
const OPENING = rules.length - 1; // rules that write themselves before any scrolling

for (const width of [375, 768, 1440]) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 850 } });
    test.beforeEach(({ page }) => greeted(page));

    test('scroll types the CSS forwards and backwards', async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto('/');
      await expect.poll(() => applied(page)).toBe(OPENING);
      await jump(page, 1);
      await expect.poll(() => applied(page)).toBe(rules.length);
      await expect(page.locator('.editor code')).toHaveText(rules.join('\n'));
      await jump(page, 0);
      await expect.poll(() => applied(page)).toBe(OPENING);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });

    test('turning CSS off gives plain HTML, and on returns to the same spot', async ({ page }) => {
      await page.goto('/');
      await centre(page, 'about');
      await page.waitForTimeout(300);
      const y = await page.evaluate(() => scrollY);
      const css = page.getByRole('button', { name: 'CSS', exact: true });
      await css.click();
      expect(await page.evaluate(() => getComputedStyle(document.querySelector('#about')!).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
      await expect(page.locator('canvas, .editor, .lens, .name')).toHaveCount(0);
      await css.click();
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
    });

    test('turning JS off keeps a finished, readable page', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'JS', exact: true }).click();
      expect(await applied(page)).toBe(rules.length);
      await expect(page.locator('#nav a').first()).toBeVisible();
      await expect(page.locator('h1 span').first()).toBeVisible();
      await page.getByRole('button', { name: 'JS', exact: true }).click();
      await expect.poll(() => applied(page)).toBe(OPENING);
    });
  });
}

test('desktop bar: the frame follows the section, then the nearest link', async ({ page }) => {
  await greeted(page);
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/');
  await centre(page, 'skills');
  await expect(page.locator('#nav a[aria-current]')).toHaveText('Skills');
  const gap = (id: string) => page.evaluate((i) => {
    const f = document.querySelector('.focus-frame')!.getBoundingClientRect(), w = document.querySelector(`[data-id="${i}"] span`)!.getBoundingClientRect();
    return Math.round(Math.abs(f.x + f.width / 2 - w.x - w.width / 2));
  }, id);
  await expect.poll(() => gap('skills')).toBeLessThanOrEqual(1);
  await page.locator('[data-id=life]').hover();
  await expect.poll(() => gap('life')).toBeLessThanOrEqual(1);
});

test('the letter I opens to the full screen and the line gets sharp', async ({ page }) => {
  await greeted(page);
  await page.goto('/');
  const eye = () => page.locator('.cloth').evaluate((e) => e.style.getPropertyValue('--eye'));
  await expect.poll(eye).not.toBe('');
  expect(await eye()).not.toBe('0.0px 0.0px 0.0px 0.0px');
  await jump(page, 1);
  await expect.poll(eye).toBe('0.0px 0.0px 0.0px 0.0px');
  await expect.poll(() => page.locator('.film-line b').last().evaluate((e) => getComputedStyle(e).filter)).toBe('blur(0px)');
});

test('phone menu works with the keyboard', async ({ page }) => {
  await greeted(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await jump(page, 1);
  await expect.poll(() => applied(page)).toBe(rules.length);
  const menu = page.locator('.menu');
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#nav a').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
  await expect(page.locator('#nav')).toHaveAttribute('inert', '');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('all content and links are there', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#nav a').first()).toBeVisible();
    for (const t of ['TRASHION', 'SIGNIFY', 'Nonton Yuk', 'This website']) await expect(page.getByRole('heading', { name: t })).toBeVisible();
  });
});

test('no private data in the page', async ({ page }) => {
  await page.goto('/');
  expect(await page.content()).not.toMatch(/(?<![\d.])(\+?62|0)8\d{8,}|\bborn (in|on)\b|date of birth/i) /* a phone number or a birth date */;
});

test('with a graphics card the hero is moving satin, and pressing it sends a wave', async () => {
  const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ baseURL: 'http://localhost:3100', viewport: { width: 1440, height: 850 } });
  const real = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }));
  test.skip(!real, 'no graphics card here, so the drawn threads are used');
  const errors: string[] = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
  await greeted(page);
  await page.goto('/');
  await expect.poll(() => applied(page), { timeout: 15000 }).toBe(rules.length - 1); // a second browser is busy too
  await expect(page.locator('.cloth canvas')).toHaveCount(0);
  const shot = async () => (await page.locator('.scene').screenshot()).toString('base64');
  const before = await shot();
  await page.mouse.click(900, 700);
  await page.waitForTimeout(400);
  expect(await shot()).not.toBe(before);
  // A charm on the chain opens its project.
  await page.evaluate(() => document.querySelector('.charms')!.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.waitForTimeout(1200);
  await page.locator('.charms a').first().click({ position: { x: 45, y: 150 } });
  await page.waitForURL('**/work/trashion');
  expect(errors).toEqual([]);
  await browser.close();
});

test('a button leans towards the mouse and settles back', async ({ page }) => {
  await greeted(page);
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/');
  await expect.poll(() => applied(page)).toBe(rules.length - 1);
  await page.waitForTimeout(900);
  const btn = page.locator('.actions .btn').first(), b = (await btn.boundingBox())!;
  await page.mouse.move(b.x + b.width - 6, b.y + 6, { steps: 4 });
  await expect.poll(async () => (await btn.boundingBox())!.x - b.x).toBeGreaterThan(1);
  await page.mouse.move(b.x, b.y - 200, { steps: 4 });
  await expect.poll(async () => Math.abs((await btn.boundingBox())!.x - b.x)).toBeLessThan(0.5);
});

test('without WebGL the drawn silk takes over and the project cards still work', async ({ page }) => {
  await greeted(page);
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind === 'webgl2' ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real;
  });
  await page.goto('/');
  await expect(page.locator('.cloth canvas')).toHaveCount(1);
  await expect(page.locator('.satin, .charms')).toHaveCount(0);
  await expect.poll(() => applied(page)).toBe(OPENING);
  await expect(page.locator('.card')).toHaveCount(4);
});

test('a graphics card that the processor imitates gets the drawn silk too', async ({ page }) => {
  await greeted(page);
  await page.goto('/');
  const name = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); return g ? String(g.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? g.RENDERER)) : ''; });
  test.skip(!/swiftshader/i.test(name), 'this browser has a real graphics card or no WebGL');
  await expect(page.locator('.cloth canvas')).toHaveCount(1);
  await expect(page.locator('.satin')).toHaveCount(0);
});
