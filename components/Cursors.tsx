'use client';
import { useEffect, useRef, useState } from 'react';
import { calm } from './calm';
import { useLayers } from './Layers';

const Frame = ({ name }: { name: string }) => (
  <i className="pick" data-name={name} aria-hidden="true"><svg viewBox="0 0 18 20" width="18" height="20"><path d="M1.5 1.5 16.5 9 9.8 11 6.8 18z" /></svg></i>
);

/** A headline that is being edited. A cursor with his name flies in and selects one of `picks` after the other.
    The visitor's own mouse selects words too, under the name "You". Nobody else is in the file, so no other names appear. */
export function Cursors({ text, picks }: { text: string; picks: string[] }) {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState(-1);
  const [you, setYou] = useState(-1);
  const words = text.split(' ');

  useEffect(() => {
    if (!live || calm()) return;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) { setAt((i) => i + 1); timer = window.setInterval(() => setAt((i) => i + 1), 4200); }
    }, { threshold: 0.9 });
    io.observe(root.current!);
    return () => { io.disconnect(); clearInterval(timer); setAt(-1); setYou(-1); };
  }, [live]);

  if (!live) return text;
  const his = at < 0 ? '' : picks[at % picks.length];
  return (
    <span ref={root} className="edited" onPointerLeave={() => setYou(-1)}>
      {words.map((w, i) => (
        <span key={i}>{i > 0 && ' '}<span className="part" onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !calm()) setYou(i); }}>{w}
          {you === i ? <Frame key="you" name="You" /> : w === his && <Frame key={at} name="Haikal" />}
        </span></span>
      ))}
    </span>
  );
}
