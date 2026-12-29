'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { devfest } from '@/content/life';
import { base } from '@/content/site';
import { badge, cross, unit, type P } from './badge';
import { calm } from './calm';
import { useLayers } from './Layers';
import { Roll } from './Roll';

const REACH = 190; // how far the strap gives at most
const PULL = 70; // from here on, letting go turns the card
const KNOTS = 11; // the strap as a rope of points, the first one is fixed
const DT = 1 / 120;
const { photos } = devfest;
const hold = (v: number, most: number) => Math.max(-most, Math.min(most, v));

type Knot = { p: P; was: P; free: number };
const knot = (p: P, free: number): Knot => ({ p: [...p], was: [...p], free });

/** A conference badge on its strap. Throw it, or pull it like a lamp cord and it turns to the next photo.
    The movement is worked out here. With a graphics card it is drawn as a solid thing (badge.ts), otherwise the page's own card follows it. */
export function DevFest() {
  const { css, js } = useLayers();
  const live = css && js;
  const [turn, setTurn] = useState(0);
  const [solid, setSolid] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const strap = useRef<SVGSVGElement>(null);
  const sim = useRef({ turn: 0, held: false, grab: [0, 0], pull: [0, 0], side: 0, hover: 0, tug: 0, wake() {} });
  const next = () => { sim.current.turn++; setTurn(sim.current.turn); sim.current.wake(); };

  useEffect(() => {
    if (!live) return;
    const s = sim.current, el = card.current!, hang = el.parentElement!, section = hang.parentElement!, view = canvas.current!, paths = strap.current!.querySelectorAll('path'), still = calm();
    let drawn: ReturnType<typeof badge> = null, gone = false, raf = 0, last = 0, owed = 0;
    let rope: Knot[] = [], foot = knot([0, 0, 0], 0.3), rest: P[] = [], length = 0, tall = 0, home: P = [0, 0, 0], give = 0, tug = 0, yaw = s.turn * Math.PI, spin = 0, caught = false;
    const top = () => rope[KNOTS - 1];

    const place = () => {
      const t = top().p, dx = t[0] - home[0], dy = t[1] - home[1], a = Math.atan2(t[0] - foot.p[0], foot.p[1] - t[1]);
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${a.toFixed(4)}rad)`;
      if (!drawn) {
        const y = el.offsetTop + dy, mid = rope[KNOTS >> 1].p[0] - home[0];
        paths.forEach((p, i) => { const from = i % 2 ? 7 : -7; p.setAttribute('d', `M${from} -20 Q${(from + mid * 2 - dx / 2).toFixed(1)} ${(y * 0.55).toFixed(1)} ${(dx + from).toFixed(1)} ${(y + 4).toFixed(1)}`); });
        return;
      }
      const down = unit([foot.p[0] - t[0], foot.p[1] - t[1], foot.p[2] - t[2]]), out = unit([-down[0] * down[2], -down[1] * down[2], 1 - down[2] * down[2]]), side = cross(down, out), c = Math.cos(yaw), q = Math.sin(yaw);
      const now = s.turn % photos.length, before = (s.turn + photos.length - 1) % photos.length;
      drawn.draw({ rope: rope.map((k) => k.p), right: [0, 1, 2].map((i) => side[i] * c - out[i] * q) as P, down, twist: yaw - s.turn * Math.PI, faces: now % 2 ? [before, now] : [now, before] });
    };
    const pull = (a: Knot, b: Knot, far: number) => {
      const d = [0, 1, 2].map((i) => b.p[i] - a.p[i]), l = Math.hypot(...d) || 1, k = (l - far) / l / (a.free + b.free || 1);
      for (let i = 0; i < 3; i++) { a.p[i] += d[i] * k * a.free; b.p[i] -= d[i] * k * b.free; }
    };
    const step = (keep = 0.99) => {
      const t = top();
      if (caught && !s.held) { // let go: it flies off as fast as the hand was, and a throw to the side makes it spin
        const v = [0, 1, 2].map((i) => t.p[i] - t.was[i]), much = Math.min(1, 7 / (Math.hypot(...v) || 1));
        for (let i = 0; i < 3; i++) t.was[i] = t.p[i] - v[i] * much;
        spin += hold(v[0] * 1.1, 14);
      }
      caught = s.held;
      for (const k of [...rope, foot]) {
        if (!k.free || (s.held && k === t)) continue;
        for (let i = 0; i < 3; i++) { const v = (k.p[i] - k.was[i]) * (i === 2 ? keep - 0.01 : keep); k.was[i] = k.p[i]; k.p[i] += v + (i === 1 ? 2600 * DT * DT : 0); }
      }
      const pinned = t.free;
      if (s.held) {
        const goal = [home[0] + s.pull[0], home[1] + s.pull[1], Math.min(70, Math.hypot(...s.pull) * 0.5)]; t.free = 0;
        for (let i = 0; i < 3; i++) { t.was[i] = t.p[i]; t.p[i] += (goal[i] - t.p[i]) * 0.3; }
        give = Math.max(0, Math.hypot(t.p[0] - rope[0].p[0], t.p[1] - rope[0].p[1], t.p[2]) - length); tug = 0;
      } else { tug += (-190 * give - 9 * tug) * DT + s.tug; give += tug * DT; s.tug = 0; } // the strap is a little elastic
      for (let n = 0; n < 24; n++) {
        for (let i = 1; i < KNOTS; i++) pull(rope[i - 1], rope[i], (length + give) / (KNOTS - 1));
        pull(t, foot, tall);
      }
      t.free = pinned;
      const speed = t.p[0] - t.was[0], aim = s.turn * Math.PI + (s.held ? hold(speed * 0.09, 0.9) + s.side * Math.min(1.1, Math.hypot(...s.pull) / 90) : s.hover * 0.7);
      spin += ((aim - yaw) * 30 - spin * 5) * DT; yaw += spin * DT;
      return speed;
    };
    const lay = () => {
      const w = el.offsetWidth, h = el.offsetHeight, x = hang.offsetLeft + el.offsetLeft + w / 2, y = hang.offsetTop + el.offsetTop, from = -30;
      if (!w) return;
      home = [x, y, 0]; tall = h; length = y - from; give = tug = 0;
      for (let round = 0; round < 3; round++) { // gravity stretches the rope a little, so it starts out shorter
        rope = Array.from({ length: KNOTS }, (_, i) => knot([x, from + (length * i) / (KNOTS - 1), 0], i ? (i < KNOTS - 1 ? 1 : 0.3) : 0)); foot = knot([x, from + length + h, 0], 0.3);
        const held = s.held; s.held = false; for (let i = 0; i < 160; i++) step(0.8); s.held = held;
        if (round < 2) length *= (y - from) / (top().p[1] - from);
      }
      home = [...top().p]; rest = [...rope, foot].map((k) => [...k.p]); yaw = s.turn * Math.PI; spin = 0;
      drawn?.size([section.clientWidth, section.clientHeight], [w, h]);
      place(); if (s.held) s.wake();
    };
    const tick = (now: number) => {
      let speed = 0;
      for (owed = Math.min(6, owed + (now - last) / 1000 / DT); owed >= 1; owed--) speed = step();
      last = now;
      const all = [...rope, foot], aim = s.turn * Math.PI + s.hover * 0.7;
      const quiet = !s.held && Math.abs(speed) < 0.02 && Math.abs(give) + Math.abs(tug) < 0.5 && Math.abs(aim - yaw) + Math.abs(spin) < 0.006 && all.every((k, i) => Math.hypot(k.p[0] - rest[i][0], k.p[1] - rest[i][1], k.p[2]) < 0.5);
      if (quiet) { all.forEach((k, i) => { k.p = [...rest[i]]; k.was = [...rest[i]]; }); give = tug = spin = 0; yaw = aim; }
      place();
      raf = quiet ? 0 : requestAnimationFrame(tick);
    };
    s.wake = () => { if (still) { yaw = s.turn * Math.PI; place(); } else if (!raf && !gone) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    lay();
    const ro = new ResizeObserver(lay); ro.observe(section);

    // The solid badge waits until its photos are here, so it is never empty.
    const lost = (e: Event) => { e.preventDefault(); drawn = null; setSolid(false); place(); };
    view.addEventListener('webglcontextlost', lost);
    if (!still) Promise.all([document.fonts.ready, ...[...el.querySelectorAll('img')].map((i) => i.decode())]).then(() => {
      if (gone) return;
      drawn = badge(view, photos.map((p, i) => ({ img: el.querySelectorAll('img')[i], text: p.text, crop: p.crop })), getComputedStyle(section.querySelector('h2')!).fontFamily);
      if (drawn) { setSolid(true); lay(); }
    }, () => {}); // a photo did not load: the page's own card stays

    // Once, when it comes into view, it drops in from the side.
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || still) return;
      io.disconnect();
      if (s.held) return;
      rope.forEach((k, i) => { const far = i / (KNOTS - 1); k.p[0] += 110 * far; k.p[1] -= 120 * far * far; k.p[2] += 60 * far; k.was = [...k.p]; });
      foot.p = [foot.p[0] + 230, foot.p[1] - 170, 90]; foot.was = [...foot.p]; yaw -= 2.4; s.wake();
    }, { threshold: 0.35 });
    io.observe(el);
    return () => { gone = true; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect(); view.removeEventListener('webglcontextlost', lost); s.wake = () => {}; s.held = false; setSolid(false); };
  }, [live]);

  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.button) return;
    const s = sim.current, r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    s.grab = [e.clientX, e.clientY]; s.pull = [0, 0]; s.side = hold((e.clientX - r.x) / r.width - 0.5, 0.5); s.hover = 0;
    if (!calm()) { s.held = true; s.wake(); } else s.held = true;
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const s = sim.current;
    if (calm()) return;
    if (!s.held) {
      if (e.pointerType !== 'mouse') return;
      const r = e.currentTarget.getBoundingClientRect(); s.hover = hold((e.clientX - r.x) / r.width - 0.5, 0.5); s.wake();
      return;
    }
    const dx = e.clientX - s.grab[0], dy = e.clientY - s.grab[1], far = Math.hypot(dx, dy);
    const give = far ? (REACH * (1 - Math.exp(-far / REACH))) / far : 0;
    s.pull = [dx * give, dy * give];
  };
  const up = (e: PointerEvent) => {
    const s = sim.current;
    if (!s.held) return;
    s.held = false;
    const far = Math.hypot(e.clientX - s.grab[0], e.clientY - s.grab[1]);
    if (far < 6) s.tug += 600; // a tap gives the strap a short tug
    if (far < 6 || far > PULL) next(); else s.wake();
  };
  const leave = () => { const s = sim.current; if (s.hover) { s.hover = 0; s.wake(); } };

  const now = turn % photos.length, before = (turn + photos.length - 1) % photos.length;
  return (
    <section id="devfest" className="devfest" aria-labelledby="devfest-title" data-solid={solid || undefined}>
      {live && <canvas ref={canvas} aria-hidden="true" />}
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
        <div ref={card} className="pass" onPointerDown={live ? down : undefined} onPointerMove={live ? move : undefined} onPointerUp={live ? up : undefined} onPointerCancel={live ? () => { sim.current.held = false; } : undefined} onPointerLeave={live ? leave : undefined}>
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
            <button type="button" className="btn" onClick={() => { sim.current.tug += 600; next(); }}><Roll>Next photo</Roll></button>
            <p className="hint">or throw the badge</p>
            <p role="status">{now + 1} of {photos.length}</p>
          </div>
        )}
      </div>
    </section>
  );
}
