'use client';
import { useMemo } from 'react';
import { shows } from '@/content/projects';
import { rules } from '@/content/site';
import { Drawing } from './Drawing';
import { glove } from './engrave';
import { useBrowser, useLayers } from './Layers';
import { Name } from './Name';
import { voyage } from './sea';

/** The moving picture of a project. */
export function Art({ slug }: { slug: string }) {
  const { css, js } = useLayers(), browser = useBrowser();
  const columns = useMemo(() => [0, 1, 2].map((n) => shows.filter((_, i) => i % 3 === n)), []);
  const boat = useMemo(voyage, []);
  if (!css || !js) return null;
  if (slug === 'trashion') return <div className="art"><Drawing draw={boat} label="Line drawing: a small robot boat finds a plastic cup on the water and drives to it" /></div>;
  if (slug === 'signify') return <div className="art"><Drawing draw={glove} label="Line drawing: a glove changes hand signs while five signal lines follow its fingers" /></div>;
  if (slug === 'nonton-yuk') return (
    <div className="art posters" aria-hidden="true">
      {columns.map((c, n) => (
        <div key={n} className="strip">{(browser ? [...c, ...c, ...c, ...c] : c).map((s, i) => <span key={i} className={`k${(i + n) % 3}`}><b>{s.name}</b><i>{s.year}</i></span>)}</div>
      ))}
    </div>
  );
  return (
    <div className="art window" aria-hidden="true">
      <div className="pane"><Name force={1.4} /></div>
      <ol>{rules.slice(0, 5).map((r, i) => <li key={r} style={{ '--i': i } as React.CSSProperties}><code>{r}</code></li>)}</ol>
    </div>
  );
}
