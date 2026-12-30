import { test, expect } from '@playwright/test';

test.beforeEach(({ page }) => page.addInitScript(() => Object.defineProperty(document, 'referrer', { value: location.origin + '/' })));

test('letters of a heading widen under the mouse, and the heading is plain text again afterwards', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 850 });
  await page.goto('/');
  const h = page.locator('#awards > h2');
  await h.evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' }));
  await page.waitForTimeout(500);
  const before = (await h.boundingBox())!, text = await h.innerText();
  await page.mouse.move(before.x + 330, before.y + 60, { steps: 5 });
  const widest = () => h.evaluate((e) => Math.max(0, ...[...e.querySelectorAll('b')].map((b) => parseFloat(getComputedStyle(b).fontStretch))));
  await expect.poll(widest).toBeGreaterThan(125);
  expect(await h.boundingBox()).toEqual(before); // nothing around it moves
  await page.mouse.move(before.x + 330, before.y + 600, { steps: 3 });
  await expect(h.locator('*')).toHaveCount(0);
  expect(await h.innerText()).toBe(text);
});

test('skills: the tools can be read without opening anything, one row opens at a time and leads to the proof', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    const rows = page.locator('#skills details');
    await expect(rows).toHaveCount(4);
    // The colour comes with the mouse, no click needed, and leaves the open row.
    const colour = (n: number) => rows.nth(n).evaluate((e) => getComputedStyle(e, '::before').clipPath);
    await rows.nth(2).locator('summary').hover();
    await expect.poll(() => colour(2)).toContain('130%'); await expect.poll(() => colour(0)).not.toContain('130%');
    await expect(rows.nth(2)).not.toHaveAttribute('open');
    for (const tools of ['Next.js, React, TypeScript, CSS', 'Flutter, Dart, Firebase', 'Raspberry Pi, Arduino', 'Flex sensors, MPU6050']) await expect(page.locator('#skills summary').getByText(tools)).toBeVisible();
    await page.locator('#skills summary').nth(1).click();
    await expect(rows.nth(1)).toHaveAttribute('open', '');
    await expect(rows.nth(0)).not.toHaveAttribute('open');
    await expect(rows.nth(1).getByRole('link', { name: 'See Nonton Yuk' })).toHaveAttribute('href', '/work/nonton-yuk');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('on phones the hero buttons stand clear of the text above them', async ({ page }) => {
  for (const width of [360, 390, 480, 600, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const box = async (s: string) => (await page.locator(s).boundingBox())!;
    const [name, intro, actions, dock] = [await box('.stage h1'), await box('.intro'), await box('.actions'), await box('[data-layers]')];
    expect(name.y + name.height, `${width}: name`).toBeLessThanOrEqual(intro.y);
    expect(intro.y + intro.height, `${width}: text`).toBeLessThanOrEqual(actions.y);
    expect(actions.y + actions.height, `${width}: buttons`).toBeLessThanOrEqual(dock.y);
  }
});

test('the HTML that is sent says everything once and says whose page it is', async ({ request }) => {
  const html = await (await request.get('/')).text(), body = html.slice(html.indexOf('<body')).replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  for (const line of ['I learn by making things that do something.', 'I want an internship where my code', 'Game of Thrones']) expect(text.split(line).length - 1, line).toBe(1);
  expect(text).not.toContain('I l e a r n'); expect(text).not.toContain('Bonjour');
  expect(html).toContain('<link rel="canonical" href="https://hekallskibidi.github.io/portfolio');
  const me = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]);
  expect([me['@type'], me.name]).toEqual(['Person', 'Haikal Peto Cendekia']);
  for (const [path, end] of [['/lab', '/lab'], ['/work/signify', '/work/signify']]) expect(await (await request.get(path)).text()).toContain(`rel="canonical" href="https://hekallskibidi.github.io/portfolio${end}"`);
});

test('a refresh starts at the top, also from a menu link, and going back still returns to the old place', async ({ page }) => {
  const y = () => page.evaluate(() => scrollY), down = () => page.evaluate(() => scrollTo({ top: 6000, behavior: 'instant' }));
  await page.goto('/'); await page.waitForTimeout(500); await down(); expect(await y()).toBe(6000);
  await page.reload(); await page.waitForTimeout(1500); expect(await y()).toBe(0);
  await page.goto('/#skills'); await expect.poll(y).toBeGreaterThan(3000);
  await page.reload(); await page.waitForTimeout(1500); expect(await y()).toBe(0); expect(page.url()).not.toContain('#');
  await down(); await page.waitForTimeout(300); await page.goto('/lab'); await page.goBack();
  await page.waitForLoadState(); await expect.poll(async () => Math.abs((await y().catch(() => 0)) - 6000)).toBeLessThan(200); // the page may still be changing when it is asked
});
