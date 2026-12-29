'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { base, tech } from '@/content/site';
import { calm } from './calm';
import { useLayers } from './Layers';

const CELLS = 8;
const mixed = (n: number) => Array.from({ length: n }, (_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);

type Deal = { shown: number[]; waiting: number[]; places: number[]; round: number; shut: boolean };
const first: Deal = { shown: tech.map((_, i) => i).slice(0, CELLS), waiting: tech.map((_, i) => i).slice(CELLS), places: [], round: 0, shut: false };

/** Covers three places at random. */
const cover = (d: Deal): Deal => ({ ...d, places: mixed(CELLS).slice(0, 3), round: d.round + 1, shut: true });

/** Under the covers the logo of the second place goes to the first, and that of the third to the second.
    The third place gets the logo of the first one, so it is a circle, or in two of three rounds one that has waited. */
function deal({ shown, waiting, places: [a, b, c], round, ...d }: Deal): Deal {
  const next = [...shown], circle = round % 3 === 1;
  next[a] = shown[b]; next[b] = shown[c]; next[c] = circle ? shown[a] : waiting[0];
  return { ...d, shown: next, waiting: circle ? waiting : [...waiting.slice(1), shown[a]], places: [a, b, c], round, shut: false };
}

/** The tools as a board of logos. They never travel: a place is covered, and when it opens another logo is in it.
    With less motion the style sheet gives every logo its own place. */
export function Tech() {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLUListElement>(null);
  const [now, setNow] = useState(first);
  useEffect(() => {
    if (!live || calm()) return;
    const el = root.current!;
    let timer = 0, open = 0;
    const next = () => { if (el.matches(':hover')) return; setNow(cover); open = window.setTimeout(() => setNow(deal), 860); };
    const io = new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting) timer = window.setInterval(next, 2400); });
    io.observe(el);
    return () => { io.disconnect(); clearInterval(timer); clearTimeout(open); setNow((d) => ({ ...d, shut: false, places: [] })); };
  }, [live]);

  return (
    <div className="tech">
      <h3>Tools I have used</h3>
      <div className="board">
      <ul ref={root}>
        {tech.map(([src, name], i) => {
          const at = now.shown.indexOf(i);
          return (
            <li key={src} data-on={at >= 0} style={{ '--c': Math.max(0, at) } as CSSProperties}>
              <img src={`${base}/tech/${src}.svg`} width={44} height={44} alt="" fetchPriority="low" />{' '}<span>{name}</span>
            </li>
          );
        })}
      </ul>
      {live && <div className="covers" aria-hidden="true">{now.shown.map((_, c) => { const i = now.places.indexOf(c); return <i key={c} data-do={i < 0 ? undefined : now.shut ? 'shut' : 'open'} style={{ '--i': i } as CSSProperties} />; })}</div>}
      </div>
    </div>
  );
}
