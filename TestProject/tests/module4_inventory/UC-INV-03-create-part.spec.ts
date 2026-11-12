import { test, expect } from '@playwright/test';

test.describe('UC-INV-03: Thêm mới linh kiện kèm Tự sinh mã SKU & Upload ảnh', () => {

  test('Thêm mới linh kiện thành công và tự động tạo mã SKU', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const partName = `Màn hình OLED Test ${uniqueId.slice(-4)}`;
    const sellingPrice = '4500000';
    const costPrice = '3500000';
    const minStock = '3';

    // 1. Mở trang tạo linh kiện mới
    await page.goto('/inventory/create');
    await expect(page).toHaveURL(/.*inventory\/create/);
    await expect(page.getByRole('heading', { name: /Thêm mới Linh kiện|Thêm linh kiện/i })).toBeVisible();

    // 2. Điền thông tin linh kiện (để trống SKU để hệ thống tự động sinh)
    await page.locator('#part_name').fill(partName);
    await page.locator('textarea').first().fill('Mô tả linh kiện test tự động');
    await page.locator('#part_price').fill(sellingPrice);
    await page.locator('#part_cost_price').fill(costPrice);
    await page.locator('#part_min_stock').fill(minStock);

    // 3. Upload ảnh mẫu (sử dụng buffer ảnh giả lập)
    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.locator('input[type="file"]').click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'test_screen.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
    });

    // 4. Bấm Lưu linh kiện
    const saveBtn = page.getByRole('button', { name: /Lưu lại|Lưu/i });
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    // 5. Chuyển hướng đến màn hình Chi tiết linh kiện (/inventory/{id})
    await expect(page).toHaveURL(/.*inventory\/\d+/, { timeout: 15000 });
    await expect(page.getByText(partName)).toBeVisible();

    // Xác nhận mã SKU tự động sinh (chứa năm tháng ngày hiện tại dạng YYYYMMDD)
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    await expect(page.getByText(new RegExp(todayStr))).toBeVisible();
  });

  test('Kiểm tra validation khi bỏ trống trường bắt buộc', async ({ page }) => {
    await page.goto('/inventory/create');

    // Bấm lưu khi chưa nhập tên và giá
    const saveBtn = page.getByRole('button', { name: /Lưu lại|Lưu/i });
    await saveBtn.click();

    // Trình duyệt ngăn chặn submit qua thuộc tính required
    await expect(page).toHaveURL(/.*inventory\/create/);
  });

  test('Phân quyền: Kỹ thuật viên không có quyền truy cập /inventory/create (403 Forbidden)', async ({ browser }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();

    await page.goto('/login');
    await page.getByRole('textbox', { name: 'Email' }).fill('hoahelicorp1124@gmail.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/.*dashboard/);

    const res = await page.goto('/inventory/create');
    expect(res?.status()).toBe(403);

    await context.close();
  });

});
