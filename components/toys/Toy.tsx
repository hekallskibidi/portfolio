'use client';
import dynamic from 'next/dynamic';
import { useLayers } from '../Layers';

const toys: Record<string, React.ComponentType> = {
  trashion: dynamic(() => import('./Boat')),
  signify: dynamic(() => import('./Hand')),
  'nonton-yuk': dynamic(() => import('./Phone')),
};

export function Toy({ slug }: { slug: string }) {
  const { css, js } = useLayers();
  const Live = toys[slug];
  return (
    <>
      {css && js && <div className="toy-live"><Live /></div>}
      <p className="toy-off">This one needs both CSS and JavaScript. The rest of the page does not.</p>
    </>
  );
}
