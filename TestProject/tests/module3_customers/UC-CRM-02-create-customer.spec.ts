import { test, expect } from '@playwright/test';

test.describe('UC-CRM-02: Thêm mới khách hàng (Validation & Success)', () => {

  test('Thêm mới khách hàng thành công với dữ liệu hợp lệ', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const customerName = `Khách Test ${uniqueId.slice(-4)}`;
    const customerPhone = `09${Math.floor(10000000 + Math.random() * 90000000)}`;
    const customerEmail = `khach_${uniqueId}@gmail.com`;

    // 1. Mở trang khách hàng
    await page.goto('/customers');

    // 2. Bấm nút Thêm Khách Hàng để mở modal
    await page.getByRole('button', { name: /Thêm Khách Hàng/i }).click();

    const modal = page.locator('div.fixed.inset-0');
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('heading', { name: 'Thêm khách hàng mới' })).toBeVisible();

    // 3. Điền thông tin khách hàng qua getByLabel
    await page.getByLabel('Tên khách hàng *').fill(customerName);
    await page.getByLabel('Số điện thoại *').fill(customerPhone);
    await page.getByLabel('Email').fill(customerEmail);

    // 4. Bấm Lưu
    const saveBtn = modal.getByRole('button', { name: 'Lưu' });
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    // 5. Kiểm tra modal đã đóng và khách hàng mới xuất hiện trong bảng
    await expect(modal).toBeHidden();
    const newRow = page.locator('table tbody tr').filter({ hasText: customerName });
    await expect(newRow).toBeVisible();
    await expect(newRow).toContainText(customerPhone);
  });

  test('Kiểm tra validation khi bỏ trống trường bắt buộc', async ({ page }) => {
    await page.goto('/customers');
    await page.getByRole('button', { name: /Thêm Khách Hàng/i }).click();

    const modal = page.locator('div.fixed.inset-0');
    await expect(modal).toBeVisible();

    // Bấm lưu luôn khi chưa nhập gì
    const saveBtn = modal.getByRole('button', { name: 'Lưu' });
    await saveBtn.click();

    // Modal vẫn mở do HTML5 validation / form validation ngăn chặn submit
    await expect(modal).toBeVisible();
  });

});
