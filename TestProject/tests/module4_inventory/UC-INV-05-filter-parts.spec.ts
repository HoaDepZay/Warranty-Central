import { test, expect } from '@playwright/test';

test.describe('UC-INV-05: Tìm kiếm & Lọc nâng cao danh sách Linh kiện', () => {

  test('Tìm kiếm linh kiện theo từ khóa tên thành công', async ({ page }) => {
    // 1. Tạo một linh kiện có tên đặc trưng để test tìm kiếm
    const uniqueId = Date.now().toString();
    const specificKeyword = `RamDDR5_${uniqueId.slice(-4)}`;
    const partName = `Thanh ${specificKeyword} 16GB`;

    await page.goto('/inventory/create');
    await page.locator('#part_name').fill(partName);
    await page.locator('#part_price').fill('1500000');
    await page.locator('#part_cost_price').fill('1200000');
    await page.locator('#part_min_stock').fill('2');
    await page.getByRole('button', { name: /Lưu lại|Lưu/i }).click();
    await expect(page).toHaveURL(/.*inventory\/\d+/);

    // 2. Mở trang danh sách kho
    await page.goto('/inventory');
    await expect(page).toHaveURL(/.*inventory/);

    // 3. Nhập từ khóa đặc trưng vào ô tìm kiếm trên trang Inventory (không trùng ô search trên header)
    const searchInput = page.locator('main').getByPlaceholder(/Tìm kiếm/i);
    await searchInput.fill(specificKeyword);
    await searchInput.press('Enter');

    // 4. Bảng danh sách phải hiển thị đúng linh kiện vừa tìm
    const table = page.locator('table');
    await expect(table.getByText(partName)).toBeVisible();
  });

  test('Kỹ thuật viên có quyền xem danh sách tồn kho (/inventory)', async ({ browser }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();

    await page.goto('/login');
    await page.getByRole('textbox', { name: 'Email' }).fill('hoahelicorp1124@gmail.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/.*dashboard/);

    // KTV truy cập xem kho
    await page.goto('/inventory');
    await expect(page).toHaveURL(/.*inventory/);
    await expect(page.getByRole('heading', { name: /Quản lý Linh kiện|Inventory Management|Kho linh kiện/i })).toBeVisible();

    await context.close();
  });

});
