'use client';
import { useEffect, useRef, useState } from 'react';
import { calm } from './calm';
import { build, card, later } from './gl';
import { useLayers } from './Layers';

const VERTEX = `#version 300 es
in vec2 p; out vec2 at; void main() { at = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const FOG = `#version 300 es
precision highp float; in vec2 at; out vec4 o; uniform vec3 to; uniform float t, up, wide;
float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main() {
  vec3 q = vec3(at.x * wide * 1.7, at.y * 1.5 - t * .07, t * .11);
  float n = noise(q) * .6 + noise(q * 2.1 + 7.) * .28 + noise(q * 4.3 + 3.) * .12;
  float a = 1. - smoothstep(max(up * .12, up - .5), up, at.y + (n - .5) * .8 * smoothstep(0., .25, at.y) * min(1., up * 2.)); // always solid at the bottom
  a = clamp(a + (hash(vec3(gl_FragCoord.xy, t)) - .5) / 90., 0., 1.); // or eight bits would show as rings
  a *= smoothstep(1., .82, at.y);
  o = vec4(to * a, a);
}`;

/** Haze that rises out of the next section and swallows the end of this one, so two colours meet without an edge.
    `to` is the colour the next section starts with. Without a graphics card the edge stays as it was. */
export function Haze({ to }: { to: string }) {
  const { css, js } = useLayers();
  const live = css && js;
  const [ok, setOk] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!live || !ok || calm()) return;
    return later(() => {
    const el = canvas.current!, g = card(el, { alpha: true, antialias: false }), fog = g && build(g, VERTEX, FOG);
    if (!g || !fog) return setOk(false);
    g.useProgram(fog.program);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const p = g.getAttribLocation(fog.program, 'p'); g.enableVertexAttribArray(p); g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0);
    g.uniform3fv(fog.at('to'), [1, 3, 5].map((i) => parseInt(to.slice(i, i + 2), 16) / 255));
    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const r = el.getBoundingClientRect(), up = 0.13 + 1.3 * Math.min(1, Math.max(0, (innerHeight * 0.74 - r.bottom) / (innerHeight * 0.6))); // it stays low at first, so the last lines above can be read
      el.style.setProperty('--up', up.toFixed(2));
      g.uniform1f(fog.at('t'), now / 1000); g.uniform1f(fog.at('up'), up); g.uniform1f(fog.at('wide'), r.width / r.height);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    // Haze has no detail, so a sixth of the size is enough.
    const ro = new ResizeObserver(() => { el.width = Math.ceil(el.clientWidth / 6); el.height = Math.ceil(el.clientHeight / 6); g.viewport(0, 0, el.width, el.height); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(tick); });
    io.observe(el);
    const lost = (e: Event) => { e.preventDefault(); setOk(false); };
    el.addEventListener('webglcontextlost', lost);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); el.removeEventListener('webglcontextlost', lost); };
    });
  }, [live, ok, to]);

  return live && ok ? <div className="haze" aria-hidden="true"><canvas ref={canvas} /></div> : null;
}
