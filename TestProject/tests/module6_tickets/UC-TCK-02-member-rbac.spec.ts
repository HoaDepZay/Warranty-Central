import { test, expect } from '@playwright/test';

test.use({
  viewport: {
    height: 1080,
    width: 1700,
  },
});

test.describe('UC-TCK-02: Phân quyền quản lý thành viên Ticket (is_ticket_lead)', () => {

  test('Admin và Trưởng ticket có quyền thêm và gỡ thành viên phụ trách', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const deviceName = `Laptop Dell ${uniqueId.slice(-4)}`;
    const serialNumber = `SN_${uniqueId.slice(-6)}`;

    // 1. Tạo ticket mới với Admin là Lead
    await page.goto('/tickets/create');
    await page.getByRole('button', { name: /Sửa chữa dịch vụ/i }).click();
    await page.getByRole('textbox', { name: /VD: iPhone/i }).fill(deviceName);
    await page.getByRole('textbox', { name: /Ghi nhận số S\/N/i }).fill(serialNumber);
    await page.getByRole('textbox', { name: /Mô tả chi tiết triệu chứng/i }).fill('Lỗi bàn phím và màn hình');

    // Chọn khách hàng 1
    await page.getByRole('button', { name: /Chọn Khách Hàng/i }).click();
    await page.getByRole('button', { name: /Khách hàng 1/i }).first().click();

    // Chọn trưởng ticket (Admin)
    await page.getByRole('button', { name: /Chọn trưởng ticket/i }).click();
    await page.getByRole('button', { name: /Admin System/i }).first().click();

    await page.getByRole('button', { name: /LƯU PHIẾU TIẾP NHẬN/i }).click();
    await expect(page).toHaveURL(/.*tickets\/\d+/);

    // 2. Mở Modal Thêm nhân viên phụ trách
    const addMemberBtn = page.getByRole('button', { name: /Thêm nhân viên/i });
    await expect(addMemberBtn).toBeVisible();
    await addMemberBtn.click();

    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('heading', { name: /Thêm thành viên xử lý/i })).toBeVisible();

    // 3. Chọn một nhân viên chưa có trong ticket và bấm Thêm vào đơn
    const memberLabel = modal.locator('label:has(input[type="checkbox"])').first();
    await expect(memberLabel).toBeVisible();
    const memberName = (await memberLabel.locator('span.font-semibold').textContent())?.trim() || '';
    await memberLabel.locator('input[type="checkbox"]').check();

    await modal.getByRole('button', { name: /Thêm vào đơn/i }).click();
    await expect(modal).toBeHidden();

    // 4. Kiểm tra nhân viên vừa chọn xuất hiện trong danh sách phụ trách
    const memberRow = page.locator('div.flex.items-center.gap-3', { hasText: memberName }).first();
    await expect(memberRow).toBeVisible();

    // 5. Gỡ nhân viên vừa thêm qua nút xóa thành viên
    await memberRow.locator('button[title*="Xóa"]').click();

    // Xác nhận trên modal SweetAlert2
    const swal = page.locator('.swal2-popup');
    await expect(swal).toBeVisible();
    await swal.getByRole('button', { name: /Đồng ý, xóa/i }).click();

    // 6. Kiểm tra nhân viên đã bị gỡ khỏi danh sách
    await expect(memberRow).toBeHidden();
  });

  test('Phân quyền: Kỹ thuật viên không phải Lead bị chặn 403 khi cố thêm/xóa thành viên', async ({ page, browser }) => {
    // 1. Admin tạo ticket (chỉ Admin làm Lead, KTV không phải Lead)
    const uniqueId = Date.now().toString();
    const deviceName = `Thiết bị Test ${uniqueId.slice(-4)}`;

    await page.goto('/tickets/create');
    await page.getByRole('button', { name: /Sửa chữa dịch vụ/i }).click();
    await page.getByRole('textbox', { name: /VD: iPhone/i }).fill(deviceName);
    await page.getByRole('textbox', { name: /Ghi nhận số S\/N/i }).fill(`SN_${uniqueId.slice(-6)}`);
    await page.getByRole('textbox', { name: /Mô tả chi tiết triệu chứng/i }).fill('Test RBAC Lead');
    await page.getByRole('button', { name: /Chọn Khách Hàng/i }).click();
    await page.getByRole('button', { name: /Khách hàng 1/i }).first().click();
    await page.getByRole('button', { name: /Chọn trưởng ticket/i }).click();
    await page.getByRole('button', { name: /Admin System/i }).first().click();
    await page.getByRole('button', { name: /LƯU PHIẾU TIẾP NHẬN/i }).click();
    await expect(page).toHaveURL(/.*tickets\/\d+/);

    const match = page.url().match(/tickets\/(\d+)/);
    const ticketId = match ? match[1] : '';
    expect(ticketId).toBeTruthy();

    // 2. Mở phiên đăng nhập mới với Kỹ thuật viên (HoaHCL)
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

    // 3. KTV truy cập vào ticket chi tiết - nút "Thêm nhân viên" phải bị ẩn
    await techPage.goto(`/tickets/${ticketId}`);
    await expect(techPage.getByRole('button', { name: /Thêm nhân viên/i })).toBeHidden();

    // 4. KTV cố tình gửi request trực tiếp POST /tickets/{id}/members -> Bị Middleware IsTicketLead chặn 403 Forbidden
    const addStatus = await techPage.evaluate(async (id) => {
      try {
        const res = await (window as any).axios.post(`/tickets/${id}/members`, { user_ids: [1] });
        return res.status;
      } catch (err: any) {
        return err.response?.status;
      }
    }, ticketId);
    expect(addStatus).toBe(403);

    // 5. KTV cố tình gửi request DELETE /tickets/{id}/members/{user} -> Bị Middleware IsTicketLead chặn 403 Forbidden
    const deleteStatus = await techPage.evaluate(async (id) => {
      try {
        const res = await (window as any).axios.delete(`/tickets/${id}/members/1`);
        return res.status;
      } catch (err: any) {
        return err.response?.status;
      }
    }, ticketId);
    expect(deleteStatus).toBe(403);

    await techContext.close();
  });

});
