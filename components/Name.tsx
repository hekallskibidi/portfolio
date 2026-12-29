'use client';
import { useEffect, useRef, type RefObject } from 'react';
import { calm } from './calm';
import { EYE, letters, path, wide } from './letters';

export type Box = { x: number; y: number; w: number; h: number };
/** The name in letters that share the width between them. They breathe, and widen under the pointer.
    `zoom` (0 to 1) opens the I to the whole area and pushes the other letters out. `onEye` gets its place every frame. */
export function Name({ box, zoom, onEye, force = 1 }: { box?: () => Box; zoom?: RefObject<number>; onEye?: (eye: Box, z: number) => void; force?: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const props = useRef({ box, onEye, force });
  props.current = { box, onEye, force };

  useEffect(() => {
    const el = svg.current!, host = el.parentElement!, still = calm();
    const groups = [...el.querySelectorAll<SVGGElement>('g')], paths = groups.map((g) => g.querySelector('path')!);
    const grow = letters.map(() => 1), speed = letters.map(() => 0);
    let raf = 0, seen = false, px = -1, py = -1, key = '';
    const draw = (now: number) => {
      raf = seen ? requestAnimationFrame(draw) : 0;
      const W = el.clientWidth, H = el.clientHeight;
      if (!W || !H) return;
      const area = props.current.box?.() ?? { x: 0, y: 0, w: W, h: H }, z = zoom?.current ?? 0;
      const rows = area.w < area.h * 1.15 ? [[0, 1, 2], [3, 4, 5]] : [[0, 1, 2, 3, 4, 5]];
      const gap = Math.max(6, area.w * 0.015), high = (area.h - gap * 1.6 * (rows.length - 1)) / rows.length;
      const now2 = still ? '' : String(now);
      const next = [now2, W, H, area.x, area.y, area.w, area.h, z].join();
      if (next === key) return;
      key = next;
      const at: Box[] = [];
      rows.forEach((row, r) => {
        const y = area.y + r * (high + gap * 1.6), inRow = py >= y - gap && py <= y + high + gap;
        const plain = row.reduce((n, i) => n + wide[i], 0), room = area.w - gap * (row.length - 1);
        let mid = area.x;
        row.forEach((i) => {
          const w0 = (wide[i] / plain) * room, d = (px - mid - w0 / 2) / (area.w * 0.16);
          mid += w0 + gap;
          const f = props.current.force, goal = still ? 1 : 1 + f * (0.09 * Math.sin(now / 1300 - i * 0.9) + (inRow && px >= 0 ? 0.85 * Math.exp(-d * d) : 0));
          speed[i] = (speed[i] + (goal - grow[i]) * 0.035) * 0.8; grow[i] += speed[i];
          if (still) grow[i] = 1;
        });
        const sum = row.reduce((n, i) => n + wide[i] * grow[i], 0);
        let x = area.x;
        row.forEach((i) => { const w = ((wide[i] * grow[i]) / sum) * room; at[i] = { x, y, w, h: high }; x += w + gap; });
      });
      const t = Math.min(high * 0.17, (area.w / rows[0].length) * 0.27);
      const e = at[EYE], eye = { x: e.x * (1 - z), y: e.y * (1 - z), w: e.w + (W - e.w) * z, h: e.h + (H - e.h) * z };
      const left = eye.x - e.x, right = eye.x + eye.w - e.x - e.w, down = eye.y + eye.h - e.y - e.h, up = eye.y - e.y;
      letters.forEach((ch, i) => {
        const b = at[i], under = b.y > e.y, dx = under ? 0 : i < EYE ? left : i > EYE ? right : 0, dy = under ? down : rows.length > 1 ? 0 : up * 0;
        groups[i].setAttribute('transform', `translate(${(b.x + dx).toFixed(1)} ${(b.y + dy).toFixed(1)})`);
        paths[i].setAttribute('d', path(ch, b.w, b.h, t));
      });
      props.current.onEye?.(eye, z);
    };
    const wake = () => { raf ||= requestAnimationFrame(draw); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
    io.observe(el);
    const move = (e: PointerEvent) => { if (e.pointerType === 'touch' && e.type === 'pointermove') return; const r = el.getBoundingClientRect(); px = e.clientX - r.x; py = e.clientY - r.y; };
    const leave = () => { px = py = -1; };
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerdown', move, { passive: true });
    host.addEventListener('pointerleave', leave);
    return () => {
      seen = false; io.disconnect(); cancelAnimationFrame(raf);
      host.removeEventListener('pointermove', move); host.removeEventListener('pointerdown', move); host.removeEventListener('pointerleave', leave);
    };
  }, [zoom]);

  return (
    <svg ref={svg} className="name" aria-hidden="true">
      {letters.map((ch, i) => <g key={i} className={i === EYE ? 'eye' : undefined}><path fillRule={ch === 'A' ? 'evenodd' : undefined} style={{ '--i': i } as React.CSSProperties} /></g>)}
    </svg>
  );
}
