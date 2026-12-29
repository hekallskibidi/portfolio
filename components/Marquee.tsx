'use client';
import { Fragment, useEffect, useRef } from 'react';
import { calm } from './calm';
import { useBrowser, useLayers } from './Layers';

/** Rows of large words that never stop running. They run faster while the page scrolls and slow to a halt under the mouse. */
export function Marquee({ rows }: { rows: string[][] }) {
  const { css, js } = useLayers();
  const live = css && js, copies = useBrowser() ? 6 : 1;
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!live || calm()) return;
    const el = root.current!, runs = el.getAnimations({ subtree: true });
    let raf = 0, rate = 1, y = scrollY, over = false;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const v = Math.abs(scrollY - y); y = scrollY;
      const to = over ? 0 : 1 + Math.min(5, v / 12);
      if (Math.abs(to - rate) < 0.005) return;
      rate += (to - rate) * 0.07;
      for (const a of runs) a.playbackRate = rate;
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      for (const a of runs) if (e.isIntersecting) a.play(); else a.pause();
      if (e.isIntersecting) { y = scrollY; raf = requestAnimationFrame(tick); }
    });
    io.observe(el);
    const enter = (e: PointerEvent) => { over = e.pointerType === 'mouse'; }, leave = () => { over = false; };
    el.addEventListener('pointerenter', enter); el.addEventListener('pointerleave', leave);
    return () => { io.disconnect(); cancelAnimationFrame(raf); el.removeEventListener('pointerenter', enter); el.removeEventListener('pointerleave', leave); };
  }, [live]);

  return (
    <div className="marquee" ref={root}>
      <p className={live ? 'sr' : undefined}>{rows.map((r) => r.join(', ')).join('. ')}.</p>
      {live && rows.map((words, r) => (
        <div key={r} className="run" aria-hidden="true">
          {/* two equal halves, each wide enough for a large screen: the first half leaves while the second takes its place */}
          {Array.from({ length: copies }, (_, k) => <Fragment key={k}>{words.map((w) => <span key={w}>{w}<i /></span>)}</Fragment>)}
        </div>
      ))}
    </div>
  );
}
