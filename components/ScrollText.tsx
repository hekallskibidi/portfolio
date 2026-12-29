'use client';
import { useRef, type CSSProperties } from 'react';
import { useLayers } from './Layers';
import { useScroll } from './useScroll';

/** Text that sharpens out of a blur, the last letters deepest, as it scrolls from the bottom edge to the middle.
    With `follow` off, a parent sets --p (0 to 1) itself. */
export function ScrollText({ text, follow = true }: { text: string; follow?: boolean }) {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLSpanElement>(null);
  const words = text.split(' ');

  useScroll(live && follow, () => {
    const el = root.current!, r = el.getBoundingClientRect();
    const p = (innerHeight - r.top) / (innerHeight / 2 + r.height / 2);
    el.style.setProperty('--p', String(Math.min(1, Math.max(0, p))));
  });

  if (!live) return text;
  // Long text moves by word: hundreds of blurred letters would stutter on a phone.
  const long = text.length > 90;
  let n = 0;
  return (
    <>
      <span className="sr">{text}</span>
      <span ref={root} className="scroll-text" aria-hidden="true" style={{ '--n': long ? words.length : text.length } as CSSProperties}>
        {words.map((w, i) => (
          <span key={i}><span className="word">{(long ? [w] : [...w]).map((c, k) => <b key={k} style={{ '--i': n++ } as CSSProperties}>{c}</b>)}</span> </span>
        ))}
      </span>
    </>
  );
}
