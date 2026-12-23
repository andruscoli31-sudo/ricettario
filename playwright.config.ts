import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

const locale = '/opt/pw-browsers/chromium'
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  retries: 0,
  use: {
    baseURL: 'http://localhost:4173/ricettario/',
    launchOptions: existsSync(locale) ? { executablePath: locale } : {},
  },
  projects: [
    { name: 'telefono', use: { viewport: { width: 360, height: 760 }, hasTouch: true, colorScheme: 'light' } },
    { name: 'computer', use: { viewport: { width: 1280, height: 860 }, colorScheme: 'dark' } },
  ],
  webServer: { command: 'npm run preview', url: 'http://localhost:4173/ricettario/', reuseExistingServer: true },
})
