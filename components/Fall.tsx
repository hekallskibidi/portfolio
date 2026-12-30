'use client';
import { useEffect, useRef } from 'react';
import { base } from '@/content/site';
import { calm } from './calm';

// Real pictures from the rest of the page: [file, width, height].
const pictures = [['devfest/names', 4, 5], ['trashion', 16, 7], ['devfest/session', 4, 5], ['certificates/itechno', 7, 5], ['haikal-cut', 5, 6], ['devfest/banners', 4, 5], ['devfest/certificate', 7, 5], ['devfest/badge', 4, 5], ['certificates/laravel', 7, 5]] as const;
const DEPTH = 3000, LENS = 900;
const spot = (i: number, near: number) => { const a = i * 2.39996, r = near + (1 - near) * ((((i * 0.618034) % 1) + 1) % 1); return [Math.cos(a) * r, Math.sin(a) * r]; }; // spread like the seeds of a sunflower, so two never fly on top of each other

/** Pictures that fall towards you out of the depth. Scrolling makes them faster, and the mouse moves the point they come from.
    `endless`: they follow the scroll itself, down and up, and the tall box around them never runs out. */
export function Fall({ endless = false }: { endless?: boolean }) {
  const COUNT = endless ? 20 : 14;
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!, cards = [...el.children] as HTMLElement[], still = calm(), zone = el.closest<HTMLElement>('.endless');
    let raf = 0, idle = 0, owed = 0, last = 0, way = 0, speed = 0, W = 0, H = 0, mx = 0, my = 0, x = 0, y = 0, was = scrollY;
    const draw = () => cards.forEach((c, i) => {
      const all = way + (i / COUNT) * DEPTH, round = Math.floor(all / DEPTH), far = all - round * DEPTH, z = DEPTH - far, k = LENS / (LENS * 0.7 + z), size = k * Math.min(1, W / 640) * (zone ? 1.3 : 1), [sx, sy] = spot(i + round * COUNT, zone ? 0.62 : 0.45);
      c.style.transform = `translate(${(W / 2 + x * (1 - k) + sx * W * 0.5 * k).toFixed(1)}px, ${(H / 2 + y * (1 - k) + sy * H * 0.52 * k).toFixed(1)}px) translate(-50%, -50%) scale(${size.toFixed(4)})`;
      c.style.opacity = Math.min(1, far / 1100, z / 420).toFixed(3); // out of the dark, and gone before it hits the glass
      c.style.zIndex = String(Math.round(far));
    });
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      speed += (150 - speed) * (1 - Math.exp(-dt * 1.6)); way += speed * dt;
      const step = owed * (1 - Math.exp(-dt * 9)); way += step; owed -= step;
      x += (mx - x) * dt * 3; y += (my - y) * dt * 3;
      draw(); raf = requestAnimationFrame(tick);
    };
    const faster = (by: number) => { speed = Math.min(2600, speed + Math.abs(by) * 1.7); };
    // Every place in the tall box looks the same, so the page can go back a few screens without anybody seeing it: when the scroll rests, or right at the end.
    const rewind = () => {
      if (!zone) return;
      const past = -zone.getBoundingClientRect().top;
      if (past > innerHeight * 3) { scrollTo({ top: scrollY - past + innerHeight * 1.5, behavior: 'instant' }); was = scrollY; }
    };
    const scroll = () => {
      const by = scrollY - was; was = scrollY;
      if (!zone) return faster(by * 0.6);
      owed += by * 1.5;
      clearTimeout(idle); idle = window.setTimeout(rewind, 160);
      if (zone.getBoundingClientRect().bottom <= innerHeight + 2) rewind();
    };
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { const r = el.getBoundingClientRect(); mx = (e.clientX - r.x - W / 2) * 0.25; my = (e.clientY - r.y - H / 2) * 0.25; } };
    const ro = new ResizeObserver(() => { W = el.clientWidth; H = el.clientHeight; draw(); }); ro.observe(el);
    if (still) return () => ro.disconnect();
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); raf = 0; if (e.isIntersecting) { last = performance.now(); was = scrollY; raf = requestAnimationFrame(tick); } });
    io.observe(el);
    addEventListener('scroll', scroll, { passive: true }); addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); clearTimeout(idle); removeEventListener('scroll', scroll); removeEventListener('pointermove', move); };
  }, []);
  return (
    <div ref={root} className="fall" aria-hidden="true">
      {Array.from({ length: COUNT }, (_, i) => { const [src, w, h] = pictures[i % pictures.length], k = Math.sqrt(52000 / (w * h)); return <img key={i} src={`${base}/${src}.webp`} width={Math.round(w * k)} height={Math.round(h * k)} alt="" fetchPriority="low" draggable={false} />; })}
    </div>
  );
}
