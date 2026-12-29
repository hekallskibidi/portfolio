'use client';
import { useCallback, useState, type CSSProperties, type ReactNode } from 'react';
import { Drawing, type Frame } from './Drawing';
import { hand, rosette, silk } from './engrave';
import { useLayers } from './Layers';
import { Name } from './Name';

function Slider({ label, unit = '', set, ...input }: { label: string; unit?: string; value: number; min: number; max: number; step?: number; set: (n: number) => void }) {
  return <label><span>{label}</span><input type="range" {...input} onChange={(e) => set(+e.target.value)} /><output>{input.value}{unit}</output></label>;
}
function Test({ id, title, text, controls, children }: { id: string; title: string; text: string; controls: ReactNode; children: ReactNode }) {
  const { css, js } = useLayers();
  return (
    <section className={`test ${id}`} aria-labelledby={id}>
      <div className="test-text">
        <h2 id={id}>{title}</h2>
        <p>{text}</p>
        {css && js && <div className="knobs">{controls}</div>}
      </div>
      {css && js && <div className="bench">{children}</div>}
    </section>
  );
}

export function Lab() {
  const [force, setForce] = useState(1);
  const [gap, setGap] = useState(8);
  const [petals, setPetals] = useState(9);
  const [twist, setTwist] = useState(3);
  const [bend, setBend] = useState(20);
  const [turn, setTurn] = useState(205);
  const [sharp, setSharp] = useState(45);
  const cloth = useCallback((c: CanvasRenderingContext2D, f: Frame) => silk(c, f, { gap }), [gap]);
  const medal = useCallback((c: CanvasRenderingContext2D, f: Frame) => { const r = { petals, twist, rgb: [226, 178, 84] }; rosette(c, f, r, r, 1); }, [petals, twist]);
  const grip = useCallback((c: CanvasRenderingContext2D, f: Frame) => {
    hand(c, { cx: f.w / 2, cy: f.h * 0.56, s: Math.min(f.w / 4.4, f.h / 5.2), turn, tilt: -8, bend: [bend, bend, bend, bend, bend], back: '#001D00' });
  }, [bend, turn]);
  const words = 'Read me when I am sharp';

  return (
    <>
      <section className="lab-top">
        <h1>Lab</h1>
        <p>The effects from this site, taken out and given controls. None of them uses an animation library.</p>
      </section>
      <Test id="t-name" title="A name without a font" text="H, A, I, K and L are all straight strokes. The page works out their corners for any width, so the letters share the space and the strokes keep their weight."
        controls={<Slider label="Pull" unit="×" value={force} min={0} max={4} step={0.5} set={setForce} />}>
        <div className="fill"><Name force={force} /></div>
      </Test>
      <Test id="t-silk" title="Silk" text="Upright threads, each pushed sideways by three slow waves. Where they bunch together, you see a fold. Move over it to part them."
        controls={<Slider label="Thread" unit="px" value={gap} min={4} max={24} set={setGap} />}>
        <Drawing draw={cloth} />
      </Test>
      <Test id="t-medal" title="Rosette" text="The pattern on banknotes and certificates: thirty closed curves, each a little further round. Whole numbers only, or the ends do not meet."
        controls={<><Slider label="Petals" value={petals} min={3} max={18} set={setPetals} /><Slider label="Twist" value={twist} min={1} max={6} set={setTwist} /></>}>
        <Drawing draw={medal} />
      </Test>
      <Test id="t-hand" title="The glove" text="Rings strung along bones. Every slice first covers what is behind it, then draws the side that faces you."
        controls={<><Slider label="Bend" unit="%" value={bend} min={0} max={100} set={setBend} /><Slider label="Turn" unit="°" value={turn} min={0} max={359} set={setTurn} /></>}>
        <Drawing draw={grip} />
      </Test>
      <Test id="t-text" title="Text out of a blur" text="The last letters start deepest. On the page your scroll moves this. A screen reader gets the real words at once."
        controls={<Slider label="Sharp" unit="%" value={sharp} min={0} max={100} set={setSharp} />}>
        <p className="big"><span className="sr">{words}</span><span className="scroll-text" aria-hidden="true" style={{ '--p': sharp / 100, '--n': words.length } as CSSProperties}>{[...words].map((ch, i) => <b key={i} style={{ '--i': i } as CSSProperties}>{ch === ' ' ? '\u00a0' : ch}</b>)}</span></p>
      </Test>
    </>
  );
}
