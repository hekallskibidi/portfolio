import { test, expect } from '@playwright/test';

// The processor draws the chain here: this checks where things hang, not how fast they are.
for (const [width, height] of [[1440, 850], [1366, 660], [390, 844]]) {
  test(`${width}x${height}: a charm that is pushed down stays inside its section`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      Object.defineProperty(document, 'referrer', { value: location.origin + '/' });
      const real = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => WebGL2RenderingContext | null;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, options?: object) {
        if (kind !== 'webgl2') return real.call(this, kind, options);
        if (!this.closest('.charms')) return null;
        const gl = real.call(this, kind, { ...options, failIfMajorPerformanceCaveat: false });
        if (gl) gl.getExtension = () => null, gl.getParameter = () => 'test card';
        return gl;
      } as never;
    });
    await page.goto('/');
    await expect(page.locator('.charms a')).toHaveCount(4);
    await page.evaluate(() => {
      const box = document.querySelector('.charms')!;
      box.scrollIntoView({ block: 'end', behavior: 'instant' });
      const w = window as never as { low: number };
      w.low = -1e6;
      const look = () => {
        for (const a of box.querySelectorAll('a')) w.low = Math.max(w.low, a.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom);
        requestAnimationFrame(look);
      };
      look();
    });
    for (let i = 0; i < 4; i++) for (let n = 0; n < 3; n++) {
      const r = (await page.locator('.charms a').nth(i).boundingBox())!, x = r.x + r.width / 2;
      await page.mouse.move(x, r.y + 10);
      await page.mouse.move(x, r.y + r.height - 20, { steps: 4 });
      await page.waitForTimeout(150);
    }
    const low = await page.evaluate(() => (window as never as { low: number }).low);
    expect(low).toBeLessThan(-60);
  });
}
