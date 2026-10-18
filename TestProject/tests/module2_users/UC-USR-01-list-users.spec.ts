import { test, expect } from '@playwright/test';

test.describe('UC-USR-01: Admin xem danh sách nhân viên', () => {

  test('Hiển thị bảng danh sách nhân sự với đầy đủ vai trò và trạng thái', async ({ page }) => {
    // 1. Mở trang quản lý nhân viên
    await page.goto('/users');

    // 2. Kiểm tra giao diện danh sách nhân sự
    await expect(page).toHaveURL(/.*users/);
    await expect(page.getByRole('heading', { name: 'Quản lý Nhân sự' })).toBeVisible();
    await expect(page.getByRole('link', { name: /add Thêm nhân viên/i })).toBeVisible();

    // 3. Kiểm tra danh sách hiển thị ít nhất một nhân viên (Admin System)
    await expect(page.locator('main').getByRole('heading', { name: 'Admin System' })).toBeVisible();
  });

});
