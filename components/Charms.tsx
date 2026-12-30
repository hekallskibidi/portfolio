'use client';
import { useEffect, useRef, useState } from 'react';
import { projects } from '@/content/projects';
import { base } from '@/content/site';
import { calm } from './calm';
import { build, card, later } from './gl';
import { useLayers } from './Layers';
import { METAL, rx, ry, rz, SOLID, times, upload, type M } from './metal';
import { charms, link } from './shapes';

type Knot = { x: number; y: number; px: number; py: number; free: number };
const knot = (x: number, y: number, free = 1): Knot => ({ x, y, px: x, py: y, free });

/** A chain across the page with one charm per project. The mouse and the scroll swing it, and a charm opens its project.
    Only for the pointer: the project cards right below are the same links for the keyboard and for screen readers. */
export function Charms() {
  const { css, js } = useLayers();
  const live = css && js;
  const [gl, setGl] = useState(true);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!live || !gl) return;
    return later(() => {
    const box = host.current!, el = box.querySelector('canvas')!, links = [...box.querySelectorAll('a')], still = calm();
    const g = card(el, { antialias: true }), metal = g && build(g, SOLID, METAL);
    if (!g || !metal) return setGl(false);

    const HALF = 0.3, ROUND = 0.26, WIRE = 0.082, PITCH = 2 * (HALF + ROUND - WIRE); // so that the wire of one link rests on the next
    const ring = upload(g, metal.program, link(HALF, ROUND, WIRE)), solids = projects.map((p) => upload(g, metal.program, charms[p.slug]()));

    let W = 0, H = 0, L = 0, S = 0, chain: Knot[] = [], raf = 0, last = 0, seen = false, owed = 0, t = 0, top = 0, over = -1;
    let mx = 0, my = 0, vx = 0, vy = 0;
    // One hanging weight per project: where it is tied, how it hangs, how it is turned.
    const hang = projects.map((_, i) => ({ tie: 0, w: knot(0, 0, 0.35), yaw: [-0.45, 0.35, -0.5, 0.5][i], goal: 0, spin: 0, drop: 0 }));
    const rest = hang.map((h) => h.yaw);

    const lay = () => {
      W = box.clientWidth; H = box.clientHeight;
      if (!W) return;
      const d = Math.min(2, devicePixelRatio); el.width = Math.round(W * d); el.height = Math.round(H * d);
      const phone = W < 810, slack = 1.045;
      L = phone ? 36 : Math.min(84, Math.max(62, W * 0.055)); S = phone ? Math.min(150, W * 0.33) : Math.min(290, innerHeight * 0.37, W * 0.19);
      const step = L * PITCH, count = Math.ceil((W * slack) / step) + 3, wide = (count * step) / slack, x0 = (W - wide) / 2;
      chain = Array.from({ length: count + 1 }, (_, i) => { const u = i / count; return knot(x0 + u * wide, 20 + Math.sin(u * Math.PI) * wide * 0.12, i && i < count ? 1 : 0); });
      hang.forEach((h, i) => {
        h.tie = Math.round(((W * (phone ? [0.18, 0.4, 0.6, 0.79] : [0.17, 0.39, 0.62, 0.84])[i] - x0) / wide) * count);
        h.drop = L * PITCH * (phone ? [1.6, 3, 3, 1.6] : [1.5, 2.1, 1.5, 2.1])[i] * 0.55 + S * 0.5;
        Object.assign(h.w, knot(chain[h.tie].x, chain[h.tie].y + h.drop, 0.35));
      });
      for (let i = 0; i < 500; i++) step1(0.94);
      if (still) draw();
    };
    const pull = (a: Knot, b: Knot, far: number) => {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (d - far) / d / (a.free + b.free || 1);
      a.x += dx * k * a.free; a.y += dy * k * a.free; b.x -= dx * k * b.free; b.y -= dy * k * b.free;
    };
    const step1 = (keep = 0.988) => {
      const held = hang[over]?.w; // it calms down under the pointer, so you can read and click it
      for (const k of [...chain, ...hang.map((h) => h.w)]) {
        if (!k.free) continue;
        const slow = k === held ? 0.93 : keep, sx = (k.x - k.px) * slow, sy = (k.y - k.py) * slow;
        k.px = k.x; k.py = k.y; k.x += sx; k.y += sy + 0.55;
        const d = Math.hypot(k.x - mx, k.y - my) / (k.free === 1 ? 70 : S * 0.5);
        if (d < 1 && (vx || vy)) { const push = k.free === 1 ? 0.09 : 0.045; k.x += vx * push * (1 - d); k.y += vy * push * 0.6 * (1 - d); }
      }
      for (let n = 0; n < 30; n++) {
        for (let i = 1; i < chain.length; i++) pull(chain[i - 1], chain[i], L * PITCH);
        for (const h of hang) pull(chain[h.tie], h.w, h.drop);
      }
      vx *= 0.7; vy *= 0.7;
      hang.forEach((h, i) => {
        const aim = rest[i] + h.goal + (over === i ? Math.max(-0.5, Math.min(0.5, (mx - h.w.x) / S)) : 0.12 * Math.sin(t * 0.8 + i * 1.7));
        h.spin = (h.spin + (aim - h.yaw) * 0.012) * 0.93; h.yaw += h.spin;
      });
    };
    const put = (what: { vao: WebGLVertexArrayObject | null; n: number }, turn: M, size: number, x: number, y: number, z = 0) => {
      g.bindVertexArray(what.vao);
      g.uniformMatrix3fv(metal.at('turn'), false, turn.map((v) => v * size)); g.uniform3f(metal.at('move'), x, y, z);
      g.drawArrays(g.TRIANGLES, 0, what.n);
    };
    const draw = () => {
      g.viewport(0, 0, el.width, el.height); g.enable(g.DEPTH_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.useProgram(metal.program); g.uniform2f(metal.at('page'), W, H);
      for (let i = 1; i < chain.length; i++) {
        const a = chain[i - 1], b = chain[i];
        put(ring, times(rz(Math.atan2(b.y - a.y, b.x - a.x)), rx(i % 2 ? 0.35 : 1.75)), L, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
      hang.forEach((h, i) => {
        const a = chain[h.tie], lean = Math.atan2(a.x - h.w.x, h.w.y - a.y), ux = -Math.sin(lean), uy = Math.cos(lean), reach = h.drop - S * 0.5, small = L * 0.55, n = Math.max(1, Math.round(reach / (small * PITCH)));
        for (let q = 0; q < n; q++) { const at = ((q + 0.5) / n) * reach; put(ring, times(rz(lean + Math.PI / 2), rx((q % 2 ? 1.5 : 0) + h.yaw * 0.5)), small, a.x + ux * at, a.y + uy * at); }
        put(solids[i], times(rz(lean), times(ry(h.yaw), rx(0.08))), S, a.x + ux * reach, a.y + uy * reach);
        links[i].style.transform = `translate(${(h.w.x + ux * S * 0.04).toFixed(1)}px, ${(h.w.y - S * 0.5).toFixed(1)}px) translateX(-50%)`;
        links[i].style.setProperty('--tall', `${(S * 1.06).toFixed(0)}px`);
      });
    };
    const tick = (now: number) => {
      raf = seen ? requestAnimationFrame(tick) : 0;
      if (!W) return;
      const ms = Math.min(50, now - last), y = box.getBoundingClientRect().top, moved = Math.max(-40, Math.min(40, y - top));
      last = now; top = y; t += ms / 1000;
      // Scrolling moves the hooks first; the chain follows late.
      if (moved) for (const k of [...chain, ...hang.map((h) => h.w)]) if (k.free) k.py += moved * 0.07;
      for (owed = Math.min(3, owed + ms / 16.67); owed >= 1; owed--) step1();
      draw();
    };

    const ro = new ResizeObserver(lay); ro.observe(box);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !still && !raf) { last = performance.now(); top = box.getBoundingClientRect().top; raf = requestAnimationFrame(tick); } });
    io.observe(box);
    const move = (e: PointerEvent) => {
      const r = box.getBoundingClientRect(), x = e.clientX - r.x, y = e.clientY - r.y;
      if (mx || my) { vx = Math.max(-40, Math.min(40, x - mx)); vy = Math.max(-40, Math.min(40, y - my)); }
      mx = x; my = y;
    };
    const leave = () => { mx = my = 0; };
    // It turns once when you reach it, so you see that it is solid.
    const enters = links.map((_, i) => () => { over = i; hang[i].goal += Math.PI * 2 * (vx < 0 ? -1 : 1); }), out = () => { over = -1; };
    links.forEach((a, i) => { a.addEventListener('pointerenter', enters[i]); a.addEventListener('pointerleave', out); });
    const lost = (e: Event) => { e.preventDefault(); setGl(false); };
    el.addEventListener('webglcontextlost', lost);
    box.addEventListener('pointermove', move, { passive: true }); box.addEventListener('pointerleave', leave);
    return () => {
      seen = false; ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf);
      links.forEach((a, i) => { a.removeEventListener('pointerenter', enters[i]); a.removeEventListener('pointerleave', out); });
      el.removeEventListener('webglcontextlost', lost); box.removeEventListener('pointermove', move); box.removeEventListener('pointerleave', leave);
    };
    });
  }, [live, gl]);

  if (!live || !gl) return null;
  return (
    <div ref={host} className="charms" aria-hidden="true">
      <canvas />
      {projects.map((p) => <a key={p.slug} href={`${base}/work/${p.slug}`} tabIndex={-1} draggable={false}><b>{p.name}</b><i>Open the project</i></a>)}
    </div>
  );
}
