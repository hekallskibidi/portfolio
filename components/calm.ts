/** True when the visitor's system asks for less motion and they never opened it with ?motion=on (app/layout.tsx). */
export const calm = () => document.documentElement.dataset.motion !== 'on' && matchMedia('(prefers-reduced-motion: reduce)').matches;
