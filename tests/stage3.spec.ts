import { test, expect } from '@playwright/test';
import { abroad, awards, education, languages, roles, training, volunteering } from '../content/life';

const record = [...awards.map((a) => a.title), ...roles.flatMap((g) => g.items.map((r) => r.role)), ...volunteering.map((v) => v.title), ...training.map((t) => t.title), ...[...abroad, ...education, ...languages].map((x) => x.place)];

test.use({ viewport: { width: 1280, height: 850 } });
let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

// Skip the greeting, it covers the page for the first seconds.
test.beforeEach(({ page }) => page.addInitScript(() => Object.defineProperty(document, 'referrer', { value: location.origin + '/' })));

test('the whole record is listed, with and without CSS', async ({ page }) => {
  expect([awards.length, roles.flatMap((g) => g.items).length, volunteering.length]).toEqual([14, 11, 3]);
  await page.goto('/');
  for (const t of record) await expect(page.getByText(t, { exact: true }).first()).toBeAttached();
  await page.getByRole('button', { name: 'CSS', exact: true }).click();
  for (const t of record) await expect(page.getByText(t, { exact: true }).first()).toBeVisible();
  await expect(page.locator('canvas, .name')).toHaveCount(0);
});

test('the medal follows the award you are reading', async ({ page }) => {
  await page.goto('/');
  const row = (n: number) => page.locator('.award-list li').nth(n);
  for (const n of [0, 5, 13]) {
    await row(n).evaluate((e) => { const r = e.getBoundingClientRect(); scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); });
    await expect(row(n)).toHaveAttribute('data-on', 'true');
    await expect(page.locator('.medal span')).toHaveText(awards[n].front);
  }
});

test('the letters of the name make room under the pointer', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(3500);
  const width = () => page.locator('.scene .name g').first().evaluate((g) => g.getBoundingClientRect().width);
  const before = await width();
  const r = (await page.locator('.scene .name g').first().boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await expect.poll(width).toBeGreaterThan(before * 1.25);
});

test('copy puts the email address on the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#contact');
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/@gmail\.com$/);
});

test('lab controls change the effects', async ({ page }) => {
  await page.goto('/lab');
  const picture = () => page.locator('.t-medal canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL().length);
  await page.locator('.t-medal').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const before = await picture();
  await page.getByRole('slider', { name: 'Petals' }).press('End');
  await expect.poll(async () => Math.abs((await picture()) - before)).toBeGreaterThan(3000);
});

test.describe('a device that asks for less motion', () => {
  test.use({ reducedMotion: 'reduce' } as object);
  test('stays still, and a link with ?motion=on turns motion on for good', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const shot = async () => (await page.locator('.scene').screenshot()).toString('base64');
    await page.waitForTimeout(500);
    const a = await shot();
    expect(a.length).toBeGreaterThan(5000);
    await page.waitForTimeout(400);
    expect(await shot()).toBe(a);
    await expect(page.getByRole('button', { name: /animations/ })).toHaveCount(0);
    await page.goto('/?motion=on');
    await page.goto('/');
    await expect.poll(async () => { const b = await shot(); await page.waitForTimeout(200); return b !== (await shot()); }).toBe(true);
  });
});

test('without CSS on a phone, the buttons leave the last contact links free', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'CSS', exact: true }).click();
  // Netlify's badge lifts the buttons by 56px on the live site.
  await expect.poll(() => page.evaluate(() => {
    scrollTo({ top: 1e6, behavior: 'instant' });
    const keys = [...document.querySelectorAll('[data-dock] > :not(dialog)')].map((e) => e.getBoundingClientRect().top);
    const links = [...document.querySelectorAll('.contact a')].map((e) => e.getBoundingClientRect().bottom);
    return Math.min(...keys) - Math.max(...links);
  }), { timeout: 4000 }).toBeGreaterThan(56);
});

test('the certificates open', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'See the Laravel certificate' })).toHaveAttribute('href', /^https:\/\/sanbercode\.com\/certificate\//);
  const link = page.getByRole('link', { name: 'See the ITechno Cup certificate' });
  expect((await request.get((await link.getAttribute('href'))!)).ok()).toBe(true);
});
