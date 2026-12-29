'use client';
import { useEffect, useRef, useState } from 'react';
import { calm } from './calm';
import { build, card } from './gl';
import { useLayers } from './Layers';

const DUST = `#version 300 es
in vec3 home; uniform vec2 size, mouse; uniform float d, t, gather, fill, force, reach; out float shine;
void main() {
  float luck = home.z, a = luck * 251.3, e = clamp(gather * 1.7 - luck * .7, 0., 1.); e = 1. - pow(1. - e, 3.);
  vec2 far = vec2(cos(a + t * .12), sin(a * 1.7 + t * .1)) * size * (.35 + .5 * fract(luck * 91.7));
  vec2 at = home.xy + far * (1. - e) + vec2(sin(t * 1.3 + a), cos(t * 1.1 + a * 2.)) * (.6 + 5. * (1. - e));
  vec2 away = at - mouse; float near = max(0., 1. - length(away) / reach);
  at += away / (length(away) + 1.) * near * near * force * 90. * (.4 + luck);
  shine = (.45 + .55 * sin(t * 2. + a * 3.) * sin(t * 2. + a * 3.)) * (.25 + .75 * e) * (1. - fill);
  vec2 s = at / size * 2. - 1.; gl_Position = vec4(s.x, -s.y, 0., 1.); gl_PointSize = d * (1.6 + 1.6 * fract(luck * 37.)) + 1.;
}`;
const GRAIN = `#version 300 es
precision mediump float; in float shine; out vec4 o;
void main() { float a = smoothstep(.5, .25, length(gl_PointCoord - .5)) * shine; o = vec4(vec3(.95, .76, .4) * a, a); }`;

const SHEET = `#version 300 es
in vec2 p; out vec2 at; void main() { at = vec2(p.x, -p.y) * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const METAL = `#version 300 es
precision highp float; in vec2 at; out vec4 o;
uniform sampler2D edge, text; uniform vec2 size, mouse; uniform float t, level, cool, force, reach;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Cloth that hangs and runs: long folds, bent by a slower current.
float fold(vec2 q) {
  vec2 w = vec2(noise(q * vec2(1.1, .6) + t * .12), noise(q * vec2(.9, .7) - t * .1 + 9.));
  float r = distance(at * size, mouse) / reach;
  return noise(q * vec2(3.2, .8) + w * 2.4 + t * .05) + .35 * noise(q * vec2(6.5, 1.7) - w * 2. + 4.) + force * .3 * sin(r * 14. - t * 7.) * exp(-r * r * 2.5);
}
void main() {
  vec2 q = at * size / 520.; float e = .012, h = fold(q), far = texture(edge, at).r;
  vec2 px = 1.5 / vec2(textureSize(edge, 0)), rim = vec2(texture(edge, at + vec2(px.x, 0)).r - texture(edge, at - vec2(px.x, 0)).r, texture(edge, at + vec2(0, px.y)).r - texture(edge, at - vec2(0, px.y)).r);
  float line = far - level + (noise(q * 2.6 + t * .25) - .5) * min(90., abs(level) * .7), a = smoothstep(-1., 1., line);
  if (level > 0.) a *= texture(text, at).a; else a = max(smoothstep(-1., 1., line - 3.), texture(text, at).a); // until it runs over, the font itself is the edge
  if (a < .004) { o = vec4(0); return; }
  // The edge is round, like a drop.
  vec2 slope = vec2(fold(q + vec2(e, 0)) - h, fold(q + vec2(0, e)) - h) / e * .55 - rim / (length(rim) + .001) * smoothstep(13., 0., line) * 1.3;
  vec3 n = normalize(vec3(-slope, 1.)); float sky = .5 + n.y * -.42 + n.x * .3;
  vec3 gold = mix(vec3(.16, .085, .02), vec3(.72, .47, .13), smoothstep(.12, .5, sky));
  gold = mix(gold, vec3(.95, .77, .42), smoothstep(.48, .72, sky)); gold = mix(gold, vec3(1., .96, .82), smoothstep(.74, .95, sky));
  vec3 wine = mix(vec3(.1, 0., .035), vec3(.45, .05, .17), smoothstep(.2, .9, sky));
  vec3 c = mix(mix(gold * mix(vec3(1.), vec3(.5, .2, .14), smoothstep(0., .3, cool)), wine, smoothstep(.12, .5, cool)), vec3(16.) / 255., smoothstep(.45, 1., cool)); // #101010, the colour of the awards
  o = vec4(c * a, a);
}`;

/** Distance to the edge of the letters for every pixel, inside above zero and outside below. Two passes over the picture. */
function edges(alpha: Uint8ClampedArray, w: number, h: number) {
  const pass = (inside: boolean) => {
    const f = new Float32Array(w * h), from = new Int32Array(w * h); // the distance, and the edge pixel it was measured to
    for (let i = 0; i < f.length; i++) { const far = (alpha[i * 4 + 3] > 127) === inside; f[i] = far ? 1e4 : 0; from[i] = far ? -1 : i; }
    const go = (i: number, x: number, y: number, s: number) => {
      for (const [dx, dy] of [[-s, 0], [0, -s], [-s, -s], [s, -s]]) {
        const a = x + dx, b = y + dy, o = a >= 0 && a < w && b >= 0 && b < h ? from[b * w + a] : -1;
        if (o < 0) continue;
        const v = Math.hypot(x - (o % w), y - ((o / w) | 0));
        if (v < f[i]) { f[i] = v; from[i] = o; }
      }
    };
    for (let i = 0; i < f.length; i++) go(i, i % w, (i / w) | 0, 1);
    for (let i = f.length - 1; i >= 0; i--) go(i, i % w, (i / w) | 0, -1);
    // The softness of the edge pixel says where between two pixels the edge really is.
    return f.map((v, i) => { if (!v) return 0; const soft = alpha[from[i] * 4 + 3] / 255; return v - 0.5 + (inside ? soft : 1 - soft); });
  };
  const a = pass(true), b = pass(false), all = a.map((v, i) => v - b[i]);
  // Averaged with its neighbours, or the pixels of this small picture would show as steps in the gold.
  for (let n = 0; n < 2; n++) for (const step of [1, w]) { const was = all.slice(); for (let i = step; i < all.length - step; i++) all[i] = (was[i - step] + 2 * was[i] + was[i + step]) / 4; }
  return all;
}
const clamp = (x: number) => Math.min(1, Math.max(0, x)), soft = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };

/** Gold dust gathers into words, melts into liquid gold, runs over the edge of the letters and cools into the next section.
    The scroll position is the time. Without a graphics card the words are plain gold text. */
export function Gild({ words }: { words: string[] }) {
  const { css, js } = useLayers();
  const live = css && js;
  const [ok, setOk] = useState(true);
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!live || !ok || calm()) return;
    const el = canvas.current!, host = root.current!, g = card(el, { alpha: true, antialias: false });
    const dust = g && build(g, DUST, GRAIN), metal = g && build(g, SHEET, METAL);
    if (!g || !dust || !metal) return setOk(false);
    const grains = g.createBuffer(), sheet = g.createBuffer(), [edge, text] = [g.createTexture(), g.createTexture()];
    g.bindBuffer(g.ARRAY_BUFFER, sheet); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const home = g.getAttribLocation(dust.program, 'home'), p = g.getAttribLocation(metal.program, 'p');
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    let W = 0, H = 0, d = 1, n = 0, deep = 0, wide = 0, raf = 0, last = 0, at = -1, mx = -1e4, my = -1e4, force = 0, t = 0;

    const measure = () => {
      W = el.clientWidth; H = el.clientHeight; if (!W || !H) return;
      d = Math.min(1.5, devicePixelRatio); el.width = Math.round(W * d); el.height = Math.round(H * d);
      const big = document.createElement('canvas'); big.width = el.width; big.height = el.height;
      const c = big.getContext('2d')!, box = el.getBoundingClientRect(); c.scale(d, d);
      for (const s of host.querySelectorAll<HTMLElement>('p span')) {
        const css = getComputedStyle(s), r = s.getBoundingClientRect(); c.font = css.font; c.letterSpacing = css.letterSpacing;
        c.fillText(s.textContent!, r.x - box.x, r.y - box.y + (r.height + c.measureText('x').fontBoundingBoxAscent - c.measureText('x').fontBoundingBoxDescent) / 2);
      }
      const k = Math.min(1, 720 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), small = document.createElement('canvas'); small.width = w; small.height = h;
      const s = small.getContext('2d', { willReadFrequently: true })!; s.imageSmoothingQuality = 'high'; s.drawImage(big, 0, 0, w, h);
      const alpha = s.getImageData(0, 0, w, h).data, far = edges(alpha, w, h).map((v) => v / k);
      deep = 0; wide = 0; for (const v of far) { if (v > deep) deep = v; if (v < wide) wide = v; }
      for (const [i, tex] of [edge, text].entries()) {
        g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tex);
        if (i) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, big); else g.texImage2D(g.TEXTURE_2D, 0, g.R16F, w, h, 0, g.RED, g.FLOAT, far);
        for (const [name, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, name, v);
      }
      const spots: number[] = []; for (let i = 0; i < far.length; i++) if (far[i] > 0) spots.push(i);
      n = spots.length ? 9000 : 0; const list = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const o = spots[Math.floor(Math.random() * spots.length)]; list.set([(o % w + Math.random()) / k, (Math.floor(o / w) + Math.random()) / k, Math.random()], i * 3); }
      g.bindBuffer(g.ARRAY_BUFFER, grains); g.bufferData(g.ARRAY_BUFFER, list, g.STATIC_DRAW);
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const s = Math.min(0.05, (now - last) / 1000), r = host.getBoundingClientRect(), to = -r.top / (r.height - innerHeight); last = now; t += s;
      at = at < -0.9 ? to : at + (to - at) * (1 - Math.exp(-s * 9)); force *= Math.exp(-s * 2);
      const gather = clamp((at + 0.35) / 0.55), fill = soft((at - 0.14) / 0.24), flood = clamp((at - 0.58) / 0.3) ** 1.6, cool = clamp((at - 0.68) / 0.3);
      host.style.setProperty('--at', at.toFixed(2));
      const level = flood ? (wide - 40) * flood : deep * (1 - fill);
      g.viewport(0, 0, el.width, el.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      for (const x of [dust, metal]) { g.useProgram(x.program); g.uniform2f(x.at('size'), W, H); g.uniform2f(x.at('mouse'), mx, my); g.uniform1f(x.at('t'), t); g.uniform1f(x.at('force'), force); g.uniform1f(x.at('reach'), Math.max(130, W * 0.13)); }
      if (fill < 1) {
        g.useProgram(dust.program); g.uniform1f(dust.at('d'), d); g.uniform1f(dust.at('gather'), gather); g.uniform1f(dust.at('fill'), fill);
        g.bindBuffer(g.ARRAY_BUFFER, grains); g.enableVertexAttribArray(home); g.vertexAttribPointer(home, 3, g.FLOAT, false, 0, 0); g.drawArrays(g.POINTS, 0, n);
      }
      if (fill > 0) {
        g.useProgram(metal.program); g.uniform1i(metal.at('edge'), 0); g.uniform1i(metal.at('text'), 1); g.uniform1f(metal.at('level'), level); g.uniform1f(metal.at('cool'), cool);
        g.bindBuffer(g.ARRAY_BUFFER, sheet); g.enableVertexAttribArray(p); g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0); g.drawArrays(g.TRIANGLES, 0, 3);
      }
    };
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(), x = e.clientX - r.x, y = e.clientY - r.y; force = Math.min(1, force + Math.hypot(x - mx, y - my) / 500); mx = x; my = y; };
    const lost = (e: Event) => { e.preventDefault(); setOk(false); };
    let gone = false;
    document.fonts.ready.then(() => { if (!gone) { measure(); ro.observe(el); } });
    const ro = new ResizeObserver(measure);
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { last = performance.now(); at = -1; raf = requestAnimationFrame(tick); } });
    io.observe(host);
    host.addEventListener('pointermove', move, { passive: true }); el.addEventListener('webglcontextlost', lost);
    return () => { gone = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', move); el.removeEventListener('webglcontextlost', lost); host.style.removeProperty('--at'); };
  }, [live, ok]);

  return (
    <section ref={root} className="gild" aria-label={words.join(' ')} data-gold={live && ok ? 'on' : undefined}>
      <div>
        <p>{words.map((w, i) => [i > 0 && ' ', <span key={w}>{w}</span>])}</p>
        {live && ok && <canvas ref={canvas} aria-hidden="true" />}
      </div>
    </section>
  );
}
