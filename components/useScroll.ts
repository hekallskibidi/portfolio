import { useEffect, useRef } from 'react';

/** Runs `update` once, then at most once per frame while the page scrolls or resizes. */
export function useScroll(live: boolean, update: () => void) {
  const latest = useRef(update);
  latest.current = update;
  useEffect(() => {
    if (!live) return;
    let frame = 0;
    const run = () => { frame = 0; latest.current(); };
    const queue = () => { frame ||= requestAnimationFrame(run); };
    run();
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    return () => { removeEventListener('scroll', queue); removeEventListener('resize', queue); cancelAnimationFrame(frame); };
  }, [live]);
}
