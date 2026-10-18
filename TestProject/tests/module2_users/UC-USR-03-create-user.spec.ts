import { test, expect } from '@playwright/test';

test.describe('UC-USR-03: Admin tạo mới nhân viên', () => {

  test('Tạo thành công nhân viên mới ở trạng thái chờ kích hoạt', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const testName = `Nhân viên Mới ${uniqueId.slice(-4)}`;
    const testEmail = `nhanvien_${uniqueId}@warranty.local`;

    await page.goto('/users/create');
    await expect(page).toHaveURL(/.*users\/create/);

    await page.getByRole('textbox', { name: 'Họ tên' }).fill(testName);
    await page.getByRole('textbox', { name: 'Email' }).fill(testEmail);

    const submitBtn = page.getByRole('button', { name: 'Lưu lại' });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    // Chờ tạo xong và chuyển hướng về danh sách nhân viên
    await expect(page).toHaveURL(/.*users/, { timeout: 15000 });
    await expect(page.getByText(testName)).toBeVisible({ timeout: 10000 });
  });

  test('Bắt lỗi khi bỏ trống trường bắt buộc', async ({ page }) => {
    await page.goto('/users/create');

    // Không điền gì và bấm Lưu lại
    const submitBtn = page.getByRole('button', { name: 'Lưu lại' });
    await submitBtn.click();

    // Form HTML5 / Inertia validation bắt lỗi
    await expect(page).toHaveURL(/.*users\/create/);
  });

  test('Chặn tạo tài khoản khi email đã tồn tại trong hệ thống', async ({ page }) => {
    await page.goto('/users/create');

    // Thử dùng lại email của Admin System
    await page.getByRole('textbox', { name: 'Họ tên' }).fill('User Trùng Email');
    await page.getByRole('textbox', { name: 'Email' }).fill('dangquanghoa206@gmail.com');

    const submitBtn = page.getByRole('button', { name: 'Lưu lại' });
    await submitBtn.click();

    // Hệ thống phải hiển thị thông báo lỗi trùng lặp
    await expect(page.getByText(/email has already been taken|đã được sử dụng/i)).toBeVisible();
  });

});
