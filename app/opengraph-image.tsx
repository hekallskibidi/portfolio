import { ImageResponse } from 'next/og';
import { EYE, letters, path, wide } from '@/components/letters';

export const alt = 'HAIKAL in tall letters, with a burgundy letter I. Student developer, open to internships.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const dynamic = 'force-static'; // drawn once during the build, which plain files on GitHub Pages need

export default function Image() {
  const gap = 16, room = 1104 - gap * 5, all = wide.reduce((a, b) => a + b, 0);
  let x = 0;
  const shapes = letters.map((ch, i) => { const w = (wide[i] / all) * room, at = x; x += w + gap; return <g key={i} transform={`translate(${at} 0)`}><path d={path(ch, w, 420, 60)} fillRule={ch === 'A' ? 'evenodd' : 'nonzero'} fill={i === EYE ? '#93143d' : '#ece7dc'} /></g>; });
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 48, background: '#001d00', color: '#ece7dc' }}>
      <svg width="1104" height="420" viewBox="0 0 1104 420">{shapes}</svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 38 }}><span>Peto Cendekia, student developer</span><span>Open to internships</span></div>
    </div>, size);
}
