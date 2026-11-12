import { test, expect } from '@playwright/test';

test.describe('UC-CRM-04: Xóa khách hàng & Ràng buộc toàn vẹn dữ liệu', () => {

  test('Kịch bản A: Xóa thành công khách hàng chưa có giao dịch', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const tempName = `Khách Xóa ${uniqueId.slice(-4)}`;
    const tempPhone = `09${Math.floor(10000000 + Math.random() * 90000000)}`;

    // 1. Tạo một khách hàng mới (chưa có đơn mua hay phiếu bảo hành)
    await page.goto('/customers');
    await page.getByRole('button', { name: /Thêm Khách Hàng/i }).click();

    const modal = page.locator('div.fixed.inset-0');
    await page.getByLabel('Tên khách hàng *').fill(tempName);
    await page.getByLabel('Số điện thoại *').fill(tempPhone);
    await modal.getByRole('button', { name: 'Lưu' }).click();
    await expect(modal).toBeHidden();

    // 2. Tìm dòng khách hàng vừa tạo và bấm nút Xóa
    const row = page.locator('table tbody tr').filter({ hasText: tempName });
    await expect(row).toBeVisible();
    await row.locator('button[title="Xóa"]').click();

    // 3. Hộp thoại xác nhận SweetAlert2 xuất hiện
    const swalModal = page.locator('.swal2-popup');
    await expect(swalModal).toBeVisible();
    await expect(swalModal.getByText('Xác nhận xóa')).toBeVisible();

    // 4. Bấm nút "Xóa" trên popup xác nhận
    await swalModal.getByRole('button', { name: 'Xóa' }).click();

    // 5. Kiểm tra dòng khách hàng đã bị xóa khỏi bảng
    await expect(page.locator('table tbody tr').filter({ hasText: tempName })).toBeHidden();
  });

  test('Kịch bản B: Chặn xóa khách hàng đã có đơn hàng hoặc phiếu bảo hành', async ({ page }) => {
    await page.goto('/customers');

    // 1. Tìm dòng khách hàng có đơn bảo hành (sử dụng exact match hoặc khách hàng đầu tiên có tickets_count > 0)
    const existingRow = page.locator('table tbody tr').filter({ 
      has: page.getByRole('cell', { name: /Khách hàng 1/ }) 
    }).first();
    await expect(existingRow).toBeVisible();

    // 2. Bấm nút Xóa trên dòng này
    await existingRow.locator('button[title="Xóa"]').click();

    // 3. Popup SweetAlert2 báo lỗi xuất hiện
    const swalModal = page.locator('.swal2-popup');
    await expect(swalModal).toBeVisible();
    await expect(swalModal.getByText('Lỗi')).toBeVisible();
    await expect(swalModal.getByText('Không thể xóa khách hàng đã có đơn hàng/bảo hành!')).toBeVisible();

    // 4. Bấm OK đóng thông báo lỗi
    await swalModal.getByRole('button', { name: 'OK' }).click();
    await expect(swalModal).toBeHidden();

    // 5. Khách hàng vẫn tồn tại nguyên vẹn trong bảng
    await expect(existingRow).toBeVisible();
  });

});
