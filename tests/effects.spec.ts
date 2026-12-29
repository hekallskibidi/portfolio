import { test, expect, chromium, type Page } from '@playwright/test';
import { marquee, tech } from '../content/site';
import sharp from 'sharp';
import { land } from '../components/land';
import { abroad, pins, quotes, volunteering } from '../content/life';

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
  await expect(page.locator('.marquee p')).toHaveText(marquee.flat().join('. ') + '.');
});

test('every tool takes its turn, eight at a time', async ({ page }) => {
  await show(page, '.tech ul');
  const seen = new Set<string>();
  await expect.poll(async () => { const on = await page.locator('.tech li[data-on=true] span').allTextContents(); expect(on.length).toBe(8); on.forEach((t) => seen.add(t)); return seen.size; }, { timeout: 25000 }).toBe(tech.length);
  expect(await page.locator('.tech img').evaluateAll((l) => (l as HTMLImageElement[]).every((i) => i.naturalWidth > 0))).toBe(true);
});

test('two logos trade places, and every place always holds exactly one', async ({ page }) => {
  await show(page, '.tech ul');
  const places = () => page.locator('.tech li[data-on=true]').evaluateAll((l) => Object.fromEntries(l.map((e) => [e.textContent!.trim(), +getComputedStyle(e).getPropertyValue('--c')])));
  let was = await places(), trades = 0;
  for (let i = 0; i < 40 && trades < 3; i++) {
    await page.waitForTimeout(300);
    const now = await places();
    expect(Object.values(now).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    const moved = Object.keys(now).filter((k) => k in was && was[k] !== now[k]);
    if (moved.length) { const [a, b] = moved; expect(moved.length).toBe(2); expect([now[a], now[b]]).toEqual([was[b], was[a]]); trades++; }
    was = now;
  }
  expect(trades).toBe(3);
});

test('logos that trade places slantwise do not run into each other', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.4; }); // then the last place of the top row trades with the first of the bottom row
  await show(page, '.tech ul');
  // How close the two come on the whole way, for three trades.
  const gaps = await page.evaluate(() => new Promise<number[]>((done) => {
    const gaps: number[] = [], old = Element.prototype.animate; let pair: Element[] = [];
    Element.prototype.animate = function (this: Element, ...x) {
      if (this.matches('.tech li')) pair.push(this);
      if (pair.length === 2) {
        const imgs = pair.map((e) => e.querySelector('img')!), end = performance.now() + 900; pair = []; let near = Infinity;
        const look = () => {
          const [a, b] = imgs.map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
          near = Math.min(near, Math.hypot(a[0] - b[0], a[1] - b[1]));
          if (performance.now() < end) requestAnimationFrame(look); else if (gaps.push(near) === 3) done(gaps);
        };
        look();
      }
      return old.apply(this, x as Parameters<typeof old>);
    };
  }));
  expect(Math.min(...gaps), gaps.map(Math.round).join(' ')).toBeGreaterThan(65); // about the size of a logo while it moves
});

test('a cursor called Haikal selects a word, and the visitor selects one as "You"', async ({ page }) => {
  await show(page, '.contact h2');
  await expect(page.locator('.contact .pick[data-name=Haikal]')).toHaveCount(1);
  await page.locator('.contact .part').first().hover();
  await expect(page.locator('.contact .part').first().locator('.pick')).toHaveAttribute('data-name', 'You');
  await expect(page.getByRole('heading', { name: 'I am looking for an internship.', exact: true })).toBeVisible();
});

test('the headline types one thing after the other, and is read out as a whole sentence', async ({ page }) => {
  await show(page, '#about-title');
  await expect(page.locator('.typed > span')).toHaveText('gloves', { timeout: 9000 });
  expect(await page.locator('#about-title .whole').textContent()).toBe('robots, gloves, apps and web pages.');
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

test('the paper rolls off a certificate', async ({ page }) => {
  await show(page, '.peel');
  const k = () => page.locator('.peel').first().evaluate((e) => +getComputedStyle(e).getPropertyValue('--k'));
  expect(await k()).toBeLessThan(0.2);
  await page.locator('.peel').first().hover();
  await expect.poll(k).toBeGreaterThan(0.9);
});

test.describe('less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('all tools, words and cards can be read at once', async ({ page }) => {
    await show(page, '.tech');
    expect(await page.locator('.tech li').evaluateAll((l) => l.filter((e) => getComputedStyle(e).opacity === '1' && e.getBoundingClientRect().height > 40).length)).toBe(tech.length);
    expect(new Set(await page.locator('.tech li').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return `${r.x} ${r.y}`; }))).size).toBe(tech.length);
    await expect(page.locator('.whole')).toBeVisible(); await expect(page.locator('.typed')).toBeHidden();
    await expect(page.locator('.pick')).toHaveCount(0);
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
  await expect(page.locator('.sheet').first()).toBeHidden();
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

test('what people say is shown only when there is something real to show', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.words li')).toHaveCount(quotes.length);
});

test('with a graphics card gold fills the words and cools into the colour of the next section', async () => {
  const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ baseURL: 'http://localhost:3100', viewport: { width: 1280, height: 850 } });
  try {
    await skip(page); await page.goto('/'); await page.waitForTimeout(1500);
    test.skip(!(await page.locator('.gild[data-gold]').count()), 'no graphics card here, so the words are plain gold text');
    // How much of the screen is gold, and the colour of its middle.
    const look = async (at: number) => {
      await page.locator('.gild').evaluate((e, at) => { const r = e.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + at * (r.height - innerHeight), behavior: 'instant' }); }, at);
      await page.waitForTimeout(900);
      const { data, info } = await sharp(await page.screenshot({ clip: { x: 0, y: 80, width: 1280, height: 680 } })).raw().toBuffer({ resolveWithObject: true });
      let gold = 0; for (let i = 0; i < data.length; i += info.channels) if (data[i] > 120 && data[i] > data[i + 2] * 1.4) gold++;
      const m = (340 * 1280 + 640) * info.channels; return { gold: gold / (data.length / info.channels), middle: [...data.subarray(m, m + 3)] };
    };
    const dust = await look(0.08), full = await look(0.46), run = await look(0.68), end = await look(1);
    expect(full.gold).toBeGreaterThan(dust.gold * 1.5); expect(run.gold).toBeGreaterThan(full.gold * 1.5);
    for (const v of end.middle) expect(Math.abs(v - 16)).toBeLessThan(3);
    // The filled letters end exactly where the font ends: no gold on pixels where the same text in white leaves nothing.
    await look(0.46);
    const shot = async () => sharp(await page.screenshot({ clip: { x: 0, y: 80, width: 1280, height: 680 } })).greyscale().raw().toBuffer();
    const gold = await shot();
    await page.addStyleTag({ content: '.gild canvas { display: none; } .gild[data-gold] p { color: #fff; }' });
    const text = await shot(); let out = 0, letters = 0;
    for (let i = 0; i < text.length; i++) { if (text[i] > 128) letters++; else if (text[i] < 20 && gold[i] > 40) out++; }
    expect(out / letters).toBeLessThan(0.001);
  } finally { await browser.close(); }
});
