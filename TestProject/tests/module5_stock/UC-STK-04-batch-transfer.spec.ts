import { test, expect } from '@playwright/test';

test.describe('UC-STK-04: Tạo phiếu chuyển kho hàng loạt (Batch Stock Transfer)', () => {

  test('Tạo phiếu chuyển kho thành công và hiển thị trong danh sách phiếu', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const partName = `RAM Kingston Test ${uniqueId.slice(-4)}`;
    const transferQty = 5;
    const transferNote = `Chuyển kho tự động ${uniqueId.slice(-4)}`;

    // 1. Tạo linh kiện mới và nạp sẵn 20 đơn vị vào Kho Tổng TP.HCM (warehouse 1)
    await page.goto('/inventory/create');
    await page.locator('#part_name').fill(partName);
    await page.locator('#part_price').fill('800000');
    await page.locator('#part_cost_price').fill('650000');
    await page.locator('#part_min_stock').fill('2');
    await page.getByRole('button', { name: /Lưu lại|Lưu/i }).click();
    await expect(page).toHaveURL(/.*inventory\/\d+/);

    // Nạp tồn kho 20 cái
    await page.getByRole('button', { name: /Điều chỉnh Tồn Kho|Adjust Stock/i }).click();
    const modal = page.locator('div.fixed.inset-0');
    await expect(modal).toBeVisible();
    await modal.locator('input[type="number"]').fill('20');
    await modal.locator('input[type="text"]').last().fill('Nạp sẵn tồn kho để test chuyển kho');
    await modal.getByRole('button', { name: /Xác nhận|Confirm/i }).click();
    await expect(modal).toBeHidden();
    await expect(page.locator('span', { hasText: 'Tổng: 20' })).toBeVisible();

    // 2. Mở trang tạo phiếu chuyển kho hàng loạt
    await page.goto('/transfers/create');
    await expect(page).toHaveURL(/.*transfers\/create/);
    await expect(page.getByRole('heading', { name: /Tạo phiếu chuyển|Create Transfer/i })).toBeVisible();

    // 3. Chọn Kho nguồn (Từ Kho)
    await page.locator('#from_warehouse button').first().click();
    await page.locator('#from_warehouse ul li button:not([disabled])').first().click();

    // 4. Chọn Kho đích (Đến Kho)
    await page.locator('#to_warehouse button').first().click();
    await page.locator('#to_warehouse ul li button:not([disabled])').first().click();

    // 5. Chọn linh kiện vừa tạo trong danh sách Items
    await page.locator('#item_part_0 button').first().click();
    const partSearchInput = page.locator('#item_part_0 input[placeholder*="Tìm kiếm"]');
    await partSearchInput.fill(partName);
    const matchedPartOption = page.locator('#item_part_0 ul li button', { hasText: partName });
    await expect(matchedPartOption).toBeVisible();
    await matchedPartOption.click();

    // 6. Điền số lượng cần chuyển (5)
    await page.locator('#item_qty_0').fill(transferQty.toString());

    // 7. Điền ghi chú chuyển kho
    await page.locator('#transfer_notes').fill(transferNote);

    // 8. Bấm Lưu phiếu chuyển
    await page.getByRole('button', { name: /Lưu|Save/i }).click();

    // 9. Xác nhận chuyển hướng về danh sách phiếu chuyển kho (/transfers)
    await expect(page).toHaveURL(/.*transfers/);

    // 10. Bảng danh sách hiển thị phiếu chuyển kho mới với mã TRF-
    const transfersTable = page.locator('table');
    await expect(transfersTable.getByText(/TRF-/i).first()).toBeVisible();
    await expect(transfersTable.getByText(new RegExp(`${transferQty} đơn vị|${transferQty} units`, 'i')).first()).toBeVisible();
  });

  test('Validation: Không thể chọn Kho đích trùng với Kho nguồn', async ({ page }) => {
    await page.goto('/transfers/create');

    // Mở chọn Kho nguồn
    await page.locator('#from_warehouse button').first().click();
    const firstOption = page.locator('#from_warehouse ul li button:not([disabled])').first();
    const selectedSourceText = (await firstOption.textContent())?.trim() || '';
    await firstOption.click();

    // Mở chọn Kho đích
    await page.locator('#to_warehouse button').first().click();

    // Tùy chọn trùng tên kho nguồn trong Kho đích phải bị disabled
    const disabledOption = page.locator('#to_warehouse ul li button', { hasText: selectedSourceText });
    await expect(disabledOption).toBeDisabled();
  });

});
