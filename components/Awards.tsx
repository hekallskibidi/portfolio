'use client';
import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { awards, type Award } from '@/content/life';
import { calm } from './calm';
import { Drawing, type Frame } from './Drawing';
import { rosette, type Rosette } from './engrave';
import { useLayers } from './Layers';
import { useScroll } from './useScroll';

const metal = { gold: [226, 178, 84], silver: [205, 212, 214], bronze: [201, 128, 82], none: [236, 231, 220] };
/** Every award gets its own rosette, so no two medals look the same. */
const pattern = (a: Award, i: number): Rosette => ({ petals: 5 + ((i * 5) % 9), twist: 2 + (i % 3), rgb: metal[a.medal] });

const last = awards.length - 1;

/** A medal that is engraved again for whichever award you are reading, with the names on a dial around it.
    The scroll position is the only state of the dial: a drag or a click just scrolls the page. With less motion it is a plain list. */
export function Awards() {
  const { css, js } = useLayers();
  const live = css && js;
  const track = useRef<HTMLDivElement>(null), list = useRef<HTMLOListElement>(null);
  const grip = useRef<{ y: number; from: number; moved: boolean } | null>(null);
  const [on, setOn] = useState(0), [dial, setDial] = useState(false);
  const seat = useRef({ far: 0, n: 0, inside: false }); // where the dial stood at the last look
  const turn = useRef({ from: pattern(awards[0], 0), to: 0, at: -9 });

  const travel = () => track.current!.offsetHeight - (track.current!.firstElementChild as HTMLElement).offsetHeight;
  const turnTo = (n: number, behavior: ScrollBehavior = 'smooth') => scrollTo({ top: scrollY + track.current!.getBoundingClientRect().top + (n / last) * travel(), behavior });

  useScroll(live, () => {
    const rows = [...list.current!.children] as HTMLElement[];
    if (calm()) { // the award on the reading line is the active one
      const line = innerHeight * (innerWidth < 810 ? 0.62 : 0.5), far = rows.map((r) => { const b = r.getBoundingClientRect(); return Math.abs(b.top + b.height / 2 - line); });
      return setOn(far.indexOf(Math.min(...far)));
    }
    const far = travel(), was = seat.current;
    if (was.inside && was.far !== far) turnTo(was.n, 'instant'); // the screen was turned or resized: stay on the same award
    const raw = -track.current!.getBoundingClientRect().top / far, at = Math.min(1, Math.max(0, raw)) * last, n = Math.round(at), off = at - n;
    const p = n + Math.sign(off) * 0.5 * Math.abs(off * 2) ** 2.2; // it rests on every award and moves quickly between two
    track.current!.style.setProperty('--p', p.toFixed(3));
    rows.forEach((r, i) => { r.style.setProperty('--d', (i - p).toFixed(3)); r.style.pointerEvents = Math.abs(i - p) > 4.5 ? 'none' : ''; }); // too faint to see, so not in the way
    seat.current = { far, n, inside: raw > 0 && raw < 1 };
    setOn(n); setDial(true);
  });

  const key = (e: KeyboardEvent) => {
    const n = on + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0);
    if (n === on || n < 0 || n > last || calm()) return; // at either end the page scrolls on as usual
    e.preventDefault(); turnTo(n);
  };

  // Mouse only: a finger already scrolls the page, and that turns the dial.
  const down = (e: PointerEvent) => { if (live && !calm() && e.pointerType === 'mouse' && e.button === 0) grip.current = { y: e.clientY, from: scrollY, moved: false }; };
  const drag = (e: PointerEvent<HTMLElement>) => {
    const g = grip.current;
    if (!g || (!g.moved && Math.abs(e.clientY - g.y) < 5)) return;
    if (!g.moved) { g.moved = true; e.currentTarget.setPointerCapture(e.pointerId); }
    const top = scrollY + track.current!.getBoundingClientRect().top;
    scrollTo({ top: Math.min(top + travel(), Math.max(top, g.from + ((g.y - e.clientY) / (innerHeight * 0.1)) * (travel() / last))), behavior: 'instant' });
  };
  const up = (e: PointerEvent) => {
    const g = grip.current; grip.current = null;
    if (!g) return;
    const row = (e.target as Element).closest('.award-list li');
    if (g.moved) turnTo(Math.round((-track.current!.getBoundingClientRect().top / travel()) * last));
    else if (row) turnTo([...list.current!.children].indexOf(row));
  };

  const draw = useCallback((c: CanvasRenderingContext2D, f: Frame) => {
    const s = turn.current;
    if (s.to !== on) { s.from = pattern(awards[s.to], s.to); s.to = on; s.at = f.t; }
    rosette(c, f, s.from, pattern(awards[on], on), calm() ? 1 : (f.t - s.at) / 0.8);
  }, [on]);

  return (
    <section id="awards" className="awards" aria-labelledby="awards-title">
      <h2 id="awards-title">{awards.length} awards</h2>
      <div className="dial" ref={track}>
        <div className="awards-in" {...(live && dial && { tabIndex: 0, role: 'group', 'aria-label': 'Awards. The up and down keys go through them.' })} onKeyDown={key} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={() => { grip.current = null; }}>
          {live && <i className="ring" aria-hidden="true" />}
          {live && (
            <div className="medal" aria-hidden="true">
              <Drawing draw={draw} />
              <span key={on} style={{ '--len': awards[on].front.length, color: `rgb(${metal[awards[on].medal]})` } as CSSProperties}>{awards[on].front}</span>
            </div>
          )}
          <ol ref={list} className="award-list">
            {awards.map((a, i) => (
              <li key={a.title} data-on={live && on === i} style={{ '--d': i } as CSSProperties}>
                <h3>{a.title}</h3>
                <p className={`won ${a.medal}`}>{a.front}</p>
                <p>{a.detail}</p>
                {a.year && !a.title.includes(a.year) && <p className="year">{a.year}</p>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
