import { useEffect } from 'react';
import { calm } from './calm';

/** Buttons lean towards a mouse, and their colour comes in from the side it entered and leaves by the side it left. */
export function usePull(live: boolean) {
  useEffect(() => {
    if (!live || calm()) return;
    let on: HTMLElement | null = null;
    const side = (el: HTMLElement, y: number) => { const r = el.getBoundingClientRect(); el.style.setProperty('--side', y < r.y + r.height / 2 ? '0%' : '100%'); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = (e.target as Element).closest?.<HTMLElement>('.btn, .close, [data-dock] > button') ?? null;
      if (el !== on) {
        if (on) { side(on, e.clientY); on.style.removeProperty('--mx'); on.style.removeProperty('--my'); }
        if (el) side(el, e.clientY);
        on = el;
      }
      if (!on) return;
      const r = on.getBoundingClientRect();
      const pull = on.matches('.metal') ? 2 : 1; // the main action is a stronger magnet
      on.style.setProperty('--mx', `${((e.clientX - r.x - r.width / 2) * 0.1 * pull).toFixed(1)}px`);
      on.style.setProperty('--my', `${((e.clientY - r.y - r.height / 2) * 0.2 * pull).toFixed(1)}px`);
      on.style.setProperty('--gx', `${(e.clientX - r.x).toFixed(0)}px`);
      on.style.setProperty('--gy', `${(e.clientY - r.y).toFixed(0)}px`);
    };
    document.addEventListener('pointermove', move, { passive: true });
    return () => document.removeEventListener('pointermove', move);
  }, [live]);
}
