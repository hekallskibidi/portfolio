'use client';
import { useEffect, useRef, useState } from 'react';
import { calm } from './calm';
import { useBrowser, useLayers } from './Layers';
import { useTurn } from './useTurn';

const STOPS = [50, 75, 100, 125, 150]; // how wide the typeface can go, in percent

/** What he builds, one word at a time, as wide as the page. The letters share the width: they breathe in a slow wave, and one that grows under the mouse takes its room from the others.
    Screen readers, less motion and no scripts get the list as a sentence in the heading instead (.whole). */
export function Builds({ words }: { words: string[] }) {
  const { css, js } = useLayers(), browser = useBrowser();
  const live = css && js;
  const root = useRef<HTMLDivElement>(null), held = useRef(false);
  const [[now, last], setNow] = useState([0, -1]);
  const go = (i: number) => setNow(([n, l]) => (i === n ? [n, l] : [i, n]));
  useTurn(root, live, 3200, () => { if (!held.current) go((now + 1) % words.length); });

  useEffect(() => {
    if (!live || !browser || calm()) return;
    const el = root.current!, rows = [...el.querySelectorAll<HTMLElement>('.big > span')].map((row) => [...row.children] as HTMLElement[]);
    let raf = 0, wide = new Map<string, number[]>(), W = 0, room = 0, near = 0, over = false, px = 0, mx = 0, seen = false;
    // How much room each letter takes at each stop, in ems. Between two stops it changes evenly.
    const measure = () => {
      const probe = document.createElement('span'), all = [...new Set(rows.flat().map((b) => b.textContent!))];
      probe.className = 'big'; probe.style.cssText = 'position:absolute;visibility:hidden;font-size:100px;height:auto;width:auto;contain:none';
      probe.innerHTML = all.map((c) => STOPS.map((s) => `<b style="position:static;display:inline-block;font-stretch:${s}%">${c}</b>`).join('')).join('');
      el.append(probe);
      const w = [...probe.children].map((b) => b.getBoundingClientRect().width / 100);
      wide = new Map(all.map((c, i) => [c, w.slice(i * STOPS.length, (i + 1) * STOPS.length)]));
      probe.remove();
    };
    const size = () => { W = el.clientWidth; room = W / parseFloat(getComputedStyle(el.querySelector('.big')!).fontSize); };
    const tick = (time: number) => {
      raf = seen ? requestAnimationFrame(tick) : 0;
      near += ((over ? 1 : 0) - near) * 0.08; mx += (px - mx) * 0.14;
      const t = time / 1000;
      for (const row of rows) {
        if (!(row[0].parentElement as HTMLElement).dataset.at) continue;
        const w = row.map((b) => wide.get(b.textContent!)!);
        const want = row.map((_, i) => 1 + 0.42 * Math.sin(t * 1.15 - i * 0.75) + near * 1.5 * Math.exp(-((((i + 0.5) / row.length - mx) * 7) ** 2)));
        // Find the scale at which all letters together are exactly as wide as the page.
        let lo = 0, hi = 4;
        const width = (k: number) => w.map((a, i) => Math.min(a[4], Math.max(a[0], a[2] * want[i] * k)));
        for (let s = 0; s < 14; s++) { const k = (lo + hi) / 2; if (width(k).reduce((a, b) => a + b) > room) hi = k; else lo = k; }
        // Every letter is a layer of its own that only moves and stretches, which costs almost nothing. Its real shape changes in steps of 5%, too small to see.
        let left = 0;
        width(lo).forEach((x, i) => {
          const a = w[i], k = Math.min(3, Math.max(0, a.findLastIndex((v) => v <= x))), to = Math.round((STOPS[k] + 25 * Math.min(1, Math.max(0, (x - a[k]) / (a[k + 1] - a[k] || 1)))) / 5) * 5;
          if (row[i].dataset.w !== `${to}`) { row[i].dataset.w = `${to}`; row[i].style.fontStretch = `${to}%`; }
          row[i].style.transform = `translateX(${left.toFixed(4)}em) scaleX(${(x / (a[k] + ((a[k + 1] - a[k]) * (to - STOPS[k])) / 25)).toFixed(4)})`;
          left += x;
        });
      }
    };
    let off = false;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf && W) raf = requestAnimationFrame(tick); });
    const ro = new ResizeObserver(() => { if (el.clientWidth !== W) size(); });
    document.fonts.ready.then(() => { if (off) return; measure(); size(); ro.observe(el); io.observe(el); });
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); px = (e.clientX - r.x) / r.width; if (!over) mx = near < 0.05 ? px : mx; over = true; }, leave = () => { over = false; };
    const big = el.querySelector('.big') as HTMLElement;
    big.addEventListener('pointermove', move, { passive: true }); big.addEventListener('pointerleave', leave);
    return () => { off = true; seen = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); big.removeEventListener('pointermove', move); big.removeEventListener('pointerleave', leave); };
  }, [live, browser]);

  if (!live) return null;
  return (
    <div className="builds" ref={root} aria-hidden="true">
      <p>
        {browser && words.map((w, i) => (
          <span key={w} data-on={i === now} onPointerEnter={() => { held.current = true; go(i); }} onPointerLeave={() => { held.current = false; }} onClick={() => go(i)}>{w}</span>
        ))}
      </p>
      <div className="big">
        {browser && words.map((w, i) => (
          <span key={w} data-at={i === now ? 'on' : i === last ? 'gone' : undefined}>
            {[...w.toUpperCase()].map((c, k) => <b key={k} style={{ '--i': k } as React.CSSProperties}>{c}</b>)}
          </span>
        ))}
      </div>
    </div>
  );
}
