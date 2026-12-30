import { build, card } from './gl';
import { METAL, SOLID, STUDIO, upload, type M } from './metal';
import { box, GOLD, type Solid } from './shapes';

export type P = [number, number, number]; // x goes right, y goes down, z comes towards you, in pixels of the section
export const cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: P): P => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export type Pose = { rope: P[]; right: P; down: P; twist: number; photo: number; lamp: [number, number, number] }; // the lamp follows the mouse: where on the card, and how bright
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
in vec3 n, eye; in vec2 at; uniform sampler2D ink; uniform float gloss; uniform vec4 foil; uniform vec3 lamp; out vec4 o;
${STUDIO}
// Hologram foil in the colours of the site: gold, rose, wine and green take turns as the card moves.
vec3 shine(float t) {
  t = fract(t) * 4.;
  vec3 gold = vec3(.89, .62, .2), rose = vec3(.86, .3, .34), wine = vec3(.42, .03, .13), green = vec3(.12, .5, .24);
  return t < 1. ? mix(gold, rose, t) : t < 2. ? mix(rose, wine, t - 1.) : t < 3. ? mix(wine, green, t - 2.) : mix(green, gold, t - 3.);
}
void main() {
  vec3 N = normalize(n), E = normalize(eye); if (dot(N, E) < 0.) N = -N;
  float edge = pow(1. - max(dot(N, E), 0.), 5.), day = max(dot(N, normalize(vec3(-.3, -.35, .88))), 0.), lean = dot(N, vec3(1.1, .5, 0.)) + dot(E, vec3(.8, .4, 0.));
  vec3 glare = (max(studio(reflect(-E, N)) - .95, 0.) * .3 + .3 * edge) * gloss, c; // only the lamps shine on it, so black stays black
  if (at.x < 0.) c = shine(lean * .9 + at.y * .8) * (.35 + .75 * day) + glare; // the cut side
  else {
    c = pow(texture(ink, at).rgb, vec3(2.2));
    vec2 q = (at - foil.xy) / foil.zw;
    if (all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) {
      float ray = q.x * .5 + q.y * .32, band = smoothstep(.46, .5, abs(fract(ray * 5. + lean * 2.) - .5));
      c = mix(shine(ray + lean * 1.6) * (.85 + band * .8), vec3(.95, .9, .8), c.r);
    }
    vec2 d = (at - lamp.xy) * vec2(1., 1.4);
    c = c * (.25 + .8 * day) + glare + vec3(1., .93, .8) * lamp.z * (.5 * exp(-dot(d, d) * 260.) + .1 * exp(-dot(d, d) * 14.));
  }
  o = vec4(pow(c, vec3(1. / 2.2)), 1.);
}`;

const paper = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')!] as const; };

type Rect = [number, number, number, number];
const FRONT: Rect = [0.055, 0.04, 0.12, 0.12], BACK: Rect = [0.3, 0.34, 0.4, 0.4]; // the foil on both sides, in parts of the width

/** Code 39, the bars of real badges: nine stripes a letter, dark and light in turns, a 1 is a wide one. */
const BARS: Record<string, string> = { '*': '010010100', A: '100001001', H: '100001100', I: '001001100', K: '100000011', L: '001000011' };

const pen = (x: CanvasRenderingContext2D, font: string) => (words: string, px: number, py: number, size: number, weight: number, align: CanvasTextAlign = 'left', room = Infinity) => {
  x.textAlign = align; x.textBaseline = 'alphabetic'; x.font = `${weight} ${size}px ${font}`;
  const wide = x.measureText(words).width; if (wide > room) x.font = `${weight} ${(size * room) / wide}px ${font}`;
  x.fillText(words, px, py);
};
const monogram = (x: CanvasRenderingContext2D, [l, t, w]: Rect, W: number, font: string) => {
  x.fillStyle = '#000'; x.fillRect(l * W, t * W, w * W, w * W);
  x.fillStyle = '#fff'; pen(x, font)('HP', (l + w / 2) * W, (t + w * 0.66) * W, w * W * 0.46, 800, 'center');
};

/** The front: the photo fills the whole card, with the name, a barcode and the number over it. */
function front({ img, text, crop }: Print, i: number, all: number, ratio: number, font: string) {
  const W = 760, H = W * ratio, pad = W * 0.06, [c, x] = paper(W, H), say = pen(x, font);
  const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  x.drawImage(img, (W - iw) * crop, (H - ih) / 2, iw, ih);
  for (const [from, to, dark] of [[H * 0.42, H * 0.8, 0.94], [H * 0.2, 0, 0.72]]) { const g = x.createLinearGradient(0, from, 0, to); g.addColorStop(0, '#0b0b0b00'); g.addColorStop(1, `rgb(11 11 11 / ${dark})`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  monogram(x, FRONT, W, font);
  x.fillStyle = '#ece7dc'; say('DevFest Bandung', W - pad, W * 0.082, W * 0.038, 700, 'right'); say('19 Dec 2026', W - pad, W * 0.13, W * 0.034, 500, 'right');
  say('Haikal Peto', pad - W * 0.005, H - W * 0.255, W * 0.145, 800, 'left', W - pad * 2); say(text, pad, H - W * 0.192, W * 0.042, 500);
  let at = pad; const thin = (W * 0.5) / (10 * 16 - 1), foot = H - W * 0.06;
  for (const l of '*HAIKAL*') { [...BARS[l]].forEach((b, n) => { const s = thin * (b === '1' ? 2.6 : 1); if (n % 2 === 0) x.fillRect(at, foot - W * 0.075, s, W * 0.075); at += s; }); at += thin; }
  say(`${i + 1}/${all}`, W - pad, foot, W * 0.09, 800, 'right');
  return c;
}

/** The back: black, with the foil in the middle. */
function back(ratio: number, font: string) {
  const W = 760, H = W * ratio, [c, x] = paper(W, H), say = pen(x, font), dark = x.createLinearGradient(0, 0, W, H);
  dark.addColorStop(0, '#1c1c1c'); dark.addColorStop(1, '#0b0b0b'); x.fillStyle = dark; x.fillRect(0, 0, W, H);
  monogram(x, BACK, W, font);
  x.fillStyle = '#ece7dc'; say('DevFest Bandung 2026', W / 2, W * 0.13, W * 0.042, 700, 'center'); say('Haikal Peto', W / 2, W * 0.86, W * 0.08, 800, 'center'); say('Student developer', W / 2, W * 0.925, W * 0.042, 500, 'center');
  return c;
}

/** Black woven ribbon with the pattern of the real DevFest lanyard: two printed parts, and between them, cut at an angle, blue light behind bars and a blue circuit. */
function weave(font: string, words: boolean) {
  const [c, x] = paper(256, 2048);
  const part = (from: number, to: number, paint: () => void) => { // the cuts are slanted
    x.save(); x.beginPath(); x.moveTo(0, from + 46); x.lineTo(256, from - 46); x.lineTo(256, to - 46); x.lineTo(0, to + 46); x.clip(); paint(); x.restore();
  };
  x.fillStyle = '#0c0c0d'; x.fillRect(0, 0, 256, 2048);
  part(760, 1080, () => {
    x.fillStyle = '#050509'; x.fillRect(0, 700, 256, 440);
    for (const [y, tall, tint] of [[850, 74, '#3f6bff'], [1010, 52, '#2f4fe0']] as const) {
      x.save(); x.translate(128, y); x.rotate(-0.35); x.scale(1, tall / 190);
      const light = x.createRadialGradient(0, 0, 0, 0, 0, 190); light.addColorStop(0, '#a9c0ff'); light.addColorStop(0.35, tint); light.addColorStop(1, '#0000'); x.fillStyle = light; x.fillRect(-260, -260, 520, 520); x.restore();
    }
    for (let i = 0; i < 8; i++) { const bar = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); bar.addColorStop(0, '#0009'); bar.addColorStop(0.8, '#0000'); x.fillStyle = bar; x.fillRect(i * 32, 700, 32, 440); }
  });
  part(1790, 1990, () => {
    x.fillStyle = '#1b43b8'; x.fillRect(0, 1730, 256, 320); x.strokeStyle = '#8fb0ff99'; x.lineWidth = 4; x.lineJoin = 'round';
    for (const [a, b, ...path] of [[30, 1740, 0, 70, 40, 30, 0, 60, -30, 40, 0, 90], [120, 1740, 0, 50, 50, 40, 60, 0, 0, 80, -40, 40, 0, 60], [225, 1740, 0, 30, -35, 40], [90, 2040, 0, -70, 60, 0, 0, -50], [215, 2040, 0, -60, 30, -30]]) {
      let [px, py] = [a, b]; x.beginPath(); x.moveTo(px, py); for (let i = 0; i < path.length; i += 2) x.lineTo((px += path[i]), (py += path[i + 1])); x.stroke();
      x.beginPath(); x.arc(px, py, 7, 0, 7); x.stroke();
    }
  });
  x.fillStyle = '#00000030'; for (let y = 0; y < 2048; y += 8) x.fillRect(0, y, 256, 3); // the weave
  x.fillStyle = '#ece7dc66'; x.fillRect(5, 0, 3, 2048); x.fillRect(248, 0, 3, 2048); // the hem, so the black strap stands out from a dark page
  if (!words) return c;
  const say = (text: string, y: number, off: number, size: number, weight: number, tint = '#ece7dc') => { x.save(); x.translate(128 + off, y); x.rotate(Math.PI / 2); x.fillStyle = tint; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${weight} ${size}px ${font}`; x.fillText(text, 0, 0, 640); const w = x.measureText(text).width; x.restore(); return w; };
  say('DevFest', 385, 40, 120, 800);
  x.fillStyle = '#2f5be8'; x.fillRect(38, 385 - 175, 66, 350); say('Bandung', 385, -55, 52, 700, '#fff');
  say('Google Developer', 1430, 34, 70, 700); say('Group Bandung', 1430, -44, 58, 500, '#ece7dcb0');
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
  const cut = ([x, y, nx, ny]: number[], side: number) => out.push(x, y, z * side, nx, ny, 0, -9, y / h);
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
  box(crimp, [0, 0, 0], [1.16, 0.42, 0.24], 0.09, GOLD);
  const jaw: Solid = [], cap = upload(g, metal.program, crimp); // the crimp turns with the ribbon, the clamp with the card, and a pin joins them
  box(jaw, [0, -0.02, 0], [1.7, 0.44, 0.86], 0.1, GOLD); box(jaw, [0, -0.42, 0], [0.24, 0.6, 0.24], 0.1, GOLD);
  const clamp = upload(g, metal.program, jaw);
  let W = 0, H = 0, w = 0, wide = 0, tall = 1, plate = { vao: null as WebGLVertexArrayObject | null, side: 0 }, sides: (WebGLTexture | null)[] = [], cloth: WebGLTexture | null = null;

  return {
    size(page: [number, number], [cw, ch]: [number, number]) {
      const d = Math.min(2, devicePixelRatio);
      [W, H] = page; el.width = Math.round(W * d); el.height = Math.round(H * d);
      if (cw === w) return;
      w = cw; wide = Math.max(20, w * 0.095);
      const s = slab(cw, ch, 5, cw * 0.045); plate = { vao: load(s.solid, g.STATIC_DRAW).vao, side: s.side };
      [...sides, cloth].forEach((t) => g.deleteTexture(t)); cloth = stamp(weave(font, page[0] >= 810), true); // on phones the title lies over the strap
      tall = ch / cw; sides = [...prints.map((p, i) => stamp(front(p, i, prints.length, tall, font), false)), stamp(back(tall, font), false)];
    },
    draw({ rope, right, down, twist, photo, lamp }: Pose) {
      const top = rope[rope.length - 1], out = cross(right, down), turn: M = [...right, ...down, ...out];
      g.viewport(0, 0, el.width, el.height); g.enable(g.DEPTH_TEST); g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);

      // The ribbon: a smooth line through the rope, cut off where the clip begins. It turns a little with the card.
      const clip = wide * 0.8, at = (t: number): P => {
        const i = Math.min(rope.length - 2, Math.floor(t)), f = t - i, a = rope[Math.max(0, i - 1)], b = rope[i], c = rope[i + 1], e = rope[Math.min(rope.length - 1, i + 2)];
        return [0, 1, 2].map((k) => b[k] + 0.5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k] + f * (3 * (b[k] - c[k]) + e[k] - a[k])))) as P;
      };
      let end = rope.length - 1; while (end > 1 && Math.hypot(...at(end).map((v, k) => v - top[k])) < clip) end -= 0.05;
      const strip: number[] = [], line = Array.from({ length: STEPS + 1 }, (_, i) => at((i / STEPS) * end)); let run = 0, before: number[] = [], flat: P = [1, 0, 0];
      line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)], b = line[Math.min(STEPS, i + 1)], along = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), q = (twist * i) / STEPS, s = unit(cross(along, cross([Math.cos(q), 0, -Math.sin(q)], along))), n = cross(s, along);
        flat = s; if (i) run += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
        const edge = (k: number) => [p[0] + (s[0] * k * wide) / 2, p[1] + (s[1] * k * wide) / 2, p[2] + (s[2] * k * wide) / 2, ...n, k > 0 ? 1 : 0, run / (wide * 8)];
        const pair = [...edge(-1), ...edge(1)];
        if (i) strip.push(...before, ...pair.slice(0, 8), ...before.slice(8), ...pair);
        before = pair;
      });
      const start = line[STEPS], ahead = unit([top[0] - start[0], top[1] - start[1], top[2] - start[2]]);

      g.useProgram(ink.program); g.uniform2f(ink.at('page'), W, H);
      g.uniformMatrix3fv(ink.at('turn'), false, [1, 0, 0, 0, 1, 0, 0, 0, 1]); g.uniform3f(ink.at('move'), 0, 0, 0); g.uniform1f(ink.at('size'), 1e5); g.uniform1f(ink.at('gloss'), 0.25); g.uniform4f(ink.at('foil'), 9, 9, 1, 1); g.uniform3f(ink.at('lamp'), 9, 9, 0);
      g.bindVertexArray(ribbon.vao); g.bindBuffer(g.ARRAY_BUFFER, ribbon.buffer); g.bufferData(g.ARRAY_BUFFER, new Float32Array(strip), g.DYNAMIC_DRAW);
      g.bindTexture(g.TEXTURE_2D, cloth); g.drawArrays(g.TRIANGLES, 0, STEPS * 6);
      g.uniformMatrix3fv(ink.at('turn'), false, turn); g.uniform3f(ink.at('move'), ...top); g.uniform1f(ink.at('size'), w); g.uniform1f(ink.at('gloss'), 1);
      g.bindVertexArray(plate.vao);
      [photo, sides.length - 1].forEach((f, i) => {
        const [l, y, s] = i ? BACK : FRONT;
        g.uniform4f(ink.at('foil'), l, y / tall, s, s / tall); g.uniform3f(ink.at('lamp'), lamp[0], lamp[1], i ? 0 : lamp[2]);
        g.bindTexture(g.TEXTURE_2D, sides[f]); g.drawArrays(g.TRIANGLES, i * plate.side, plate.side);
      });
      g.drawArrays(g.TRIANGLES, plate.side * 2, plate.side * 2);

      g.useProgram(metal.program); g.uniform2f(metal.at('page'), W, H);
      const side = unit(cross(ahead, cross(flat, ahead)));
      const put = (what: { vao: WebGLVertexArrayObject | null; n: number }, t: M, at: P) => { g.bindVertexArray(what.vao); g.uniformMatrix3fv(metal.at('turn'), false, t.map((v) => v * wide)); g.uniform3f(metal.at('move'), ...at); g.drawArrays(g.TRIANGLES, 0, what.n); };
      put(cap, [...side, ...ahead, ...cross(side, ahead)], start.map((v, i) => v + ahead[i] * wide * 0.08) as P); put(clamp, turn, top);
    },
  };
}
