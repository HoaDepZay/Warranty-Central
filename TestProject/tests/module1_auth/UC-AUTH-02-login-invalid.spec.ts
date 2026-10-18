import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('UC-AUTH-02: Từ chối đăng nhập khi sai thông tin xác thực', () => {

  test('Hiển thị thông báo lỗi khi nhập sai mật khẩu', async ({ page }) => {
    await page.goto('/login');

    // 1. Điền thông tin sai mật khẩu
    await page.getByRole('textbox', { name: 'Email' }).fill('dangquanghoa206@gmail.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('WrongPassword999*');

    // 2. Bấm nút Log in
    await page.getByRole('button', { name: 'Log in' }).click();

    // 3. Kỳ vọng vẫn ở trang login và hiển thị thông báo lỗi xác thực
    await expect(page).toHaveURL(/.*login/);
    await expect(page.getByText('These credentials do not match our records.')).toBeVisible();
  });

});
