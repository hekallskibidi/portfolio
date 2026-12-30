'use client';
import { site } from '@/content/site';
import { calm } from './calm';
import { Fall } from './Fall';
import { useBrowser, useLayers } from './Layers';

/** After the footer the page has no end: his pictures keep falling for as long as somebody scrolls (components/Fall.tsx moves the page back unseen).
    It needs scripts and motion, so without them the page simply ends with the footer. */
export function Endless() {
  const { css, js } = useLayers(), browser = useBrowser();
  if (!css || !js || !browser || calm()) return null;
  return (
    <div className="endless">
      <div className="endless-in">
        <Fall endless />
        <div className="endless-text">
          <p>Keep scrolling, or write to me.</p>
          <p className="big-mail"><a href={`mailto:${site.email}?subject=Internship`}>{site.email}</a></p>
          <p><a href="#top">Back to the top</a></p>
        </div>
      </div>
    </div>
  );
}
