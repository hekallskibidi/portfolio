import type { Frame } from './Drawing';
import { CREAM, radius } from './engrave';

// TRASHION, drawn and simulated: a box on two bottles, a camera that turns, and rubbish on the water.
// x goes right, z goes away from the viewer, y goes up. An angle of 0 looks away from the viewer.
export type Thing = { kind: 'cup' | 'leaf'; x: number; z: number; age: number; seen?: boolean; gone?: number };
export type Sea = { x: number; z: number; a: number; pan: number; clock: number; phase: 'scan' | 'stop' | 'go'; wait: number; leaf: number; target?: Thing; things: Thing[]; reached: number };

const TAU = Math.PI * 2, GOLD = '217,164,65', BACK = '#001D00', LONG = 1.8, WIDE = 1.3, NEAR = 1.35;
const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v));

export const launch = (x = -1.3, z = -0.2): Sea => ({ x, z, a: Math.PI / 2, pan: 0, clock: 0, phase: 'scan', wait: 0, leaf: 0, things: [], reached: 0 });
export const toss = (s: Sea, kind: Thing['kind'], x: number, z: number) => { s.things.push({ kind, x, z, age: 0 }); };

/** Moves everything on by `dt` seconds. The camera sweeps; what it recognises stops it; then the motors start. */
export function step(s: Sea, dt: number) {
  for (const o of s.things) { o.age += dt; if (o.gone !== undefined) o.gone += dt; }
  s.things = s.things.filter((o) => !(o.gone! > 0.6));
  s.leaf = Math.max(0, s.leaf - dt);
  const off = (o: Thing) => wrap(Math.atan2(o.x - s.x, o.z - s.z) - s.a);
  if (s.phase === 'scan') {
    s.clock += dt;
    s.pan = 1.15 * Math.sin(s.clock * 1.1);
    // It drifts, and turns when something lies outside the sweep, so nobody waits long for a cup thrown behind it.
    const behind = s.things.find((o) => !o.seen && Math.abs(off(o)) > 1.05);
    s.a = wrap(s.a + (behind ? 0.6 * Math.sign(off(behind)) : 0.06) * dt);
    const hit = s.things.find((o) => !o.seen && o.age > 0.8 && Math.abs(wrap(off(o) - s.pan)) < 0.14);
    if (!hit) return;
    hit.seen = true;
    if (hit.kind === 'leaf') s.leaf = 1.6;
    else { s.target = hit; s.phase = 'stop'; s.wait = 1; s.leaf = 0; }
    return;
  }
  const o = s.target!, way = off(o), d = Math.hypot(o.x - s.x, o.z - s.z);
  s.pan += clamp(clamp(way, 1.4) - s.pan, 3 * dt);
  if (s.phase === 'stop') { if ((s.wait -= dt) <= 0) s.phase = 'go'; return; }
  s.a = wrap(s.a + clamp(way, 1.2 * dt));
  const v = d > NEAR ? 0.95 * Math.max(0, Math.cos(way)) ** 3 * dt : 0;
  s.x += Math.sin(s.a) * v; s.z += Math.cos(s.a) * v;
  if (d <= NEAR) { s.reached++; o.gone = 0; s.target = undefined; s.phase = 'scan'; s.clock = Math.asin(clamp(s.pan / 1.15, 1)) / 1.1; }
}

// ---------- The view: a camera that looks down at the water ----------
const DOWN = 0.7, SIN = Math.sin(DOWN), COS = Math.cos(DOWN), FAR = 12;
const lens = (w: number, h: number) => ({ f: Math.min(w / 5.6, h / 4.3) * FAR, cx: w / 2, cy: h * 0.52 });
/** The place on the water under a point of the picture. */
export function ground(w: number, h: number, sx: number, sy: number): [number, number] {
  const { f, cx, cy } = lens(w, h), v = (cy - sy) / f, z = (v * FAR) / (SIN - v * COS);
  return [((sx - cx) * (z * COS + FAR)) / f, z];
}

type P = [number, number];
type C = CanvasRenderingContext2D;
export function sea(c: C, { w, h, t, x: mx, y: my, near }: Frame, s: Sea) {
  const { f, cx, cy } = lens(w, h), unit = f / FAR;
  const see = (x: number, y: number, z: number): P => { const k = f / (z * COS - y * SIN + FAR); return [cx + x * k, cy - (y * COS + z * SIN) * k]; };
  const line = (pts: P[], close = false) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); if (close) c.closePath(); };
  const go = s.phase === 'go' ? 1 : 0.35, bob = 0.025 * Math.sin(t * 1.5);

  // Water: level lines, pushed up by a swell and by rings around whatever touches it.
  const touch = [{ x: s.x, z: s.z, q: go }, ...s.things.map((o) => ({ x: o.x, z: o.z, q: (o.gone === undefined ? 0.3 : 0) + (o.age > 0.35 ? 1.6 * Math.exp((0.35 - o.age) * 1.3) : 0) }))];
  if (near > 0.02) { const [x, z] = ground(w, h, mx, my); touch.push({ x, z, q: near * 0.7 }); }
  const high = (x: number, z: number) => {
    let y = 0.045 * Math.sin(x * 1.5 + z * 2.1 + t * 0.8) + 0.03 * Math.sin(x * 2.9 - z * 1.7 - t * 1.1);
    for (const p of touch) { const r = Math.hypot(x - p.x, z - p.z); if (r < 4) y += p.q * 0.075 * Math.sin(r * 8 - t * 5) * Math.exp(-r * 1.05); }
    return y;
  };
  const shades = Array.from({ length: 6 }, () => new Path2D()), gap = Math.max(7, unit * 0.085), wide = Math.max(9, w / 90);
  for (let row = -gap; row < h + gap * 2; row += gap) {
    let last: P | undefined, was = 0;
    for (let col = 0; col <= w + wide; col += wide) {
      const [x, z] = ground(w, h, col, row), y = high(x, z), p: P = [col, row - y * unit];
      if (last) { const path = shades[Math.min(5, Math.max(0, Math.round(1.6 + (y - was) * 42)))]; path.moveTo(...last); path.lineTo(...p); }
      last = p; was = y;
    }
  }
  c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 1;
  shades.forEach((path, i) => { c.strokeStyle = `rgba(${CREAM},${[0.05, 0.09, 0.14, 0.24, 0.38, 0.55][i]})`; c.stroke(path); });

  // Everything solid is a stack of closed lines. Each covers what lies behind it, then its lit side is drawn.
  const ring = (pts: P[], lit: (i: number) => number, rgb = CREAM, width = 1.1) => {
    line(pts, true); c.fillStyle = BACK; c.fill();
    c.lineWidth = width;
    for (let i = 0; i < pts.length; i++) { c.strokeStyle = `rgba(${rgb},${lit(i).toFixed(2)})`; line([pts[i], pts[(i + 1) % pts.length]]); c.stroke(); }
  };
  const sa = Math.sin(s.a), ca = Math.cos(s.a);
  /** From the boat's own measures (forward, right, up) to the water's. */
  const own = (u: number, v: number, y: number): P => see(s.x + u * sa + v * ca, y + bob, s.z + u * ca - v * sa);
  const light = (a: number, turn: number) => { const n = a + turn; return 0.22 + 0.7 * Math.max(0, Math.sin(n) * -0.75 + Math.cos(n) * -0.4 + 0.1); };

  const thing = (o: Thing) => {
    const drop = Math.max(0, 0.35 - o.age) * 6, fade = o.gone === undefined ? 1 : Math.max(0, 1 - o.gone / 0.6), y0 = high(o.x, o.z) + drop - (1 - fade) * 0.3;
    c.globalAlpha = fade;
    if (o.kind === 'cup') {
      const lean = 0.35 * Math.sin(t * 1.1 + o.x), n = 20;
      for (let i = 0; i <= 11; i++) {
        const v = i / 11, r = 0.15 + 0.08 * v;
        ring(Array.from({ length: n }, (_, a) => see(o.x + r * Math.cos((a / n) * TAU) + lean * v * 0.4, y0 + v * 0.5, o.z + r * Math.sin((a / n) * TAU))), (a) => (i === 11 ? 0.95 : 0.35 + 0.6 * Math.max(0, -Math.cos((a / n) * TAU + 0.6))), i > 3 && i < 9 ? GOLD : CREAM, 1.2);
      }
    } else {
      const turn = o.x + t * 0.12, at = (u: number, v: number) => see(o.x + u * Math.cos(turn) - v * Math.sin(turn), y0 + 0.02, o.z + u * Math.sin(turn) + v * Math.cos(turn));
      const edge = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * TAU; return at(0.34 * Math.cos(a), 0.15 * Math.sin(a) * (1 - 0.3 * Math.cos(a))); });
      ring(edge, () => 0.8);
      for (let i = -3; i <= 3; i++) { c.strokeStyle = `rgba(${CREAM},.45)`; line([at(i * 0.08 + 0.06, 0.1), at(i * 0.08, 0), at(i * 0.08 + 0.06, -0.1)]); c.stroke(); }
      line([at(-0.46, 0), at(0.34, 0)]); c.stroke();
    }
    c.globalAlpha = 1;
  };

  const boat = () => {
    // Two empty bottles carry the box. Only the half above the water shows.
    // The side nearest the viewer comes last: right of the boat is towards the viewer when it heads right.
    for (const side of sa > 0 ? [-1, 1] : [1, -1]) {
      const m = 8, along = Array.from({ length: 27 }, (_, q) => q / 26);
      const edge = (i: number) => along.map((v) => { const r = 0.27 * radius(v), a = (i / m) * Math.PI; return own((v - 0.5) * 2.5 + 0.12, side * 0.56 + side * r * Math.cos(a), r * Math.sin(a)); });
      const lines = Array.from({ length: m + 1 }, (_, i) => edge(i));
      line([...lines[0], ...[...lines[m >> 1]].reverse()], true); c.fillStyle = BACK; c.fill();
      line([...lines[m >> 1], ...[...lines[m]].reverse()], true); c.fill();
      lines.forEach((l, i) => { c.lineWidth = i ? 1 : 1.5; c.strokeStyle = `rgba(${CREAM},${(0.75 - 0.5 * (i / m)).toFixed(2)})`; line(l); c.stroke(); });
      for (const v of [0.2, 0.23, 0.26, 0.55, 0.89, 1]) { line(Array.from({ length: m + 1 }, (_, i) => { const r = 0.27 * radius(v), a = (i / m) * Math.PI; return own((v - 0.5) * 2.5 + 0.12, side * 0.56 + side * r * Math.cos(a), r * Math.sin(a)); })); c.strokeStyle = `rgba(${CREAM},.6)`; c.stroke(); }
    }
    const n = 44, box = (y: number, k = 1): P[] => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU, g = Math.cos(a), b = Math.sin(a), e = 0.32, flare = k * (1 + 0.09 * y);
      return own(Math.sign(g) * Math.abs(g) ** e * (LONG / 2) * flare, Math.sign(b) * Math.abs(b) ** e * (WIDE / 2) * flare, y);
    });
    for (let i = 0; i <= 11; i++) ring(box(0.2 + i * 0.055), (a) => light((a / n) * TAU, s.a) * (i === 11 ? 1.1 : 0.85), CREAM, i === 11 ? 1.8 : 1.1);
    // Look inside: the walls, the two boards and their wires.
    c.save(); line(box(0.8, 0.97), true); c.clip(); c.lineWidth = 1;
    for (let i = 0; i <= 9; i++) { c.strokeStyle = `rgba(${CREAM},${0.1 + i * 0.022})`; line(box(0.24 + i * 0.055, 0.95), true); c.stroke(); }
    const board = (u: number, v: number, l: number, b: number, rgb: string) => {
      ring([own(u, v, 0.28), own(u + l, v, 0.28), own(u + l, v + b, 0.28), own(u, v + b, 0.28)], () => 0.85, rgb);
      for (let i = 1; i < 5; i++) { c.strokeStyle = `rgba(${rgb},.4)`; line([own(u + (l * i) / 5, v + 0.05, 0.28), own(u + (l * i) / 5, v + b - 0.05, 0.28)]); c.stroke(); }
    };
    board(-0.62, -0.42, 0.52, 0.36, GOLD); board(-0.55, 0.08, 0.46, 0.32, CREAM);
    c.strokeStyle = `rgba(${CREAM},.6)`;
    for (const v of [-0.24, 0.24]) { c.beginPath(); c.moveTo(...own(-0.1, v, 0.28)); c.quadraticCurveTo(...own(0.35, v * 2, 0.3), ...own(LONG / 2 - 0.14, 0, 0.75)); c.stroke(); }
    c.restore();
    // The camera on its servo.
    const u0 = LONG / 2 - 0.14, sp = Math.sin(s.pan), cp = Math.cos(s.pan);
    const head = (u: number, v: number, y: number) => own(u0 + u * cp - v * sp, u * sp + v * cp, y);
    for (let i = 0; i <= 4; i++) ring(Array.from({ length: 14 }, (_, a) => own(u0 + 0.09 * Math.cos((a / 14) * TAU), 0.09 * Math.sin((a / 14) * TAU), 0.8 + i * 0.045)), () => 0.6);
    for (let i = 0; i <= 7; i++) ring(Array.from({ length: 24 }, (_, a) => { const g = Math.cos((a / 24) * TAU), b = Math.sin((a / 24) * TAU); return head(Math.sign(g) * Math.abs(g) ** 0.4 * 0.11, Math.sign(b) * Math.abs(b) ** 0.4 * 0.27, 0.99 + i * 0.03); }), (a) => light((a / 24) * TAU, s.a + s.pan) + 0.15);
    ring(Array.from({ length: 16 }, (_, a) => head(0.13, 0.08 * Math.cos((a / 16) * TAU), 1.1 + 0.08 * Math.sin((a / 16) * TAU))), () => (cp * ca - sp * sa < 0.5 ? 1 : 0.2), s.phase === 'scan' ? CREAM : GOLD, 1.6);
    return head(0.13, 0, 1.1);
  };

  // Far things first, so near ones cover them.
  const order = [...s.things].sort((a, b) => b.z - a.z);
  order.filter((o) => o.z > s.z).forEach(thing);
  const eye = boat();
  order.filter((o) => o.z <= s.z).forEach(thing);

  // What the camera sees: a fan of light on the water. It narrows onto the target.
  const o = s.target, rgb = o ? GOLD : CREAM, reach = o ? Math.hypot(o.x - s.x, o.z - s.z) : 3.6, half = o ? 0.1 : 0.2;
  const end = (k: number): P => { const a = s.a + s.pan + k * half; return see(s.x + Math.sin(a) * reach, 0, s.z + Math.cos(a) * reach); };
  const g = c.createLinearGradient(...eye, ...end(0));
  g.addColorStop(0, `rgba(${rgb},.75)`); g.addColorStop(1, `rgba(${rgb},${o ? 0.35 : 0.04})`);
  c.strokeStyle = g; c.lineWidth = 1;
  for (let i = -6; i <= 6; i++) { line([eye, end(i / 6)]); c.stroke(); }
  if (o) {
    const [px, py] = see(o.x, 0.25, o.z), b = unit * (0.42 + 0.25 * Math.max(0, s.phase === 'stop' ? s.wait * 2 - 1 : 0)), l = unit * 0.12;
    c.strokeStyle = `rgb(${GOLD})`; c.lineWidth = 1.8;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { line([[px + i * b, py + j * (b - l)], [px + i * b, py + j * b], [px + i * (b - l), py + j * b]]); c.stroke(); }
  }
}

// ---------- On its own, for the project card ----------
const spots: P[] = [[1.5, 0.5], [-1.4, -0.9], [1.3, -0.8], [-1.2, 1]];
/** The same boat, with somebody who keeps throwing cups in. */
export function voyage() {
  const s = launch(-1.2, -0.1);
  let last = 0, next = 0;
  toss(s, 'cup', ...spots[next++]);
  for (let i = 0; i < 900 && s.phase !== 'stop'; i++) step(s, 1 / 60); // so that a still picture shows the moment it finds one
  return (c: C, f: Frame) => {
    step(s, last ? Math.min(0.05, f.t - last) : 0); last = f.t;
    if (!s.things.length) { while (Math.hypot(spots[next % 4][0] - s.x, spots[next % 4][1] - s.z) < 1.8) next++; toss(s, 'cup', ...spots[next++ % 4]); }
    sea(c, f, s);
  };
}
