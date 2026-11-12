import { test, expect } from '@playwright/test';

test.describe('UC-STK-03: Chuyển kho đơn lẻ (Single Part Transfer)', () => {

  test('Chuyển linh kiện từ Kho nguồn sang Kho đích thành công', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const partName = `CPU Intel Test ${uniqueId.slice(-4)}`;

    // 1. Tạo linh kiện mới
    await page.goto('/inventory/create');
    await page.locator('#part_name').fill(partName);
    await page.locator('#part_price').fill('3500000');
    await page.locator('#part_cost_price').fill('2800000');
    await page.locator('#part_min_stock').fill('2');
    await page.getByRole('button', { name: /Lưu lại|Lưu/i }).click();
    await expect(page).toHaveURL(/.*inventory\/\d+/);

    // 2. Nhập 10 đơn vị vào kho mặc định (Kho Tổng TP.HCM)
    await page.getByRole('button', { name: /Điều chỉnh Tồn Kho|Adjust Stock/i }).click();
    const modal = page.locator('div.fixed.inset-0');
    await expect(modal).toBeVisible();
    await modal.locator('input[type="number"]').fill('10');
    await modal.locator('input[type="text"]').last().fill('Nhập 10 CPU vào kho nguồn');
    await modal.getByRole('button', { name: /Xác nhận|Confirm/i }).click();
    await expect(modal).toBeHidden();
    await expect(page.locator('span', { hasText: 'Tổng: 10' })).toBeVisible();

    // 3. Thực hiện chuyển 3 đơn vị sang kho khác
    await page.getByRole('button', { name: /Điều chỉnh Tồn Kho|Adjust Stock/i }).click();
    await expect(modal).toBeVisible();

    // Chọn loại giao dịch: "Chuyển kho (Transfer)"
    await modal.locator('button', { hasText: /Nhập kho/i }).click();
    await modal.getByRole('button', { name: /Chuyển kho/i }).click();

    // Điền số lượng cần chuyển (3 đơn vị)
    await modal.locator('input[type="number"]').fill('3');

    // Chọn kho đích (Đến Kho) - ban đầu hiển thị nút "Chọn..."
    const toWarehouseBtn = modal.locator('button', { hasText: /Chọn\.\.\./i });
    await toWarehouseBtn.click();
    
    // Chọn kho đích khả dụng đầu tiên trong danh sách thả xuống
    const toWarehouseOption = modal.locator('ul li button:not([disabled])').first();
    await toWarehouseOption.click();

    // Ghi chú lý do điều chuyển
    await modal.locator('input[type="text"]').last().fill('Điều chuyển sang chi nhánh');
    await modal.getByRole('button', { name: /Xác nhận|Confirm/i }).click();

    // 4. Modal đóng thành công
    await expect(modal).toBeHidden();

    // 5. Kiểm tra tổng tồn kho không đổi (vẫn là 10)
    await expect(page.locator('span', { hasText: 'Tổng: 10' })).toBeVisible();

    // 6. Kiểm tra bảng lịch sử giao dịch ghi nhận giao dịch chuyển kho
    const historyTable = page.locator('table');
    await expect(historyTable.getByText(/Chuyển kho/i).first()).toBeVisible();
    await expect(historyTable.getByText(/→/).first()).toBeVisible();
  });

});
