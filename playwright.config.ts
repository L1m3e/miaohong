import { defineConfig, devices } from '@playwright/test'

const port = 4173

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // 本机的页面，几秒内没反应就是出错了，不用等默认的 30 秒
  timeout: 15_000,
  // 整个页面都坏了的时候，不用等所有测试逐个超时
  maxFailures: process.env.CI ? 0 : 8,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${port}`, actionTimeout: 5000, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // 测的是 build 出来的 dist/，和线上是同一份文件
  webServer: {
    command: `npm run preview -- --port ${port} --strictPort`,
    port,
    reuseExistingServer: false,
  },
})
