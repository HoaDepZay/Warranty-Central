import { test, expect } from '@playwright/test';

test.describe('UC-USR-02: Phân quyền truy cập trang User (Chặn Non-Admin)', () => {

  test('Kỹ thuật viên (Technician) bị chặn 403 Forbidden khi cố vào /users', async ({ browser }) => {
    // Tạo context trình duyệt riêng cho Technician (chưa đăng nhập sẵn)
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const techPage = await context.newPage();

    // 1. Đăng nhập với tài khoản Kỹ thuật viên (Technician)
    await techPage.goto('/login');
    await techPage.getByRole('textbox', { name: 'Email' }).fill('hoahelicorp1124@gmail.com');
    await techPage.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    await techPage.getByRole('button', { name: 'Log in' }).click();
    await expect(techPage).toHaveURL(/.*dashboard/);

    // 2. Cố tình truy cập trực tiếp vào route Quản trị nhân viên (/users)
    const response = await techPage.goto('/users');

    // 3. Kỳ vọng hệ thống chặn với mã lỗi HTTP 403 Forbidden
    expect(response?.status()).toBe(403);
    await expect(techPage.getByText(/Bạn không có quyền truy cập khu vực này/i)).toBeVisible();

    await context.close();
  });

});
