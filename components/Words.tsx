'use client';
import { useCallback } from 'react';
import { quotes, type Quote } from '@/content/life';
import { calm } from './calm';
import { Drawing, type Draw } from './Drawing';
import { rosette, type Rosette } from './engrave';
import { useLayers } from './Layers';

/** What people say about working with him, each with a seal of their own. Shows nothing until there is a real quote in content/life.ts. */
export function Words() {
  if (!quotes.length) return null;
  return (
    <section className="words" aria-labelledby="words-title">
      <h2 id="words-title">People I worked with</h2>
      <ul>{quotes.map((q, i) => <Card key={q.name} q={q} i={i} />)}</ul>
    </section>
  );
}
function Card({ q, i }: { q: Quote; i: number }) {
  const { css, js } = useLayers();
  const draw = useCallback<Draw>((c, f) => { const seal: Rosette = { petals: 5 + ((i * 4) % 9), twist: 2 + (i % 3), rgb: [226, 178, 84] }; rosette(c, f, seal, seal, calm() ? 1 : Math.min(1, f.t)); }, [i]);
  return (
    <li>
      {css && js && <div className="seal" aria-hidden="true"><Drawing draw={draw} /><span>{q.name[0]}</span></div>}
      <figure><blockquote>{q.text}</blockquote><figcaption><b>{q.name}</b>, {q.role}</figcaption></figure>
    </li>
  );
}
