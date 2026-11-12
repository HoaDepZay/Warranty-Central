import { test, expect } from '@playwright/test';

test.describe('UC-TCK-09: Tương tác giao diện 3 Chế độ Xem (List, Kanban, Grid)', () => {

  test('Chuyển đổi linh hoạt giữa 3 chế độ xem: Bảng danh sách, Bảng Kanban và Lưới thẻ', async ({ page }) => {
    // 1. Mở trang quản lý danh sách Ticket
    await page.goto('/tickets');
    await expect(page).toHaveURL(/.*tickets/);

    // 2. Chế độ xem mặc định: Danh sách (List View dạng Table)
    const listBtn = page.getByRole('button', { name: /Danh sách/i });
    const kanbanBtn = page.getByRole('button', { name: /Kanban/i });
    const gridBtn = page.getByRole('button', { name: /Lưới \(Grid\)|Lưới/i });

    await expect(listBtn).toBeVisible();
    await expect(kanbanBtn).toBeVisible();
    await expect(gridBtn).toBeVisible();

    // Xác nhận Bảng danh sách đang hiển thị
    await expect(page.locator('table')).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /Mã đơn|Khách hàng/i }).first()).toBeVisible();

    // 3. Chuyển sang Chế độ Kanban (Quy trình Kanban)
    await kanbanBtn.click();

    // Bảng table bị ẩn, xuất hiện các cột Kanban
    await expect(page.locator('table')).toBeHidden();
    await expect(page.getByText('Mới nhận').first()).toBeVisible();
    await expect(page.getByText('Đang kiểm tra').first()).toBeVisible();
    await expect(page.getByText('Hoàn thành').first()).toBeVisible();

    // 4. Chuyển sang Chế độ Lưới (Grid View)
    await gridBtn.click();

    // Cột Kanban bị ẩn, hiển thị dạng lưới thẻ responsive
    const gridContainer = page.locator('div.grid').first();
    await expect(gridContainer).toBeVisible();

    // 5. Quay trở lại Chế độ Danh sách (List View)
    await listBtn.click();
    await expect(page.locator('table')).toBeVisible();
  });

});
