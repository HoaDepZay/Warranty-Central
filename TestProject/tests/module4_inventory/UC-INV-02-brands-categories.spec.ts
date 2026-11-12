import { test, expect } from '@playwright/test';

test.describe('UC-INV-02: Quản lý Thương hiệu (Brands) & Danh mục (Categories)', () => {

  test('Admin thêm, sửa và xóa thương hiệu (Brand) thành công', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const brandName = `Brand ${uniqueId.slice(-4)}`;
    const updatedBrandName = `Brand Up ${uniqueId.slice(-4)}`;

    // 1. Mở trang quản lý thương hiệu
    await page.goto('/brands');
    await expect(page).toHaveURL(/.*brands/);
    await expect(page.getByRole('heading', { name: 'Quản lý thương hiệu' })).toBeVisible();

    // 2. Thêm thương hiệu mới
    await page.locator('#brand_name').fill(brandName);
    await page.locator('#brand_description').fill('Thương hiệu test tự động');
    await page.getByRole('button', { name: /Lưu|Thêm/i }).click();

    // 3. Xác nhận thương hiệu xuất hiện trong danh sách
    const row = page.locator('table tbody tr').filter({ hasText: brandName });
    await expect(row).toBeVisible();

    // 4. Sửa thương hiệu
    await row.locator('button').first().click();
    await expect(page.getByRole('heading', { name: 'Sửa thương hiệu' })).toBeVisible();
    await page.locator('#brand_name').fill(updatedBrandName);
    await page.getByRole('button', { name: /Cập nhật|Lưu/i }).click();

    const updatedRow = page.locator('table tbody tr').filter({ hasText: updatedBrandName });
    await expect(updatedRow).toBeVisible();

    // 5. Xóa thương hiệu qua popup SweetAlert2
    await updatedRow.locator('button').nth(1).click();
    const swalModal = page.locator('.swal2-popup');
    await expect(swalModal).toBeVisible();
    await swalModal.getByRole('button', { name: 'Xóa' }).click();

    await expect(page.locator('table tbody tr').filter({ hasText: updatedBrandName })).toBeHidden();
  });

  test('Admin thêm, sửa và xóa danh mục (Category) thành công', async ({ page }) => {
    const uniqueId = Date.now().toString();
    const catName = `Danh mục ${uniqueId.slice(-4)}`;
    const updatedCatName = `Danh mục Up ${uniqueId.slice(-4)}`;

    // 1. Mở trang quản lý danh mục
    await page.goto('/categories');
    await expect(page).toHaveURL(/.*categories/);
    await expect(page.getByRole('heading', { name: 'Quản lý danh mục' })).toBeVisible();

    // 2. Thêm danh mục mới
    await page.locator('#category_name').fill(catName);
    await page.locator('#category_description').fill('Danh mục test tự động');
    await page.getByRole('button', { name: /Lưu|Thêm/i }).click();

    // 3. Xác nhận danh mục xuất hiện
    const row = page.locator('table tbody tr').filter({ hasText: catName });
    await expect(row).toBeVisible();

    // 4. Sửa danh mục
    await row.locator('button').first().click();
    await expect(page.getByRole('heading', { name: 'Sửa danh mục' })).toBeVisible();
    await page.locator('#category_name').fill(updatedCatName);
    await page.getByRole('button', { name: /Cập nhật|Lưu/i }).click();

    const updatedRow = page.locator('table tbody tr').filter({ hasText: updatedCatName });
    await expect(updatedRow).toBeVisible();

    // 5. Xóa danh mục qua popup SweetAlert2
    await updatedRow.locator('button').nth(1).click();
    const swalModal = page.locator('.swal2-popup');
    await expect(swalModal).toBeVisible();
    await swalModal.getByRole('button', { name: 'Xóa' }).click();

    await expect(page.locator('table tbody tr').filter({ hasText: updatedCatName })).toBeHidden();
  });

  test('Phân quyền: Kỹ thuật viên bị chặn 403 khi vào /brands hoặc /categories', async ({ browser }) => {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();

    await page.goto('/login');
    await page.getByRole('textbox', { name: 'Email' }).fill('hoahelicorp1124@gmail.com');
    await page.getByRole('textbox', { name: 'Password' }).fill('Admin123*');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/.*dashboard/);

    const brandsRes = await page.goto('/brands');
    expect(brandsRes?.status()).toBe(403);

    const catsRes = await page.goto('/categories');
    expect(catsRes?.status()).toBe(403);

    await context.close();
  });

});
