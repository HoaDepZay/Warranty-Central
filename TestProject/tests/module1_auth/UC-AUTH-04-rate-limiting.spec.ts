import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('UC-AUTH-04: Giới hạn tần suất đăng nhập sai (Rate Limiting Throttle)', () => {

  test('Kích hoạt Rate Limiter sau 5 lần đăng nhập thất bại liên tiếp', async ({ page }) => {
    await page.goto('/login');

    const throttleEmail = `throttle_${Date.now()}@test.local`;
    const passwordInput = page.getByRole('textbox', { name: 'Password' });
    const loginButton = page.getByRole('button', { name: 'Log in' });

    // Gửi 5 lần đăng nhập sai
    for (let i = 1; i <= 5; i++) {
      await page.getByRole('textbox', { name: 'Email' }).fill(throttleEmail);
      await expect(loginButton).toBeEnabled();
      await passwordInput.fill('IncorrectPass!');
      
      const responsePromise = page.waitForResponse(response => 
        response.url().includes('/login') && response.request().method() === 'POST'
      );
      await loginButton.click();
      await responsePromise;
      
      // Chờ phản hồi lỗi của lần thử hiện tại
      await expect(page.getByText('These credentials do not match our records.')).toBeVisible();
    }

    // Lần thứ 6: Hệ thống kích hoạt Rate Limiter
    await page.getByRole('textbox', { name: 'Email' }).fill(throttleEmail);
    await expect(loginButton).toBeEnabled();
    await passwordInput.fill('IncorrectPass!');
    
    const responsePromise = page.waitForResponse(response => 
      response.url().includes('/login') && response.request().method() === 'POST'
    );
    await loginButton.click();
    await responsePromise;

    // Kỳ vọng thông báo quá nhiều lần thử đăng nhập
    await expect(page.getByText(/Too many login attempts|seconds/i)).toBeVisible();
  });

});
