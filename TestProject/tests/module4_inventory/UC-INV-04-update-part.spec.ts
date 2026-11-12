import { test, expect } from '@playwright/test';

test.describe('UC-INV-04: Cập nhật thông tin linh kiện kho', () => {

  test('Cập nhật thành công tên và giá bán của linh kiện', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const originalName = `Pin Laptop Cũ ${uniqueId.slice(-4)}`;
    const updatedName = `Pin Laptop Mới ${uniqueId.slice(-4)}`;
    const updatedPrice = '950000';

    // 1. Tạo linh kiện ban đầu
    await page.goto('/inventory/create');
    await page.locator('#part_name').fill(originalName);
    await page.locator('#part_price').fill('800000');
    await page.locator('#part_cost_price').fill('600000');
    await page.locator('#part_min_stock').fill('5');
    await page.getByRole('button', { name: /Lưu linh kiện|Lưu/i }).click();

    // 2. Chờ đến trang chi tiết
    await expect(page).toHaveURL(/.*inventory\/\d+/);
    await expect(page.getByText(originalName)).toBeVisible();

    // 3. Bấm nút Chỉnh sửa trên trang chi tiết
    await page.getByRole('link', { name: /Chỉnh sửa|Sửa/i }).click();
    await expect(page).toHaveURL(/.*inventory\/\d+\/edit/);

    // 4. Cập nhật thông tin mới
    await page.locator('#part_name').fill(updatedName);
    await page.locator('#part_price').fill(updatedPrice);

    // 5. Bấm Cập nhật linh kiện
    const updateBtn = page.getByRole('button', { name: /Cập nhật|Lưu/i });
    await expect(updateBtn).toBeEnabled();
    await updateBtn.click();

    // 6. Quay lại màn hình chi tiết và xác nhận thông tin đã thay đổi
    await expect(page).toHaveURL(/.*inventory\/\d+/);
    await expect(page.getByText(updatedName)).toBeVisible();
  });

});
