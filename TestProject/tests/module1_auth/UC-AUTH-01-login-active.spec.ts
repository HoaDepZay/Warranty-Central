import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('UC-AUTH-01: Đăng nhập thành công với tài khoản active', () => {

  test('Đăng nhập thành công và chuyển hướng đến Dashboard', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/.*login/);

    // 1. Điền thông tin tài khoản hợp lệ
    await page.getByRole('textbox', { name: 'Email' }).fill('dangquanghoa206@gmail.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    
    // 2. Bấm nút Log in
    await page.getByRole('button', { name: 'Log in' }).click();

    // 3. Kỳ vọng chuyển hướng vào /dashboard và hiển thị thông tin User
    await expect(page).toHaveURL(/.*dashboard/);
    await expect(page.locator('header')).toContainText('Admin System');
  });

});
