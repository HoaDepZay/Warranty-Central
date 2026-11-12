import { test, expect } from '@playwright/test';

test.describe('UC-CRM-03: Cập nhật thông tin khách hàng', () => {

  test('Cập nhật thành công tên và số điện thoại khách hàng', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const originalName = `Khách Cũ ${uniqueId.slice(-4)}`;
    const originalPhone = `09${Math.floor(10000000 + Math.random() * 90000000)}`;
    const updatedName = `Khách Mới ${uniqueId.slice(-4)}`;
    const updatedPhone = `09${Math.floor(10000000 + Math.random() * 90000000)}`;

    // 1. Tạo mới khách hàng trước để đảm bảo tính độc lập dữ liệu
    await page.goto('/customers');
    await page.getByRole('button', { name: /Thêm Khách Hàng/i }).click();

    const modal = page.locator('div.fixed.inset-0');
    await page.getByLabel('Tên khách hàng *').fill(originalName);
    await page.getByLabel('Số điện thoại *').fill(originalPhone);
    await modal.getByRole('button', { name: 'Lưu' }).click();
    await expect(modal).toBeHidden();

    // 2. Tìm dòng khách hàng vừa tạo và bấm nút Sửa (icon edit)
    const row = page.locator('table tbody tr').filter({ hasText: originalName });
    await expect(row).toBeVisible();
    await row.locator('button[title="Sửa"]').click();

    // 3. Modal mở ra ở chế độ Sửa thông tin khách hàng
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('heading', { name: 'Sửa thông tin khách hàng' })).toBeVisible();

    // 4. Cập nhật thông tin mới
    await page.getByLabel('Tên khách hàng *').fill(updatedName);
    await page.getByLabel('Số điện thoại *').fill(updatedPhone);

    // 5. Bấm Lưu
    await modal.getByRole('button', { name: 'Lưu' }).click();
    await expect(modal).toBeHidden();

    // 6. Xác nhận dòng trong bảng đã được cập nhật thông tin mới
    const updatedRow = page.locator('table tbody tr').filter({ hasText: updatedName });
    await expect(updatedRow).toBeVisible();
    await expect(updatedRow).toContainText(updatedPhone);
  });

});
