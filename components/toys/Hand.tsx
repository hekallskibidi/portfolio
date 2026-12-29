'use client';
import { calm } from '../calm';
import { hand } from '../engrave';
import { useEffect, useRef, useState } from 'react';

const names = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];
const poses: [string, number[]][] = [
  ['Open hand', [0, 0, 0, 0, 0]],
  ['Fist', [90, 100, 100, 100, 100]],
  ['Pointing', [90, 0, 100, 100, 100]],
  ['Thumbs up', [0, 100, 100, 100, 100]],
  ['Peace', [90, 0, 0, 100, 100]],
];
export default function Hand() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [bend, setBend] = useState([0, 0, 0, 0, 0]);
  const [turn, setTurn] = useState(205);
  const model = useRef({ target: bend, now: [100, 100, 100, 100, 100], turn, tilt: -8, wake: () => {} });

  useEffect(() => { model.current.target = bend; model.current.turn = turn; model.current.wake(); }, [bend, turn]);

  useEffect(() => {
    const c = canvas.current!, ctx = c.getContext('2d')!, m = model.current;
    const quiet = calm();
    let W = 0, H = 0, frame = 0, visible = false;
    let joints: { x: number; y: number; f: number }[] = [];

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const s = Math.min(W / 4.4, H / 5.5);
      joints = hand(ctx, { cx: W / 2, cy: H / 2 + s * 0.42, s, turn: m.turn, tilt: m.tilt, bend: m.now, back: '#400016' });
    };
    const tick = () => {
      frame = 0;
      let busy = false;
      m.now = m.now.map((v, i) => {
        const gap = m.target[i] - v;
        if (quiet || Math.abs(gap) < 0.4) return m.target[i];
        busy = true;
        return v + gap * 0.16;
      });
      draw();
      if (busy) m.wake();
    };
    m.wake = () => { if (visible) frame ||= requestAnimationFrame(tick); };

    const ro = new ResizeObserver(() => {
      const d = Math.min(2, devicePixelRatio);
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * d; c.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      m.wake();
    });
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; m.wake(); }, { threshold: 0.2 });
    io.observe(c);

    let hold: { x: number; y: number; f: number; from: number; turn: number; tilt: number; moved: boolean } | null = null;
    const near = (e: PointerEvent) => {
      const r = c.getBoundingClientRect(), x = e.clientX - r.x, y = e.clientY - r.y;
      let best = -1, d = 30;
      for (const j of joints) { const g = Math.hypot(j.x - x, j.y - y); if (g < d) { d = g; best = j.f; } }
      return best;
    };
    const set = (f: number, v: number) => setBend((b) => b.map((x, i) => (i === f ? Math.round(Math.min(100, Math.max(0, v))) : x)));
    const down = (e: PointerEvent) => {
      const f = near(e);
      hold = { x: e.clientX, y: e.clientY, f, from: f < 0 ? 0 : m.target[f], turn: m.turn, tilt: m.tilt, moved: false };
      c.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!hold) { c.style.cursor = near(e) < 0 ? 'grab' : 'ns-resize'; return; }
      const dx = e.clientX - hold.x, dy = e.clientY - hold.y;
      hold.moved ||= Math.hypot(dx, dy) > 5;
      if (!hold.moved) return;
      if (hold.f >= 0) set(hold.f, hold.from + dy * 0.7);
      else {
        m.tilt = Math.min(40, Math.max(-40, hold.tilt + dy * 0.3));
        setTurn(Math.round((hold.turn + dx * 0.6 + 720) % 360));
        m.wake();
      }
    };
    const up = (e: PointerEvent) => {
      // A tap on a finger is enough on a phone, where a vertical drag scrolls the page.
      if (hold && !hold.moved && hold.f >= 0 && e.type === 'pointerup') set(hold.f, hold.from > 50 ? 0 : 100);
      hold = null;
    };
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    return () => {
      ro.disconnect(); io.disconnect(); cancelAnimationFrame(frame); m.wake = () => {};
      c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move);
      c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
    };
  }, []);

  const match = poses.find(([, p]) => p.every((v, i) => (v > 50 ? bend[i] > 65 : bend[i] < 30)));

  return (
    <div className="hand-toy">
      <canvas ref={canvas} role="img" aria-label="A hand drawn with rings that follows the sliders" />
      <div className="hand-panel">
        <p className="hand-word" role="status">{match ? match[0] : 'No match yet'}</p>
        {names.map((n, i) => (
          <label key={n}>
            <span>{n}</span>
            <input type="range" min={0} max={100} value={bend[i]} onChange={(e) => setBend(bend.map((b, k) => (k === i ? +e.target.value : b)))} />
            <output>{bend[i]}%</output>
          </label>
        ))}
        <label>
          <span>Turn</span>
          <input type="range" min={0} max={359} value={turn} onChange={(e) => setTurn(+e.target.value)} />
          <output>{turn}°</output>
        </label>
        <div className="hand-poses">
          {poses.map(([n, p]) => <button key={n} type="button" onClick={() => setBend(p)}>{n}</button>)}
        </div>
        <p className="key"><i /> The gold strips are the flex sensors.</p>
      </div>
    </div>
  );
}
