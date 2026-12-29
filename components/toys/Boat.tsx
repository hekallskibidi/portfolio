'use client';
import { useCallback, useRef, useState, type MouseEvent } from 'react';
import { calm } from '../calm';
import { Drawing, type Frame } from '../Drawing';
import { ground, launch, sea, step, toss, type Sea, type Thing } from '../sea';

const say = (s: Sea) => s.phase === 'stop' ? 'That is plastic. The camera stops.'
  : s.phase === 'go' ? 'The motors start. Driving to it.'
  : s.leaf ? 'That is a leaf. It keeps looking.' : 'The camera looks left and right.';

/** Throw something on the water and watch the robot decide. */
export default function Boat() {
  const s = useRef<Sea>(null), last = useRef(0), pond = useRef<HTMLDivElement>(null);
  s.current ??= launch();
  const [note, setNote] = useState(say(s.current)), [reached, setReached] = useState(0), [still, repaint] = useState(0);

  const draw = useCallback((c: CanvasRenderingContext2D, f: Frame) => {
    const now = s.current!;
    step(now, last.current ? Math.min(0.05, f.t - last.current) : 0); last.current = f.t;
    setNote(say(now)); setReached(now.reached);
    sea(c, f, now);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `still` redraws the picture when motion is off
  }, [still]);

  const drop = (kind: Thing['kind'], x: number, z: number) => {
    const now = s.current!;
    toss(now, kind, x, z);
    if (!calm()) return;
    // Without motion, show the result: run ahead until everything on the water has been judged.
    for (let i = 0; i < 6000 && (now.phase !== 'scan' || now.things.some((o) => !o.seen || o.gone !== undefined)); i++) step(now, 1 / 60);
    repaint((n) => n + 1);
  };
  /** Keeps what you throw inside the picture. */
  const inside = (x: number, z: number): [number, number] => {
    const { clientWidth: w, clientHeight: h } = pond.current!, edge = Math.abs(ground(w, h, w, h / 2)[0]) - 0.6;
    return [Math.min(edge, Math.max(-edge, x)), Math.min(1.9, Math.max(-1.5, z))];
  };
  const click = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    drop('cup', ...inside(...ground(r.width, r.height, e.clientX - r.x, e.clientY - r.y)));
  };
  const button = (kind: Thing['kind']) => {
    const a = s.current!.a + s.current!.pan + (Math.random() - 0.5), far = 2 + Math.random();
    drop(kind, ...inside(s.current!.x + Math.sin(a) * far, s.current!.z + Math.cos(a) * far));
  };

  return (
    <div className="boat-toy">
      <div className="pond" ref={pond} onClick={click}><Drawing draw={draw} label="Line drawing: a box floats on two bottles and turns its camera over the water" /></div>
      <div className="boat-panel">
        <p className="boat-says" role="status">{note}</p>
        <p className="boat-count">{reached} {reached === 1 ? 'cup' : 'cups'} reached</p>
        <div><button type="button" className="cut" onClick={() => button('cup')}>Throw a cup</button>{' '}<button type="button" className="cut" onClick={() => button('leaf')}>Throw a leaf</button></div>
      </div>
    </div>
  );
}
