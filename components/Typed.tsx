'use client';
import { useEffect, useRef } from 'react';
import { calm } from './calm';
import { useLayers } from './Layers';

/** One word after the other is typed and deleted. Without motion or scripts it is the whole list as a sentence.
    Both are in the page from the start and the style sheet picks one, so nothing moves while the scripts load. */
export function Typed({ words }: { words: string[] }) {
  const { css, js } = useLayers();
  const live = css && js;
  const out = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!live || calm()) return;
    let timer = 0, i = 0, n = words[0].length, back = true, seen = false;
    const step = () => {
      const w = words[i];
      n += back ? -1 : 1;
      out.current!.textContent = w.slice(0, n);
      let wait = back ? 38 : 70 + (n * 37 % 5) * 14; // no two keys take the same time
      if (!back && n === w.length) { back = true; wait = 1900; } else if (back && !n) { back = false; i = (i + 1) % words.length; wait = 260; }
      timer = window.setTimeout(step, wait);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === seen) return;
      seen = e.isIntersecting; clearTimeout(timer);
      if (seen) timer = window.setTimeout(step, 1200);
    });
    io.observe(root.current!);
    return () => { io.disconnect(); clearTimeout(timer); };
  }, [live, words]);

  const sentence = `${words.slice(0, -1).join(', ')} and ${words.at(-1)}.`;
  if (!live) return sentence;
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a));
  return <><span className="whole">{sentence}</span><span ref={root} className="typed" aria-hidden="true"><i>{longest}</i><span ref={out}>{words[0]}</span></span></>;
}
