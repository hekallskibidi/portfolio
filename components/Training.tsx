'use client';
import { useRef, useState, type CSSProperties } from 'react';
import { devfest, training } from '@/content/life';
import { base } from '@/content/site';
import { useLayers } from './Layers';
import { useTurn } from './useTurn';

const file = (href: string) => (href.startsWith('/') ? base + href : href);
const papers = [
  ...training.flatMap((t) => (t.paper ? [{ ...t.paper, img: `/certificates/${t.paper.src}.webp` }] : [])),
  { name: 'DevFest', href: devfest.verify, img: '/devfest/certificate.webp' },
];

/** Courses next to a folder with the certificates. They come out of it in turns, and the course each one belongs to lights up. */
export function Training() {
  const { css, js } = useLayers();
  const live = css && js;
  const [out, setOut] = useState(0);
  const folder = useRef<HTMLDivElement>(null), held = useRef(false);
  useTurn(folder, live, 2800, () => { if (!held.current) setOut((n) => (n + 1) % papers.length); });
  const hold = (name?: string) => { const n = papers.findIndex((p) => p.name === name); if (n < 0) return; held.current = true; setOut(n); };
  const free = () => { held.current = false; };

  return (
    <section id="training" className="training" aria-labelledby="training-title">
      <h2 id="training-title">Courses and competitions</h2>
      <ul>
        {training.map((t) => (
          <li key={t.title} className="rise" data-on={live && t.paper?.name === papers[out].name} onPointerEnter={() => hold(t.paper?.name)} onPointerLeave={free} onFocus={() => hold(t.paper?.name)} onBlur={free}>
            <h3>{t.title}</h3><p className="where">{t.place}</p>{t.text && <p>{t.text}</p>}
            {t.paper && (
              <a href={file(t.paper.href)} target="_blank" rel="noreferrer">
                <span>See the {t.paper.name} certificate</span>
                <img src={`${base}/certificates/${t.paper.src}.webp`} width={1600} height={1132} fetchPriority="low" alt="" style={{ width: 280, height: 'auto' }} />
              </a>
            )}
          </li>
        ))}
      </ul>
      {live && (
        <div className="folder" ref={folder} aria-hidden="true" onPointerEnter={() => { held.current = true; }} onPointerLeave={free}>
          <i className="back" />
          {papers.map((p, i) => (
            <a key={p.name} href={file(p.href)} target="_blank" rel="noreferrer" tabIndex={-1} data-out={i === out} style={{ '--n': (i - out + papers.length) % papers.length } as CSSProperties} onPointerEnter={() => setOut(i)}>
              <img src={base + p.img} width={1600} height={1132} fetchPriority="low" alt="" />
            </a>
          ))}
          <div className="front"><span>Certificates</span><span>{papers[out].name}</span></div>
        </div>
      )}
    </section>
  );
}
