'use client';
import { useEffect, useRef, useState } from 'react';
import { base } from '@/content/site';
import { tones } from './ascii';
import { calm } from './calm';
import { build, card, later } from './gl';
import { useLayers } from './Layers';

const OUT = 0.12; // the canvas is this much larger than the photo on every side, see .portrait canvas
const STOPS = [[18, 74, 32], [62, 118, 62], [140, 158, 112], [212, 206, 176], [250, 246, 234]];
const shade = (k: number) => { const p = k * (STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(p)); return STOPS[i].map((v, j) => v + (STOPS[i + 1][j] - v) * (p - i)); };
const page = (w: number, h: number) => {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const c = el.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high';
  return c;
};

const DOT = `#version 300 es
in vec3 place, paint; uniform vec2 size; uniform float d; out vec3 col; out float px;
void main() {
  col = paint; px = place.z > 0. ? place.z * 2. * d + 1.5 : 0.; gl_PointSize = px;
  vec2 s = place.xy / size * 2. - 1.; gl_Position = vec4(s.x, -s.y, 0., 1.);
}`;
const ROUND = `#version 300 es
precision mediump float; in vec3 col; in float px; out vec4 o;
void main() { float a = clamp(px * .5 - .25 - length(gl_PointCoord - .5) * px, 0., 1.); if (a <= 0.) discard; o = vec4(col * a, a); }`;

/** His photo as a halftone. Bright dots are large and stand in front, so the face has depth: it turns a little towards the pointer.
    The dots scatter under the pointer and find their way back, and a click sends a ring through them. `photo` shows the photo itself.
    Without a graphics card, or with less motion, it is one still picture. */
export function Portrait({ photo }: { photo: boolean }) {
  const { css, js } = useLayers();
  const live = css && js;
  const [gl, setGl] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const chosen = useRef(photo), flip = useRef((_on: boolean) => {});

  useEffect(() => {
    if (!live) return;
    return later(() => {
    const el = canvas.current!, pic = img.current!, host = el.parentElement!;
    const g = gl ? card(el, { alpha: true, antialias: false }) : null, dots = g && build(g, DOT, ROUND);
    if (gl && !dots) return setGl(false); // starts again on a new canvas, a used one cannot change its kind
    const c = gl ? null : el.getContext('2d')!, still = !g || calm();
    let W = 0, H = 0, d = 1, n = 0, home = new Float32Array(), off = home, vel = home, out = home, paint = home;
    let raf = 0, last = 0, seen = false, t = still ? 9 : 0, on = false, wave = 1e5;
    let cx = -1e4, cy = -1e4, moved = 0, over = false, force = 0, yaw = 0, pitch = 0;
    const rings: { x: number; y: number; age: number }[] = [];
    const buffers = g && [g.createBuffer(), g.createBuffer()];

    const measure = () => {
      W = host.clientWidth; H = host.clientHeight; n = 0;
      if (!pic.naturalWidth || !W) return;
      d = Math.min(2, devicePixelRatio); el.width = Math.round(W * (1 + 2 * OUT) * d); el.height = Math.round(H * (1 + 2 * OUT) * d);
      const step = Math.max(3.6, W / 127), high = step * 0.866, cols = Math.ceil(W / step), rows = Math.ceil(H / high), w = cols * 2, h = rows * 2;
      const fine = page(w, h); fine.drawImage(pic, 0, 0, w, h);
      const blur = (k: number) => { const s = page(k, Math.round(k * h / w)), b = page(w, h); s.drawImage(fine.canvas, 0, 0, s.canvas.width, s.canvas.height); b.drawImage(s.canvas, 0, 0, w, h); return b.getImageData(0, 0, w, h).data; };
      const all = tones(fine.getImageData(0, 0, w, h).data, blur(14)), form = blur(30), list: number[][] = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * 2 * w + Math.min(w - 1, x * 2 + (y & 1)), v = all[i];
        if (v < 0) continue;
        const s = Math.sin((y * cols + x) * 12.9898 + 4.1) * 43758.5453, luck = s - Math.floor(s), X = (x + (y & 1) / 2 + 0.25) * step, Y = (y + 0.5) * high;
        if (Math.min(X / W, 1 - X / W) / 0.13 < luck) continue; // the shoulders end at the edge of the photo, there the dots thin out
        const bright = (form[i * 4] * 0.3 + form[i * 4 + 1] * 0.59 + form[i * 4 + 2] * 0.11) / 255, head = Math.sqrt(Math.max(0, 1 - ((X / W - 0.5) / 0.34) ** 2 - ((Y / H - 0.4) / 0.42) ** 2));
        list.push([X, Y, step * (0.13 + 0.47 * v ** 0.8), bright * 0.55 + head * 0.75 - 0.3, luck, v]);
      }
      list.sort((a, b) => a[3] - b[3]); n = list.length;
      home = new Float32Array(list.flatMap((p) => p.slice(0, 5))); paint = new Float32Array(list.flatMap((p) => shade(p[5]).map((v) => v / 255)));
      off = new Float32Array(n * 2); vel = new Float32Array(n * 2); out = new Float32Array(n * 3);
      if (g && dots && buffers) for (const [i, name, data] of [[0, 'paint', paint], [1, 'place', out]] as const) {
        const at = g.getAttribLocation(dots.program, name);
        g.bindBuffer(g.ARRAY_BUFFER, buffers[i]); g.bufferData(g.ARRAY_BUFFER, data, i ? g.DYNAMIC_DRAW : g.STATIC_DRAW);
        g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 3, g.FLOAT, false, 0, 0);
      }
      if (still) frame(0);
    };

    const step = (s: number) => {
      const k = Math.min(1, s * 60), reach = W * 0.14, r = host.getBoundingClientRect(), mx = cx - r.x, my = cy - r.y, near = over && mx > 0 && mx < W && my > 0 && my < H;
      t += s; wave += s * 1500; force = Math.min(1.6, (force + (near ? moved / 60 : 0)) * Math.exp(-s * 3.2)); moved = 0;
      const ease = 1 - Math.exp(-s * 4);
      yaw += ((over ? cx / innerWidth * 2 - 1 : Math.sin(t * 0.7) * 0.35) - yaw) * ease; pitch += ((over ? cy / innerHeight * 2 - 1 : Math.cos(t * 0.5) * 0.2) - pitch) * ease;
      for (const w of rings) w.age += s;
      while (rings[0]?.age > 1.6) rings.shift();
      for (let i = 0; i < n; i++) {
        const p = i * 5, q = i * 2, x = home[p], y = home[p + 1], z = home[p + 3], luck = home[p + 4];
        let fx = 0, fy = 0, big = 0;
        if (near) { const dx = x + off[q] - mx, dy = y + off[q + 1] - my, far = Math.hypot(dx, dy); if (far < reach) { const f = (1 - far / reach) ** 1.5 * (0.9 + force * 1.7) * (0.5 + luck) / (far + 1); fx = dx * f; fy = dy * f; } }
        for (const w of rings) {
          const dx = x - w.x, dy = y - w.y, far = Math.hypot(dx, dy), ring = 1 - Math.abs(far - w.age * W * 1.05) / (W * 0.07);
          if (ring > 0) { const f = ring * (1 - w.age / 1.6) * 0.55; fx += dx / (far + 1) * f; fy += dy / (far + 1) * f; big += f * 1.1; }
        }
        vel[q] = (vel[q] + (fx * W / 585 - off[q] * 0.035) * k) * 0.9 ** k; vel[q + 1] = (vel[q + 1] + (fy * W / 585 - off[q + 1] * 0.035) * k) * 0.9 ** k;
        off[q] += vel[q] * k; off[q + 1] += vel[q + 1] * k;
        // It is set from the hair down when you reach it.
        const born = Math.min(1, Math.max(0, t * 1.1 - y / H * 0.8 - luck * 0.35) / 0.45), there = 1 - (1 - born) ** 3, lift = Math.min(1, Math.hypot(off[q], off[q + 1]) / 40);
        const passed = Math.min(1, Math.max(0, (wave - Math.hypot(x - W * 0.5, y - H * 0.38) - luck * 40) / 50)), shown = on ? 1 - passed : passed;
        out[i * 3] = W * OUT + x + off[q] + yaw * z * W * 0.05 + (luck - 0.5) * 60 * (1 - there);
        out[i * 3 + 1] = H * OUT + y + off[q + 1] + pitch * z * W * 0.03 - 70 * (1 - there) * (0.4 + luck);
        out[i * 3 + 2] = home[p + 2] * there * shown * (1 + big + lift * luck * 0.7) * (1 + z * 0.06);
      }
    };
    const frame = (s: number) => {
      if (!n) return;
      step(s);
      host.style.setProperty('--wave', `${Math.min(wave, 5000).toFixed(0)}px`); host.style.setProperty('--in', on ? '#000' : '#0000'); host.style.setProperty('--out-of', on ? '#0000' : '#000');
      if (c) {
        c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, el.width, el.height);
        for (let i = 0; i < n; i++) { c.fillStyle = `rgb(${[0, 1, 2].map((j) => Math.round(paint[i * 3 + j] * 255))})`; c.beginPath(); c.arc(out[i * 3], out[i * 3 + 1], out[i * 3 + 2], 0, 7); c.fill(); }
      } else if (g && dots && buffers) {
        g.viewport(0, 0, el.width, el.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        g.useProgram(dots.program); g.uniform2f(dots.at('size'), W * (1 + 2 * OUT), H * (1 + 2 * OUT)); g.uniform1f(dots.at('d'), d);
        g.bindBuffer(g.ARRAY_BUFFER, buffers[1]); g.bufferSubData(g.ARRAY_BUFFER, 0, out); g.drawArrays(g.POINTS, 0, n);
      }
    };
    const tick = (now: number) => { raf = seen ? requestAnimationFrame(tick) : 0; frame(Math.min(0.05, (now - last) / 1000)); last = now; };

    flip.current = (to) => { if (to === on) return; on = to; wave = still ? 1e5 : 0; if (still) frame(0); };
    const move = (e: PointerEvent) => { if (over) moved += Math.hypot(e.clientX - cx, e.clientY - cy); over = true; cx = e.clientX; cy = e.clientY; };
    const leave = () => { over = false; }, lift = (e: PointerEvent) => { if (e.pointerType !== 'mouse') over = false; };
    const press = (e: MouseEvent) => { const r = host.getBoundingClientRect(); rings.push({ x: e.clientX - r.x, y: e.clientY - r.y, age: 0 }); };
    const lost = (e: Event) => { e.preventDefault(); setGl(false); };

    const ro = new ResizeObserver(measure); ro.observe(host);
    pic.addEventListener('load', measure); el.addEventListener('webglcontextlost', lost);
    // It waits until a good part of it can be seen.
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting && (t > 0 || e.intersectionRatio > 0.25);
      if (seen && !still && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }, { threshold: [0, 0.3] });
    io.observe(host);
    if (!still) { addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', lift); addEventListener('pointercancel', lift); document.addEventListener('pointerleave', leave); host.addEventListener('click', press); }
    flip.current(chosen.current);
    return () => {
      seen = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); flip.current = () => {};
      pic.removeEventListener('load', measure); el.removeEventListener('webglcontextlost', lost); host.removeEventListener('click', press);
      removeEventListener('pointermove', move); removeEventListener('pointerup', lift); removeEventListener('pointercancel', lift); document.removeEventListener('pointerleave', leave);
      for (const name of ['--wave', '--in', '--out-of']) host.style.removeProperty(name); // the photo again
    };
    });
  }, [live, gl]);

  useEffect(() => { chosen.current = photo; flip.current(photo); }, [photo]);

  return (
    <div className="portrait">
      <img ref={img} src={`${base}/haikal-cut.webp`} width={870} height={1050} alt="Haikal in a black suit and tie" style={css ? undefined : { width: 240, height: 'auto' }} />
      {live && <canvas key={String(gl)} ref={canvas} aria-hidden="true" />}
    </div>
  );
}
