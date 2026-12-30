'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { abroad, pins } from '@/content/life';
import { calm } from './calm';
import { build, card, later } from './gl';
import { land } from './land';
import { useLayers } from './Layers';

const GRID = 90000, GAP = Math.sqrt((4 * Math.PI) / GRID); // this many points on the whole ball, and the step between them
const RAD = Math.PI / 180;
const ball = (lat: number, lon: number) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];

const DOT = `#version 300 es
in vec4 dot; uniform vec4 turn; uniform vec2 size; uniform float r, d, t, gap; out vec4 col;
void main() {
  vec3 q = vec3(dot.x * turn.y - dot.z * turn.x, dot.y, dot.x * turn.x + dot.z * turn.y);
  q = vec3(q.x, q.y * turn.w - q.z * turn.z, q.y * turn.z + q.z * turn.w);
  float route = step(0., dot.w), front = smoothstep(-.02, .25, q.z), pulse = pow(1. - fract(t * .28 - dot.w), 7.);
  float a = mix(.1 + .75 * front, (.4 + .6 * pulse) * step(0., q.z), route);
  col = vec4(mix(vec3(.93, .9, .86), vec3(.89, .7, .33) + pulse * .3, route) * a, a);
  gl_PointSize = d * mix(max(1.3, gap * .6 * (.45 + .55 * max(0., q.z))), 2.4 + 3.4 * pulse, route) + 1.;
  gl_Position = vec4(q.xy * r / size * 2., 0., 1.);
}`;
const ROUND = `#version 300 es
precision mediump float; in vec4 col; out vec4 o; void main() { o = col * smoothstep(.5, .36, length(gl_PointCoord - .5)); }`;

/** Land as dots on a ball, then the routes from home. The fourth number is -1 for land, or how far along its route a dot is. */
function world() {
  const all: number[] = [];
  for (let i = 0; i < GRID; i++) {
    const y = 1 - (2 * i + 1) / GRID, lon = ((i * 137.50776405) % 360) - 180;
    if (land(Math.asin(y) / RAD, lon)) all.push(...ball(Math.asin(y) / RAD, lon), -1);
  }
  const a = ball(pins[0].lat, pins[0].lon);
  for (const to of pins.slice(1)) {
    const b = ball(to.lat, to.lon);
    for (let i = 0; i <= 60; i++) { const k = i / 60, p = a.map((v, j) => v + (b[j] - v) * k), up = (1 + Math.sin(k * Math.PI) * 0.018) / Math.hypot(...p); all.push(...p.map((v) => v * up), k); }
  }
  return new Float32Array(all);
}

/** The programmes abroad, on a globe that flies to the place you pick. It can be turned by hand.
    Without a graphics card, or with less motion, it is a still map of the region. */
export function Globe() {
  const { css, js } = useLayers();
  const live = css && js;
  const [gl, setGl] = useState(true), [on, setOn] = useState(-1);
  const canvas = useRef<HTMLCanvasElement>(null), names = useRef<HTMLDivElement>(null);
  const chosen = useRef(on), go = useRef((_n: number) => {}), drag = useRef((_x: number, _y: number) => {}), grip = useRef<[number, number] | null>(null);

  useEffect(() => {
    if (!live) return;
    return later(() => {
    const el = canvas.current!, g = gl ? card(el, { alpha: true, antialias: false }) : null, dots = g && build(g, DOT, ROUND);
    if (gl && !dots) return setGl(false);
    const c = gl ? null : el.getContext('2d')!, still = !g || calm();
    let all: Float32Array | null = null, W = 0, H = 0, d = 1, raf = 0, last = 0, t = 0, held = -1;
    const region = (n: number) => {
      const list = n < 0 ? pins : pins.filter((p) => abroad[n].at.includes(p.name)), mean = (k: 'lat' | 'lon') => list.reduce((s, p) => s + p[k], 0) / list.length;
      if (n < 0) return { lat: mean('lat'), lon: mean('lon'), zoom: 3.4 };
      return { lat: mean('lat') * 0.65 + pins[0].lat * 0.35, lon: mean('lon') * 0.65 + pins[0].lon * 0.35, zoom: 4.5 }; // home stays in the picture
    };
    let to = region(-1), now = still ? { ...to } : { lat: 12, lon: -40, zoom: 1 };

    const frame = () => {
      if (!all || !W) return;
      const r = Math.min(W, H) * 0.44 * now.zoom, [s0, c0, s1, c1] = [Math.sin(now.lon * RAD), Math.cos(now.lon * RAD), Math.sin(now.lat * RAD), Math.cos(now.lat * RAD)];
      const see = (x: number, y: number, z: number) => { const a = x * s0 + z * c0; return [W / 2 + (x * c0 - z * s0) * r, H / 2 - (y * c1 - a * s1) * r, y * s1 + a * c1]; };
      if (g && dots) {
        g.viewport(0, 0, el.width, el.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        g.useProgram(dots.program); g.uniform4f(dots.at('turn'), s0, c0, s1, c1); g.uniform2f(dots.at('size'), W, H);
        for (const [name, v] of [['r', r], ['d', d], ['t', t], ['gap', r * GAP]] as const) g.uniform1f(dots.at(name), v);
        g.drawArrays(g.POINTS, 0, all.length / 4);
      } else if (c) {
        c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
        for (let i = 0; i < all.length; i += 4) {
          const [x, y, z] = see(all[i], all[i + 1], all[i + 2]), size = all[i + 3] < 0 ? Math.max(1, r * GAP * 0.55) : 3;
          if (z < 0 || x < -9 || y < -9 || x > W + 9 || y > H + 9) continue;
          c.fillStyle = all[i + 3] < 0 ? '#ece7dcc0' : '#e2b254'; c.beginPath(); c.arc(x, y, size / 2, 0, 7); c.fill();
        }
      }
      [...names.current!.children].forEach((e, i) => { const [x, y, z] = see(...(ball(pins[i].lat, pins[i].lon) as [number, number, number])), s = (e as HTMLElement).style; s.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; s.opacity = z > 0.2 && now.zoom > 2.2 ? '1' : '0'; });
    };
    const measure = () => {
      W = el.clientWidth; H = el.clientHeight; d = Math.min(2, devicePixelRatio); el.width = Math.round(W * d); el.height = Math.round(H * d);
      if (still) frame();
    };
    const tick = (ms: number) => {
      raf = requestAnimationFrame(tick);
      const s = Math.min(0.05, (ms - last) / 1000), k = 1 - Math.exp(-s * 2.6); last = ms; t += s;
      if (t > 0.9 && held < 0) { now.lat += (to.lat - now.lat) * k; now.lon += (to.lon - now.lon) * k; now.zoom *= (to.zoom / now.zoom) ** (k * 0.8); } else if (held < 0) now.lon += s * 14;
      frame();
    };
    go.current = (n) => { held = -1; to = region(n); if (still) { now = { ...to }; frame(); } };
    drag.current = (x, y) => { const f = 1 / (Math.min(W, H) * 0.44 * now.zoom * RAD); held = 1; now.lon -= x * f; now.lat = Math.max(-85, Math.min(85, now.lat + y * f)); if (still) frame(); };

    const ro = new ResizeObserver(measure);
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (!e.isIntersecting) return;
      if (!all) {
        all = world();
        if (g && dots) { const at = g.getAttribLocation(dots.program, 'dot'); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, all, g.STATIC_DRAW); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 4, g.FLOAT, false, 0, 0); }
        ro.observe(el);
      }
      // The flight starts once a good part of the globe can be seen.
      if (!still && (t > 0 || e.intersectionRatio > 0.3)) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }, { threshold: [0, 0.35] });
    io.observe(el);
    const lost = (e: Event) => { e.preventDefault(); setGl(false); };
    el.addEventListener('webglcontextlost', lost);
    go.current(chosen.current);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); el.removeEventListener('webglcontextlost', lost); go.current = drag.current = () => {}; };
    });
  }, [live, gl]);

  useEffect(() => { chosen.current = on; go.current(on); }, [on]);

  const move = (e: PointerEvent) => { const g = grip.current; if (g) { drag.current(e.clientX - g[0], e.clientY - g[1]); grip.current = [e.clientX, e.clientY]; } };
  const pick = (n: number) => { if (n === on) go.current(n); else setOn(n); };
  return (
    <section className="abroad" aria-labelledby="abroad-title">
      <div>
        <h2 id="abroad-title">Abroad</h2>
        <ul>
          {abroad.map((a, i) => (
            <li key={a.place} data-on={live && i === on}>
              <h3>{live ? <button type="button" aria-pressed={i === on} onClick={() => pick(i)}>{a.place}</button> : a.place}</h3>
              <p>{a.text}{a.year && `, ${a.year}`}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="globe" aria-hidden="true" onPointerDown={(e) => { grip.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={move} onPointerUp={() => { grip.current = null; }} onPointerCancel={() => { grip.current = null; }}>
        {live && <canvas key={String(gl)} ref={canvas} />}
        {live && <div ref={names}>{pins.map((p) => <span key={p.name} data-on={on >= 0 && abroad[on].at.includes(p.name)}><b>{p.name}</b></span>)}</div>}
      </div>
    </section>
  );
}
