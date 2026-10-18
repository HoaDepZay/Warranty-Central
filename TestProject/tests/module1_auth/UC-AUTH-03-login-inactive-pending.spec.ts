import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('UC-AUTH-03: Chặn đăng nhập với tài khoản chưa kích hoạt (pending) hoặc bị khóa (inactive)', () => {

  test('Chặn tài khoản Inactive và hiển thị thông báo lỗi', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('textbox', { name: 'Email' }).fill('inactive_user@test.local');
    await page.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    await page.getByRole('button', { name: 'Log in' }).click();

    await expect(page).toHaveURL(/.*login/);
    await expect(page.getByText('Tài khoản của bạn chưa được kích hoạt hoặc đã bị khóa.')).toBeVisible();
  });

  test('Chặn tài khoản Pending và hiển thị thông báo lỗi', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('textbox', { name: 'Email' }).fill('pending_user@test.local');
    await page.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    await page.getByRole('button', { name: 'Log in' }).click();

    await expect(page).toHaveURL(/.*login/);
    await expect(page.getByText('Tài khoản của bạn chưa được kích hoạt hoặc đã bị khóa.')).toBeVisible();
  });

});
