'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { devfest } from '@/content/life';
import { base } from '@/content/site';
import { calm } from './calm';
import { useLayers } from './Layers';
import { Roll } from './Roll';

const REACH = 190; // how far the strap gives at most
const PULL = 70; // from here on, letting go turns the card
const { photos } = devfest;

/** A conference badge on its strap. Pull it like a lamp cord and it turns to the next photo. */
export function DevFest() {
  const { css, js } = useLayers();
  const live = css && js;
  const [turn, setTurn] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const strap = useRef<SVGSVGElement>(null);
  const sim = useRef({ x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, held: false, grab: [0, 0], wake() {} });
  const next = () => setTurn((n) => n + 1);

  useEffect(() => {
    if (!live) return;
    const s = sim.current, el = card.current!, paths = strap.current!.querySelectorAll('path');
    const place = () => {
      const length = el.offsetTop, y = length + s.y, bend = s.x * 0.5 - s.vx * 0.05;
      el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) rotate(${s.a.toFixed(4)}rad)`;
      paths.forEach((p, i) => { const from = i % 2 ? 26 : -26; p.setAttribute('d', `M${from} -20 Q${(from * 0.6 + bend).toFixed(1)} ${(y * 0.55).toFixed(1)} ${s.x.toFixed(1)} ${(y + 8).toFixed(1)}`); });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el.parentElement!);
    if (calm()) return () => ro.disconnect();

    let raf = 0, last = 0;
    const step = (dt: number) => {
      if (!s.held) {
        s.vx += (-34 * s.x - 2.4 * s.vx) * dt; s.vy += (-190 * s.y - 9 * s.vy) * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
      }
      const along = -Math.atan2(s.x, el.offsetTop + s.y); // the card hangs in line with its strap, a little late
      s.va += ((along - s.a) * 150 - s.va * 7) * dt; s.a += s.va * dt;
    };
    const tick = (now: number) => {
      for (let left = Math.min(0.05, (now - last) / 1000); left > 0; left -= 1 / 120) step(Math.min(left, 1 / 120));
      last = now;
      const still = !s.held && Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.a) * 100 < 0.2 && Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.va) * 100 < 2;
      if (still) s.x = s.y = s.a = s.vx = s.vy = s.va = 0;
      place();
      raf = still ? 0 : requestAnimationFrame(tick);
    };
    s.wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    // Once, when it comes into view, it drops in from the side.
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!s.held) { s.x = 90; s.y = -120; s.wake(); }
    }, { threshold: 0.35 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect(); s.wake = () => {}; s.held = false; };
  }, [live]);

  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.button) return;
    const s = sim.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    s.grab = [e.clientX, e.clientY];
    s.held = true; s.wake();
  };
  const move = (e: PointerEvent) => {
    const s = sim.current;
    if (!s.held || calm()) return;
    const dx = e.clientX - s.grab[0], dy = e.clientY - s.grab[1], far = Math.hypot(dx, dy);
    const give = far ? REACH * (1 - Math.exp(-far / REACH)) / far : 0;
    s.vx = (dx * give - s.x) * 20; s.vy = (dy * give - s.y) * 20;
    s.x = dx * give; s.y = dy * give;
  };
  const up = (e: PointerEvent) => {
    const s = sim.current;
    if (!s.held) return;
    s.held = false;
    const far = Math.hypot(e.clientX - s.grab[0], e.clientY - s.grab[1]);
    if (far < 6 && !calm()) { s.vy += 600; s.wake(); } // a tap gives the strap a short tug
    if (far < 6 || far > PULL) next();
  };

  const now = turn % photos.length, before = (turn + photos.length - 1) % photos.length;
  return (
    <section id="devfest" className="devfest" aria-labelledby="devfest-title">
      <div className="fest-text">
        <h2 id="devfest-title">{devfest.title}</h2>
        <p>{devfest.text}</p>
        <a className="proof" href={devfest.verify} target="_blank" rel="noreferrer">
          <img src={`${base}/devfest/certificate.webp`} width={1200} height={848} fetchPriority="low" alt="Certificate of Attendance for Haikal Peto Cendekia, DevFest Bandung 2026" style={css ? undefined : { width: 320, height: 'auto' }} />
          <span>Check my certificate</span>
        </a>
      </div>
      <div className="hang">
        {live && <svg ref={strap} className="strap" aria-hidden="true"><path /><path /><path /><path /></svg>}
        <div ref={card} className="pass" onPointerDown={live ? down : undefined} onPointerMove={live ? move : undefined} onPointerUp={live ? up : undefined} onPointerCancel={live ? () => { sim.current.held = false; } : undefined}>
          <div className="turn" style={live ? { transform: `rotateY(${turn * 180}deg)` } : undefined}>
            {photos.map((p, i) => (
              <figure key={p.src} aria-hidden={live ? i !== now : undefined} data-on={live && i === now} data-was={live && i === before}>
                <img src={`${base}/devfest/${p.src}.webp`} width={960} height={1200} fetchPriority="low" draggable={false} alt={p.alt} style={css ? undefined : { width: 240, height: 'auto' }} />
                <figcaption>{p.text}</figcaption>
              </figure>
            ))}
          </div>
        </div>
        {live && (
          <div className="fest-next">
            <button type="button" className="btn" onClick={() => { if (!calm()) { sim.current.vy += 600; sim.current.wake(); } next(); }}><Roll>Next photo</Roll></button>
            <p className="hint">or pull the badge</p>
            <p role="status">{now + 1} of {photos.length}</p>
          </div>
        )}
      </div>
    </section>
  );
}
