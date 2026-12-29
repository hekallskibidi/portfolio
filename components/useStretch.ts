import { useEffect } from 'react';
import { calm } from './calm';

const near = (d: number) => 46 * Math.exp(-d * d);

/** Letters of a heading widen under the mouse and their neighbours make room, so every word keeps its place, like the name in the hero.
    The heading is split into letters only while it moves. At rest it is plain text again. */
export function useStretch(live: boolean) {
  useEffect(() => {
    if (!live || calm()) return;
    let close = () => {}, over: Element | null = null, px = 0, py = 0;
    const open = (h: HTMLElement) => {
      close();
      const text = h.textContent!, base = parseFloat(getComputedStyle(h).fontStretch), size = parseFloat(getComputedStyle(h).fontSize);
      const words = text.split(' ').map((w) => { const el = document.createElement('span'); el.append(...[...w].map((c) => Object.assign(document.createElement('b'), { textContent: c }))); return el; });
      h.replaceChildren(...words.flatMap((w, i) => i ? [' ', w] : [w]));
      const at = h.getBoundingClientRect(), wide = words.map((w) => w.getBoundingClientRect().width);
      const rows = words.map((w) => [...w.children].map((el) => { const r = el.getBoundingClientRect(); return { el: el as HTMLElement, x: r.x + r.width / 2 - at.x, y: r.y + r.height / 2 - at.y, d: 0, v: 0 }; }));
      words.forEach((w, i) => { w.style.cssText = `display:inline-block;white-space:nowrap;width:${wide[i]}px`; });
      let raf = 0;
      const tick = () => {
        const r = h.getBoundingClientRect();
        let moving = over === h;
        for (const row of rows) {
          const push = row.map((c) => over === h ? near(Math.hypot((px - r.x - c.x) / size, (py - r.y - c.y) / size * 1.6) / 0.75) : 0), mean = push.reduce((a, b) => a + b, 0) / row.length;
          row.forEach((c, i) => {
            c.v = (c.v + (push[i] - mean - c.d) * 0.09) * 0.72; c.d += c.v;
            c.el.style.fontStretch = `${Math.min(150, Math.max(50, base + c.d)).toFixed(1)}%`;
            moving ||= Math.abs(c.d) + Math.abs(c.v) > 0.3;
          });
        }
        if (moving) raf = requestAnimationFrame(tick); else close();
      };
      raf = requestAnimationFrame(tick);
      close = () => { cancelAnimationFrame(raf); h.textContent = text; close = () => {}; now = null; };
      now = h;
    };
    let now: Element | null = null; // the heading that is split at the moment
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX; py = e.clientY;
      over = (e.target as Element).closest?.('main > section:not(.stage, .next) h2, .contact h2') ?? null;
      if (over && over !== now) { if (over.childElementCount) over = null; else open(over as HTMLElement); }
    };
    const leave = () => { over = null; };
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    addEventListener('scroll', leave, { passive: true });
    return () => { close(); document.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); removeEventListener('scroll', leave); };
  }, [live]);
}
