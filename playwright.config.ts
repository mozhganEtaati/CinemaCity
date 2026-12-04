import { defineConfig } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const fixtureEnv = { TMDB_API_BASE_URL: `http://127.0.0.1:3031/${randomUUID()}/3`, TMDB_READ_ACCESS_TOKEN: 'cinemacity-fixture-credential', TMDB_API_KEY: '', TMDB_LANGUAGE: 'fa-IR', TMDB_FALLBACK_LANGUAGE: 'en-US' };

export default defineConfig({
  testDir: './tests',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:3030', channel: process.env.PLAYWRIGHT_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined) },
  webServer: [
    { command: 'node tests/tmdb-fixture.mjs', port: 3031, reuseExistingServer: false },
    {
      command: 'npm run start -- --hostname 127.0.0.1 --port 3030',
      port: 3030,
      reuseExistingServer: false,
      env: { ...fixtureEnv, TMDB_INCLUDE_ADULT: 'true' },
    },
    {
      command: 'npm run start -- --hostname 127.0.0.1 --port 3032',
      port: 3032,
      reuseExistingServer: false,
      env: { ...fixtureEnv, TMDB_INCLUDE_ADULT: 'false' },
    },
  ],
});
