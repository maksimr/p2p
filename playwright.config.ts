import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.test.ts',
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 5175 --strictPort', port: 5175 },
  use: {
    baseURL: 'http://127.0.0.1:5175',
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  },
})
