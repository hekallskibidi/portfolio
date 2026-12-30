import { test, expect, type Page } from '@playwright/test';

const word = (page: Page) => page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.preloader li')].map((l) => l.checkVisibility() ? +getComputedStyle(l).opacity : 0)));

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`the greeting plays on every refresh (motion: ${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const far = () => page.evaluate(() => Math.abs(document.querySelector('#work')!.getBoundingClientRect().top));
    const linked = async () => { await page.goto('/#work'); await expect.poll(far).toBeLessThan(5); await page.reload(); };
    for (const go of [() => page.goto('/'), () => page.reload(), linked]) {
      await go();
      await expect(page.locator('.preloader')).toBeVisible();
      await page.keyboard.press('Shift'); // any key skips it
      await expect(page.locator('.preloader')).toBeHidden();
    }
    await page.waitForTimeout(600); expect(await page.evaluate(() => scrollY)).toBe(0); // a refresh starts at the top, also when the greeting is skipped
  });
}

test('the greeting does not wait for the scripts', async ({ page }) => {
  await page.route('**/*.js', (r) => r.abort());
  await page.goto('/', { waitUntil: 'commit' });
  await expect.poll(() => word(page), { timeout: 1500 }).toBeGreaterThan(0.6);
  await expect(page.locator('.preloader')).toBeHidden({ timeout: 12_000 }); // and it never locks anyone out
});

test('the hero is complete from the first frame, and drawn before the greeting lifts', async ({ page }) => {
  await page.addInitScript(() => {
    const seen: Record<string, unknown> = (window as never as { seen: Record<string, unknown> }).seen = {};
    const look = () => {
      const h = document.documentElement, stage = document.querySelector('.stage');
      if (!h) return void requestAnimationFrame(look);
      if (stage) seen.first ??= h.className.match(/\br\d\b/g)?.length ?? 0;
      if (h.dataset.load === 'out') seen.letters ??= [...document.querySelectorAll('.name path')].filter((p) => p.getAttribute('d')).length;
      if (h.dataset.load === 'out') seen.pictures ??= [...document.images].filter((i) => !i.complete).length;
      requestAnimationFrame(look);
    };
    look();
  });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => (window as never as { seen: unknown }).seen), { timeout: 12_000 }).toEqual({ first: 5, letters: 6, pictures: 0 });
});

test('the wheel turns before the heavy graphics are set up, and its last word is gone before the name shows', async ({ page }) => {
  await page.addInitScript(() => {
    const seen = ((window as never as { seen: string[] }).seen = []) as string[], get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
      if (a[0] === 'webgl2' && !this.closest('.stage, .drape') && document.documentElement.dataset.load && !document.documentElement.dataset.turned) seen.push(this.parentElement!.className);
      return get.apply(this, a as never);
    } as never;
  });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => { const h = document.documentElement; return h.dataset.load === 'out' && getComputedStyle(h.querySelector('.preloader')!).opacity > '0.7' ? +getComputedStyle(h.querySelector('.preloader ul')!).opacity : 1; }), { timeout: 12_000, intervals: [16] }).toBeLessThan(0.3);
  expect(await page.evaluate(() => (window as never as { seen: string[] }).seen)).toEqual([]);
});

test('coming back from a project page skips the greeting', async ({ page }) => {
  await page.goto('/work/signify');
  await page.locator('header .logo').click();
  await expect(page.locator('.stage')).toBeVisible();
  await expect(page.locator('.preloader')).toBeHidden({ timeout: 300 });
});

test('the wheel greets in many scripts, and starts and ends with Halo', async ({ page }) => {
  await page.goto('/');
  const words = await page.locator('.preloader li').allTextContents();
  expect([words[0], words.at(-1)]).toEqual(['Halo', 'Halo']);
  const scripts = ['Latin', 'Han', 'Devanagari', 'Cyrillic', 'Hiragana', 'Thai', 'Arabic', 'Hangul', 'Greek', 'Georgian', 'Ethiopic', 'Hebrew'];
  for (const s of scripts) expect(words.some((w) => new RegExp(`\\p{Script=${s}}`, 'u').test(w)), s).toBe(true);
});
