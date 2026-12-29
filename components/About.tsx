'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { about, builds } from '@/content/site';
import { useLayers } from './Layers';
import { Portrait } from './Portrait';
import { ScrollText } from './ScrollText';

type Tag = { text: string; x: number; y: number; w: number; size: number };

/** About text that sharpens with scroll, plus a lens that shows the markup under the design. */
export function About() {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLElement>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [photo, setPhoto] = useState(false);
  const flip = () => setPhoto(!photo);

  useEffect(() => {
    if (!live) return;
    const el = root.current!;
    const measure = () => {
      const base = el.getBoundingClientRect();
      setTags([...el.querySelectorAll<HTMLElement>('[data-tag]')].map((n) => {
        const r = n.getBoundingClientRect();
        const tag = n.tagName.toLowerCase();
        return { text: `<${tag}>${n.dataset.tag}</${tag}>`, x: r.x - base.x, y: r.y - base.y, w: r.width, size: parseFloat(getComputedStyle(n).fontSize) };
      }));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [live]);

  const move = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.x}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.y}px`);
  };

  return (
    <section id="about" className="about" ref={root} aria-labelledby="about-title" onPointerMove={live ? move : undefined}>
      <h2 id="about-title" data-tag="I build robots, gloves, apps and web pages.">
        I build{' '}
        <span className="rotator">
          {builds.map((b, i) => (
            <span key={b}>{i === builds.length - 1 ? 'and ' : ''}<b>{b}</b>{i === builds.length - 1 ? '.' : ', '}</span>
          ))}
        </span>
      </h2>
      <Portrait photo={photo} onFlip={flip} />
      <div className="told">
        <p data-tag={about}><ScrollText text={about} /></p>
        {live && <button type="button" className="btn" onClick={flip}>{photo ? 'Back to code' : 'See my photo'}</button>}
      </div>
      {live && (
        <div className="lens" aria-hidden="true">
          {tags.map((t) => (
            <code key={t.text} style={{ left: t.x, top: t.y, width: t.w, fontSize: t.size * 0.82 }}>{t.text}</code>
          ))}
        </div>
      )}
    </section>
  );
}
