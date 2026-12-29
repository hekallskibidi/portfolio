'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { filmLine, rules, site } from '@/content/site';
import { Drawing } from './Drawing';
import { silk } from './engrave';
import { applyRules, useBrowser, useLayers } from './Layers';
import { Name, type Box } from './Name';
import { Roll } from './Roll';
import { ScrollText } from './ScrollText';
import { Silk } from './Silk';
import { useMelt } from './useMelt';

const OPENING = rules.length - 1; // rules that are there from the start; scrolling writes the last one
const TYPED_AT = 0.7; // the share of that scroll spent typing
// Screens of scrolling: open the letter I, read the line, hold. The stage is one screen taller.
const OPEN = 1.5, READ = 0.9, HOLD = 0.5;
const ready = () => { document.documentElement.dataset.ready = 'on'; }; // tells the greeting that it may lift
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function Stage() {
  const { css, js } = useLayers();
  const live = css && js, browser = useBrowser();
  const [gl, setGl] = useState(true); // false on devices without a real graphics card: the I shows drawn threads instead
  const noGl = useCallback(() => setGl(false), []);
  const stage = useRef<HTMLElement>(null);
  const code = useRef<HTMLElement>(null);
  const cloth = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const zoom = useRef(0);
  useMelt(line, live);
  const eye = useRef<Box>({ x: 0, y: 0, w: 0, h: 0 });

  useEffect(() => {
    if (!live) return;
    const el = stage.current!;
    let applied = -1, shown = '', frame = 0;
    const update = () => {
      frame = 0;
      const at = el.getBoundingClientRect(), screens = Math.max(0, -at.top / innerHeight), t = clamp(screens / OPEN);
      const part = Math.min(1, t * 5 / TYPED_AT), n = OPENING + (part >= 1 ? 1 : 0), rule = rules[OPENING];
      const text = t ? rule.slice(0, Math.round(part * rule.length)) : '/* scroll to write the last line */';
      if (text !== shown) { shown = text; code.current!.textContent = [...rules.slice(0, OPENING), text].join('\n'); }
      if (n !== applied) applyRules(applied = n);
      if (at.bottom < 0) ready(); // a refresh further down the page never draws the hero
      zoom.current = t * t * (3 - 2 * t);
      el.style.setProperty('--z', zoom.current.toFixed(4));
      el.style.setProperty('--p', clamp((screens - OPEN * 0.8) / READ).toFixed(4));
    };
    function queue() { frame ||= requestAnimationFrame(update); }
    update();
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    return () => {
      removeEventListener('scroll', queue); removeEventListener('resize', queue); cancelAnimationFrame(frame);
      el.style.removeProperty('--z'); el.style.removeProperty('--p');
    };
  }, [live]);

  // The letters fill what the bar on top and the text at the bottom leave free.
  const box = (): Box => {
    const s = stage.current!.firstElementChild as HTMLElement, pad = Math.min(56, Math.max(16, s.clientWidth * 0.04)), y = s.clientWidth < 810 ? 100 : 96;
    return { x: pad, y, w: s.clientWidth - pad * 2, h: Math.max(120, s.querySelector('h1')!.offsetTop - y - 28) };
  };
  const onEye = (e: Box) => {
    const s = cloth.current!, W = s.clientWidth, H = s.clientHeight;
    eye.current = e;
    ready();
    s.style.setProperty('--eye', `${e.y.toFixed(1)}px ${(W - e.x - e.w).toFixed(1)}px ${(H - e.y - e.h).toFixed(1)}px ${e.x.toFixed(1)}px`);
    s.style.setProperty('--shut', `${(e.y + e.h).toFixed(1)}px ${(W - e.x - e.w).toFixed(1)}px ${(H - e.y - e.h).toFixed(1)}px ${e.x.toFixed(1)}px`);
  };

  return (
    <section id="top" ref={stage} className="stage" data-gl={live && gl ? 'on' : undefined} style={live ? { height: `${(1 + OPEN + READ + HOLD) * 100}svh` } : undefined}>
      <div className="scene">
        <h1><span>Haikal</span> <span>Peto Cendekia</span></h1>
        <div className="intro">
          <p>Student developer. I build software, robots and wearables. <strong>Open to internships.</strong></p>
        </div>
        <p className="actions">
          <a className="btn metal" href={`mailto:${site.email}?subject=Internship`}><Roll>Email me</Roll></a>{' '}
          <a className="btn" href="#work"><Roll>See my work</Roll></a>{' '}
          {site.cv && <a className="btn" href={site.cv}><Roll>Download CV</Roll></a>}
        </p>
        {live && gl && <Silk eye={eye} zoom={zoom} onFail={noGl} />}
        {live && <Name box={box} zoom={zoom} onEye={onEye} />}
        {live && <div ref={cloth} className="cloth" aria-hidden="true">{!gl && <Drawing draw={(c, f) => silk(c, f, { from: eye.current.x, to: eye.current.x + eye.current.w })} />}</div>}
        <p ref={line} className="film-line melt"><span><ScrollText text={filmLine} follow={false} /></span>{live && browser && <span className="melted" aria-hidden="true"><ScrollText text={filmLine} follow={false} /></span>}</p>
        {live && <pre className="editor" aria-hidden="true"><code ref={code} /></pre>}
      </div>
    </section>
  );
}
