export const LETTERS = ' .:-;=+<>{}*#%@'; // from dark to bright

/** How bright each pixel of a small cut-out picture is, 0 to 1, or -1 where there is no figure.
    `soft` is the same picture, blurred: each pixel is compared with it, so eyes, hair and the folds of a black suit survive in few characters. */
export function tones(px: Uint8ClampedArray, soft: Uint8ClampedArray) {
  const light = (p: Uint8ClampedArray, i: number) => (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255;
  return Float32Array.from({ length: px.length / 4 }, (_, i) => {
    if (px[i * 4 + 3] < 110) return -1;
    const l = light(px, i * 4), near = light(soft, i * 4);
    return Math.min(1, Math.max(0.08, 0.05 + 0.84 * l ** 0.9 + (l - near) * (1.35 + 3.2 * Math.max(0, 0.35 - near) / 0.35)));
  });
}
