import { useEffect, useRef, type RefObject } from 'react';
import { calm } from './calm';

/** Calls `turn` every `ms` while the element is on screen. Never with less motion. */
export function useTurn(root: RefObject<HTMLElement | null>, live: boolean, ms: number, turn: () => void) {
  const latest = useRef(turn);
  latest.current = turn;
  useEffect(() => {
    if (!live || calm()) return;
    let id = 0;
    const io = new IntersectionObserver(([e]) => { clearInterval(id); if (e.isIntersecting) id = window.setInterval(() => latest.current(), ms); }, { threshold: 0.25 });
    io.observe(root.current!);
    return () => { io.disconnect(); clearInterval(id); };
  }, [root, live, ms]);
}
