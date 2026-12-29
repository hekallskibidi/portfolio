'use client';
import { useRef } from 'react';
import { projects, summary } from '@/content/projects';
import { base, site } from '@/content/site';
import { Roll } from './Roll';

/** Everything a recruiter needs, on one screen. The button has inline styles so it survives without CSS. */
export function Recruiter() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current!.close();
  return (
    <>
      <button type="button" onClick={() => dialog.current!.showModal()} aria-haspopup="dialog"
        style={{ font: '700 14px/1 Arial, sans-serif', minHeight: 46, padding: '0 14px', background: '#400016', color: '#ece7dc', border: '1px solid #ece7dc55', borderRadius: 6, cursor: 'pointer', pointerEvents: 'auto' }}>
        For recruiters
      </button>
      <dialog ref={dialog} className="recruiter" aria-labelledby="recruiter-title" style={{ pointerEvents: 'auto' }}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className="recruiter-in">
          <button type="button" className="close" onClick={close}>Close</button>
          <h2 id="recruiter-title">{site.name}</h2>
          <p className="lead">Student developer, open to internships.</p>
          <p className="ways">
            <a className="btn metal" href={`mailto:${site.email}?subject=Internship`}><Roll>{site.email}</Roll></a>{' '}
            {site.cv && <a className="btn" href={site.cv}><Roll>Download CV</Roll></a>}{' '}
            <a className="btn" href={site.github}><Roll>GitHub</Roll></a>{' '}
            {site.linkedin && <a className="btn" href={site.linkedin}><Roll>LinkedIn</Roll></a>}
          </p>
          <dl>
            {summary.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <ul>
            {projects.slice(0, 3).map((p) => (
              <li key={p.slug}><a href={`${base}/work/${p.slug}`}>{p.name}</a> <span>{p.line}</span></li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
