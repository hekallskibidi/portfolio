import type { NextConfig } from 'next';

// The styles travel inside the page, so the greeting shows without waiting for a second download.
export default { experimental: { inlineCss: true } } satisfies NextConfig;
