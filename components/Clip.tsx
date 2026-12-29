'use client';
import { useEffect, useRef } from 'react';
import { calm } from './calm';

/** Real footage. It plays while you look at it; with less motion it waits for you to press play. */
export function Clip({ src, poster, width, height, label }: { src: string; poster: string; width: number; height: number; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current!;
    if (calm()) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.4 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={video} src={src} poster={poster} width={width} height={height} aria-label={label} controls muted loop playsInline preload="none" style={{ maxWidth: '100%', height: 'auto' }} />;
}
