import { test, expect } from '@playwright/test';

/**
 * =========================================================================================
 * 📌 CẤU HÌNH EMAIL TEST NHÂN VIÊN MỚI
 * -----------------------------------------------------------------------------------------
 * - MẶC ĐỊNH: Để trống '' để Playwright tự sinh email động theo Date.now() (chạy vô hạn lần).
 * - TEST MAIL THẬT: Điền email thật của bạn vào đây (ví dụ: 'dangquanghoa05@gmail.com')
 *   để hệ thống gửi email kích hoạt thật về hòm thư Gmail của bạn.
 * =========================================================================================
 */
const CUSTOM_TEST_EMAIL = '';

test.describe('UC-USR-04: Kích hoạt tài khoản nhân viên qua Token (Set Password & Activate)', () => {

  test('Nhận link kích hoạt, thiết lập mật khẩu mới và đăng nhập thành công', async ({ page, browser }) => {
    const uniqueId = Date.now().toString();
    const testEmail = CUSTOM_TEST_EMAIL || `nhanvien_${uniqueId}@warranty.local`;
    const testName = `KTV Kích Hoạt ${uniqueId.slice(-4)}`;
    const newPassword = 'Password123*';

    // BƯỚC 1: Admin tạo mới nhân viên trên UI
    await page.goto('/users/create');
    await page.getByRole('textbox', { name: 'Họ tên' }).fill(testName);
    await page.getByRole('textbox', { name: 'Email' }).fill(testEmail);

    const submitBtn = page.getByRole('button', { name: 'Lưu lại' });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    // Chờ hệ thống tạo xong và quay về trang danh sách nhân viên
    await expect(page).toHaveURL(/.*users/, { timeout: 15000 });
    await expect(page.getByText(testName)).toBeVisible({ timeout: 10000 });

    // BƯỚC 2: Tự động lấy Link kích hoạt từ Local Helper Endpoint
    const res = await page.request.get(`/_test/activation-link?email=${encodeURIComponent(testEmail)}`);
    expect(res.ok()).toBeTruthy();
    const { link } = await res.json();
    expect(link).toContain('/activate/');

    // BƯỚC 3: Mở link kích hoạt trong một cửa sổ khách hoàn toàn mới (mô phỏng nhân viên mở mail)
    const guestContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guestContext.newPage();

    await guestPage.goto(link);
    await expect(guestPage).toHaveURL(/.*activate/);
    await expect(guestPage.getByText('Vui lòng thiết lập mật khẩu của bạn để kích hoạt tài khoản.')).toBeVisible();

    // BƯỚC 4: Nhân viên thiết lập mật khẩu mới
    await guestPage.getByLabel('Password', { exact: true }).fill(newPassword);
    await guestPage.locator('input[name="password_confirmation"]').fill(newPassword);

    const activateBtn = guestPage.getByRole('button', { name: 'Kích hoạt tài khoản' });
    await expect(activateBtn).toBeEnabled();
    await activateBtn.click();

    // BƯỚC 5: Kiểm tra thông báo kích hoạt thành công và chuyển về trang Login
    await expect(guestPage).toHaveURL(/.*login/);
    await expect(guestPage.getByText('Tài khoản đã được kích hoạt thành công. Vui lòng đăng nhập.')).toBeVisible();

    // BƯỚC 6: Đăng nhập thử bằng tài khoản và mật khẩu mới thiết lập
    await guestPage.getByRole('textbox', { name: 'Email' }).fill(testEmail);
    await guestPage.getByRole('textbox', { name: 'Password' }).fill(newPassword);
    await guestPage.getByRole('button', { name: 'Log in' }).click();

    // Xác nhận đã đăng nhập thành công vào Dashboard
    await expect(guestPage).toHaveURL(/.*dashboard/);
    await expect(guestPage.locator('header')).toContainText(testName);

    await guestContext.close();
  });

});
