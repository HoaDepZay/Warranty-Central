import { test, expect } from '@playwright/test';

test.describe('UC-USR-06: Chặn tự đổi trạng thái hoặc tự xóa tài khoản chính mình', () => {

  test('Hệ thống từ chối cho phép Admin tự ngừng kích hoạt chính mình', async ({ page }) => {
    await page.goto('/users');

    // 1. Tìm thẻ của chính tài khoản Admin System đang đăng nhập
    const adminCard = page.locator('div.border.rounded-lg').filter({ hasText: 'Admin System' });
    await expect(adminCard).toBeVisible();

    // 2. Thử bấm nút Ngừng kích hoạt trên chính thẻ của Admin
    const selfToggleBtn = adminCard.getByRole('button', { name: /Ngừng kích hoạt/i });
    await selfToggleBtn.click();

    // 3. Hệ thống phải từ chối (trạng thái vẫn giữ nguyên là Đã kích hoạt)
    await expect(adminCard.getByText('Đã kích hoạt')).toBeVisible();
    await expect(adminCard.getByRole('button', { name: 'Ngừng kích hoạt' })).toBeVisible();
  });

});
