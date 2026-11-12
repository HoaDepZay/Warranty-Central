import { test, expect } from '@playwright/test';

test.use({
  viewport: {
    height: 1080,
    width: 1700,
  },
});

test.describe('UC-TCK-06 & 08: Luân chuyển trạng thái Ticket (Workflow State Machine)', () => {

  test('Luân chuyển trạng thái: pending -> diagnosing -> repairing -> completed', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const deviceName = `iPad Pro M2 ${uniqueId.slice(-4)}`;

    // 1. Tạo ticket mới (trạng thái ban đầu: pending / Mới nhận)
    await page.goto('/tickets/create');
    await page.getByRole('button', { name: /Sửa chữa dịch vụ/i }).click();
    await page.getByRole('textbox', { name: /VD: iPhone/i }).fill(deviceName);
    await page.getByRole('textbox', { name: /Ghi nhận số S\/N/i }).fill(`IPAD_${uniqueId.slice(-6)}`);
    await page.getByRole('textbox', { name: /Mô tả chi tiết triệu chứng/i }).fill('Test quy trình trạng thái');
    await page.getByRole('button', { name: /Chọn Khách Hàng/i }).click();
    await page.getByRole('button', { name: /Khách hàng 1/i }).first().click();
    await page.getByRole('button', { name: /Chọn trưởng ticket/i }).click();
    await page.getByRole('button', { name: /Admin System/i }).first().click();
    await page.getByRole('button', { name: /LƯU PHIẾU TIẾP NHẬN/i }).click();
    await expect(page).toHaveURL(/.*tickets\/\d+/);

    // 2. Chuyển sang trạng thái "Bắt đầu kiểm tra" (diagnosing)
    const statusSelect = page.locator('div.w-full.md\\:w-72').first();
    await statusSelect.locator('button').first().click();
    await page.locator('ul li button', { hasText: /Bắt đầu kiểm tra/i }).click();

    // Xác nhận trên modal SweetAlert2
    let swal = page.locator('.swal2-popup');
    await expect(swal).toBeVisible();
    await swal.getByRole('button', { name: /Đồng ý/i }).click();
    await expect(swal).toBeHidden();

    // Xác nhận dropdown cập nhật trạng thái mới
    await expect(statusSelect.getByText(/Bắt đầu kiểm tra/i)).toBeVisible();

    // 3. Chuyển sang trạng thái "Đang sửa chữa" (repairing)
    await statusSelect.locator('button').first().click();
    await page.locator('ul li button', { hasText: /Đang sửa chữa/i }).click();
    swal = page.locator('.swal2-popup');
    await expect(swal).toBeVisible();
    await swal.getByRole('button', { name: /Đồng ý/i }).click();
    await expect(swal).toBeHidden();

    // 4. Chuyển sang trạng thái "Đánh dấu Hoàn thành" (completed)
    await statusSelect.locator('button').first().click();
    await page.locator('ul li button', { hasText: /Đánh dấu Hoàn thành/i }).click();
    swal = page.locator('.swal2-popup');
    await expect(swal).toBeVisible();
    await swal.getByRole('button', { name: /Đồng ý/i }).click();
    await expect(swal).toBeHidden();

    // Đơn đã hoàn thành -> Dropdown chuyển trạng thái hoàn tất biến mất
    await expect(statusSelect).toBeHidden();

    // 5. Mở Tab "Lịch sử xử lý" kiểm tra các log thay đổi trạng thái
    await page.getByRole('button', { name: /Lịch sử xử lý/i }).click();
    const logSection = page.locator('div', { has: page.getByText(/Nhật ký hệ thống/i) }).last();
    await expect(logSection).toBeVisible();
    await expect(logSection.getByText(/Trạng thái thay đổi từ/i).first()).toBeVisible();
  });

  test('Hoàn tất trả máy cho khách (returned) và ghi nhận mốc thời gian', async ({ page }) => {
    // 1. Tạo ticket mới
    const uniqueId = Date.now().toString();
    await page.goto('/tickets/create');
    await page.getByRole('button', { name: /Sửa chữa dịch vụ/i }).click();
    await page.getByRole('textbox', { name: /VD: iPhone/i }).fill(`Thiết bị Trả máy ${uniqueId.slice(-4)}`);
    await page.getByRole('textbox', { name: /Ghi nhận số S\/N/i }).fill(`SN_${uniqueId.slice(-6)}`);
    await page.getByRole('textbox', { name: /Mô tả chi tiết triệu chứng/i }).fill('Test bàn giao máy');
    await page.getByRole('button', { name: /Chọn Khách Hàng/i }).click();
    await page.getByRole('button', { name: /Khách hàng 1/i }).first().click();
    await page.getByRole('button', { name: /Chọn trưởng ticket/i }).click();
    await page.getByRole('button', { name: /Admin System/i }).first().click();
    await page.getByRole('button', { name: /LƯU PHIẾU TIẾP NHẬN/i }).click();
    await expect(page).toHaveURL(/.*tickets\/\d+/);

    const match = page.url().match(/tickets\/(\d+)/);
    const ticketId = match ? match[1] : '';

    // 2. Chuyển trạng thái sang completed rồi sang returned qua axios browser (mang theo session & CSRF)
    const compRes = await page.evaluate(async (id) => {
      try {
        const res = await (window as any).axios.put(`/tickets/${id}/status`, {
          status: 'completed',
          note: 'Đã sửa chữa xong'
        });
        return res.status;
      } catch (err: any) {
        return err.response?.status;
      }
    }, ticketId);
    expect(compRes).toBe(200);

    const retRes = await page.evaluate(async (id) => {
      try {
        const res = await (window as any).axios.put(`/tickets/${id}/status`, {
          status: 'returned',
          note: 'Khách hàng đã nhận máy và thanh toán'
        });
        return res.status;
      } catch (err: any) {
        return err.response?.status;
      }
    }, ticketId);
    expect(retRes).toBe(200);

    // 3. Tải lại trang và kiểm tra Tab Lịch sử ghi nhận hoàn thành quy trình
    await page.reload();
    await page.getByRole('button', { name: /Lịch sử xử lý/i }).click();
    await expect(page.getByText(/Khách hàng đã nhận máy/i)).toBeVisible();
  });

});
