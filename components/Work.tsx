'use client';
import { useRef, type CSSProperties, type FocusEvent } from 'react';
import { projects } from '@/content/projects';
import { base, notYet } from '@/content/site';
import { Art } from './Art';
import { calm } from './calm';
import { Charms } from './Charms';
import { Cursors } from './Cursors';
import { useLayers } from './Layers';
import { useScroll } from './useScroll';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** One screen per project. Each card stays put while the next one slides over it.
    --in: how far a card has arrived. --under: how far the next card covers it. */
export function Work() {
  const { css, js } = useLayers();
  const list = useRef<HTMLUListElement>(null);
  useScroll(css && js, () => {
    if (calm()) return;
    const cards = [...list.current!.children] as HTMLElement[];
    // offsetTop of a sticky card moves with the scroll, so each place is worked out from the list.
    const top = list.current!.getBoundingClientRect().top, high = cards[0].offsetHeight;
    cards.forEach((el, i) => {
      const y = (top + i * high) / innerHeight;
      el.style.setProperty('--in', clamp(1 - y).toFixed(3));
      const under = i === cards.length - 1 ? 0 : clamp(-y);
      el.style.setProperty('--under', under.toFixed(3));
      el.style.opacity = under === 1 ? '0' : ''; // or it would show around the next card once that one shrinks. Not `visibility`: that drops keyboard focus
    });
  });

  // A covered card counts as "in view" for the browser, so Tab would land on something you cannot see.
  const uncover = (e: FocusEvent<HTMLLIElement>, i: number) => {
    // Measured now: --under is one frame old when somebody tabs quickly.
    const y = list.current!.getBoundingClientRect().top + i * e.currentTarget.offsetHeight;
    if (y < 0 && css && e.target.matches(':focus-visible')) scrollTo({ top: scrollY + y, behavior: 'instant' });
  };

  return (
    <section id="work" className="work" aria-labelledby="work-title">
      <h2 id="work-title"><Cursors text="Things I have built" picks={['built', 'Things']} /></h2>
      <Charms />
      <ul className="cards" ref={list}>
        {projects.map((p, i) => (
          <li key={p.slug} onFocus={(e) => uncover(e, i)} className={`card ${p.slug}`} style={{ '--len': p.name.length } as CSSProperties}>
            <div className="card-in" style={{ viewTransitionName: p.slug }}>
              <Art slug={p.slug} />
              <div className="card-text">
                <p>{p.line}</p>
                <p className="with">{p.facts[1][1]}</p>
                <p className="open" aria-hidden="true">Open the project</p>
              </div>
              <h3><a href={`${base}/work/${p.slug}`}>{p.name}</a></h3>
            </div>
          </li>
        ))}
      </ul>
      <p className="not-yet">Still in progress: {notYet.map((n, i) => <span key={n.name}>{i > 0 && ', and '}<strong>{n.name}</strong>, {n.text}</span>)}.</p>
    </section>
  );
}
