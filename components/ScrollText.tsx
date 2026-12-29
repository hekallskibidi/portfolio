'use client';
import { useRef, type CSSProperties } from 'react';
import { useBrowser, useLayers } from './Layers';
import { useScroll } from './useScroll';

/** Text that sharpens out of a blur, the last letters deepest, as it scrolls from the bottom edge to the middle.
    With `follow` off, a parent sets --p (0 to 1) itself. */
export function ScrollText({ text, follow = true }: { text: string; follow?: boolean }) {
  const { css, js } = useLayers();
  // Long text moves by word: hundreds of blurred letters would stutter on a phone. In words it already breaks into the same lines before the scripts are in.
  const browser = useBrowser(), long = text.length > 90, live = css && js && (browser || long);
  const root = useRef<HTMLSpanElement>(null);
  const words = text.split(' ');

  useScroll(live && follow, () => {
    const el = root.current!, r = el.getBoundingClientRect();
    const p = (innerHeight - r.top) / (innerHeight / 2 + r.height / 2);
    el.style.setProperty('--p', String(Math.min(1, Math.max(0, p))));
  });

  if (!live) return text;
  let n = 0;
  return (
    <>
      {browser && <span className="sr">{text}</span>}
      <span ref={root} className="scroll-text" aria-hidden={browser || undefined} style={{ '--n': long ? words.length : text.length } as CSSProperties}>
        {words.map((w, i) => (
          <span key={i}><span className="word">{(long ? [w] : [...w]).map((c, k) => <b key={k} style={{ '--i': n++ } as CSSProperties}>{c}</b>)}</span> </span>
        ))}
      </span>
    </>
  );
}
