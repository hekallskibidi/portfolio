'use client';
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { rules } from '@/content/site';
import { Recruiter } from './Recruiter';
import { usePull } from './usePull';
import { useStretch } from './useStretch';

type State = { css: boolean; js: boolean };
const Ctx = createContext<State>({ css: true, js: true });
export const useLayers = () => useContext(Ctx);
const never = () => () => {};
/** False in the HTML that is sent, true in the browser. Copies that only an effect needs wait for it, so the HTML says everything once. */
export const useBrowser = () => useSyncExternalStore(never, () => true, () => false);

/** Mark the first n hero rules as applied. */
export function applyRules(n: number) {
  rules.forEach((_, i) => document.documentElement.classList.toggle(`r${i + 1}`, i < n));
}

/** The section that covers the upper part of the screen. */
function currentSection() {
  const all = [...document.querySelectorAll<HTMLElement>('main > section, footer')];
  return all.findLast((s) => s.getBoundingClientRect().top <= innerHeight * 0.4) ?? all[0];
}

const bar: CSSProperties = {
  display: 'flex', gap: 2, padding: 3, pointerEvents: 'auto',
  background: '#101010', border: '1px solid #ece7dc55', borderRadius: 6, font: '700 14px/1 Arial, sans-serif',
};
const dock: CSSProperties = {
  position: 'fixed', left: 12, right: 12, bottom: 12, zIndex: 100, display: 'flex', flexWrap: 'wrap', gap: 8,
  alignItems: 'end', justifyContent: 'flex-end', pointerEvents: 'none',
};
// Netlify's free badge sits in the same corner. The dock moves to its left, and on phones and tablets above it.
// Inline, because the dock has to stay reachable while the stylesheets are off.
const besideBadge: CSSProperties = { right: 'clamp(12px, (100vw - 1180px) * 999, 205px)', bottom: 'clamp(12px, (1181px - 100vw) * 999, 68px)' };
const key = (on: boolean): CSSProperties => ({
  font: 'inherit', minHeight: 38, minWidth: 52, padding: '0 10px', border: 0, borderRadius: 4, cursor: 'pointer',
  background: on ? '#ece7dc' : '#333', color: on ? '#101010' : '#fff', textDecoration: on ? 'none' : 'line-through',
});

export function Layers({ children }: { children: ReactNode }) {
  const [css, setCss] = useState(true);
  const [js, setJs] = useState(true);
  const [badge, setBadge] = useState(false);
  const place = useRef<{ el: HTMLElement; y: number } | null>(null);
  const back = useRef<{ y: number; plainY: number } | null>(null);
  const first = useRef(true);

  usePull(css && js);
  useStretch(css && js);

  const toggle = (set: typeof setCss) => {
    place.current = { el: currentSection(), y: scrollY };
    set((v) => !v);
  };

  useEffect(() => {
    setBadge(!!document.querySelector('script[src*="/scripts/hud"]'));
  }, []);
  useEffect(() => {
    console.log('%cHello, developer.', 'font: 900 32px sans-serif; background: #400016; color: #fff; padding: 8px 14px');
    console.log('No animation library in here. If you find a bug, tell me: pchaikal54@gmail.com');
  }, []);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    // The switch keeps inline styles, so it survives when every stylesheet is off.
    for (const sheet of document.styleSheets) sheet.disabled = !css;
    document.documentElement.dataset.js = js ? 'on' : 'off';
    if (!js) applyRules(rules.length);

    const here = place.current;
    if (!here) return;
    // Without scrolling in between, coming back to the full page returns to the exact spot.
    const full = css && js, saved = back.current;
    if (full && saved && Math.abs(here.y - saved.plainY) < 2) scrollTo({ top: saved.y, behavior: 'instant' });
    else here.el.scrollIntoView({ behavior: 'instant' });
    back.current = full ? null : { y: saved?.y ?? here.y, plainY: scrollY };
    dispatchEvent(new Event('scroll'));
  }, [css, js]);

  return (
    <Ctx.Provider value={{ css, js }}>
      {children}
      {/* Room for the fixed buttons under the last links. */}
      {!css && <div style={{ height: 180 }} />}
      <div style={badge ? { ...dock, ...besideBadge } : dock} data-dock>
      {js && <Recruiter />}
      <div role="group" aria-label="Page layers" style={bar} data-layers>
        <span style={{ color: '#fff', alignSelf: 'center', padding: '0 8px' }}>Try it without</span>
        <button type="button" style={key(css)} aria-pressed={css} onClick={() => toggle(setCss)}>CSS</button>
        <button type="button" style={key(js)} aria-pressed={js} onClick={() => toggle(setJs)}>JS</button>
      </div>
      </div>
    </Ctx.Provider>
  );
}
