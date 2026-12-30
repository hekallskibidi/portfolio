import { test, expect, chromium, type Page } from '@playwright/test';
import { marquee, tech } from '../content/site';
import sharp from 'sharp';
import { land } from '../components/land';
import { abroad, pins, quotes, volunteering, languages } from '../content/life';

const skip = (page: Page) => page.addInitScript(() => Object.defineProperty(document, 'referrer', { value: location.origin + '/' }));
const show = async (page: Page, sel: string, block: ScrollLogicalPosition = 'center') => {
  await skip(page); await page.goto('/');
  await page.locator(sel).first().evaluate((e, block) => e.scrollIntoView({ block, behavior: 'instant' }), block);
};

test('button text rolls up and the colour covers the whole button', async ({ page }) => {
  await show(page, '.told .btn');
  const btn = page.getByRole('button', { name: 'See my photo', exact: true });
  await btn.hover();
  await expect.poll(() => btn.locator('.roll > span').evaluate((e) => parseFloat(getComputedStyle(e).translate.split(' ')[1]))).toBeLessThan(-20);
  await expect.poll(() => btn.evaluate((e) => getComputedStyle(e, '::before').translate)).toMatch(/^(none|0px( 0px)?)$/);
});

test('the marquee runs, stops under the mouse, and is read out once', async ({ page }) => {
  await show(page, '.marquee');
  const x = () => page.locator('.run').first().evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e);
  const a = await x(); await expect.poll(x).not.toBe(a);
  await page.locator('.marquee').hover();
  await expect.poll(async () => { const p = await x(); await page.waitForTimeout(150); return Math.abs(await x() - p); }).toBeLessThan(0.3);
  await expect(page.locator('.marquee p')).toHaveText(marquee.map((r) => r.join(', ')).join('. ') + '.');
});

test('every tool takes its turn, eight at a time', async ({ page }) => {
  test.setTimeout(70000);
  await show(page, '.tech ul');
  const seen = new Set<string>();
  await expect.poll(async () => { const on = await page.locator('.tech li[data-on=true] span').allTextContents(); expect(on.length).toBe(8); on.forEach((t) => seen.add(t)); return seen.size; }, { timeout: 50000 }).toBe(tech.length);
  expect(await page.locator('.tech img').evaluateAll((l) => (l as HTMLImageElement[]).every((i) => i.naturalWidth > 0))).toBe(true);
});

test('every logo has one place, where two of them turn over like a coin', async ({ page }) => {
  await show(page, '.tech ul');
  const read = () => page.locator('.tech li').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(), box = e.parentElement!.getBoundingClientRect(); return { name: e.textContent!.trim(), on: (e as HTMLElement).dataset.on === 'true', place: +getComputedStyle(e).getPropertyValue('--c'), turned: getComputedStyle(e).transform, x: r.x + r.width / 2 - box.x, w: box.width / 4 }; }));
  const first = await read(), side = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const now = await read();
    now.forEach((l, k) => {
      expect(l.place).toBe(first[k].place); expect(l.turned).toContain('matrix'); // without the turn both sides would show at once
      expect(Math.abs(l.x - (l.place % 4 + 0.5) * l.w)).toBeLessThan(l.w * 0.2); // it turns, but it never leaves its place
      if (l.on !== first[k].on) side.add(l.name);
    });
    expect(now.filter((l) => l.on).map((l) => l.place).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    await page.waitForTimeout(100);
  }
  expect(side.size).toBeGreaterThanOrEqual(6); expect(side.size % 2).toBe(0); // both sides of a coin change together
});

test('a cursor called Haikal selects a word, and the visitor selects one as "You"', async ({ page }) => {
  await show(page, '.contact h2');
  await expect(page.locator('.contact .pick[data-name=Haikal]')).toHaveCount(1);
  await page.locator('.contact .part').first().hover();
  await expect(page.locator('.contact .part').first().locator('.pick')).toHaveAttribute('data-name', 'You');
  await expect(page.getByRole('heading', { name: 'I am looking for an internship.', exact: true })).toBeVisible();
});

test('the headline shows what he builds, one word at a time as wide as the page, and reads as a sentence', async ({ page }) => {
  await show(page, '#about-title');
  expect(await page.locator('#about-title').textContent()).toBe('I build hardware, software and prototypes.');
  const wide = () => page.locator('.big [data-at=on] b').evaluateAll((l) => { const r = l.map((e) => e.getBoundingClientRect()); return Math.abs(r.at(-1)!.right - r[0].left - l[0].closest('.builds')!.clientWidth); });
  for (const word of ['SOFTWARE', 'PROTOTYPES', 'HARDWARE']) { await expect(page.locator('.big [data-at=on]')).toHaveText(word, { timeout: 9000 }); await expect.poll(wide).toBeLessThan(2); }
  await page.locator('.builds p span').nth(2).hover(); await expect(page.locator('.big [data-at=on]')).toHaveText('PROTOTYPES'); await page.waitForTimeout(3600); await expect(page.locator('.big [data-at=on]')).toHaveText('PROTOTYPES'); // it waits under the mouse
});

test('the about text lights up with scroll and stays one text', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(500);
  const dim = () => page.evaluate(() => [...CSS.highlights.get('reveal-dim')!].map((r) => (r as Range).toString()).join(''));
  const to = (part: number) => page.locator('.told p').evaluate((e, k) => scrollTo({ top: (k < 0 ? e.getBoundingClientRect().bottom : e.getBoundingClientRect().top) + scrollY - innerHeight * Math.abs(k), behavior: 'instant' }), part);
  await to(0.95); await expect.poll(dim).toMatch(/^I am a student at SMKIT As-Syifa Boarding School/);
  await to(-0.2); await expect.poll(dim).toBe('');
  await expect(page.locator('.told p')).toHaveText(/^I am a student.*a robot boat that looks for plastic, a glove that reads.*than me\.$/);
  await expect(page.locator('.told').getByRole('link', { name: 'robot boat' })).toHaveAttribute('href', /\/work\/trashion$/);
});

test('a volunteering card opens under the mouse and with the keyboard', async ({ page }) => {
  await show(page, '.give ul');
  const text = (i: number) => page.locator('.give li > div').nth(i).evaluate((e) => +getComputedStyle(e).opacity);
  await expect.poll(() => text(0)).toBe(1);
  await page.locator('.give li').nth(2).hover();
  await expect.poll(async () => [await text(0), await text(2)]).toEqual([0, 1]);
  await page.mouse.move(2, 2);
  await page.getByRole('button', { name: volunteering[1].title }).focus();
  await expect.poll(async () => [await text(2), await text(1)]).toEqual([0, 1]);
});

test('certificates come out of the folder in turns, and the course under the mouse gets its own', async ({ page }) => {
  await show(page, '.folder');
  const out = () => page.locator('.folder a[data-out=true]').getAttribute('href'), first = await out();
  await expect.poll(out, { timeout: 5000 }).not.toBe(first);
  const row = page.locator('.training li').nth(1);
  await row.hover();
  await expect.poll(out).toContain('sanbercode'); await expect(row).toHaveAttribute('data-on', 'true');
  await page.waitForTimeout(3200); expect(await out()).toContain('sanbercode'); // it waits while the mouse is there
  const top = (q: string) => page.locator(q).evaluate((e) => e.getBoundingClientRect().top);
  expect(await top('.folder a[data-out=true]')).toBeLessThan(await top('.folder .front') - 60);
});

test('volunteering cards open in turns until the visitor picks one', async ({ page }) => {
  await show(page, '.give ul'); await page.mouse.move(2, 2);
  const on = () => page.locator('.give li').evaluateAll((l) => l.findIndex((e) => (e as HTMLElement).dataset.on === 'true'));
  const was = await on(); await expect.poll(on, { timeout: 6000 }).not.toBe(was);
  await page.locator('.give li').nth(2).hover(); await page.mouse.move(2, 2);
  await page.waitForTimeout(3800); expect(await on()).toBe(2);
});

test('the search for an internship is said in every language he lists, one at a time', async ({ page }) => {
  await show(page, '.rest');
  const seen = new Set<string>();
  await expect.poll(async () => { seen.add((await page.locator('.say [data-on=true]').getAttribute('lang'))!); return seen.size; }, { timeout: 16000 }).toBe(languages.length);
  await expect(page.locator('.say [data-on=true]')).toHaveCount(1);
  await expect(page.locator('.rest .pairs [data-on=true]')).toHaveCount(1);
});

test.describe('less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('all tools, words and cards can be read at once', async ({ page }) => {
    await show(page, '.tech');
    expect(await page.locator('.tech li').evaluateAll((l) => l.filter((e) => getComputedStyle(e).opacity === '1' && e.getBoundingClientRect().height > 40).length)).toBe(tech.length);
    expect(new Set(await page.locator('.tech li').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return `${r.x} ${r.y}`; }))).size).toBe(tech.length);
    await expect(page.locator('.whole')).toBeVisible(); await expect(page.locator('.builds')).toBeHidden();
    await expect(page.locator('.pick')).toHaveCount(0);
    const still = () => page.evaluate(() => ['.folder', '.give ul', '.say'].map((q) => [...document.querySelectorAll(`${q} [data-on], ${q} [data-out]`)].map((e) => (e as HTMLElement).dataset.on ?? (e as HTMLElement).dataset.out).join()).join('|'));
    const was = await still(); await show(page, '.folder'); await page.waitForTimeout(3400); expect(await still()).toBe(was);
  });
});

test('without JavaScript everything new is plain text', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto('/');
  for (const v of volunteering) await expect(page.locator('.give').getByText(v.text)).toBeVisible();
  for (const [, name] of tech) await expect(page.locator('.tech').getByText(name, { exact: true })).toBeVisible();
  await expect(page.locator('.marquee p')).toBeVisible();
  await expect(page.locator('.gild p')).toHaveText('I compete.');
  for (const a of abroad) await expect(page.locator('.abroad').getByText(a.text)).toBeVisible();
  await expect(page.locator('.folder')).toBeHidden(); await expect(page.locator('.say')).toBeHidden();
  expect(await page.locator('.training li img').evaluateAll((l) => l.every((i) => i.getBoundingClientRect().width > 100))).toBe(true);
});

test('the page keeps its height while the scripts load, so a menu link lands where it should', async ({ page, browser }) => {
  const bare = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  await bare.route(/_next\/static.*\.js/, (r) => r.abort());
  const place = (p: Page) => p.evaluate(() => ['#about', '.marquee', '#skills', '.gild', '.training', '.give', '.abroad'].map((q) => Math.round(document.querySelector(q)!.getBoundingClientRect().height)));
  await skip(bare); await bare.goto('/'); await skip(page); await page.goto('/');
  await page.waitForTimeout(800);
  const [a, b] = [await place(bare), await place(page)];
  expect(a.map((h, i) => Math.abs(h - b[i]) < 4), `${a} then ${b}`).toEqual(a.map(() => true));
});

test('the line in the hero melts under the mouse and heals', async ({ page }) => {
  await skip(page); await page.goto('/');
  await page.locator('.stage').evaluate((e) => scrollTo({ top: e.getBoundingClientRect().height - innerHeight, behavior: 'instant' }));
  const line = page.locator('.film-line'), r = () => line.evaluate((e) => +e.style.getPropertyValue('--r'));
  await expect.poll(() => line.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  const b = (await line.boundingBox())!;
  await page.mouse.move(b.x + 100, b.y + 60); await page.mouse.move(b.x + 160, b.y + 80);
  await expect.poll(r).toBeGreaterThan(0.8);
  await expect(page.locator('.melted')).toBeVisible();
  await page.mouse.move(b.x + b.width + 300, 5);
  await expect.poll(r).toBe(0);
});

test('with a graphics card haze rises between two sections, but not before the last lines were readable', async () => {
  const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ baseURL: 'http://localhost:3100', viewport: { width: 1280, height: 850 } });
  try {
    await skip(page); await page.goto('/'); await page.waitForTimeout(1500);
    test.skip(!(await page.locator('.haze').count()), 'no graphics card here, so the sections keep their edge');
    const haze = page.locator('.give').locator('xpath=preceding-sibling::div[1]').locator('canvas');
    const at = async (part: number) => { await page.locator('.give').evaluate((e, part) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * part, behavior: 'instant' }), part); await page.waitForTimeout(250); return haze.evaluate((e: HTMLElement) => +e.style.getPropertyValue('--up')); };
    expect(await at(0.8)).toBeLessThan(0.2);
    expect(await at(0.3)).toBeGreaterThan(0.9);
  } finally { await browser.close(); }
});

test('the map knows land from water', () => {
  for (const [lat, lon] of [[-6.6, 107], [52, -1], [40, -100], [-25, 135], [65, 100], [-85, 0]]) expect(land(lat, lon), `${lat} ${lon}`).toBe(true);
  for (const [lat, lon] of [[0, -150], [-16.5, 0], [30, -40], [-10, 80], [70, 0], [-16.5, -120]]) expect(land(lat, lon), `${lat} ${lon}`).toBe(false);
});

for (const reduced of [false, true]) test(`the globe goes to the place you pick${reduced ? ', at once with less motion' : ''}`, async ({ page }) => {
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await show(page, '.globe');
    // From the middle of the globe, in parts of its size. Both are measured at once, because the page may still move.
    const dot = (name: string) => page.locator('.globe span', { hasText: name }).evaluate((e) => { const a = e.getBoundingClientRect(), g = e.closest('.globe')!.getBoundingClientRect(), s = Math.min(g.width, g.height); return { x: (a.x + 6 - g.x - g.width / 2) / s, y: (a.y + 6 - g.y - g.height / 2) / s }; });
    for (const [i, a] of abroad.entries()) {
      await page.locator('.abroad button').nth(i).click();
      await expect(page.locator('.globe span[data-on=true]')).toHaveCount(a.at.length);
      for (const p of pins) await expect.poll(async () => { const d = await dot(p.name); return Math.hypot(d.x, d.y); }, { message: `${p.name} at ${width}` }).toBeLessThan(0.43);
    }
    const [home, my, sg] = [await dot('Indonesia'), await dot('Malaysia'), await dot('Singapore')];
    expect(my.x).toBeLessThan(sg.x); expect(sg.x).toBeLessThan(home.x); // west to east
    expect(my.y).toBeLessThan(sg.y); expect(sg.y).toBeLessThan(home.y); // north to south
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
});

for (const reduced of [false, true]) test(`pictures ${reduced ? 'stand still' : 'fall'} in the footer and leave the text free`, async ({ page }) => {
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await show(page, '.contact');
    const at = () => page.locator('.fall img').evaluateAll((l) => l.map((e) => (e as HTMLElement).style.transform).join());
    await expect.poll(at).toContain('scale');
    const was = await at(); await page.waitForTimeout(400);
    expect(await at() === was).toBe(reduced);
    expect(await page.locator('.fall img').evaluateAll((l) => (l as HTMLImageElement[]).every((i) => i.naturalWidth > 0))).toBe(true);
    // The part where pictures are fully visible starts after the text, or on phones ends above it.
    const [fall, head, mail, sign] = await page.locator('.contact').evaluate((e) => ['.fall', 'h2', '.mail button', '.sign'].map((q) => { const r = e.querySelector(q)!.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; }));
    if (width > 809) { expect(fall.left).toBeGreaterThan(mail.right - 40); expect(fall.bottom).toBeLessThanOrEqual(sign.top + 40); } else expect(fall.bottom).toBeLessThanOrEqual(head.top + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
});

test('the page after the footer has no end, and gives the way back', async ({ page }) => {
  await show(page, '.endless', 'start');
  const at = () => page.locator('.fall img').last().evaluate((e) => e.style.transform);
  const left = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY);
  await page.mouse.move(640, 400);
  for (let i = 0; i < 60; i++) {
    await page.mouse.wheel(0, 900); await page.waitForTimeout(25);
    expect(await page.locator('.endless-in').evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBe(0);
  }
  await expect.poll(left).toBeGreaterThan(720); // there is always more
  const was = await at(); await page.mouse.wheel(0, 600); await expect.poll(at).not.toBe(was);
  await page.keyboard.press('End'); await expect.poll(left).toBeGreaterThan(720);
  await page.locator('.endless').getByRole('link', { name: 'Back to the top' }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test('with less motion the page ends with the footer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await show(page, '.contact');
  await expect(page.locator('.endless')).toHaveCount(0);
  expect(await page.evaluate(() => Math.abs(document.querySelector('.contact')!.getBoundingClientRect().bottom + scrollY - document.documentElement.scrollHeight))).toBeLessThan(10);
});

test('what people say is shown only when there is something real to show', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.words li')).toHaveCount(quotes.length);
});

test('with a graphics card black lacquer fills the words and runs into the colour of the next section', async () => {
  const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ baseURL: 'http://localhost:3100', viewport: { width: 1280, height: 850 } });
  try {
    await skip(page); await page.goto('/'); await page.waitForTimeout(1500);
    test.skip(!(await page.locator('.gild[data-gold]').count()), 'no graphics card here, so the words are plain text');
    // How much of the screen is still the red light behind the words, and the colour of its middle.
    const look = async (at: number) => {
      await page.locator('.gild').evaluate((e, at) => { const r = e.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + at * (r.height - innerHeight), behavior: 'instant' }); }, at);
      await page.waitForTimeout(900);
      const { data, info } = await sharp(await page.screenshot({ clip: { x: 0, y: 80, width: 1280, height: 680 } })).raw().toBuffer({ resolveWithObject: true });
      let red = 0; for (let i = 0; i < data.length; i += info.channels) if (data[i] > 40 && data[i] > data[i + 1] * 2) red++;
      const m = (340 * 1280 + 640) * info.channels; return { red: red / (data.length / info.channels), middle: [...data.subarray(m, m + 3)] };
    };
    const dust = await look(0.08), full = await look(0.46), run = await look(0.68), end = await look(1);
    expect(full.red).toBeLessThan(dust.red - 0.04); expect(run.red).toBeLessThan(full.red * 0.7);
    for (const v of end.middle) expect(Math.abs(v - 16)).toBeLessThan(3);
    // The filled letters end exactly where the font ends: nothing on pixels where the same text in white leaves nothing.
    await look(0.46);
    const shot = async () => sharp(await page.screenshot({ clip: { x: 0, y: 80, width: 1280, height: 680 } })).greyscale().raw().toBuffer();
    const black = await shot(); await page.addStyleTag({ content: '.gild canvas { display: none; }' });
    const bare = await shot(); await page.addStyleTag({ content: '.gild[data-gold] p { color: #fff; }' });
    const text = await shot(); let out = 0, letters = 0;
    for (let i = 0; i < text.length; i++) { if (text[i] - bare[i] > 100) letters++; else if (text[i] === bare[i] && Math.abs(black[i] - bare[i]) > 14) out++; }
    expect(out / letters).toBeLessThan(0.001);
  } finally { await browser.close(); }
});
