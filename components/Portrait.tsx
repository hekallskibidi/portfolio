'use client';
import { useEffect, useRef } from 'react';
import { LETTERS, tones } from './ascii';
import { calm } from './calm';
import { useLayers } from './Layers';

const ROOM = [0, 29, 0]; // the same as --blue, so an empty cell cannot be seen
const SHADES = 24; // from the suit to the shirt
const STOPS = [[18, 74, 32], [62, 118, 62], [140, 158, 112], [212, 206, 176], [250, 246, 234]];
const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
const shade = (k: number) => { const p = k * (STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(p)); return mix(STOPS[i], STOPS[i + 1], p - i); };
const page = (w: number, h: number) => {
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const c = el.getContext('2d', { willReadFrequently: true })!; c.imageSmoothingQuality = 'high';
  return c;
};

/** His photo, written in characters. The pointer wipes them off the photo, and they grow back. `photo` shows it bare. */
export function Portrait({ photo, onFlip }: { photo: boolean; onFlip: () => void }) {
  const { css, js } = useLayers();
  const live = css && js;
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const spot = useRef<number[] | null>(null); // where he was clicked. The button has no place on him, so it starts at the face.
  const flip = useRef((_on: boolean) => {});

  useEffect(() => {
    if (!live) return;
    const el = canvas.current!, pic = img.current!, host = el.parentElement!, c = el.getContext('2d')!, still = calm();
    let sheet = page(1, 1), under = sheet, cols = 0, rows = 0, cw = 1, ch = 1, d = 1;
    let tone = new Float32Array(), chance = tone, heat = tone, drawn = new Int16Array();
    let raf = 0, last = 0, seen = false, t = 0, n = 0, born = still ? 1 : 0;
    let on = false, wave = 1e5, from = [0, 0], at: number[] | null = null;

    const measure = () => {
      if (!pic.naturalWidth || !el.clientWidth) return;
      d = Math.min(2, devicePixelRatio);
      el.width = Math.round(el.clientWidth * d); el.height = Math.round(el.clientHeight * d);
      cw = Math.max(4, Math.round(Math.max(3.3, Math.min(6, el.clientWidth / 112)) * d)); ch = Math.round(cw * 1.72);
      cols = Math.ceil(el.width / cw); rows = Math.ceil(el.height / ch);

      // Behind the characters lies the same picture, dimmer and two by three times finer. It keeps the face his.
      const w = cols * 2, h = rows * 3, dw = w * el.width / (cols * cw), dh = h * el.height / (rows * ch);
      const fine = page(w, h), tiny = page(14, Math.round(14 * h / w)), soft = page(w, h);
      fine.drawImage(pic, 0, 0, dw, dh);
      tiny.drawImage(fine.canvas, 0, 0, tiny.canvas.width, tiny.canvas.height);
      soft.drawImage(tiny.canvas, 0, 0, w, h);
      const data = fine.getImageData(0, 0, w, h), all = tones(data.data, soft.getImageData(0, 0, w, h).data);
      const size = cols * rows, sum = new Float32Array(size), count = new Uint8Array(size);
      // The shoulders end at the edge of the photo. There the characters thin out.
      chance = Float32Array.from({ length: size }, (_, i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); });
      const gone = (i: number) => { const x = ((i % cols) + 0.5) * cw / el.width; return Math.min(x, 1 - x) / 0.13 < chance[i]; };
      all.forEach((v, k) => {
        const x = k % w, i = Math.floor((k - x) / w / 3) * cols + (x >> 1), seen = v >= 0 && !gone(i);
        if (seen) { sum[i] += v; count[i]++; }
        data.data.set([...(seen ? mix(ROOM, shade(v), 0.52) : ROOM), 255], k * 4);
      });
      tone = sum.map((v, i) => count[i] > 2 ? v / count[i] : -1);
      fine.putImageData(data, 0, 0);
      under = page(cols * cw, rows * ch); under.drawImage(fine.canvas, 0, 0, cols * cw, rows * ch);
      heat = new Float32Array(size); drawn = new Int16Array(size).fill(-1);

      // Every character in every colour, drawn once.
      sheet = page(cw * LETTERS.length, ch * SHADES);
      sheet.font = `700 ${ch * 1.02}px ui-monospace, Consolas, monospace`; sheet.textAlign = 'center'; sheet.textBaseline = 'middle';
      for (let r = 0; r < SHADES; r++) {
        sheet.fillStyle = `rgb(${shade(r / (SHADES - 1)).map(Math.round)})`;
        [...LETTERS].forEach((x, i) => sheet.fillText(x, (i + 0.5) * cw, (r + 0.52) * ch, cw * 1.15));
      }
      paint();
    };

    // What a cell shows: 0 the bare photo, 1 nothing yet, from 2 on a character in a colour.
    const cell = (i: number) => {
      const x = i % cols, y = (i - x) / cols, k = chance[i];
      const passed = Math.hypot(x * cw / d - from[0], y * ch / d - from[1]) + k * 70 < wave;
      if ((passed ? on : !on) || heat[i] > 0.12 + k * 0.5) return 0;
      const grown = born * 1.45 - y / rows - k * 0.4; // it is written from the hair down
      if (grown < 0) return 1;
      if (tone[i] < 0) return 2;
      let v = tone[i], ink = v;
      if (!still) v += 0.055 * Math.sin(x * 0.11 + y * 0.16 - t * 1.3 + k * 2);
      if (grown < 0.06) { v = k; ink = 1; }
      const letter = Math.max(1, Math.min(LETTERS.length - 1, Math.round(v * (LETTERS.length - 1))));
      return 2 + letter + LETTERS.length * Math.min(SHADES - 1, Math.floor(ink * SHADES));
    };
    const paint = () => {
      for (let i = 0; i < tone.length; i++) {
        const next = cell(i);
        if (next === drawn[i]) continue;
        drawn[i] = next;
        const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
        if (!next) { c.clearRect(x, y, cw, ch); continue; }
        if (next === 1) { c.fillStyle = `rgb(${ROOM})`; c.fillRect(x, y, cw, ch); continue; }
        c.drawImage(under.canvas, x, y, cw, ch, x, y, cw, ch);
        if (next > 2) c.drawImage(sheet.canvas, ((next - 2) % LETTERS.length) * cw, Math.floor((next - 2) / LETTERS.length) * ch, cw, ch, x, y, cw, ch);
      }
    };

    const tick = (now: number) => {
      const s = Math.min(0.05, (now - last) / 1000); last = now; t += s;
      born = Math.min(1, born + s / 1.9); wave += s * 1500;
      const fade = Math.exp(-s / 0.75);
      let hot = 0;
      for (let i = 0; i < heat.length; i++) { heat[i] *= fade; if (heat[i] > hot) hot = heat[i]; }
      if (born < 1 || wave < 3000 || hot > 0.04 || n++ % 4 === 0) paint(); // at rest the letters change 15 times a second, to save the battery
      raf = seen ? requestAnimationFrame(tick) : 0;
    };
    const wipe = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(), p = [e.clientX - r.x, e.clientY - r.y], q = at ?? p, reach = Math.max(46, r.width * 0.13), w = cw / d, h = ch / d;
      at = p;
      const steps = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / (reach / 2)) || 1;
      for (let j = 1; j <= steps; j++) {
        const X = q[0] + (p[0] - q[0]) * j / steps, Y = q[1] + (p[1] - q[1]) * j / steps;
        for (let y = Math.max(0, Math.floor((Y - reach) / h)); y < Math.min(rows, (Y + reach) / h); y++) for (let x = Math.max(0, Math.floor((X - reach) / w)); x < Math.min(cols, (X + reach) / w); x++) {
          const far = Math.hypot((x + 0.5) * w - X, (y + 0.5) * h - Y) / reach;
          if (far < 1) heat[y * cols + x] = Math.max(heat[y * cols + x], Math.min(1, 1.5 * (1 - far * far)));
        }
      }
    };
    const leave = () => { at = null; };
    flip.current = (to) => {
      if (to === on) return;
      on = to; from = spot.current ?? [el.clientWidth * 0.5, el.clientHeight * 0.38]; spot.current = null;
      heat.fill(0); wave = still ? 1e5 : 0;
      if (still) paint();
    };

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    pic.addEventListener('load', measure);
    // It waits with writing until a good part of it can be seen.
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting && (born > 0 || e.intersectionRatio > 0.25);
      if (seen && !still && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }, { threshold: [0, 0.3] });
    io.observe(el);
    if (!still) { host.addEventListener('pointermove', wipe, { passive: true }); host.addEventListener('pointerleave', leave); }
    return () => {
      seen = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); pic.removeEventListener('load', measure);
      host.removeEventListener('pointermove', wipe); host.removeEventListener('pointerleave', leave); flip.current = () => {};
    };
  }, [live]);

  useEffect(() => flip.current(photo), [photo, live]);

  return (
    <div className="portrait" onClick={live ? (e) => { const r = e.currentTarget.getBoundingClientRect(); spot.current = [e.clientX - r.x, e.clientY - r.y]; onFlip(); } : undefined}>
      <img ref={img} src="/haikal-cut.webp" width={870} height={1050} alt="Haikal in a black suit and tie" style={css ? undefined : { width: 240, height: 'auto' }} />
      {live && <canvas ref={canvas} aria-hidden="true" />}
    </div>
  );
}
