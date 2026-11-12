import { test, expect } from '@playwright/test';

test.describe('UC-CRM-01: Xem danh sách khách hàng kèm thống kê giao dịch', () => {

  test('Hiển thị bảng danh sách khách hàng và điều hướng chi tiết', async ({ page }) => {
    // 1. Mở trang quản lý khách hàng
    await page.goto('/customers');
    await expect(page).toHaveURL(/.*customers/);

    // 2. Kiểm tra tiêu đề trang và nút Thêm Khách Hàng
    await expect(page.getByRole('heading', { name: 'Danh sách Khách Hàng' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Thêm Khách Hàng/i })).toBeVisible();

    // 3. Kiểm tra các cột tiêu đề bảng
    const table = page.locator('table');
    await expect(table).toBeVisible();
    await expect(table.getByText('Họ và tên')).toBeVisible();
    await expect(table.getByText('Điện thoại')).toBeVisible();
    await expect(table.getByText('Email')).toBeVisible();
    await expect(table.getByText('Đơn BH')).toBeVisible();
    await expect(table.getByText('Đơn Mua')).toBeVisible();
    await expect(table.getByText('Thao tác')).toBeVisible();

    // 4. Kiểm tra có ít nhất 1 khách hàng trong danh sách
    const firstRow = table.locator('tbody tr').first();
    await expect(firstRow).toBeVisible();

    // 5. Kiểm tra nút xem chi tiết hoạt động
    await firstRow.locator('a[title="Chi tiết"]').click();

    // Chuyển hướng đến trang Chi tiết Khách Hàng
    await expect(page).toHaveURL(/.*customers\/\d+/, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Chi tiết Khách Hàng' })).toBeVisible();
    await expect(page.getByRole('main').getByText('Đơn bảo hành')).toBeVisible();
  });

});
