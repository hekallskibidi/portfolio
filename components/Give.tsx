'use client';
import { useCallback, useRef, useState } from 'react';
import { volunteering } from '@/content/life';
import { Drawing, type Draw } from './Drawing';
import { silk } from './engrave';
import { useLayers } from './Layers';
import { useTurn } from './useTurn';

const TINTS = ['236,231,220', '214,120,140', '226,178,84'];

/** Volunteering as strips of silk. They open to a tall card with their story in turns, until the visitor picks one. */
export function Give() {
  const { css, js } = useLayers();
  const live = css && js;
  const [open, setOpen] = useState(0);
  const list = useRef<HTMLUListElement>(null), picked = useRef(false);
  useTurn(list, live, 3400, () => { if (!picked.current) setOpen((n) => (n + 1) % volunteering.length); });
  const pick = (i: number) => { picked.current = true; setOpen(i); };
  return (
    <section className="give" aria-labelledby="give-title">
      <h2 id="give-title">Volunteering</h2>
      <ul ref={list}>
        {volunteering.map((v, i) => (
          <li key={v.title} data-on={i === open} onPointerEnter={() => pick(i)} onClick={() => pick(i)}>
            {live && <Cloth tint={TINTS[i % TINTS.length]} />}
            <h3>{live ? <button type="button" aria-expanded={i === open} onFocus={() => pick(i)}>{v.title}</button> : v.title}</h3>
            <div><p>{v.text}</p><p className="where">{v.place}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
function Cloth({ tint }: { tint: string }) {
  const draw = useCallback<Draw>((c, f) => silk(c, { ...f, t: f.t * 3 }, { gap: 6, tint }), [tint]);
  return <Drawing draw={draw} />;
}
