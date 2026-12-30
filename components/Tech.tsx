'use client';
import { useRef, useState, type CSSProperties } from 'react';
import { base, tech } from '@/content/site';
import { useLayers } from './Layers';
import { useTurn } from './useTurn';

const PLACES = 8;
const ORDER = [0, 5, 2, 7, 4, 1, 6, 3]; // neighbours never turn one after the other

/** The tools as a board of coins. Every place has two logos, one on each side, and rolls over downwards where it is, blurred by the speed. Nothing moves to another place.
    With less motion the style sheet gives every logo its own place. */
export function Tech() {
  const { css, js } = useLayers();
  const live = css && js;
  const root = useRef<HTMLUListElement>(null);
  const [count, setCount] = useState(0); // how many times a coin was turned
  useTurn(root, live, 800, () => { if (!root.current!.matches(':hover')) setCount(count + 1); });

  return (
    <div className="tech">
      <h3>Tools I have used</h3>
      <ul ref={root}>
        {tech.map(([src, name], i) => {
          const place = i % PLACES, back = i >= PLACES ? 1 : 0, turns = Math.floor((count + PLACES - 1 - ORDER.indexOf(place)) / PLACES);
          return (
            <li key={src} data-on={turns % 2 === back} style={{ '--c': place, '--flip': turns - back } as CSSProperties}>
              <img src={`${base}/tech/${src}.svg`} width={44} height={44} alt="" fetchPriority="low" />{' '}<span>{name}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
