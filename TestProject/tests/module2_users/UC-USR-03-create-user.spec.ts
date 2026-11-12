import { test, expect } from "@playwright/test";

// =========================================================================================
// GHI CHÚ CHO TESTER:
// Nếu muốn test gửi email kích hoạt thật ra hộp thư cá nhân, hãy gán địa chỉ email vào biến dưới đây.
// Nếu để null, test sẽ tự động tạo email unique động (nhanvien_[timestamp]@gmail.com)
// để đảm bảo file test có thể chạy đi chạy lại vô hạn lần mà không bị trùng dữ liệu.
// =========================================================================================
const CUSTOM_TEST_EMAIL: string | null = null;

test.describe("UC-USR-03: Admin tạo mới nhân viên", () => {
  test("Tạo thành công nhân viên mới ở trạng thái chờ kích hoạt", async ({
    page,
  }) => {
    const uniqueId = Date.now().toString();
    const testName = `Nhân viên Mới ${uniqueId.slice(-4)}`;
    const testEmail = CUSTOM_TEST_EMAIL || `nhanvien_${uniqueId}@gmail.com`;

    await page.goto("/users/create");
    await expect(page).toHaveURL(/.*users\/create/);

    await page.getByRole("textbox", { name: "Họ tên" }).fill(testName);
    await page.getByRole("textbox", { name: "Email" }).fill(testEmail);

    const submitBtn = page.getByRole("button", { name: "Lưu lại" });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    // Chờ tạo xong và chuyển hướng về danh sách nhân viên
    await expect(page).toHaveURL(/.*users/, { timeout: 15000 });
    await expect(page.getByText(testName)).toBeVisible({ timeout: 10000 });
  });

  test("Bắt lỗi khi bỏ trống trường bắt buộc", async ({ page }) => {
    await page.goto("/users/create");

    // Không điền gì và bấm Lưu lại
    const submitBtn = page.getByRole("button", { name: "Lưu lại" });
    await submitBtn.click();

    // Form HTML5 / Inertia validation bắt lỗi
    await expect(page).toHaveURL(/.*users\/create/);
  });

  test("Chặn tạo tài khoản khi email đã tồn tại trong hệ thống", async ({
    page,
  }) => {
    await page.goto("/users/create");

    // Thử dùng lại email của Admin System
    await page
      .getByRole("textbox", { name: "Họ tên" })
      .fill("User Trùng Email");
    await page
      .getByRole("textbox", { name: "Email" })
      .fill("dangquanghoa206@gmail.com");

    const submitBtn = page.getByRole("button", { name: "Lưu lại" });
    await submitBtn.click();

    // Hệ thống phải hiển thị thông báo lỗi trùng lặp
    await expect(page.getByText(/email.*taken|đã tồn tại|đã được/i)).toBeVisible();
  });
});
