import type { NextConfig } from 'next';

const base = process.env.NEXT_PUBLIC_BASE; // set for GitHub Pages only: plain files, inside a folder

// The styles travel inside the page, so the greeting shows without waiting for a second download.
export default { experimental: { inlineCss: true }, ...(base && { output: 'export', basePath: base }) } satisfies NextConfig;
