import { test, expect } from '@playwright/test';
import { projects } from '../content/projects';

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

test('every project card opens its case study', async ({ page }) => {
  for (const p of projects) {
    await page.goto('/'); // not '/#work': the browser drops focus set before its jump to the hash, within the first frame
    await page.locator('.card').getByRole('link', { name: p.name }).press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.name);
  }
  await page.locator('#nav').getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/#about$/);
});

test('recruiter sheet opens and closes with the keyboard', async ({ page }) => {
  await page.goto('/');
  const button = page.getByRole('button', { name: 'For recruiters' });
  await button.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('link', { name: /@/ })).toHaveAttribute('href', /^mailto:/);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(button).toBeFocused();
});

test('boat drives to a thrown cup and passes a leaf', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/work/trashion');
  const says = page.locator('.boat-says'), count = page.locator('.boat-count');
  await page.getByRole('button', { name: 'Throw a leaf' }).press('Enter');
  await expect(says).toContainText('leaf', { timeout: 20_000 });
  await expect(count).toHaveText('0 cups reached');
  await page.locator('.pond').click({ position: { x: 700, y: 300 } });
  await expect(says).toContainText('Driving', { timeout: 20_000 });
  await expect(count).toHaveText('1 cup reached', { timeout: 20_000 });
});

test('boat shows the result at once without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/work/trashion');
  await page.getByRole('button', { name: 'Throw a cup' }).click();
  await expect(page.locator('.boat-count')).toHaveText('1 cup reached');
});

test('hand follows sliders and names the gesture', async ({ page }) => {
  await page.goto('/work/signify');
  const word = page.locator('.hand-word');
  await expect(word).toHaveText('Open hand');
  for (const n of ['Thumb', 'Middle', 'Ring', 'Little']) await page.getByRole('slider', { name: n }).press('End');
  await expect(word).toHaveText('Pointing');
  await page.getByRole('button', { name: 'Fist' }).click();
  await expect(word).toHaveText('Fist');
});

test('phone searches, saves, and survives without a connection', async ({ page }) => {
  await page.goto('/work/nonton-yuk');
  const phone = page.locator('.phone'), search = phone.getByRole('searchbox');
  await search.pressSequentially('house', { delay: 60 });
  await expect(phone.locator('.ph-card')).toHaveCount(1);
  await expect(page.locator('.behind li').first()).toContainText('still the newest');
  await phone.locator('.ph-card').click();
  await phone.getByRole('button', { name: /Tambahkan/ }).click();
  await phone.getByRole('button', { name: 'Watchlist', exact: true }).click();
  await phone.getByRole('combobox').selectOption('Selesai');
  await expect(phone.locator('.ph-stats')).toContainText('1Selesai');
  await page.getByRole('button', { name: 'Cut the connection' }).click();
  await phone.getByRole('button', { name: 'Home' }).click();
  await search.fill('grimm');
  await expect(phone.locator('.ph-state')).toContainText('Koneksi internet bermasalah');
  await page.getByRole('button', { name: 'Reconnect' }).click();
  await phone.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(phone.locator('.ph-card')).toHaveCount(1);
});

test('a case study still reads as plain HTML', async ({ page }) => {
  await page.goto('/work/signify');
  await page.getByRole('button', { name: 'CSS', exact: true }).click();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('.toy-off')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible();
});

for (const width of [390, 1440]) {
  test(`project titles stay on screen and clear of the facts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    for (const p of projects) {
      await page.goto(`/work/${p.slug}`);
      const h = (await page.locator('h1').boundingBox())!, d = (await page.locator('.case-top dl').boundingBox())!, bar = (await page.locator('header').boundingBox())!;
      expect(h.x).toBeGreaterThanOrEqual(0);
      expect(h.x + h.width).toBeLessThanOrEqual(width);
      expect(h.y + 8).toBeGreaterThanOrEqual(bar.y + bar.height);
      expect(h.y >= d.y + d.height - 4 || h.y + h.height <= d.y).toBe(true);
    }
  });
}

test('Shift+Tab brings a covered project card back into view', async ({ page }) => {
  await page.goto('/');
  const link = (n: string) => page.locator('.card').getByRole('link', { name: n });
  await link('This website').focus();
  await page.keyboard.press('Shift+Tab');
  await expect(link('Nonton Yuk')).toBeFocused();
  await expect.poll(() => link('Nonton Yuk').evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })).toBe(true);
});
