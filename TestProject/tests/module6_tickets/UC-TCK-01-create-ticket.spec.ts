import { test, expect } from "@playwright/test";

test.use({
  viewport: {
    height: 1080,
    width: 1700,
  },
});

test.describe("UC-TCK-01: Tạo phiếu tiếp nhận bảo hành & sửa chữa", () => {

  test("Tiếp nhận thiết bị và tạo phiếu thành công", async ({ page }) => {
    const uniqueID = Date.now().toString();
    const nameDevice = `Thiết bị ${uniqueID}`;
    const serialNumber = `SN_${uniqueID}`;

    await page.goto("/tickets/create");
    await page
      .getByRole("button", { name: "Sửa chữa dịch vụ (Có thu ph" })
      .click();
    await page
      .getByRole("textbox", { name: "VD: iPhone 14 Pro Max 256GB" })
      .fill(nameDevice);
    await page
      .getByRole("textbox", { name: "Ghi nhận số S/N hoặc IMEI để" })
      .click();
    await page
      .getByRole("textbox", { name: "Ghi nhận số S/N hoặc IMEI để" })
      .fill(serialNumber);
    await page
      .getByRole("textbox", { name: "Mô tả chi tiết triệu chứng lỗ" })
      .click();
    await page
      .getByRole("textbox", { name: "Mô tả chi tiết triệu chứng lỗ" })
      .fill("2352gr3egerg");
    await page.getByRole("button", { name: "-- Chọn Khách Hàng --" }).click();
    await page
      .getByRole("button", { name: "Khách hàng 1 (0905594075)" })
      .first()
      .click();
    await page.getByRole("button", { name: "-- Chọn trưởng ticket --" }).click();
    await page.getByRole("button", { name: "Admin System (admin)" }).click();
    await page
      .getByRole("button", { name: "-- Chọn thợ phụ -- expand_more" })
      .click();
    await page.getByRole("button", { name: "Hóa 2 (receptionist)" }).click();
    await page.getByRole("button", { name: "HoaHCL (technician)" }).click();
    await page
      .getByRole("textbox", { name: "Ghi chú ngoại hình lúc nhận (" })
      .click();
    await page
      .getByRole("textbox", { name: "Ghi chú ngoại hình lúc nhận (" })
      .fill("MÁy + dây sặc");
    await page.getByText("add_photo_alternateThêm ảnh").click();
    await page
      .getByLabel("add_photo_alternateThêm ảnh")
      .setInputFiles("nhip-gap-linh-kien-dien-tu-tsui-st-14-chong-tinh-dien.png");
    await page
      .getByRole("spinbutton", { name: "Có thể bỏ trống nếu chưa kiểm" })
      .click();
    await page
      .getByRole("spinbutton", { name: "Có thể bỏ trống nếu chưa kiểm" })
      .fill("20000");
    await page.getByRole("button", { name: "save LƯU PHIẾU TIẾP NHẬN" }).click();
  });

});
