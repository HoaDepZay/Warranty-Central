import { test, expect } from '@playwright/test';

test.describe('UC-STK-01: Nhập kho linh kiện (Stock In)', () => {

  test('Nhập kho linh kiện thành công và cập nhật số lượng tồn kho', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const partName = `Pin Laptop Test ${uniqueId.slice(-4)}`;
    const importQty = 15;
    const note = `Nhập lô hàng mới ${uniqueId.slice(-4)}`;

    // 1. Tạo linh kiện mới để đảm bảo tồn kho ban đầu bằng 0
    await page.goto('/inventory/create');
    await page.locator('#part_name').fill(partName);
    await page.locator('#part_price').fill('450000');
    await page.locator('#part_cost_price').fill('300000');
    await page.locator('#part_min_stock').fill('5');
    await page.getByRole('button', { name: /Lưu lại|Lưu/i }).click();

    // Hệ thống tự động chuyển hướng đến trang chi tiết linh kiện
    await expect(page).toHaveURL(/.*inventory\/\d+/);
    await expect(page.getByRole('heading', { name: new RegExp(partName, 'i') })).toBeVisible();

    // 2. Mở Modal Điều chỉnh Tồn Kho
    await page.getByRole('button', { name: /Điều chỉnh Tồn Kho|Adjust Stock/i }).click();
    const modal = page.locator('div.fixed.inset-0');
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('heading', { name: /Điều chỉnh Tồn Kho|Adjust Stock/i })).toBeVisible();

    // 3. Nhập số lượng và ghi chú (Loại giao dịch mặc định là Nhập kho)
    const qtyInput = modal.locator('input[type="number"]');
    await qtyInput.fill(importQty.toString());

    const noteInput = modal.locator('input[type="text"]').last();
    await noteInput.fill(note);

    // 4. Bấm Xác nhận điều chỉnh
    await modal.getByRole('button', { name: /Xác nhận|Confirm/i }).click();

    // 5. Xác nhận Modal đóng
    await expect(modal).toBeHidden();

    // 6. Kiểm tra số lượng tồn kho tại chi nhánh hiển thị đúng +15
    const totalBadge = page.locator('span', { hasText: `Tổng: ${importQty}` });
    await expect(totalBadge).toBeVisible();

    // 7. Kiểm tra bảng lịch sử giao dịch ghi nhận đầy đủ thông tin
    const historyTable = page.locator('table');
    await expect(historyTable.getByText(`+${importQty}`)).toBeVisible();
    await expect(historyTable.getByText(/Nhập kho/i).first()).toBeVisible();
    await expect(historyTable.getByText(note)).toBeVisible();
  });

});
