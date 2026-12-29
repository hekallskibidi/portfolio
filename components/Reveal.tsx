'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { calm } from './calm';
import { useLayers } from './Layers';

// From the letter that is being lit: how many letters back each colour reaches (::highlight rules in globals.css). The rest ahead is dim.
const EDGE = [['reveal-1', 0, 10], ['reveal-2', 10, 22], ['reveal-3', 22, 40]] as const;

/** Text that lights up letter by letter as it scrolls, with a golden edge.
    The browser colours ranges of the text (CSS highlights), so the text stays one piece for readers and search engines. A browser without them shows it lit. */
export function Reveal({ children }: { children: ReactNode }) {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!live || calm() || !('highlights' in CSS)) return;
    const el = root.current!, nodes: { node: Node; from: number }[] = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let size = 0;
    while (walk.nextNode()) { nodes.push({ node: walk.currentNode, from: size }); size += walk.currentNode.textContent!.length; }
    const span = (from: number, to: number) => {
      const r = new Range(), at = (i: number) => { const x = nodes.findLast((n) => n.from <= i)!; return [x.node, Math.min(i - x.from, x.node.textContent!.length)] as const; };
      r.setStart(...at(from)); r.setEnd(...at(to));
      return r;
    };
    const keep = (i: number) => Math.min(size, Math.max(0, Math.round(i)));
    let raf = 0, front = -1, seen = false;
    const tick = () => {
      const r = el.getBoundingClientRect(), H = innerHeight;
      const to = Math.min(1, Math.max(0, (H * 0.86 - r.top) / (r.height + H * 0.42))) * (size + 40);
      front = front < 0 ? to : front + (to - front) * 0.14; // it glides, also when the wheel jumps
      if (Math.abs(to - front) < 0.3) front = to;
      CSS.highlights.set('reveal-dim', new Highlight(span(keep(front), size)));
      for (const [name, a, b] of EDGE) CSS.highlights.set(name, new Highlight(span(keep(front - b), keep(front - a))));
      raf = seen && front !== to ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (seen && !raf) raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { rootMargin: '20%' });
    io.observe(el); tick();
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake);
    return () => {
      io.disconnect(); cancelAnimationFrame(raf); removeEventListener('scroll', wake); removeEventListener('resize', wake);
      for (const name of ['reveal-dim', ...EDGE.map(([n]) => n)]) CSS.highlights.delete(name);
    };
  }, [live]);

  return <p ref={root}>{children}</p>;
}
