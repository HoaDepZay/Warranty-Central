import { test as setup, expect } from '@playwright/test';

const authFile = '.auth/user.json';

setup('authenticate', async ({ page }) => {
  // 1. Mở trang đăng nhập
  await page.goto('/login');

  // 2. Điền thông tin đăng nhập
  await page.getByRole('textbox', { name: 'Email' }).fill('dangquanghoa206@gmail.com');
  await page.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
  await page.getByRole('button', { name: 'Log in' }).click();

  // 3. Đợi cho đến khi hệ thống đăng nhập thành công và chuyển trang
  // Ví dụ: Đợi cho link Đơn bảo hành hoặc Dashboard xuất hiện
  await expect(page.getByRole('link', { name: 'handyman Đơn bảo hành' })).toBeVisible({ timeout: 10000 });

  // 4. Lưu toàn bộ Cookie / LocalStorage vào file
  await page.context().storageState({ path: authFile });
});