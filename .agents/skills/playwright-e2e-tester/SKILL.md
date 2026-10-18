---
name: playwright-e2e-tester
description: >-
  Chuyên môn và quy trình kiểm thử tự động (E2E) chuyên nghiệp bằng Playwright.
  Kích hoạt kỹ năng này khi thiết kế kịch bản test, sinh mã kiểm thử (*.spec.ts),
  xử lý dữ liệu động chống trùng (idempotency), phân quyền vai trò (RBAC),
  tối ưu kiểm thử ứng dụng Inertia.js/React/Laravel và điều tra lỗi test.
---

# KỸ NĂNG KIỂM THỬ TỰ ĐỘNG PLAYWRIGHT CHUẨN TESTER CHUYÊN NGHIỆP

Tài liệu này định hình tư duy, phương pháp luận và bộ tiêu chuẩn kỹ thuật bắt buộc khi tạo mã kiểm thử tự động (Automation Test) cho hệ thống, đảm bảo mã test viết ra luôn **ổn định (không flaky), độc lập (tái chạy vô tận)** và **phủ kín các góc cạnh nghiệp vụ**.

---

## 1. NGUYÊN TẮC CỐT LÕI: TÍNH ĐỘC LẬP & TÁI CHẠY (IDEMPOTENCY)

> [!IMPORTANT]
> **Tuyệt đối KHÔNG hardcode dữ liệu tĩnh vào các trường có ràng buộc UNIQUE** (như Email, SĐT, Serial/IMEI, SKU, Mã đơn). Nếu hardcode, test chỉ chạy đúng 1 lần đầu tiên và sẽ gãy từ lần thứ 2 do vi phạm CSDL!

### Quy tắc sinh dữ liệu động:
Khai báo biến sinh động **bên trong thân hàm `test(...)`** (không khai báo ở mức module file) để mỗi lần test chạy đều sinh dữ liệu mới:

```typescript
test('UC-DEMO: Tạo đơn mới với dữ liệu độc lập', async ({ page }) => {
  const uniqueId = Date.now().toString();
  const testEmail = `user_${uniqueId}@warranty.local`;
  const testPhone = `09${Math.floor(10000000 + Math.random() * 90000000)}`;
  const testSerial = `SN_${uniqueId}`;
  const testSku = `SKU_${uniqueId.slice(-6)}`;

  // Sử dụng các biến trên cho các trường cần nhập liệu
});
```

---

## 2. CHIẾN LƯỢC ĐỊNH VỊ PHẦN TỬ (LOCATOR STRATEGY)

Tuân thủ nghiêm ngặt bảng phân cấp Locator chuẩn của Playwright theo hướng **User-facing** (mô phỏng đúng hành vi người dùng nhìn thấy trên màn hình):

| Độ ưu tiên | Phương thức Locator | Ví dụ | Khi nào dùng |
| :--- | :--- | :--- | :--- |
| **1 (Tối ưu)** | `getByRole` | `page.getByRole('button', { name: 'Lưu phiếu' })` | Các nút, link, heading, dialog, textbox |
| **2** | `getByLabel` | `page.getByLabel('Tên thiết bị')` | Input có gắn label rõ ràng |
| **3** | `getByPlaceholder` | `page.getByPlaceholder('VD: iPhone 14 Pro')` | Input có placeholder đặc trưng |
| **4** | `getByText` | `page.getByText('Tạo thành công')` | Kiểm tra Toast message, câu thông báo |
| **5 (Hạn chế)** | CSS / XPath | `page.locator('.sidebar-item')` | **Chỉ dùng** khi không còn giải pháp UI nào khác |

> [!WARNING]
> Không dùng CSS selector phụ thuộc cấu trúc thẻ DOM cha con như: `div > div:nth-child(2) > span`. Bất kỳ thay đổi nhỏ nào về UI/Tailwind cũng sẽ làm gãy test!

---

## 3. ĐẶC THÙ ỨNG DỤNG INERTIA.JS & LARAVEL

Ứng dụng Single-Page Application (SPA) qua Inertia.js có các đặc tính bất đồng bộ cần lưu ý:

1. **Trạng thái nút Submit (Disabled khi Processing)**:
   Trước khi bấm Submit hoặc sau khi bấm, luôn đảm bảo nút ở trạng thái sẵn sàng:
   ```typescript
   const submitBtn = page.getByRole('button', { name: 'Lưu phiếu' });
   await expect(submitBtn).toBeEnabled();
   ```

2. **Chờ phản hồi Request hoàn tất (Tránh mất dữ liệu Reset)**:
   Inertia thường gọi `reset('field')` sau khi request hoàn tất (`onFinish`). Khi cần test vòng lặp hoặc nhiều lần nhập:
   ```typescript
   const responsePromise = page.waitForResponse(response =>
     response.url().includes('/target-endpoint') && response.request().method() === 'POST'
   );
   await submitBtn.click();
   await responsePromise;
   ```

3. **Môi trường Server đơn luồng (`php artisan serve`)**:
   Khi chạy test trên local với PHP dev server, luôn cấu hình `workers: 1` trong [playwright.config.ts](file:///d:/Warranty-Central/TestProject/playwright.config.ts) để tránh hiện tượng Request Queuing Timeout do tranh chấp tiến trình đơn luồng.

---

## 4. CHIẾN LƯỢC QUẢN LÝ PHIÊN & PHÂN QUYỀN (RBAC)

1. **Kiểm thử Khách vãng lai / Đăng nhập / Đăng xuất**:
   Xóa bỏ session đăng nhập mặc định:
   ```typescript
   test.use({ storageState: { cookies: [], origins: [] } });
   ```

2. **Kiểm thử với Quyền Admin**:
   Mặc định nạp session `.auth/user.json` được sinh từ `auth.setup.ts`.

3. **Kiểm thử Phân quyền (Authorization - 403 Forbidden)**:
   - Đăng nhập với tài khoản Technician/Receptionist.
   - Thử truy cập vào route Admin (ví dụ: `/users`, `/brands`).
   - Kiểm tra hệ thống chặn 403 hoặc thông báo: *"Bạn không có quyền truy cập khu vực này."*

---

## 5. MA TRẬN PHỦ KỊCH BẢN 4 GÓC ĐỘ (TEST MATRIX)

Mỗi Use Case cần được thiết kế bao gồm ít nhất 4 nhóm kịch bản:

```
                  ┌───────────────────────────────┐
                  │    MA TRẬN KIỂM THỬ USE CASE  │
                  └───────────────┬───────────────┘
          ┌───────────────────────┼───────────────────────┐
          ▼                       ▼                       ▼
   [1. Happy Path]        [2. Negative Path]      [3. Boundary & Edge]
   • Điền đúng & đủ       • Bỏ trống required     • Chuỗi quá dài
   • Lưu DB thành công    • Sai định dạng         • File sai định dạng
   • Toast thông báo      • Trùng Unique key      • Rate limit / Throttle
          │
          └───────────────────────► [4. RBAC / Security]
                                    • Sai quyền (403)
                                    • URL Tampering
                                    • Hết hạn phiên
```

---

## 6. MẪU KHUNG FILE TEST PLAYWRIGHT CHUẨN

```typescript
import { test, expect } from '@playwright/test';

test.describe('Module X: Tên Module (Tên Chức Năng)', () => {

  test.beforeEach(async ({ page }) => {
    // Điều hướng đến trang chức năng trước mỗi case
    await page.goto('/target-url');
  });

  test('UC-XXX-01: [Happy Path] Thao tác thành công với dữ liệu hợp lệ', async ({ page }) => {
    const uniqueId = Date.now().toString();
    
    // 1. Arrange & Act: Nhập liệu
    await page.getByRole('textbox', { name: 'Tên' }).fill(`Tên ${uniqueId}`);
    
    // 2. Submit
    await page.getByRole('button', { name: 'Lưu' }).click();

    // 3. Assert: Kiểm tra kết quả
    await expect(page.getByText('Thành công')).toBeVisible();
    await expect(page).toHaveURL(/.*target-url/);
  });

  test('UC-XXX-02: [Negative] Bắt lỗi khi bỏ trống trường bắt buộc', async ({ page }) => {
    // Bỏ trống và bấm Lưu
    await page.getByRole('button', { name: 'Lưu' }).click();

    // Kiểm tra thông báo lỗi validation hiển thị
    await expect(page.getByText(/bắt buộc|vui lòng nhập/i)).toBeVisible();
  });
});
```

---

## 7. QUY TRÌNH ĐIỀU TRA KHI TEST BỊ FAIL

Khi 1 test case bị Fail:
1. **Kiểm tra Artifacts**: Xem file `test-results/<test-name>/error-context.md` và ảnh chụp màn hình/video.
2. **Phân loại nguyên nhân**:
   - **Do Bug Ứng Dụng**: Hành vi thực tế sai khác với Đặc tả nghiệp vụ -> Báo cáo Bug.
   - **Do Selector / Timeout**: UI tải chậm hơn 5000ms hoặc text thay đổi -> Tăng timeout hoặc đổi locator sang role chính xác.
   - **Do Dữ liệu Test**: Bị dính dữ liệu tĩnh từ lần chạy trước -> Bổ sung `Date.now()`.
