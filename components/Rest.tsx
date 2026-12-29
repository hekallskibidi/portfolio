'use client';
import { useRef, useState, type CSSProperties } from 'react';
import { education, languages } from '@/content/life';
import { useLayers } from './Layers';
import { useTurn } from './useTurn';

const Pairs = ({ title, items, on }: { title: string; items: { place: string; text: string }[]; on?: number }) => (
  <div className="pairs">
    <h3>{title}</h3>
    <dl>{items.map((i, n) => <div key={i.place} className="rise" data-on={n === on}><dt>{i.place}</dt><dd>{i.text}</dd></div>)}</dl>
  </div>
);

/** Schools and languages. What he is looking for is said in each of his languages, one after the other, and leads to the contact section. */
export function Rest() {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLElement>(null);
  const [now, setNow] = useState(0);
  useTurn(root, live, 3000, () => setNow((n) => (n + 1) % languages.length));
  return (
    <section ref={root} className="rest" aria-label="Schools and languages">
      <Pairs title="Schools" items={education} />
      <Pairs title="Languages" items={languages} on={live ? now : undefined} />
      {live && (
        <p className="say" aria-hidden="true">
          {languages.map((l, i) => (
            <span key={l.code} lang={l.code} data-on={i === now}>
              {/* Japanese has no spaces, so its line gives the places where it may break */}
              {l.say.split(' ').map((w, k) => <b key={k} style={{ '--i': k } as CSSProperties}>{w}{l.code === 'ja' ? '' : '\u00a0'}</b>)}
            </span>
          ))}
        </p>
      )}
    </section>
  );
}
