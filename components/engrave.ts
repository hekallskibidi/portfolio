import type { Frame } from './Drawing';

// Every picture on this site is made of fine lines, like the engraving on a watch dial or a certificate.
type C = CanvasRenderingContext2D;
type V = [number, number, number];
export const CREAM = '236,231,220';
const TAU = Math.PI * 2;
const smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/** Silk: upright threads that bunch into folds. The pointer parts them. Only threads between `from` and `to` are drawn. */
export function silk(c: C, { w, h, t, x, y, near }: Frame, { gap = 9, from = 0, to = w, tint = '226,150,150' } = {}) {
  const n = Math.ceil(w / gap), steps = Math.max(14, Math.round(h / 26)), k = Math.min(1, w / 900) * 0.4 + 0.6;
  c.lineWidth = 1;
  for (let i = -8; i <= n + 8; i++) {
    const base = i * gap, u = base / 900;
    if (base < from - 150 || base > to + 150) continue;
    // A slow sheen travels over the cloth.
    c.strokeStyle = `rgba(${tint},${(0.1 + 0.42 * (0.5 + 0.5 * Math.sin(u * 9 + t * 0.35)) ** 3).toFixed(3)})`;
    c.beginPath();
    for (let s = 0; s <= steps; s++) {
      const py = (s / steps) * h, v = py / 900;
      let px = base + k * (62 * Math.sin(v * 2.3 + u * 6.5 + t * 0.28) + 34 * Math.sin(v * 4.6 - u * 9 - t * 0.21) + 12 * Math.sin(v * 9 + u * 17 + t * 0.4));
      if (near > 0.01) {
        const dx = px - x, dy = py - y;
        px += near * dx * 1.1 * Math.exp(-(dx * dx + dy * dy) / 16000);
      }
      if (s) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.stroke();
  }
}

/** The outline of a plastic bottle, from its foot (0) to its cap (1). */
const profile: [number, number][] = [[0, .8], [.03, .95], [.07, 1], [.2, 1], [.23, .93], [.26, 1], [.55, 1], [.63, .92], [.71, .66], [.78, .4], [.83, .36], [.885, .36], [.89, .45], [1, .45]];
export const radius = (v: number) => {
  const i = Math.max(1, profile.findIndex(([at]) => at >= v)), [a, ra] = profile[i - 1], [b, rb] = profile[i];
  return ra + (rb - ra) * smooth((v - a) / (b - a));
};

// ---------- The glove ----------
// Base point, straight direction, direction it curls towards, bone lengths, bend per joint in radians, thickness.
const fingers: { at: V; dir: V; curl: V; bones: number[]; bend: number[]; r: number }[] = [
  { at: [-0.85, -0.55, 0.1], dir: [-0.72, 0.69, 0.05], curl: [0.62, 0.35, 0.7], bones: [0.62, 0.5, 0.4], bend: [0.5, 0.75, 0.8], r: 0.21 },
  { at: [-0.72, 0.98, 0], dir: [-0.08, 1, 0], curl: [0, 0, 1], bones: [0.82, 0.52, 0.4], bend: [1.45, 1.6, 0.9], r: 0.19 },
  { at: [-0.24, 1.08, 0], dir: [0, 1, 0], curl: [0, 0, 1], bones: [0.92, 0.6, 0.42], bend: [1.45, 1.6, 0.9], r: 0.195 },
  { at: [0.25, 1.02, 0], dir: [0.06, 1, 0], curl: [0, 0, 1], bones: [0.84, 0.55, 0.4], bend: [1.45, 1.6, 0.9], r: 0.185 },
  { at: [0.7, 0.86, 0], dir: [0.14, 0.99, 0], curl: [0, 0, 1], bones: [0.62, 0.4, 0.34], bend: [1.45, 1.6, 0.9], r: 0.16 },
];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
type Ring = { z: number; pts: [number, number, number][]; from?: [number, number, number][]; sensor: boolean };

/** Draws the glove from rings. `bend` is 0 to 100 per finger. Returns the joints on screen, so they can be dragged. */
export function hand(c: C, { cx, cy, s, turn, tilt, bend, back }: { cx: number; cy: number; s: number; turn: number; tilt: number; bend: number[]; back: string }) {
  const ya = (turn * Math.PI) / 180, xa = (tilt * Math.PI) / 180, cya = Math.cos(ya), sya = Math.sin(ya), cxa = Math.cos(xa), sxa = Math.sin(xa);
  const rot = ([x, y, z]: V): V => { const x1 = x * cya + z * sya, z1 = -x * sya + z * cya; return [x1, y * cxa - z1 * sxa, y * sxa + z1 * cxa]; };
  const see = (p: V, n: V): [number, number, number] => { const [x, y, z] = rot(p), k = 7 / (7 - z); return [cx + x * s * k, cy - y * s * k, rot(n)[2]]; };
  const rings: Ring[] = [], joints: { x: number; y: number; f: number }[] = [];
  const add = (mid: V, around: (a: number) => [V, V], from: Ring | undefined, sensor = false, n = 22) => {
    const pts = Array.from({ length: n + 1 }, (_, a) => { const [p, q] = around((a / n) * TAU); return see(p, q); });
    const ring: Ring = { z: rot(mid)[2], pts, from: from?.pts, sensor };
    rings.push(ring);
    return ring;
  };
  const flat = (rx: number, rz: number, y: number, e: number) => (a: number): [V, V] => {
    const ca = Math.cos(a), sa = Math.sin(a);
    return [[Math.sign(ca) * Math.abs(ca) ** e * rx, y, Math.sign(sa) * Math.abs(sa) ** e * rz], unit([ca * 0.45, 0, sa])];
  };
  let last: Ring | undefined;
  for (let y = -1.75; y < -1.12; y += 0.075) last = add([0, y, 0], flat(0.78, 0.34, y, 1), last, false, 32);
  last = undefined;
  for (let y = -1.05; y <= 1.03; y += 0.075) last = add([0, y, -0.12], flat((0.93 - 0.16 * Math.max(0, -y)) * (y > 0.9 ? 0.96 : 1), 0.24, y, 0.6), last, false, 32);
  fingers.forEach((f, i) => {
    const dir = unit(f.dir), side = unit(cross(dir, f.curl)), curl = cross(side, dir);
    let at = f.at, angle = 0, prev: Ring | undefined;
    f.bones.forEach((len, b) => {
      angle += (bend[i] / 100) * f.bend[b];
      const ca = Math.cos(angle), sa = Math.sin(angle);
      const d = dir.map((v, k) => v * ca + curl[k] * sa) as V, up = curl.map((v, k) => v * ca - dir[k] * sa) as V;
      const steps = Math.round(len / 0.07);
      for (let q = b ? 1 : 0; q <= steps; q++) {
        const tip = b === 2 ? Math.max(0, q / steps - 0.5) / 0.5 : 0, r = f.r * (1 - b * 0.08) * Math.sqrt(1 - tip * tip * 0.97);
        const mid = at.map((v, k) => v + d[k] * len * (q / steps)) as V;
        prev = add(mid, (a) => { const n = side.map((v, k) => v * Math.cos(a) + up[k] * Math.sin(a)) as V; return [mid.map((v, k) => v + n[k] * r) as V, n]; }, prev, true);
      }
      at = at.map((v, k) => v + d[k] * len) as V;
      const [x, y, z] = rot(at), k = 7 / (7 - z);
      joints.push({ x: cx + x * s * k, y: cy - y * s * k, f: i });
    });
  });
  rings.sort((a, b) => a.z - b.z);
  c.lineJoin = 'round';
  for (const { pts, from, sensor } of rings) {
    // Cover whatever lies behind this slice, then draw the side of the ring that faces us.
    c.fillStyle = back; c.strokeStyle = back; c.lineWidth = 1.5;
    if (from) for (let a = 0; a < pts.length - 1; a++) {
      c.beginPath(); c.moveTo(from[a][0], from[a][1]); c.lineTo(from[a + 1][0], from[a + 1][1]); c.lineTo(pts[a + 1][0], pts[a + 1][1]); c.lineTo(pts[a][0], pts[a][1]); c.closePath();
      if (pts[a][2] > -0.2) { c.fill(); c.stroke(); }
    }
    for (let a = 0; a < pts.length - 1; a++) {
      const light = (pts[a][2] + pts[a + 1][2]) / 2;
      if (light < 0) continue;
      c.strokeStyle = `rgba(${CREAM},${(0.18 + 0.78 * light).toFixed(2)})`; c.lineWidth = 0.7 + light * 0.7;
      c.beginPath(); c.moveTo(pts[a][0], pts[a][1]); c.lineTo(pts[a + 1][0], pts[a + 1][1]); c.stroke();
    }
    // The flex sensor is a strip along the back of the finger.
    const a = Math.round((pts.length - 1) * 0.75);
    if (sensor && from && pts[a][2] > 0.05) {
      c.strokeStyle = '#d9a441'; c.lineWidth = s * 0.035;
      c.beginPath(); c.moveTo(from[a][0], from[a][1]); c.lineTo(pts[a][0], pts[a][1]); c.stroke();
    }
  }
  return joints;
}

const signs = [[0, 0, 0, 0, 0], [90, 0, 0, 100, 100], [0, 0, 100, 100, 0], [90, 0, 0, 0, 0], [0, 0, 100, 100, 100]];
/** How far finger `i` is bent at a moment: it holds a sign, then moves to the next. */
const bent = (i: number, t: number) => {
  const at = Math.max(0, t) / 2.2, n = Math.floor(at), k = smooth((at - n - i * 0.03) * 2.6);
  return signs[n % signs.length][i] * (1 - k) + signs[(n + 1) % signs.length][i] * k;
};
/** The glove changes signs, and each finger writes its own signal. */
export function glove(c: C, { w, h, t, x, y, near }: Frame) {
  const s = Math.min(w / 4.3, h / 6.5), five = [0, 1, 2, 3, 4];
  hand(c, { cx: w * 0.52, cy: h * 0.5, s, turn: 200 + 14 * Math.sin(t * 0.4) + near * (x / w - 0.5) * 60, tilt: -8 + near * (y / h - 0.5) * 24, bend: five.map((i) => bent(i, t)), back: '#400016' });
  c.lineWidth = 1.2;
  for (const i of five) {
    const base = h * 0.83 + i * h * 0.03;
    const g = c.createLinearGradient(w * 0.08, 0, w * 0.94, 0);
    g.addColorStop(0, `rgba(${CREAM},0)`); g.addColorStop(1, `rgba(${CREAM},.9)`);
    c.strokeStyle = g; c.beginPath();
    for (let q = 0; q <= 90; q++) {
      const py = base - (bent(i, t - (1 - q / 90) * 5) / 100) * h * 0.026, px = w * (0.08 + 0.86 * (q / 90));
      if (q) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.stroke();
  }
}

/** A rosette, the pattern engraved on medals and certificates. `a` turns into `b` as `m` goes from 0 to 1. */
export type Rosette = { petals: number; twist: number; rgb: number[] };
export function rosette(c: C, { w, h, t, x, y, near }: Frame, a: Rosette, b: Rosette, m: number) {
  const R = Math.min(w, h) * 0.47, cx = w / 2 + near * (x - w / 2) * 0.03, cy = h / 2 + near * (y - h / 2) * 0.03, lines = 30, k = smooth(m);
  const rgb = a.rgb.map((v, i) => Math.round(v + (b.rgb[i] - v) * k)).join(',');
  const shape = (o: Rosette, th: number, u: number) => 0.72 + 0.2 * Math.cos(o.petals * th + u * TAU) + 0.08 * Math.cos(o.petals * o.twist * th - u * TAU * 2);
  c.lineWidth = 0.9;
  for (let l = 0; l < lines; l++) {
    const u = l / lines;
    c.strokeStyle = `rgba(${rgb},${(0.3 + 0.55 * (0.5 + 0.5 * Math.sin(u * TAU + t * 0.7))).toFixed(2)})`;
    c.beginPath();
    for (let q = 0; q <= 220; q++) {
      const th = (q / 220) * TAU, r = R * (shape(a, th, u) * (1 - k) + shape(b, th, u) * k), spin = th + t * 0.05 + k * 0.5;
      const px = cx + Math.cos(spin) * r, py = cy + Math.sin(spin) * r;
      if (q) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.stroke();
  }
  for (const r of [0.4, 0.425]) { c.strokeStyle = `rgba(${rgb},.9)`; c.beginPath(); c.arc(cx, cy, R * r, 0, TAU); c.stroke(); }
}
