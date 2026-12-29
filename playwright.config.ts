import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  workers: 1, // shortcut: this PC runs out of memory with parallel browsers, raise once the page file is on
  use: { baseURL: 'http://localhost:3100' },
  // On its own and first: some laptops reset the graphics card when two test browsers share it.
  projects: [{ name: 'graphics card', grep: /with a graphics card/ }, { name: 'page', grepInvert: /with a graphics card/ }],
  webServer: { command: 'npm run build && npx next start -p 3100', url: 'http://localhost:3100', reuseExistingServer: true, timeout: 180_000 },
});
