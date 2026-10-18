import { test, expect } from '@playwright/test';

/**
 * File mẫu chuẩn E2E Playwright cho một Module chức năng
 * 
 * Các nguyên tắc bắt buộc:
 * 1. Mọi biến Unique phải sinh qua Date.now() bên trong scope của test().
 * 2. Ưu tiên getByRole, getByLabel trước khi dùng CSS locator.
 * 3. Kiểm tra cả Toast message, URL và sự thay đổi trong DOM.
 */

test.describe('Module Name: Tên phân hệ cần kiểm thử', () => {

  test.beforeEach(async ({ page }) => {
    // 1. Mở trang chức năng
    await page.goto('/target-module');
    await expect(page).toHaveURL(/.*target-module/);
  });

  test('UC-01: [Happy Path] Thao tác tạo mới thành công', async ({ page }) => {
    // Sinh định danh động tránh trùng lặp khi chạy lại nhiều lần
    const uniqueId = Date.now().toString();
    const testTitle = `Bản ghi kiểm thử ${uniqueId}`;
    const testCode = `CODE_${uniqueId.slice(-6)}`;

    // Điều hướng vào form tạo mới
    await page.getByRole('button', { name: /tạo mới|thêm mới/i }).click();

    // Điền dữ liệu
    await page.getByRole('textbox', { name: /tên|tiêu đề/i }).fill(testTitle);
    await page.getByRole('textbox', { name: /mã/i }).fill(testCode);

    // Chờ nút submit sẵn sàng và bấm lưu
    const submitBtn = page.getByRole('button', { name: /lưu|xác nhận/i });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    // Xác nhận kết quả
    await expect(page.getByText(/thành công/i)).toBeVisible();
    await expect(page.getByText(testTitle)).toBeVisible();
  });

  test('UC-02: [Negative] Bắt lỗi bỏ trống trường bắt buộc', async ({ page }) => {
    await page.getByRole('button', { name: /tạo mới|thêm mới/i }).click();

    const submitBtn = page.getByRole('button', { name: /lưu|xác nhận/i });
    await submitBtn.click();

    // Kiểm tra thông báo lỗi validation của Laravel / Inertia
    await expect(page.getByText(/vui lòng nhập|bắt buộc/i)).toBeVisible();
  });

  test('UC-03: [Negative] Chặn tạo trùng dữ liệu Unique', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const duplicateCode = `DUP_${uniqueId.slice(-6)}`;

    // Tạo bản ghi lần 1
    await page.getByRole('button', { name: /tạo mới|thêm mới/i }).click();
    await page.getByRole('textbox', { name: /tên/i }).fill(`Tên 1 ${uniqueId}`);
    await page.getByRole('textbox', { name: /mã/i }).fill(duplicateCode);
    await page.getByRole('button', { name: /lưu/i }).click();
    await expect(page.getByText(/thành công/i)).toBeVisible();

    // Thử tạo bản ghi lần 2 với cùng mã duplicateCode
    await page.getByRole('button', { name: /tạo mới|thêm mới/i }).click();
    await page.getByRole('textbox', { name: /tên/i }).fill(`Tên 2 ${uniqueId}`);
    await page.getByRole('textbox', { name: /mã/i }).fill(duplicateCode);
    await page.getByRole('button', { name: /lưu/i }).click();

    // Hệ thống phải báo lỗi trùng lặp
    await expect(page.getByText(/đã tồn tại|already been taken/i)).toBeVisible();
  });

});
