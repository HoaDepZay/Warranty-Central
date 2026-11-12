import { test, expect } from '@playwright/test';

test.use({
  viewport: {
    height: 1080,
    width: 1700,
  },
});

test.describe('UC-TCK-03 & 04: Thao tác xuất linh kiện vào Ticket & Tính toán chi phí', () => {

  test('Thêm linh kiện, tính toán tổng chi phí và xóa linh kiện khỏi đơn', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const deviceName = `Điện thoại Samsung ${uniqueId.slice(-4)}`;

    // 1. Tạo ticket mới
    await page.goto('/tickets/create');
    await page.getByRole('button', { name: /Sửa chữa dịch vụ/i }).click();
    await page.getByRole('textbox', { name: /VD: iPhone/i }).fill(deviceName);
    await page.getByRole('textbox', { name: /Ghi nhận số S\/N/i }).fill(`SS_${uniqueId.slice(-6)}`);
    await page.getByRole('textbox', { name: /Mô tả chi tiết triệu chứng/i }).fill('Thay thế linh kiện test');
    await page.getByRole('button', { name: /Chọn Khách Hàng/i }).click();
    await page.getByRole('button', { name: /Khách hàng 1/i }).first().click();
    await page.getByRole('button', { name: /Chọn trưởng ticket/i }).click();
    await page.getByRole('button', { name: /Admin System/i }).first().click();
    await page.getByRole('button', { name: /LƯU PHIẾU TIẾP NHẬN/i }).click();
    await expect(page).toHaveURL(/.*tickets\/\d+/);

    // 2. Mở Modal Thêm linh kiện
    const addPartBtn = page.getByRole('button', { name: /Thêm linh kiện/i });
    await expect(addPartBtn).toBeVisible();
    await addPartBtn.click();

    const partModal = page.getByRole('dialog');
    await expect(partModal).toBeVisible();
    await expect(partModal.getByRole('heading', { name: /Thêm linh kiện/i })).toBeVisible();

    // 3. Chọn linh kiện đầu tiên từ kho
    await partModal.locator('#part_id button').first().click();
    const firstPartOption = partModal.locator('#part_id ul li button:not([disabled])').first();
    await firstPartOption.click();

    // Nhập số lượng 2
    const qtyInput = partModal.locator('#quantity');
    await qtyInput.fill('2');

    // Bấm Thêm vào đơn
    await partModal.getByRole('button', { name: /Thêm vào đơn/i }).click();
    await expect(partModal).toBeHidden();

    // 4. Xác nhận linh kiện hiển thị trong bảng Vật tư & Linh kiện với số lượng 2
    const partRow = page.locator('table tbody tr').first();
    await expect(partRow).toBeVisible();
    await expect(partRow.getByRole('cell', { name: '2' })).toBeVisible();

    // Tổng thanh toán phải lớn hơn 0
    const totalPayment = page.locator('div', { hasText: 'Tổng thanh toán' }).locator('.text-4xl');
    await expect(totalPayment).toBeVisible();
    const totalText = await totalPayment.textContent();
    expect(totalText).not.toBe('0 ₫');

    // 5. Thao tác xóa linh kiện khỏi đơn
    await partRow.getByRole('button').click();

    // Xác nhận xóa trên modal SweetAlert2
    const swal = page.locator('.swal2-popup');
    await expect(swal).toBeVisible();
    await swal.getByRole('button', { name: /Xóa linh kiện/i }).click();

    // 6. Linh kiện bị gỡ khỏi bảng và quay về trạng thái chưa có linh kiện
    await expect(page.getByText(/Chưa có linh kiện nào được sử dụng/i)).toBeVisible();
    await expect(totalPayment).toContainText('0 ₫');
  });

  test('Phân quyền (is_ticket_member): Người dùng không thuộc ticket bị chặn 403 khi thao tác linh kiện', async ({ page, browser }) => {
    // 1. Tạo ticket không gán KTV HoaHCL
    const uniqueId = Date.now().toString();
    await page.goto('/tickets/create');
    await page.getByRole('button', { name: /Sửa chữa dịch vụ/i }).click();
    await page.getByRole('textbox', { name: /VD: iPhone/i }).fill(`Thiết bị Non-member ${uniqueId.slice(-4)}`);
    await page.getByRole('textbox', { name: /Ghi nhận số S\/N/i }).fill(`SN_${uniqueId.slice(-6)}`);
    await page.getByRole('textbox', { name: /Mô tả chi tiết triệu chứng/i }).fill('Test Member RBAC');
    await page.getByRole('button', { name: /Chọn Khách Hàng/i }).click();
    await page.getByRole('button', { name: /Khách hàng 1/i }).first().click();
    await page.getByRole('button', { name: /Chọn trưởng ticket/i }).click();
    await page.getByRole('button', { name: /Admin System/i }).first().click();
    await page.getByRole('button', { name: /LƯU PHIẾU TIẾP NHẬN/i }).click();
    await expect(page).toHaveURL(/.*tickets\/\d+/);

    const match = page.url().match(/tickets\/(\d+)/);
    const ticketId = match ? match[1] : '';

    // 2. Kỹ thuật viên không thuộc đơn đăng nhập
    const techContext = await browser.newContext({ 
      viewport: { height: 1080, width: 1700 },
      storageState: { cookies: [], origins: [] } 
    });
    const techPage = await techContext.newPage();
    await techPage.goto('/login');
    await techPage.getByRole('textbox', { name: 'Email' }).fill('hoahelicorp1124@gmail.com');
    await techPage.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    await techPage.getByRole('button', { name: 'Log in' }).click();
    await expect(techPage).toHaveURL(/.*dashboard/);

    // 3. KTV truy cập vào ticket - Nút "Thêm linh kiện" phải bị ẩn
    await techPage.goto(`/tickets/${ticketId}`);
    await expect(techPage.getByRole('button', { name: /Thêm linh kiện/i })).toBeHidden();

    // 4. KTV cố tình gửi request POST /tickets/{id}/parts -> Bị Middleware IsTicketMember chặn 403 Forbidden
    const addPartStatus = await techPage.evaluate(async (id) => {
      try {
        const res = await (window as any).axios.post(`/tickets/${id}/parts`, {
          part_id: 1,
          quantity: 1,
          price: 100000
        });
        return res.status;
      } catch (err: any) {
        return err.response?.status;
      }
    }, ticketId);
    expect(addPartStatus).toBe(403);

    await techContext.close();
  });

});
