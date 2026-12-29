'use client';
import { useCallback, useRef, useState } from 'react';
import { awards, type Award } from '@/content/life';
import { calm } from './calm';
import { Drawing, type Frame } from './Drawing';
import { rosette, type Rosette } from './engrave';
import { useLayers } from './Layers';
import { useScroll } from './useScroll';

const metal = { gold: [226, 178, 84], silver: [205, 212, 214], bronze: [201, 128, 82], none: [236, 231, 220] };
/** Every award gets its own rosette, so no two medals look the same. */
const pattern = (a: Award, i: number): Rosette => ({ petals: 5 + ((i * 5) % 9), twist: 2 + (i % 3), rgb: metal[a.medal] });

/** A medal that is engraved again for whichever award you are reading. */
export function Awards() {
  const { css, js } = useLayers();
  const live = css && js;
  const list = useRef<HTMLOListElement>(null);
  const [on, setOn] = useState(0);
  const turn = useRef({ from: pattern(awards[0], 0), to: 0, at: -9 });

  // While scrolling, the award on the reading line is the active one.
  useScroll(live, () => {
    const rows = [...list.current!.children], line = innerHeight * (innerWidth < 810 ? 0.62 : 0.5);
    let best = 0, far = Infinity;
    rows.forEach((r, i) => { const b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - line); if (d < far) { far = d; best = i; } });
    setOn(best);
  });

  const draw = useCallback((c: CanvasRenderingContext2D, f: Frame) => {
    const s = turn.current;
    if (s.to !== on) { s.from = pattern(awards[s.to], s.to); s.to = on; s.at = f.t; }
    rosette(c, f, s.from, pattern(awards[on], on), calm() ? 1 : (f.t - s.at) / 0.8);
  }, [on]);

  return (
    <section id="awards" className="awards" aria-labelledby="awards-title">
      <h2 id="awards-title">{awards.length} awards</h2>
      <div className="awards-in">
        {live && (
          <div className="medal" aria-hidden="true">
            <Drawing draw={draw} />
            <span key={on} style={{ '--len': awards[on].front.length, color: `rgb(${metal[awards[on].medal]})` } as React.CSSProperties}>{awards[on].front}</span>
          </div>
        )}
        <ol ref={list} className="award-list">
          {awards.map((a, i) => (
            <li key={a.title} data-on={live && on === i} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOn(i); }}>
              <h3>{a.title}</h3>
              <p className={`won ${a.medal}`}>{a.front}</p>
              <p>{a.detail}</p>
              {a.year && !a.title.includes(a.year) && <p className="year">{a.year}</p>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
