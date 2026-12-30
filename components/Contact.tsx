'use client';
import { useState } from 'react';
import { base, site } from '@/content/site';
import { Cursors } from './Cursors';
import { Drawing } from './Drawing';
import { Endless } from './Endless';
import { silk } from './engrave';
import { Fall } from './Fall';
import { useLayers } from './Layers';
import { Name } from './Name';

export function Contact() {
  const { css, js } = useLayers();
  const live = css && js;
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(site.email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }, () => {});
  return (
    <>
    <footer id="contact" className="contact">
      {live && <Drawing className="silk" draw={silk} />}
      {live && <Fall />}
      <h2><Cursors text="I am looking for an internship." picks={['internship.', 'looking']} /></h2>
      <p className="contact-lead">I can start now, in Jakarta or a city around it. Write to me and I will answer.</p>
      <p className="mail">
        <a href={`mailto:${site.email}?subject=Internship`}>{site.email}</a>{' '}
        {live && <button type="button" className="btn" onClick={copy}><span key={String(copied)} className="said">{copied ? <><svg viewBox="0 0 14 12" width="14" height="12" aria-hidden="true"><path d="M1 6.5 5 10.5 13 1.5" pathLength="1" /></svg>Copied</> : 'Copy'}</span></button>}
      </p>
      <p className="links">
        <a href={site.github}>GitHub</a>{' '}
        {site.linkedin && <a href={site.linkedin}>LinkedIn</a>}{' '}
        {site.cv && <a href={site.cv}>Download CV</a>}{' '}
        <a href={`${base}/lab`}>Take the effects apart</a>
      </p>
      {live && <div className="sign"><Name /></div>}
    </footer>
    <Endless />
    </>
  );
}
