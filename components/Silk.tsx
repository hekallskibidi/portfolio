'use client';
import { useEffect, useRef, type RefObject } from 'react';
import { LETTERS } from './ascii';
import { calm } from './calm';
import { build, card } from './gl';
import type { Box } from './Name';

const QUAD = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// The cloth remembers where it was touched: x is how high it is, y how fast it moves, z how much of its code shows. Waves run out from the pointer.
const WAVE = `#version 300 es
precision highp float;
uniform sampler2D last; uniform vec2 size; uniform vec4 stroke; uniform float force, reach;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), end = ivec2(size) - 1;
  vec3 c = texelFetch(last, p, 0).xyz;
  float around = texelFetch(last, clamp(p + ivec2(1, 0), ivec2(0), end), 0).x + texelFetch(last, clamp(p - ivec2(1, 0), ivec2(0), end), 0).x
    + texelFetch(last, clamp(p + ivec2(0, 1), ivec2(0), end), 0).x + texelFetch(last, clamp(p - ivec2(0, 1), ivec2(0), end), 0).x;
  vec2 a = gl_FragCoord.xy - stroke.xy, b = stroke.zw - stroke.xy;
  float d = length(a - b * clamp(dot(a, b) / max(dot(b, b), 1e-4), 0., 1.)) / reach;
  float v = (c.y + (around - 4. * c.x) * .22) * .972 - force * exp(-d * d);
  float code = max(smoothstep(0., .02, force) * exp(-d * d / 12.), smoothstep(.03, .12, abs(c.x)));
  o = vec4((c.x + v) * .994, v, max(c.z * .982, code), 1.);
}`;

const CLOTH = `#version 300 es
precision highp float;
uniform vec2 px, page, size; uniform vec4 eye; uniform float t, z, unit; uniform sampler2D wave;
uniform sampler2D letters; uniform ivec2 cell;
out vec4 o;

// Folds hang down the page. Each wave is bent by the ones before it, so no two folds look alike.
float along(vec2 q) { return q.x + .2 * sin(q.y * 1.7 + q.x * 1.4 + t * .16) + .09 * sin(q.y * 3.9 - q.x * 2.3 - t * .12) + q.y * .22; }
float fold(vec2 q) {
  float u = along(q), v = q.y + .14 * sin(q.x * 2.7 - t * .1);
  float a = .5 + .5 * sin(u * 8.5 + 1.1 * sin(v * 1.6 + t * .11)), loose = .6 + .4 * sin(v * 1.8 - u * 1.3 + t * .08);
  return (a * sqrt(a) * .6 + .17 * sin(u * 19. + v * 2.6 - t * .19)) * loose + .035 * sin(u * 41. - v * 5. + t * .14);
}
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 at = vec2(gl_FragCoord.x, px.y - gl_FragCoord.y) * page / px, uv = gl_FragCoord.xy / px, w = 1. / size;

  // The cloth is woven from code. A touch turns it back into characters for a moment.
  ivec2 dot_ = ivec2(gl_FragCoord.x, px.y - gl_FragCoord.y), box = dot_ / cell;
  vec2 mid = (vec2(box) + .5) * vec2(cell), there = vec2(mid.x, px.y - mid.y) / px;
  float code = texture(wave, there).z * (1. - z);
  bool written = code + (noise(vec2(box)) - .5) * .5 > .5;
  if (written) uv = there;
  vec2 q = (written ? mid * page / px : at) / unit;
  float e = .003, h = fold(q);
  vec2 slope = vec2(fold(q + vec2(e, 0.)) - h, fold(q + vec2(0., e)) - h) / e;
  slope += vec2(texture(wave, uv + vec2(w.x, 0.)).x - texture(wave, uv - vec2(w.x, 0.)).x, texture(wave, uv - vec2(0., w.y)).x - texture(wave, uv + vec2(0., w.y)).x) * 9.;
  vec3 n = normalize(vec3(-slope * .3, 1.));

  // One soft lamp at the top left, and the long narrow shine that satin has.
  vec3 lamp = normalize(vec3(-.62, -.5, .6)), half_ = normalize(lamp + vec3(0., 0., 1.));
  float light = max(dot(n, lamp), 0.), shine = pow(max(dot(n, half_), 0.), 26.), deep = smoothstep(-.1, .75, h), rim = pow(1. - n.z, 2.);

  vec3 green = mix(vec3(.0, .045, .004), vec3(.004, .15, .022), light * (.35 + .65 * deep)) + vec3(.09, .24, .1) * shine * .55 + vec3(.0, .07, .02) * rim;
  vec3 wine = mix(mix(vec3(.3, .012, .085), vec3(.15, .0, .04), z), vec3(.54, .035, .165), light * (.4 + .6 * deep)) + vec3(.62, .26, .3) * shine * .6 + vec3(.2, .0, .05) * rim;
  wine *= mix(1.12, .8, z);

  // The letter I is a window onto the same cloth, dyed.
  float edge = page.x / px.x;
  vec2 in_ = smoothstep(vec2(-edge), vec2(edge), at - eye.xy) * smoothstep(vec2(-edge), vec2(edge), eye.xy + eye.zw - at);
  vec3 c = mix(green, wine, in_.x * in_.y);
  if (written) {
    float bright = clamp(dot(c, vec3(.9, 2.1, .9)) + shine * .25, 0., .999);
    float ink = texelFetch(letters, dot_ % cell + ivec2(int(bright * float(textureSize(letters, 0).x / cell.x)) * cell.x, 0), 0).a;
    c = c * .22 + ink * (c * 2.1 + vec3(.93, .9, .86) * shine * .45);
  }
  o = vec4(c + (noise(gl_FragCoord.xy) - .5) / 160., 1.); // the grain hides colour steps in the dark parts
}`;

/** Satin across the whole hero, lit and moved by the graphics card. `eye` is the letter I, `zoom` how far it has opened.
    Calls `onFail` when there is no real graphics card to run it on. */
export function Silk({ eye, zoom, onFail }: { eye: RefObject<Box>; zoom: RefObject<number>; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const fail = useRef(onFail);
  fail.current = onFail;

  useEffect(() => {
    const el = canvas.current!, host = el.closest('section')!, still = calm();
    const gl = card(el, { alpha: false, antialias: false, depth: false });
    const cloth = gl && build(gl, QUAD, CLOTH), wave = gl && build(gl, QUAD, WAVE);
    if (!gl || !cloth || !wave) return fail.current();
    gl.bindVertexArray(gl.createVertexArray());

    // Two small float pictures take turns: read the last wave from one, write the next into the other.
    const ripples = !still && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    let pair = [0, 1].map(() => ({ tex: gl.createTexture()!, fbo: gl.createFramebuffer()! })), sw = 1, sh = 1;
    const resizeWave = (w: number, h: number) => {
      sw = ripples ? w : 1; sh = ripples ? h : 1;
      for (const { tex, fbo } of pair) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, sw, sh, 0, gl.RGBA, gl.HALF_FLOAT, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      }
    };

    // The characters, drawn once at the exact size they get on the screen, so they stay sharp.
    const letters = gl.createTexture(), cell = [1, 1];
    const write = (d: number) => {
      const c = document.createElement('canvas'), [w, h] = [Math.max(5, Math.round(9 * d)), Math.max(8, Math.round(15 * d))];
      c.width = w * LETTERS.length; c.height = h; cell[0] = w; cell[1] = h;
      const pen = c.getContext('2d')!;
      pen.font = `600 ${h * 0.86}px ui-monospace, Consolas, monospace`; pen.textAlign = 'center'; pen.textBaseline = 'middle';
      [...LETTERS].forEach((x, i) => pen.fillText(x, (i + 0.5) * w, h * 0.52, w));
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, letters);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.activeTexture(gl.TEXTURE0);
    };

    let raf = 0, last = 0, seen = false, t = 12, W = 0, H = 0, sharp = Math.min(1.5, devicePixelRatio), key = '';
    let slow = 0, frames = 0, owed = 0, push = 0, from: [number, number] | null = null, to: [number, number] = [0, 0];
    const resize = () => {
      W = el.clientWidth; H = el.clientHeight;
      if (!W || !H) return;
      const d = Math.min(sharp, Math.sqrt(2.2e6 / (W * H)));
      el.width = Math.round(W * d); el.height = Math.round(H * d); key = ''; write(d);
    };
    const step = () => {
      const [a, b] = pair, f = from ?? to;
      gl.useProgram(wave.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo); gl.viewport(0, 0, sw, sh); gl.bindTexture(gl.TEXTURE_2D, a.tex);
      gl.uniform2f(wave.at('size'), sw, sh);
      gl.uniform4f(wave.at('stroke'), (f[0] / W) * sw, (1 - f[1] / H) * sh, (to[0] / W) * sw, (1 - to[1] / H) * sh);
      gl.uniform1f(wave.at('force'), push); gl.uniform1f(wave.at('reach'), 3.4);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      pair = [b, a]; push = 0; from = to;
    };
    const draw = (now: number) => {
      raf = seen ? requestAnimationFrame(draw) : 0;
      if (!W || !H) return;
      const ms = Math.min(50, now - last), e = eye.current, z = zoom.current;
      last = now;
      const next = [e.x, e.y, e.w, e.h, z].join();
      if (still && next === key) return;
      key = next;
      if (!still) {
        t += ms / 1000;
        if (ripples) for (owed = Math.min(2, owed + ms / 16.67); owed >= 1; owed--) step();
        // A weaker graphics card gets fewer pixels instead of fewer frames.
        slow += ms;
        if (++frames === 60) { if (slow > 60 * 21 && sharp > 0.5) { sharp *= 0.75; resize(); } slow = frames = 0; }
      }
      gl.useProgram(cloth.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, el.width, el.height); gl.bindTexture(gl.TEXTURE_2D, pair[0].tex);
      gl.uniform2f(cloth.at('px'), el.width, el.height); gl.uniform2f(cloth.at('page'), W, H); gl.uniform2f(cloth.at('size'), sw, sh);
      gl.uniform4f(cloth.at('eye'), e.x, e.y, e.w, e.h);
      gl.uniform1f(cloth.at('t'), t); gl.uniform1f(cloth.at('z'), z);
      gl.uniform1i(cloth.at('letters'), 1); gl.uniform2i(cloth.at('cell'), cell[0], cell[1]);
      gl.uniform1f(cloth.at('unit'), Math.min(900, Math.max(430, W * 0.6)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const ro = new ResizeObserver(() => { resize(); if (W && H) { const k = 220 / Math.max(W, H); resizeWave(Math.round(W * k), Math.round(H * k)); } });
    ro.observe(el);
    const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen && !raf) { last = performance.now(); slow = frames = 0; raf = requestAnimationFrame(draw); } });
    io.observe(el);
    const place = (e: PointerEvent): [number, number] => { const r = el.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
    const move = (e: PointerEvent) => {
      const p = place(e);
      if (from) push = Math.min(0.05, push + Math.hypot(p[0] - to[0], p[1] - to[1]) * 0.0011); else from = p;
      to = p;
    };
    const press = (e: PointerEvent) => { from = to = place(e); push = 0.28; };
    const leave = () => { from = null; };
    const lost = (e: Event) => { e.preventDefault(); fail.current(); };
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerdown', press, { passive: true });
    host.addEventListener('pointerleave', leave);
    el.addEventListener('webglcontextlost', lost);
    return () => {
      seen = false; ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf);
      host.removeEventListener('pointermove', move); host.removeEventListener('pointerdown', press); host.removeEventListener('pointerleave', leave);
      el.removeEventListener('webglcontextlost', lost);
    };
  }, [eye, zoom]);

  return <canvas ref={canvas} className="satin" aria-hidden="true" />;
}
