'use client';
import { useEffect, useRef } from 'react';
import { calm } from './calm';

/** w, h: size in CSS pixels. t: seconds. x, y: the pointer, and `near` how present it is (0 to 1). */
export type Frame = { w: number; h: number; t: number; x: number; y: number; near: number };
export type Draw = (c: CanvasRenderingContext2D, f: Frame) => void;

/** A canvas that runs `draw` every frame, only while it is on screen. With less motion it draws one still picture. */
export function Drawing({ draw, label, className }: { draw: Draw; label?: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(draw);
  const paint = useRef(() => {});
  latest.current = draw;

  useEffect(() => { if (calm()) paint.current(); }, [draw]);

  useEffect(() => {
    const el = canvas.current!, host = el.parentElement!, c = el.getContext('2d')!, still = calm();
    const f: Frame = { w: 0, h: 0, t: 6, x: 0, y: 0, near: 0 };
    let raf = 0, last = 0, seen = false, over = false, px = 0, py = 0;
    paint.current = () => { if (!f.w) return; c.clearRect(0, 0, f.w, f.h); latest.current(c, f); };
    const tick = (now: number) => {
      f.t += Math.min(0.05, (now - last) / 1000); last = now;
      f.x += (px - f.x) * 0.12; f.y += (py - f.y) * 0.12; f.near += ((over ? 1 : 0) - f.near) * 0.07;
      paint.current();
      raf = seen ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (seen && !still && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const ro = new ResizeObserver(() => {
      const d = Math.min(1.5, devicePixelRatio);
      f.w = el.clientWidth; f.h = el.clientHeight;
      el.width = Math.round(f.w * d); el.height = Math.round(f.h * d);
      c.setTransform(d, 0, 0, d, 0, 0);
      paint.current();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
    io.observe(el);
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = e.clientX - r.x; py = e.clientY - r.y;
      if (!over && f.near < 0.05) { f.x = px; f.y = py; }
      over = true;
    };
    const leave = () => { over = false; };
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerleave', leave);
    return () => {
      ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); seen = false; paint.current = () => {};
      host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave);
    };
  }, []);

  return <canvas ref={canvas} className={className} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />;
}
