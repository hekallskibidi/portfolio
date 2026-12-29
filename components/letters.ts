// H A I K A L is all straight strokes, so each letter can be any width without its strokes getting fatter.
export const letters = [...'HAIKAL'], wide = [1, 1.16, 0.36, 1.06, 1.16, 0.84], EYE = 2;

export function path(ch: string, w: number, h: number, t: number) {
  const b = t * 0.8, m = (h - b) / 2;
  if (ch === 'H') return `M0 0H${t}V${m}H${w - t}V0H${w}V${h}H${w - t}V${m + b}H${t}V${h}H0Z`;
  if (ch === 'L') return `M0 0H${t}V${h - b}H${w}V${h}H0Z`;
  if (ch === 'I') return `M0 0H${w}V${h}H0Z`;
  if (ch === 'K') {
    const s = t * 1.12, foot = h * 0.66, y = h * 0.34, low = w - ((w - t) * y) / foot;
    return `M0 0H${t}V${h}H0ZM${w - s} 0H${w}L${t} ${foot}V${Math.max(0, (foot * (w - s - t)) / (w - t))}ZM${low - s} ${y}H${low}L${w} ${h}H${w - s}Z`;
  }
  const s = t * 1.06, run = (w / 2 - s / 2) / h, c1 = h * 0.2, c2 = c1 + b, tip = (w / 2 - s) / run;
  const hole = tip > c2 ? `M${s + run * c2} ${h - c2}L${w / 2} ${h - tip}L${w - s - run * c2} ${h - c2}Z` : '';
  return `M0 ${h}L${w / 2 - s / 2} 0H${w / 2 + s / 2}L${w} ${h}H${w - s}L${w - s - run * c1} ${h - c1}H${s + run * c1}L${s} ${h}Z${hole}`;
}
