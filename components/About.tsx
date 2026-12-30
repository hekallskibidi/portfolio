'use client';
import { useMemo, useState, type PointerEvent } from 'react';
import { about, base, builds } from '@/content/site';
import { Builds } from './Builds';
import { Drawing } from './Drawing';
import { glove } from './engrave';
import { useLayers } from './Layers';
import { Portrait } from './Portrait';
import { Roll } from './Roll';
import { Reveal } from './Reveal';
import { voyage } from './sea';

const list = `${builds.slice(0, -1).join(', ')} and ${builds.at(-1)}.`;

/** The red spot follows the mouse behind everything, and gets smaller the closer it is to a button. */
const spot = (e: PointerEvent<HTMLElement>) => {
  const el = e.currentTarget, r = el.getBoundingClientRect(), far = Math.min(...[...document.querySelectorAll('button')].map((b) => {
    const q = b.getBoundingClientRect();
    return q.width ? Math.hypot(Math.max(q.left - e.clientX, 0, e.clientX - q.right), Math.max(q.top - e.clientY, 0, e.clientY - q.bottom)) : Infinity;
  }));
  el.style.setProperty('--x', `${e.clientX - r.x}px`); el.style.setProperty('--y', `${e.clientY - r.y}px`);
  el.style.setProperty('--near', Math.min(1, 0.1 + far / 260).toFixed(3));
};

/** What he builds in letters as wide as the page and a text that lights up with scroll. */
export function About() {
  const { css, js } = useLayers();
  const live = css && js;
  const [photo, setPhoto] = useState(false);
  const boat = useMemo(voyage, []);
  const chips: Record<string, React.ReactNode> = { trashion: <Drawing draw={boat} />, signify: <Drawing draw={glove} />, 'nonton-yuk': <><i /><i /><i /></> }; // posters on three shelves
  const school = (s: string) => s.split(/(As-Syifa)/).map((w) => (w === 'As-Syifa' ? <span key={w} className="one">{w}</span> : w));

  return (
    <section id="about" className="about" aria-labelledby="about-title" onPointerMove={live ? spot : undefined}>
      {live && <i className="spot" aria-hidden="true" />}
      <h2 id="about-title">I build <span className="whole">{list}</span></h2>
      <Builds words={builds} />
      <div className="beside"><Portrait photo={photo} /></div>
      <div className="told">
        <Reveal>
          {about.map((a) => (typeof a === 'string' ? school(a) : (
            <a key={a.slug} className={`made ${a.slug}`} href={`${base}/work/${a.slug}`}>{live && <span className="chip" aria-hidden="true">{chips[a.slug]}</span>}{a.text}</a>
          )))}
        </Reveal>
        {live && <button type="button" className="btn" onClick={() => setPhoto(!photo)}><Roll>{photo ? 'Back to dots' : 'See my photo'}</Roll></button>}
      </div>
    </section>
  );
}
