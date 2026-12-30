'use client';
import { useEffect, useRef, useState } from 'react';

type Line = { text: string; x: number; y: number; h: number; size: number };
const WIDE = 0.55; // how wide a letter of the code typeface is, in ems

/** One entry for every line of text inside `el`, as the browser broke it, with its links written as tags. */
function lines(el: Element) {
  const out: { text: string; left: number; right: number; top: number; bottom: number }[] = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = new Range();
  while (walk.nextNode()) {
    const node = walk.currentNode, all = node.textContent!, link = node.parentElement!.closest('a');
    for (const m of all.matchAll(/\S+/g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect(), last = out.at(-1), end = m.index + m[0].length;
      if (!r.width) continue;
      const word = (link && !m.index ? '<a>' : '') + m[0] + (link && end === all.length ? '</a>' : '');
      if (last && Math.abs(r.top - last.top) < r.height / 2) { last.text += (/\s/.test(all[m.index - 1] ?? '') || link ? ' ' : '') + word; last.right = Math.max(last.right, r.right); }
      else out.push({ text: word, left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    }
  }
  return out;
}

/** The lens of the About section: under the mouse it shows the code behind the text. Every line of code lies exactly on the line it belongs to and is as wide at most, so nothing runs into anything. */
export function Lens() {
  const root = useRef<HTMLDivElement>(null);
  const [code, setCode] = useState<Line[]>([]);
  useEffect(() => {
    const el = root.current!, about = el.parentElement!, big = about.querySelector('.big')!;
    let gone = false;
    const measure = () => {
      if (gone) return;
      const base = about.getBoundingClientRect(), b = big.getBoundingClientRect(), out: Line[] = [];
      const put = (text: string, left: number, room: number, top: number, bottom: number) => out.push({ text, x: left - base.x, y: top - base.y, h: bottom - top, size: Math.min((bottom - top) * 0.72, room / (text.length * WIDE)) });
      // With the big words the title says only "I build"; the rest of it is there for screen readers.
      for (const [query, tag] of b.width ? [['.told p', 'p']] : [['h2', 'h2'], ['.told p', 'p']]) {
        const box = about.querySelector(query)!, all = lines(box).filter((l) => l.right - l.left > 2), right = Math.max(...all.map((l) => l.right));
        all.forEach((l, i) => put((i ? '' : `<${tag}>`) + l.text + (i === all.length - 1 ? `</${tag}>` : ''), l.left, right - l.left, l.top, l.bottom));
      }
      const h = about.querySelector('h2')!.getBoundingClientRect();
      if (b.width) put('<h2>I build</h2>', h.left, b.width * 0.6, h.top, h.bottom);
      if (b.width) put(`<b>${big.querySelector('[data-at=on]')?.textContent ?? ''}</b>`, b.left, b.width, b.top, b.bottom);
      for (const s of about.querySelectorAll('.builds p span')) { const r = s.getBoundingClientRect(); put(`<i>${s.textContent}</i>`, r.left, r.width, r.top, r.bottom); }
      setCode(out);
    };
    const ro = new ResizeObserver(measure); ro.observe(about);
    const mo = new MutationObserver(measure); mo.observe(big, { attributes: true, subtree: true, attributeFilter: ['data-at'] }); // the big word changed
    document.fonts.ready.then(measure);
    return () => { gone = true; ro.disconnect(); mo.disconnect(); };
  }, []);
  return (
    <div ref={root} className="lens" aria-hidden="true">
      {code.map((l, i) => <code key={i} style={{ left: l.x, top: l.y, lineHeight: `${l.h}px`, fontSize: l.size }}>{l.text}</code>)}
    </div>
  );
}
