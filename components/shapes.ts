import { radius } from './engrave';

// Solid shapes for the chain (components/Charms.tsx), built from numbers. x goes right, y goes down, z comes towards you.
// Each corner holds 10 numbers: place (3), direction it faces (3), colour (3), and how much it is metal (1).
type V = [number, number, number];
type Paint = [number, number, number, number];
export type Solid = number[];
const TAU = Math.PI * 2;
const unit = ([x, y, z]: V): V => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

export const GOLD: Paint = [0.93, 0.72, 0.42, 1], CHROME: Paint = [0.9, 0.87, 0.8, 1], GREEN: Paint = [0.008, 0.13, 0.03, 0.55], WINE: Paint = [0.24, 0.004, 0.03, 0.55], CREAM: Paint = [0.82, 0.77, 0.66, 0.05], BLACK: Paint = [0.02, 0.02, 0.022, 0.4];

/** A sheet of `a` by `b` steps, bent into shape by `at`. */
function sheet(out: Solid, a: number, b: number, at: (u: number, v: number) => [V, V], paint: Paint | ((v: number) => Paint)) {
  const put = (i: number, j: number) => { const [p, n] = at(i / a, j / b); out.push(...p, ...n, ...(typeof paint === 'function' ? paint((j + 0.01) / b) : paint)); };
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { put(i, j); put(i + 1, j); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i, j + 1); }
}

/** A wire bent into a link: two straight sides of `half` * 2 and two round ends. */
export function link(half: number, round: number, wire: number, [ox, oy]: [number, number] = [0, 0], upright = false, paint = CHROME, out: Solid = []) {
  const sides = 4 * half, all = sides + TAU * round;
  sheet(out, 56, 14, (u, v) => {
    let s = u * all, p: V, n: V;
    if (s < 2 * half) { p = [s - half, -round, 0]; n = [0, -1, 0]; }
    else if ((s -= 2 * half) < Math.PI * round) { const a = s / round - Math.PI / 2; n = [Math.cos(a), Math.sin(a), 0]; p = [half + n[0] * round, n[1] * round, 0]; }
    else if ((s -= Math.PI * round) < 2 * half) { p = [half - s, round, 0]; n = [0, 1, 0]; }
    else { const a = (s - 2 * half) / round + Math.PI / 2; n = [Math.cos(a), Math.sin(a), 0]; p = [-half + n[0] * round, n[1] * round, 0]; }
    const c = Math.cos(v * TAU), d = Math.sin(v * TAU), q: V = [n[0] * c, n[1] * c, d], w: V = [p[0] + q[0] * wire, p[1] + q[1] * wire, q[2] * wire];
    const turn = ([x, y, z]: V): V => (upright ? [y, x, z] : [x, y, z]);
    const [x, y, z] = turn(w);
    return [[x + ox, y + oy, z], turn(q)];
  }, paint);
  return out;
}

/** A shape turned on a lathe: `r(v)` is how thick it is on the way from `top` to `top + tall`. */
function lathe(out: Solid, top: number, tall: number, r: (v: number) => number, paint: Paint | ((v: number) => Paint), steps = 60) {
  sheet(out, 40, steps, (u, v) => {
    const e = 0.004, a = u * TAU, k = r(v), slope = (r(Math.min(1, v + e)) - r(Math.max(0, v - e))) / (2 * e * tall);
    return [[Math.cos(a) * k, top + v * tall, Math.sin(a) * k], unit([Math.cos(a), -slope, Math.sin(a)])];
  }, paint);
}

/** A box with soft edges. */
export function box(out: Solid, [cx, cy, cz]: V, [w, h, d]: V, soft: number, paint: Paint) {
  const half: V = [w / 2, h / 2, d / 2], steps = 5;
  for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
    const a = (axis + 1) % 3, b = (axis + 2) % 3;
    const spot = (t: number, k: number) => { const i = Math.round(t * (steps * 2 + 1)); return i <= steps ? -half[k] + (i / steps) * soft : half[k] - ((steps * 2 + 1 - i) / steps) * soft; };
    sheet(out, steps * 2 + 1, steps * 2 + 1, (u, v) => {
      const p: V = [0, 0, 0]; p[axis] = side * half[axis]; p[a] = spot(u, a); p[b] = spot(v, b);
      const core = p.map((x, k) => Math.min(half[k] - soft, Math.max(soft - half[k], x))) as V, n = unit(p.map((x, k) => x - core[k]) as V);
      return [[cx + core[0] + n[0] * soft, cy + core[1] + n[1] * soft, cz + core[2] + n[2] * soft], n];
    }, paint);
  }
}

/** A rounded stick from one point to another. */
function stick(out: Solid, from: V, to: V, r: number, paint: Paint) {
  const d = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]), side = unit([d[1], -d[0], 0]), up: V = [side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]];
  sheet(out, 20, 24, (u, v) => {
    const end = v < 0.5 ? from : to, a = (v < 0.5 ? v * 23 / 11 : 1 + (v - 13 / 24) * 24 / 11) * Math.PI / 2 - Math.PI / 2, ring = Math.cos(a), c = Math.cos(u * TAU) * ring, s = Math.sin(u * TAU) * ring, l = Math.sin(a);
    const n = [0, 1, 2].map((k) => side[k] * c + up[k] * s + d[k] * l) as V;
    return [end.map((x, k) => x + n[k] * r) as V, unit(n)];
  }, paint);
}

/** Every charm hangs from its own ring at 0, 0 and is about 1 tall. */
export const charms: Record<string, () => Solid> = {
  trashion() {
    const out = link(0, 0.05, 0.014, [0, 0.03], true);
    lathe(out, 0.08, 0.92, (v) => (v < 0.012 ? 0.09 * (v / 0.012) : v > 0.985 ? 0.2 * radius(0) * Math.sqrt(Math.max(0, 1 - ((v - 0.985) / 0.015) ** 2)) : 0.2 * radius(1 - v)), (v) => (v < 0.11 ? GOLD : v > 0.46 && v < 0.74 ? CREAM : GREEN), 90);
    return out;
  },
  signify() {
    const out = link(0, 0.05, 0.014, [0, 0.03], true);
    lathe(out, 0.08, 0.2, (v) => (0.13 + 0.012 * v) * Math.sqrt(1 - (1 - Math.min(1, v * 7)) ** 2), (v) => (v > 0.62 && v < 0.82 ? GOLD : WINE), 40);
    box(out, [0, 0.42, 0], [0.35, 0.38, 0.17], 0.084, WINE);
    const fingers: [V, V, number][] = [[[-0.125, 0.54, 0], [-0.17, 0.77, 0.03], 0.047], [[-0.045, 0.56, 0], [-0.06, 0.89, 0.02], 0.051], [[0.045, 0.56, 0], [0.055, 0.92, 0.02], 0.052], [[0.125, 0.54, 0], [0.16, 0.85, 0.03], 0.05], [[0.1, 0.36, 0.02], [0.29, 0.58, 0.06], 0.056]];
    for (const [a, b, r] of fingers) {
      stick(out, a, b, r, WINE);
      const at = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + r * 0.86];
      stick(out, at(0.05), at(0.95), 0.013, GOLD); // the flex sensor
    }
    return out;
  },
  'nonton-yuk'() {
    const out = link(0, 0.05, 0.014, [0, 0.03], true);
    box(out, [0, 0.53, 0], [0.45, 0.88, 0.075], 0.035, CHROME);
    box(out, [0, 0.53, 0.012], [0.41, 0.84, 0.06], 0.02, BLACK);
    box(out, [0, 0.33, 0.043], [0.35, 0.34, 0.012], 0.005, WINE);
    // The play button: a flat triangle.
    for (const [x, y] of [[-0.045, 0.265], [0.065, 0.33], [-0.045, 0.395]]) out.push(x, y, 0.0505, 0, 0, 1, ...CREAM);
    for (const [i, paint] of [CREAM, GREEN, GOLD].entries()) box(out, [(i - 1) * 0.12, 0.64, 0.043], [0.105, 0.16, 0.012], 0.005, paint);
    for (const i of [0, 1, 2]) box(out, [(i - 1) * 0.12, 0.82, 0.043], [0.105, 0.13, 0.012], 0.005, [GREEN, WINE, CREAM][i]);
    return out;
  },
  'this-website'() {
    const out = link(0, 0.05, 0.014, [0, 0.03], true);
    for (const x of [-0.2, 0.2]) box(out, [x, 0.5, 0], [0.17, 0.82, 0.17], 0.04, GOLD);
    box(out, [0, 0.5, 0], [0.3, 0.15, 0.15], 0.04, GOLD);
    box(out, [0, 0.095, 0], [0.4, 0.035, 0.05], 0.016, CHROME);
    return out;
  },
};
