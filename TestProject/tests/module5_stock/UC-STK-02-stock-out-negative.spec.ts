import { test, expect } from '@playwright/test';

test.describe('UC-STK-02: Xuất kho linh kiện & Bắt lỗi âm kho (Stock Out)', () => {

  test('Xuất kho thành công khi đủ hàng và chặn xuất âm kho khi vượt quá số lượng tồn', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const partName = `Màn hình Test ${uniqueId.slice(-4)}`;

    // 1. Tạo linh kiện mới
    await page.goto('/inventory/create');
    await page.locator('#part_name').fill(partName);
    await page.locator('#part_price').fill('1200000');
    await page.locator('#part_cost_price').fill('900000');
    await page.locator('#part_min_stock').fill('2');
    await page.getByRole('button', { name: /Lưu lại|Lưu/i }).click();
    await expect(page).toHaveURL(/.*inventory\/\d+/);

    // 2. Nhập kho ban đầu 10 đơn vị
    await page.getByRole('button', { name: /Điều chỉnh Tồn Kho|Adjust Stock/i }).click();
    const modal = page.locator('div.fixed.inset-0');
    await expect(modal).toBeVisible();
    await modal.locator('input[type="number"]').fill('10');
    await modal.locator('input[type="text"]').last().fill('Nhập ban đầu 10 cái');
    await modal.getByRole('button', { name: /Xác nhận|Confirm/i }).click();
    await expect(modal).toBeHidden();
    await expect(page.locator('span', { hasText: 'Tổng: 10' })).toBeVisible();

    // 3. Kịch bản A (Happy Path): Xuất kho 4 đơn vị (Đủ tồn kho)
    await page.getByRole('button', { name: /Điều chỉnh Tồn Kho|Adjust Stock/i }).click();
    await expect(modal).toBeVisible();

    // Mở dropdown loại giao dịch và chọn "Xuất kho"
    await modal.locator('button', { hasText: /Nhập kho/i }).click();
    await modal.getByRole('button', { name: /Xuất kho/i }).click();

    // Nhập số lượng 4 và lý do xuất
    await modal.locator('input[type="number"]').fill('4');
    await modal.locator('input[type="text"]').last().fill('Xuất sửa chữa cho khách');
    await modal.getByRole('button', { name: /Xác nhận|Confirm/i }).click();

    // Modal đóng thành công và tồn kho giảm còn 6
    await expect(modal).toBeHidden();
    await expect(page.locator('span', { hasText: 'Tổng: 6' })).toBeVisible();

    // Lịch sử giao dịch ghi nhận -4
    const historyTable = page.locator('table');
    await expect(historyTable.getByText('-4')).toBeVisible();

    // 4. Kịch bản B (Negative Path): Xuất vượt số lượng hiện có (Xuất 50 cái khi chỉ còn 6)
    await page.getByRole('button', { name: /Điều chỉnh Tồn Kho|Adjust Stock/i }).click();
    await expect(modal).toBeVisible();

    await modal.locator('button', { hasText: /Nhập kho/i }).click();
    await modal.getByRole('button', { name: /Xuất kho/i }).click();

    await modal.locator('input[type="number"]').fill('50');
    await modal.locator('input[type="text"]').last().fill('Cố tình xuất vượt tồn kho');
    await modal.getByRole('button', { name: /Xác nhận|Confirm/i }).click();

    // Modal không đóng, hệ thống báo lỗi âm kho
    await expect(modal).toBeVisible();
    await expect(modal.getByText(/Stock in warehouse cannot be negative|Cannot deduct stock|không thể/i)).toBeVisible();

    // Đóng modal và kiểm tra tồn kho vẫn giữ nguyên 6
    await modal.getByRole('button', { name: /Hủy|Cancel/i }).click();
    await expect(modal).toBeHidden();
    await expect(page.locator('span', { hasText: 'Tổng: 6' })).toBeVisible();
  });

});
