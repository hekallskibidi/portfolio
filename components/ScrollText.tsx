'use client';
import type { CSSProperties } from 'react';
import { useBrowser, useLayers } from './Layers';

/** A short line that sharpens out of a blur letter by letter, the last ones deepest. A parent sets --p (0 to 1). */
export function ScrollText({ text }: { text: string }) {
  const { css, js } = useLayers(), browser = useBrowser();
  if (!css || !js || !browser) return text;
  let n = 0;
  return (
    <>
      <span className="sr">{text}</span>
      <span className="scroll-text" aria-hidden="true" style={{ '--n': text.length } as CSSProperties}>
        {text.split(' ').map((w, i) => (
          <span key={i}><span className="word">{[...w].map((c, k) => <b key={k} style={{ '--i': n++ } as CSSProperties}>{c}</b>)}</span> </span>
        ))}
      </span>
    </>
  );
}
