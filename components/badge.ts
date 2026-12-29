import { build, card } from './gl';
import { METAL, ry, SOLID, STUDIO, times, upload, type M } from './metal';
import { box, GOLD, link, type Solid } from './shapes';

export type P = [number, number, number]; // x goes right, y goes down, z comes towards you, in pixels of the section
export const cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: P): P => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export type Pose = { rope: P[]; right: P; down: P; twist: number; faces: [number, number] };
export type Print = { img: HTMLImageElement; text: string; crop: number };

// Printed things: the card and its strap. A negative `uv.x` is the cut side of the card.
const PAPER = `#version 300 es
in vec3 place, facing; in vec2 uv;
uniform mat3 turn; uniform vec3 move; uniform vec2 page; uniform float size;
out vec3 n, eye; out vec2 at;
void main() {
  vec3 p = turn * place + move; float k = 1500. / (1500. - p.z); vec2 mid = page / 2.;
  n = turn * facing; at = uv; eye = vec3((mid - p.xy) / 2200. - (turn * place).xy / size * .5, 1.);
  vec2 s = (mid + (p.xy - mid) * k) / page * 2. - 1.;
  gl_Position = vec4(s.x, -s.y, -p.z / 1500., 1.);
}`;
const INK = `#version 300 es
precision highp float;
in vec3 n, eye; in vec2 at; uniform sampler2D ink; uniform float gloss; out vec4 o;
${STUDIO}
void main() {
  vec4 t = at.x < 0. ? vec4(.62, .56, .45, 1.) : texture(ink, at);
  if (t.a < .02) discard;
  vec3 N = normalize(n), E = normalize(eye); if (dot(N, E) < 0.) N = -N;
  float edge = pow(1. - max(dot(N, E), 0.), 5.), day = max(dot(N, normalize(vec3(-.3, -.35, .88))), 0.);
  vec3 c = pow(t.rgb, vec3(2.2)) * (.25 + .8 * day) + (max(studio(reflect(-E, N)) - .95, 0.) * .3 + .3 * edge) * gloss; // only the lamps shine on it, so black stays black
  o = vec4(pow(c, vec3(1. / 2.2)), t.a);
}`;

const paper = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')!] as const; };

/** One side of the pass: the event, a photo, the name, and what the photo shows. */
function print({ img, text, crop }: Print, i: number, all: number, ratio: number, font: string) {
  const W = 760, H = W * ratio, pad = W * 0.06, [c, x] = paper(W, H), green = i % 2 === 1, foot = H - W * 0.085, tear = H - W * 0.19, name = tear - W * 0.065;
  x.fillStyle = green ? '#001d00' : '#101010'; x.fillRect(0, 0, W, H);
  // Light that lies in folds behind the lower half, like the satin of the first screen.
  x.save(); x.globalCompositeOperation = 'lighter'; x.filter = 'blur(26px)'; x.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const y = H * (0.62 + k * 0.1), lift = H * (k % 2 ? -0.12 : 0.1);
    x.beginPath(); x.moveTo(-W * 0.2, y + lift); x.bezierCurveTo(W * 0.3, y - lift, W * 0.6, y + lift, W * 1.2, y - lift);
    x.lineWidth = W * (k % 2 ? 0.05 : 0.11); x.strokeStyle = green ? '#0d4a1a99' : '#40001699'; x.stroke();
  }
  x.restore();
  const say = (words: string, px: number, py: number, size: number, weight: number, align: CanvasTextAlign = 'left', room = W - pad * 2) => {
    x.textAlign = align; x.textBaseline = 'alphabetic'; x.font = `${weight} ${size}px ${font}`;
    const wide = x.measureText(words).width; if (wide > room) x.font = `${weight} ${(size * room) / wide}px ${font}`;
    x.fillText(words, px, py);
  };
  x.fillStyle = '#ece7dc';
  say('DevFest Bandung', pad, W * 0.093, W * 0.044, 700, 'left', W * 0.35); say('2026', W - pad, W * 0.093, W * 0.044, 700, 'right');
  const top = W * 0.14, tall = name - W * 0.155 - top, wide = W - pad * 2, k = Math.max(wide / img.naturalWidth, tall / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  x.save(); x.beginPath(); x.roundRect(pad, top, wide, tall, W * 0.035); x.clip(); x.drawImage(img, pad + (wide - iw) / 2, top + (tall - ih) * crop, iw, ih); x.restore();
  say('Haikal', pad - W * 0.006, name, W * 0.158, 800);
  say('Student', W - pad, name - W * 0.05, W * 0.042, 500, 'right'); say('developer', W - pad, name, W * 0.042, 500, 'right');
  x.fillStyle = '#ece7dc59'; for (let q = pad; q < W - pad; q += W * 0.026) x.fillRect(q, tear, W * 0.013, 2);
  x.fillStyle = '#ece7dc'; say(text, pad, foot, W * 0.048, 700, 'left', W * 0.68); say(`${i + 1} of ${all}`, W - pad, foot, W * 0.048, 500, 'right');
  x.globalCompositeOperation = 'destination-out'; // the slot for the clip
  x.beginPath(); x.roundRect(W / 2 - W * 0.075, W * 0.035, W * 0.15, W * 0.034, W * 0.017); x.fill();
  return c;
}

/** Woven green ribbon with the name of the event on it. */
function weave(font: string, words: string) {
  const [c, x] = paper(128, 1024);
  x.fillStyle = '#0d4a1a'; x.fillRect(0, 0, 128, 1024);
  x.fillStyle = '#00000024'; for (let y = 0; y < 1024; y += 4) x.fillRect(0, y, 128, 1.5);
  x.fillStyle = '#ece7dc80'; for (let y = 0; y < 1024; y += 16) { x.fillRect(9, y, 3, 9); x.fillRect(116, y, 3, 9); }
  x.translate(64, 512); x.rotate(Math.PI / 2); x.fillStyle = '#ece7dc'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 58px ${font}`;
  x.fillText(words, 0, 4);
  return c;
}

/** A sheet with round corners and a thickness: two printed sides and a cut edge. */
function slab(w: number, h: number, r: number, thick: number) {
  const out: number[] = [], ring: [number, number, number, number][] = [], z = thick / 2;
  for (const [q, sx, sy] of [[0, 1, 1], [1, -1, 1], [2, -1, -1], [3, 1, -1]]) for (let i = 0; i <= 8; i++) {
    const a = ((q + i / 8) * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
    ring.push([sx * (w / 2 - r) + c * r, h / 2 + sy * (h / 2 - r) + s * r, c, s]);
  }
  const face = (x: number, y: number, side: number) => out.push(x, y, z * side, 0, 0, side, side > 0 ? x / w + 0.5 : 0.5 - x / w, y / h);
  const cut = ([x, y, nx, ny]: number[], side: number) => out.push(x, y, z * side, nx, ny, 0, -9, 0);
  const n = ring.length;
  for (const side of [1, -1]) for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; face(0, h / 2, side); face(a[0], a[1], side); face(b[0], b[1], side); }
  for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; cut(a, 1); cut(a, -1); cut(b, 1); cut(b, 1); cut(a, -1); cut(b, -1); }
  return { solid: out, side: n * 3 };
}

const STEPS = 44; // pieces of the drawn ribbon

/** Draws the badge as a solid thing on the graphics card, or returns null when there is none. */
export function badge(el: HTMLCanvasElement, prints: Print[], font: string) {
  const g = card(el, { antialias: true }), ink = g && build(g, PAPER, INK), metal = g && build(g, SOLID, METAL);
  if (!g || !ink || !metal) return null;
  const load = (solid: number[], kind: number) => {
    const vao = g.createVertexArray(), buffer = g.createBuffer();
    g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, buffer); g.bufferData(g.ARRAY_BUFFER, new Float32Array(solid), kind);
    for (const [name, size, start] of [['place', 3, 0], ['facing', 3, 3], ['uv', 2, 6]] as const) { const at = g.getAttribLocation(ink.program, name); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, size, g.FLOAT, false, 32, start * 4); }
    return { vao, buffer };
  };
  const stamp = (c: HTMLCanvasElement, loop: boolean) => {
    const t = g.createTexture(), far = g.getExtension('EXT_texture_filter_anisotropic');
    g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, loop ? g.REPEAT : g.CLAMP_TO_EDGE);
    if (far) g.texParameterf(g.TEXTURE_2D, far.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  };
  const ribbon = load([], g.DYNAMIC_DRAW), crimp: Solid = [];
  box(crimp, [0, 0, 0], [1.14, 0.5, 0.2], 0.09, GOLD);
  const cap = upload(g, metal.program, crimp), eye = upload(g, metal.program, link(0, 0.2, 0.055, [0, 0], false, GOLD)), hook = upload(g, metal.program, link(0.42, 0.17, 0.055, [0, 0], true, GOLD));
  let W = 0, H = 0, w = 0, wide = 0, plate = { vao: null as WebGLVertexArrayObject | null, side: 0 }, sides: (WebGLTexture | null)[] = [], cloth: WebGLTexture | null = null;

  return {
    size(page: [number, number], [cw, ch]: [number, number]) {
      const d = Math.min(2, devicePixelRatio);
      [W, H] = page; el.width = Math.round(W * d); el.height = Math.round(H * d);
      if (cw === w) return;
      w = cw; wide = Math.max(20, w * 0.095);
      const s = slab(cw, ch, 14, 5); plate = { vao: load(s.solid, g.STATIC_DRAW).vao, side: s.side };
      [...sides, cloth].forEach((t) => g.deleteTexture(t)); cloth = stamp(weave(font, page[0] < 810 ? '' : 'DevFest Bandung 2026'), true); // on phones the title lies over the strap
      sides = prints.map((p, i) => stamp(print(p, i, prints.length, ch / cw, font), false));
    },
    draw({ rope, right, down, twist, faces }: Pose) {
      const top = rope[rope.length - 1], out = cross(right, down), turn: M = [...right, ...down, ...out];
      g.viewport(0, 0, el.width, el.height); g.enable(g.DEPTH_TEST); g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);

      // The ribbon: a smooth line through the rope, cut off where the clip begins. It takes over the turn of the card little by little.
      const clip = wide * 1.36, at = (t: number): P => {
        const i = Math.min(rope.length - 2, Math.floor(t)), f = t - i, a = rope[Math.max(0, i - 1)], b = rope[i], c = rope[i + 1], e = rope[Math.min(rope.length - 1, i + 2)];
        return [0, 1, 2].map((k) => b[k] + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k] + f * (3 * (b[k] - c[k]) + e[k] - a[k])))) as P;
      };
      let end = rope.length - 1; while (end > 1 && Math.hypot(...at(end).map((v, k) => v - top[k])) < clip) end -= 0.05;
      const strip: number[] = [], line = Array.from({ length: STEPS + 1 }, (_, i) => at((i / STEPS) * end)); let run = 0, before: number[] = [];
      line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)], b = line[Math.min(STEPS, i + 1)], along = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), q = (twist * i) / STEPS, s = unit(cross(along, cross([Math.cos(q), 0, -Math.sin(q)], along))), n = cross(s, along);
        if (i) run += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
        const edge = (k: number) => [p[0] + (s[0] * k * wide) / 2, p[1] + (s[1] * k * wide) / 2, p[2] + (s[2] * k * wide) / 2, ...n, k > 0 ? 1 : 0, run / (wide * 8)];
        const pair = [...edge(-1), ...edge(1)];
        if (i) strip.push(...before, ...pair.slice(0, 8), ...before.slice(8), ...pair);
        before = pair;
      });
      const start = line[STEPS], ahead = unit([top[0] - start[0], top[1] - start[1], top[2] - start[2]]);

      g.useProgram(ink.program); g.uniform2f(ink.at('page'), W, H);
      g.uniformMatrix3fv(ink.at('turn'), false, [1, 0, 0, 0, 1, 0, 0, 0, 1]); g.uniform3f(ink.at('move'), 0, 0, 0); g.uniform1f(ink.at('size'), 1e5); g.uniform1f(ink.at('gloss'), 0.25);
      g.bindVertexArray(ribbon.vao); g.bindBuffer(g.ARRAY_BUFFER, ribbon.buffer); g.bufferData(g.ARRAY_BUFFER, new Float32Array(strip), g.DYNAMIC_DRAW);
      g.bindTexture(g.TEXTURE_2D, cloth); g.drawArrays(g.TRIANGLES, 0, STEPS * 6);
      g.uniformMatrix3fv(ink.at('turn'), false, turn); g.uniform3f(ink.at('move'), ...top); g.uniform1f(ink.at('size'), w); g.uniform1f(ink.at('gloss'), 1);
      g.bindVertexArray(plate.vao);
      faces.forEach((f, i) => { g.bindTexture(g.TEXTURE_2D, sides[f]); g.drawArrays(g.TRIANGLES, i * plate.side, plate.side); });
      g.drawArrays(g.TRIANGLES, plate.side * 2, plate.side * 2);

      // The clip: a crimp on the ribbon, an eye, and a hook through the slot of the card.
      g.useProgram(metal.program); g.uniform2f(metal.at('page'), W, H);
      const side = unit(cross(ahead, cross(right, ahead))), hang: M = [...side, ...ahead, ...cross(side, ahead)];
      const put = (what: { vao: WebGLVertexArrayObject | null; n: number }, t: M, far: number) => {
        g.bindVertexArray(what.vao); g.uniformMatrix3fv(metal.at('turn'), false, t.map((v) => v * wide));
        g.uniform3f(metal.at('move'), start[0] + ahead[0] * far * wide, start[1] + ahead[1] * far * wide, start[2] + ahead[2] * far * wide); g.drawArrays(g.TRIANGLES, 0, what.n);
      };
      put(cap, hang, 0.1); put(eye, hang, 0.56); put(hook, times(hang, ry(Math.PI / 2)), 1.37);
    },
  };
}
