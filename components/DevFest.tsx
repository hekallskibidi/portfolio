'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { devfest } from '@/content/life';
import { base } from '@/content/site';
import { badge, cross, unit, type P } from './badge';
import { calm } from './calm';
import { later } from './gl';
import { useLayers } from './Layers';
import { Roll } from './Roll';

const PULL = 70; // from here on, letting go turns the card
const KNOTS = 11; // the strap as a rope of points, the first one is fixed
const DT = 1 / 120;
const { photos } = devfest;
const LAP = Math.PI * 2; // every photo is on the front, so the next one is a whole turn away and changes while the back is up
const around = (n: number) => ((n % photos.length) + photos.length) % photos.length;
const hold = (v: number, most: number) => Math.max(-most, Math.min(most, v));

type Knot = { p: P; was: P; free: number };
const knot = (p: P, free: number): Knot => ({ p: [...p], was: [...p], free });

/** A conference badge on its strap. It drops in, hangs from the point where you hold it, and a throw spins it through the photos. A pull or a tap turns it to the next one.
    The movement is worked out here. With a graphics card it is drawn as a solid thing (badge.ts), otherwise the page's own card follows it. */
export function DevFest() {
  const { css, js } = useLayers();
  const live = css && js;
  const [turn, setTurn] = useState(0);
  const [solid, setSolid] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const strap = useRef<SVGSVGElement>(null);
  const sim = useRef({ turn: 0, held: false, grab: [0, 0], pull: [0, 0], at: 0, hover: 0, tug: 0, far: 0, lamp: [0.5, 0.5, 0], wake() {} });
  const next = () => { sim.current.turn++; setTurn(sim.current.turn); sim.current.wake(); };

  useEffect(() => {
    if (!live) return;
    const s = sim.current, el = card.current!, hang = el.parentElement!, section = hang.parentElement!, view = canvas.current!, paths = strap.current!.querySelectorAll('path'), still = calm();
    let drawn: ReturnType<typeof badge> = null, gone = false, raf = 0, last = 0, owed = 0;
    let rope: Knot[] = [], foot = knot([0, 0, 0], 0.3), rest: P[] = [], length = 0, tall = 0, home: P = [0, 0, 0], give = 0, tug = 0, yaw = s.turn * LAP, spin = 0, glow = 0, caught = false, base: P = [0, 0, 0], hand: P = [0, 0, 0], room = 90, glide = 0, sway = 0, falling = false, ready = still, seen = false, here = false, came = still;
    const top = () => rope[KNOTS - 1], aim = () => s.turn * LAP + s.hover * 0.7 + (drawn ? Math.sin(sway) * 0.14 : 0);
    const grip = (): P => [0, 1, 2].map((i) => top().p[i] + (foot.p[i] - top().p[i]) * s.at) as P; // where the hand holds the card

    const place = () => {
      const t = top().p, dx = t[0] - home[0], dy = t[1] - home[1], a = Math.atan2(t[0] - foot.p[0], foot.p[1] - t[1]);
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${a.toFixed(4)}rad)`;
      if (!drawn) {
        const y = el.offsetTop + dy, mid = rope[KNOTS >> 1].p[0] - home[0];
        paths.forEach((p, i) => { const from = i % 2 ? 7 : -7; p.setAttribute('d', `M${from} -20 Q${(from + mid * 2 - dx / 2).toFixed(1)} ${(y * 0.55).toFixed(1)} ${(dx + from).toFixed(1)} ${(y + 4).toFixed(1)}`); });
        return;
      }
      const down = unit([foot.p[0] - t[0], foot.p[1] - t[1], foot.p[2] - t[2]]), out = unit([-down[0] * down[2], -down[1] * down[2], 1 - down[2] * down[2]]), side = cross(down, out), c = Math.cos(yaw), q = Math.sin(yaw);
      glow += (s.lamp[2] - glow) * 0.12;
      drawn.draw({ rope: rope.map((k) => k.p), right: [0, 1, 2].map((i) => side[i] * c - out[i] * q) as P, down, twist: Math.sin(yaw) * 0.6, photo: around(Math.round(yaw / LAP)), lamp: [s.lamp[0], s.lamp[1], glow] });
    };
    const pull = (a: Knot, b: Knot, far: number) => {
      const d = [0, 1, 2].map((i) => b.p[i] - a.p[i]), l = Math.hypot(...d) || 1, k = (l - far) / l / (a.free + b.free || 1);
      for (let i = 0; i < 3; i++) { a.p[i] += d[i] * k * a.free; b.p[i] -= d[i] * k * b.free; }
    };
    /** Let go: it flies off as fast as the hand was. A throw to the side spins it, and it glides out exactly at a photo. */
    const release = () => {
      for (const k of [top(), foot]) { const v = [0, 1, 2].map((i) => k.p[i] - k.was[i]), much = Math.min(1, 13 / (Math.hypot(...v) || 1)); for (let i = 0; i < 3; i++) k.was[i] = k.p[i] - v[i] * much; }
      const v = top().p[0] - top().was[0]; glide = 0;
      if (s.far <= PULL) return;
      const way = v < -1.5 ? -1 : 1;
      if (Math.abs(v) > 1.5) spin = way * Math.min(24, 10 + Math.abs(v) * 1.4);
      s.turn += way * Math.max(1, Math.min(photos.length - 1, Math.round(Math.abs(spin) / LAP / 1.6)));
      if (Math.abs(v) > 1.5) glide = spin / (s.turn * LAP - yaw);
      setTurn(s.turn);
    };
    const step = (keep = 0.992) => {
      const t = top();
      if (s.held && !caught) { base = grip(); hand = [...base]; falling = false; glide = 0; }
      if (caught && !s.held) release();
      caught = s.held;
      for (const k of [...rope, foot]) {
        if (!k.free) continue;
        for (let i = 0; i < 3; i++) { const v = (k.p[i] - k.was[i]) * (i === 2 ? keep - 0.01 : keep); k.was[i] = k.p[i]; k.p[i] += v + (i === 1 ? 2600 * DT * DT : 0); }
      }
      if (falling) { // the strap pays out after the card and catches it when it is at its length
        const a = rope[0].p, far = Math.hypot(t.p[0] - a[0], t.p[1] - a[1], t.p[2]);
        if (t.p[1] > a[1] && far >= length) falling = false;
        else rope.forEach((k, i) => { if (i && k !== t) for (let q = 0; q < 3; q++) { const f = i / (KNOTS - 1); k.p[q] = a[q] + (t.p[q] - a[q]) * f; k.was[q] = a[q] + (t.was[q] - a[q]) * f; } });
      }
      if (s.held) { // free within the length of the strap, then it gives a little
        const a = rope[0].p, goal = [base[0] + s.pull[0], Math.max(a[1] + length * 0.45, base[1] + s.pull[1]), Math.min(60, Math.hypot(...s.pull) * 0.3)], d = goal.map((v, i) => v - a[i]);
        const far = Math.hypot(...d), most = length + tall * s.at, over = room * (1 - Math.exp(-Math.max(0, far - most) / room)), k = Math.min(1, (most + over) / far);
        for (let i = 0; i < 3; i++) hand[i] += (a[i] + d[i] * k - hand[i]) * 0.35;
        give = over; tug = 0;
      } else { tug += (-190 * give - 9 * tug) * DT + s.tug; give += tug * DT; s.tug = 0; } // the strap is a little elastic
      const share = (1 - s.at) ** 2 + s.at ** 2;
      for (let n = 0; n < 24; n++) {
        if (!falling) for (let i = 1; i < KNOTS; i++) pull(rope[i - 1], rope[i], (length + give) / (KNOTS - 1));
        pull(t, foot, tall);
        if (s.held) { const at = grip(); for (let i = 0; i < 3; i++) { const d = (hand[i] - at[i]) / share; t.p[i] += d * (1 - s.at); foot.p[i] += d * s.at; } }
      }
      const speed = t.p[0] - t.was[0], left = aim() - yaw;
      if (glide > 0 && Math.abs(left) > 0.5) spin -= glide * spin * DT;
      else { glide = 0; spin += s.held ? ((s.turn * LAP + 1.35 * Math.tanh(s.pull[0] / tall * 1.6) - yaw) * 90 - spin * 14) * DT : (left * 30 - spin * 5) * DT; }
      yaw += spin * DT;
      return speed;
    };
    /** Out of sight above the section, a little to the side. */
    const raise = () => {
      const from = rope[0].p, y = -tall - 14;
      rope.forEach((k, i) => { const f = i / (KNOTS - 1); k.p = [from[0] - 70 * f, from[1] + (y - from[1]) * f, 0]; k.was = [...k.p]; });
      foot.p = [home[0] - 78, y + tall, 0]; foot.was = [...foot.p]; yaw = s.turn * LAP - LAP * 0.7; falling = true;
    };
    const enter = () => { if (here && ready && !came) { came = true; s.wake(); } };
    const lay = () => {
      const w = el.offsetWidth, h = el.offsetHeight, x = hang.offsetLeft + el.offsetLeft + w / 2, y = hang.offsetTop + el.offsetTop, from = -30;
      if (!w) return;
      home = [x, y, 0]; tall = h; length = y - from; give = tug = glide = 0; falling = false;
      room = hold(section.clientHeight - y - h - 16, 90) > 30 ? hold(section.clientHeight - y - h - 16, 90) : 30; // it never stretches out of the section
      for (let round = 0; round < 3; round++) { // gravity stretches the rope a little, so it starts out shorter
        rope = Array.from({ length: KNOTS }, (_, i) => knot([x, from + (length * i) / (KNOTS - 1), 0], i ? (i < KNOTS - 1 ? 1 : 0.3) : 0)); foot = knot([x, from + length + h, 0], 0.3);
        const held = s.held; s.held = false; for (let i = 0; i < 160; i++) step(0.8); s.held = held;
        if (round < 2) length *= (y - from) / (top().p[1] - from);
      }
      home = [...top().p]; rest = [...rope, foot].map((k) => [...k.p]); yaw = s.turn * LAP; spin = 0;
      drawn?.size([section.clientWidth, section.clientHeight], [w, h]);
      if (!came) raise();
      place(); if (s.held) s.wake();
    };
    const tick = (now: number) => {
      let speed = 0;
      for (owed = Math.min(6, owed + (now - last) / 1000 / DT); owed >= 1; owed--) speed = step();
      last = now;
      const all = [...rope, foot];
      const quiet = !s.held && !falling && Math.abs(speed) < 0.02 && Math.abs(give) + Math.abs(tug) < 0.5 && Math.abs(aim() - yaw) + Math.abs(spin) < 0.02 && all.every((k, i) => Math.hypot(k.p[0] - rest[i][0], k.p[1] - rest[i][1], k.p[2]) < 0.5);
      if (quiet) { all.forEach((k, i) => { k.p = [...rest[i]]; k.was = [...rest[i]]; }); give = tug = spin = 0; sway += 0.014; yaw = aim(); }
      place();
      raf = quiet && !(drawn && seen) ? 0 : requestAnimationFrame(tick); // on the screen the solid badge never hangs quite still
    };
    s.wake = () => { if (still) { yaw = s.turn * LAP; place(); } else if (!raf && !gone && came) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    lay();
    const ro = new ResizeObserver(lay); ro.observe(section);

    // The solid badge waits until its photos are here, so it is never empty.
    const lost = (e: Event) => { e.preventDefault(); drawn = null; setSolid(false); place(); };
    view.addEventListener('webglcontextlost', lost);
    if (!still) Promise.all([document.fonts.ready, ...[...el.querySelectorAll('img')].map((i) => i.decode())]).then(() => new Promise<void>((done) => later(() => {
      done(); if (gone) return;
      drawn = badge(view, photos.map((p, i) => ({ img: el.querySelectorAll('img')[i], text: p.text, crop: p.crop })), getComputedStyle(section.querySelector('h2')!).fontFamily);
      if (drawn) { setSolid(true); lay(); }
    })), () => {}).then(() => { ready = true; if (!gone) enter(); }); // a photo did not load: the page's own card stays

    // Once, when it comes into view, it drops in from above.
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && came && !still) s.wake(); });
    const door = new IntersectionObserver(([e]) => { if (e.isIntersecting) { here = true; enter(); } }, { rootMargin: '0px 0px -45% 0px' }); // its strap has reached the upper half of the screen
    io.observe(hang); door.observe(hang);
    return () => { gone = true; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); io.disconnect(); door.disconnect(); view.removeEventListener('webglcontextlost', lost); s.wake = () => {}; s.held = false; setSolid(false); };
  }, [live]);

  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.button) return;
    const s = sim.current, r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    s.grab = [e.clientX, e.clientY]; s.pull = [0, 0]; s.far = 0; s.at = Math.min(1, Math.max(0, (e.clientY - r.y) / r.height)); s.hover = 0;
    if (!calm()) { s.held = true; s.wake(); } else s.held = true;
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const s = sim.current, q = e.currentTarget.getBoundingClientRect();
    if (calm()) return;
    s.lamp = [(e.clientX - q.x) / q.width, (e.clientY - q.y) / q.height, 1];
    if (!s.held) {
      if (e.pointerType !== 'mouse') return;
      s.hover = hold(s.lamp[0] - 0.5, 0.5); s.wake();
      return;
    }
    s.pull = [e.clientX - s.grab[0], e.clientY - s.grab[1]];
  };
  const up = (e: PointerEvent) => {
    const s = sim.current;
    if (!s.held) return;
    s.held = false;
    const far = Math.hypot(e.clientX - s.grab[0], e.clientY - s.grab[1]);
    if (far < 6) s.tug += 600; // a tap gives the strap a short tug
    s.far = far; // a pull or a throw is worked out in release()
    if (far < 6 || (far > PULL && calm())) next(); else s.wake();
  };
  const leave = () => { const s = sim.current; s.lamp[2] = 0; if (s.hover) { s.hover = 0; s.wake(); } };

  const now = around(turn), before = around(turn - 1);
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
