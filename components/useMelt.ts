import { useEffect, type RefObject } from 'react';
import { calm } from './calm';

/** Text melts under the mouse. The element holds two copies: --x and --y say where the sharp one gets its hole and the blurred one shows (.melt in globals.css).
    The spot trails behind the mouse, and --r shrinks to nothing when the mouse leaves. */
export function useMelt(root: RefObject<HTMLElement | null>, live: boolean) {
  useEffect(() => {
    if (!live || calm() || !matchMedia('(hover: hover)').matches) return;
    const el = root.current!;
    let raf = 0, x = 0, y = 0, r = 0, mx = 0, my = 0, over = false;
    const tick = () => {
      x += (mx - x) * 0.11; y += (my - y) * 0.11; r += ((over ? 1 : 0) - r) * 0.08;
      el.style.setProperty('--x', `${x.toFixed(1)}px`); el.style.setProperty('--y', `${y.toFixed(1)}px`); el.style.setProperty('--r', r < 0.01 ? '0' : r.toFixed(3));
      raf = over || r >= 0.01 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const b = el.getBoundingClientRect(); mx = e.clientX - b.x; my = e.clientY - b.y;
      over = mx > -60 && my > -60 && mx < b.width + 60 && my < b.height + 60 && getComputedStyle(el).opacity === '1';
      if (over && !raf) { if (r < 0.01) { x = mx; y = my; } raf = requestAnimationFrame(tick); }
    };
    addEventListener('pointermove', move, { passive: true });
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); for (const v of ['--x', '--y', '--r']) el.style.removeProperty(v); };
  }, [live, root]);
}
