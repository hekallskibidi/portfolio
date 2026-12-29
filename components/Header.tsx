'use client';
import { useEffect, useRef, useState } from 'react';
import { base, nav } from '@/content/site';
import { calm } from './calm';
import { useLayers } from './Layers';

const items = [...nav, { id: 'contact', label: 'Contact' }];

/** Desktop: a bar with a focus frame. The link nearest to the pointer is sharp, the others blur.
    Without a pointer the frame rests on the section you are in. Phone: a panel that opens out of the bar. */
export function Header({ home = true, current = 'work' }: { home?: boolean; current?: string }) {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const shown = useRef(false);
  const [active, setActive] = useState('');
  const [hot, setHot] = useState('');
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const target = hot || active;

  useEffect(() => {
    if (!live) { setActive(''); setHot(''); setOpen(false); return; }
    const mq = matchMedia('(max-width: 809px)');
    const media = () => { setMobile(mq.matches); setOpen(false); setHot(''); };
    media();
    mq.addEventListener('change', media);
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = innerHeight * 0.4;
      // Only the section under the line counts, so chapters without a link leave the bar at rest.
      setActive(items.find((n) => {
        const r = document.getElementById(n.id)?.getBoundingClientRect();
        return r && r.top <= line && r.bottom > line;
      })?.id ?? (home ? '' : current));
    };
    const queue = () => { raf ||= requestAnimationFrame(update); };
    update();
    addEventListener('scroll', queue, { passive: true });
    return () => { mq.removeEventListener('change', media); removeEventListener('scroll', queue); cancelAnimationFrame(raf); };
  }, [live, home, current]);

  useEffect(() => {
    const f = frame.current;
    if (!f) return;
    const place = () => {
      const word = root.current!.querySelector<HTMLElement>(`[data-id="${target}"] span`);
      if (!word || !word.offsetWidth) { f.style.opacity = '0'; shown.current = false; return; }
      let x = 0, y = 0;
      for (let el: HTMLElement | null = word; el && el !== root.current; el = el.offsetParent as HTMLElement | null) { x += el.offsetLeft; y += el.offsetTop; }
      const enter = !shown.current;
      if (enter) f.style.transition = 'opacity .2s'; // Appear in place; only glide between links.
      f.style.translate = `${x - 10}px ${y - 7}px`;
      f.style.width = `${word.offsetWidth + 20}px`;
      f.style.height = `${word.offsetHeight + 14}px`;
      f.style.opacity = '1';
      if (enter) {
        void f.offsetWidth;
        f.style.transition = '';
        if (!calm()) f.animate([{ scale: 1.18 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
      shown.current = true;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(root.current!);
    return () => ro.disconnect();
  }, [target, live]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    const down = (e: PointerEvent) => { if (!root.current!.contains(e.target as Node)) setOpen(false); };
    addEventListener('keydown', key);
    addEventListener('pointerdown', down);
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', down); };
  }, [open]);

  const nearest = (e: React.PointerEvent) => {
    if (!live || mobile || e.pointerType === 'touch') return;
    let best = '', far = Infinity;
    root.current!.querySelectorAll<HTMLElement>('[data-id]').forEach((a) => {
      const r = a.getBoundingClientRect(), d = Math.abs(e.clientX - r.x - r.width / 2);
      if (d < far) { far = d; best = a.dataset.id!; }
    });
    setHot(best);
  };
  const state = (id: string) => (live && hot ? (hot === id ? 'on' : 'off') : active === id ? 'on' : undefined);

  return (
    <header ref={root} data-open={open} onPointerMove={nearest} onPointerLeave={() => setHot('')}
      onFocus={(e) => { const id = (e.target as HTMLElement).dataset.id; if (id && live && !mobile && e.target.matches(':focus-visible')) setHot(id); }}
      onBlur={() => setHot('')}>
      <a className="logo" href={home ? '#top' : `${base}/`} data-id="home" data-focus={state('home')}><span>Haikal</span></a>
      {live && (
        <button ref={button} type="button" className="menu" aria-expanded={open} aria-controls="nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          <i /><i /><b>Menu</b>
        </button>
      )}
      <nav id="nav" aria-label="Main" inert={live && mobile && !open}>
        <ul onClick={() => setOpen(false)}>
          {items.map((n, i) => (
            <li key={n.id} style={{ '--i': i } as React.CSSProperties}>
              <a href={`${home || n.id === 'contact' ? '' : `${base}/`}#${n.id}`} data-id={n.id} data-focus={state(n.id)} aria-current={active === n.id ? 'true' : undefined}>
                <span>{n.label}</span>
                {css && <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><circle cx="16" cy="16" r="15.5" fill="none" stroke="currentColor" strokeOpacity=".25" /><path d="m12 20 8-8M13.5 12H20v6.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {live && <span ref={frame} className="focus-frame" aria-hidden="true" />}
    </header>
  );
}
