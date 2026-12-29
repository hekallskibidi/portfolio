'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { base, tech } from '@/content/site';
import { calm } from './calm';
import { useLayers } from './Layers';

const CELLS = 8;
const some = (from: number[]) => from[Math.floor(Math.random() * from.length)];

type Deal = { shown: number[]; waiting: number[]; gate: number; traded: number[] };
const first: Deal = { shown: tech.map((_, i) => i).slice(0, CELLS), waiting: tech.map((_, i) => i).slice(CELLS), gate: 0, traded: [] };

/** The next shuffle: the logo at the gate leaves for the one that has waited longest, and two others trade places. */
function shuffle({ shown, waiting, gate }: Deal): Deal {
  const next = [...shown], places = next.map((_, i) => i).filter((i) => i !== gate), a = some(places), b = some(places.filter((i) => i !== a));
  next[gate] = waiting[0];
  [next[a], next[b]] = [next[b], next[a]];
  return { shown: next, waiting: [...waiting.slice(1), shown[gate]], gate: some(places), traded: [next[a], next[b]] };
}

/** The tools as a grid of logos that keeps being shuffled. Logos that wait stand unseen at the gate, the place that changes next.
    With less motion the style sheet gives every logo its own place. */
export function Tech() {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLUListElement>(null);
  const [deal, setDeal] = useState(first);
  useEffect(() => {
    if (!live || calm()) return;
    const el = root.current!;
    let timer = 0;
    const next = () => { if (!el.matches(':hover')) setDeal(shuffle); };
    const io = new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting) timer = window.setInterval(next, 1900); });
    io.observe(el);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [live]);

  // Two logos that trade places pass on either side of each other: above and below, or left and right within one column.
  useEffect(() => deal.traded.forEach((logo, i, both) => {
    const el = root.current!, cols = +getComputedStyle(el).getPropertyValue('--cols'), [a, b] = both.map((l) => deal.shown.indexOf(l) % cols), s = i ? 40 : -40;
    el.children[logo].animate([{}, { transform: `translate(${a === b ? `${s}px, 0` : `0, ${s}px`}) scale(.8)`, filter: 'blur(4px)' }, {}], { duration: 900, easing: 'ease-in-out' });
  }), [deal]);

  return (
    <div className="tech">
      <h3>Tools I have used</h3>
      <ul ref={root}>
        {tech.map(([src, name], i) => {
          const at = deal.shown.indexOf(i);
          return (
            <li key={src} data-on={at >= 0} style={{ '--c': at < 0 ? deal.gate : at } as CSSProperties}>
              <img src={`${base}/tech/${src}.svg`} width={44} height={44} alt="" fetchPriority="low" />{' '}<span>{name}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
