import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'html',

  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:8000',
    trace: 'on-first-retry',
  },

  projects: [
    // Project 1: Chạy file setup đăng nhập đầu tiên
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },

    // Project 2: Trình duyệt chạy test chính (chờ setup hoàn thành và dùng session đã lưu)
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: '.auth/user.json', // Tự động nạp session đã đăng nhập
      },
      dependencies: ['setup'], // Bắt buộc chạy setup trước
    },
  ],
});