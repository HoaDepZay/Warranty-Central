import { test, expect } from '@playwright/test';

test.describe('UC-INV-01: Quản lý Kho hàng (Warehouses) & Ràng buộc xóa', () => {

  test('Admin tạo kho mới, sửa và xóa kho trống thành công', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const warehouseName = `Kho Test ${uniqueId.slice(-4)}`;
    const updatedName = `Kho Update ${uniqueId.slice(-4)}`;
    const location = 'Khu vực Tầng 2 - Kệ A';

    // 1. Mở trang quản lý kho hàng
    await page.goto('/warehouses');
    await expect(page).toHaveURL(/.*warehouses/);
    await expect(page.getByRole('heading', { name: /Quản lý Kho bãi|Kho bãi|Manage Warehouses/i })).toBeVisible();

    // 2. Điền thông tin tạo kho mới
    await page.locator('#warehouse_name').fill(warehouseName);
    await page.locator('#warehouse_location').fill(location);
    await page.getByRole('button', { name: /Lưu|Thêm/i }).click();

    // 3. Xác nhận kho mới xuất hiện trong bảng danh sách
    const row = page.locator('table tbody tr').filter({ hasText: warehouseName });
    await expect(row).toBeVisible();
    await expect(row).toContainText(location);

    // 4. Bấm nút Sửa kho vừa tạo
    await row.locator('button').first().click();
    await expect(page.getByRole('heading', { name: /Sửa thông tin Kho|Sửa kho|Edit Warehouse/i })).toBeVisible();

    // 5. Cập nhật tên mới và bấm Lưu
    await page.locator('#warehouse_name').fill(updatedName);
    await page.getByRole('button', { name: /Cập nhật|Lưu/i }).click();

    const updatedRow = page.locator('table tbody tr').filter({ hasText: updatedName });
    await expect(updatedRow).toBeVisible();

    // 6. Xóa kho trống vừa tạo qua SweetAlert2
    await updatedRow.locator('button').nth(1).click();
    const swalModal = page.locator('.swal2-popup');
    await expect(swalModal).toBeVisible();
    await swalModal.getByRole('button', { name: 'Xóa' }).click();

    // 7. Xác nhận kho đã bị xóa khỏi bảng
    await expect(page.locator('table tbody tr').filter({ hasText: updatedName })).toBeHidden();
  });

  test('Chặn xóa kho đang chứa linh kiện (parts_count > 0)', async ({ page }) => {
    await page.goto('/warehouses');

    // Tìm kho có linh kiện lưu trữ (parts_stored > 0)
    const busyWarehouseRow = page.locator('table tbody tr').filter({ 
      hasNotText: '0 loại linh kiện' 
    }).first();

    // Nếu có kho chứa linh kiện, thử bấm nút Xóa
    if (await busyWarehouseRow.isVisible()) {
      await busyWarehouseRow.locator('button').nth(1).click();
      const swalModal = page.locator('.swal2-popup');
      await expect(swalModal).toBeVisible();
      await swalModal.getByRole('button', { name: 'Xóa' }).click();

      // Kỳ vọng hệ thống báo lỗi không thể xóa
      await expect(page.getByText(/Cannot delete warehouse that contains parts|không thể xóa kho/i)).toBeVisible();
    }
  });

  test('Phân quyền: Kỹ thuật viên không có quyền truy cập /warehouses (403 Forbidden)', async ({ browser }) => {
    // Đăng nhập với tài khoản KTV
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();

    await page.goto('/login');
    await page.getByRole('textbox', { name: 'Email' }).fill('hoahelicorp1124@gmail.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/.*dashboard/);

    // Cố truy cập trang quản lý kho của Admin
    const response = await page.goto('/warehouses');
    expect(response?.status()).toBe(403);
    await expect(page.getByRole('heading', { name: '403' })).toBeVisible();
    await expect(page.getByText(/Bạn không có quyền truy cập/i)).toBeVisible();

    await context.close();
  });

});
