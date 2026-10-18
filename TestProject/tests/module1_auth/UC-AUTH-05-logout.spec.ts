import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('UC-AUTH-05: Đăng xuất hệ thống (Logout)', () => {

  test('Đăng xuất thành công, hủy session và chặn truy cập lại Dashboard', async ({ page }) => {
    // 1. Đăng nhập vào hệ thống
    await page.goto('/login');
    await page.getByRole('textbox', { name: 'Email' }).fill('dangquanghoa206@gmail.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/.*dashboard/);

    // 2. Mở User Dropdown menu trên Header
    await page.locator('header').getByText('Admin System').click();

    // 3. Bấm Đăng xuất
    await page.getByRole('button', { name: 'logout Đăng xuất' }).click();

    // 4. Kỳ vọng chuyển hướng ra màn hình ngoài (/login)
    await expect(page).toHaveURL(/.*login/);

    // 5. Kiểm tra bảo mật: Cố gắng quay lại /dashboard phải bị chặn và đẩy về /login
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/.*login/);
  });

});
