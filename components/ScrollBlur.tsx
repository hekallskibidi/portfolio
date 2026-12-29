'use client';
import { useEffect, useRef } from 'react';
import { calm } from './calm';
import { useLayers } from './Layers';

/** A veil of blur on the bottom edge while the page moves. It clears 180 ms after scrolling stops. */
export function ScrollBlur() {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!live || calm()) return;
    const el = root.current!;
    let idle = 0;
    const show = (ms: number) => {
      el.dataset.on = '';
      clearTimeout(idle);
      idle = window.setTimeout(() => { delete el.dataset.on; }, ms);
    };
    const on = () => show(180);
    // A graphics card stalls on its very first blur, so that happens while the page still loads, not on the first scroll.
    const early = requestAnimationFrame(() => { if (document.querySelector('[data-gl=on]')) show(700); });
    addEventListener('scroll', on, { passive: true });
    return () => { removeEventListener('scroll', on); clearTimeout(idle); cancelAnimationFrame(early); };
  }, [live]);
  return live ? <div ref={root} className="scroll-blur" aria-hidden="true">{[1, 2, 3, 4, 5, 6].map((i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</div> : null;
}
