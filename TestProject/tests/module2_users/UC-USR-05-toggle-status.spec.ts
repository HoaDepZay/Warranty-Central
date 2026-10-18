import { test, expect } from '@playwright/test';

test.describe('UC-USR-05: Khóa / Mở khóa nhân viên (Toggle Status)', () => {

  test('Chuyển đổi trạng thái hoạt động của nhân viên', async ({ page }) => {
    await page.goto('/users');

    // Tìm thẻ nhân viên HoaHCL hoặc Hóa 2
    const targetUserCard = page.locator('div.border.rounded-lg').filter({ hasText: 'HoaHCL' });
    await expect(targetUserCard).toBeVisible();

    // Tìm nút Toggle trạng thái trong thẻ của nhân viên này
    const toggleBtn = targetUserCard.getByRole('button', { name: /Ngừng kích hoạt|Kích hoạt lại/i });
    const currentText = await toggleBtn.textContent();

    // Bấm đổi trạng thái
    await toggleBtn.click();

    // Kỳ vọng nhãn nút bấm đảo ngược sang trạng thái đối lập
    const expectedOppositeText = currentText?.includes('Ngừng') ? 'Kích hoạt lại' : 'Ngừng kích hoạt';
    await expect(targetUserCard.getByRole('button', { name: expectedOppositeText })).toBeVisible();

    // Bấm thêm 1 lần nữa để phục hồi lại trạng thái ban đầu cho nhân viên
    await targetUserCard.getByRole('button', { name: expectedOppositeText }).click();
    await expect(targetUserCard.getByRole('button', { name: currentText!.trim() })).toBeVisible();
  });

});
