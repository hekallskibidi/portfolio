'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { tech } from '@/content/site';
import { calm } from './calm';
import { useLayers } from './Layers';

const CELLS = 8;

/** The tools as a grid of logos. With motion, eight places take turns: one logo leaves in a blur while the next one rises.
    With less motion the style sheet gives every logo its own place. */
export function Tech() {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLUListElement>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!live || calm()) return;
    const el = root.current!;
    let timer = 0;
    const next = () => { if (!el.matches(':hover')) setTurn((t) => (t + 1) % Math.ceil(tech.length / CELLS)); };
    const io = new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting) timer = window.setInterval(next, 3200); });
    io.observe(el);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [live]);

  return (
    <div className="tech">
      <h3>Tools I have used</h3>
      <ul ref={root}>
        {tech.map(([src, name], i) => (
          <li key={src} data-on={Math.floor(i / CELLS) === turn} style={{ '--c': i % CELLS } as CSSProperties}>
            <img src={`/tech/${src}.svg`} width={44} height={44} alt="" fetchPriority="low" />{' '}<span>{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
