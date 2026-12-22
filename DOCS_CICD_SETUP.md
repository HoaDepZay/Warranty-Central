# Hướng dẫn kích hoạt CI/CD GitHub Actions (Docker + Tailscale)

Workflow tại `.github/workflows/ci-cd.yml` gồm 2 giai đoạn tự động mỗi khi push code lên nhánh `main`:
1. **CI (`ubuntu-latest`)**: Kiểm tra cú pháp PHP (`Warranty-Central-App` & `Website`), kiểm tra TypeScript (`tsc --noEmit`) và build thử Vite React.
2. **CD (`ubuntu-latest` → Tailscale → Server `100.109.65.2`)**: Đồng bộ code sạch qua `rsync` (giữ nguyên các file `.env` bí mật trên server), build lại Docker image, chạy `migrate --force`, làm mới cache Laravel và kiểm tra `/up` của cả 2 web.

---

## 4 Secrets cần thêm trên GitHub Repo
Vào **GitHub Repo → Settings → Secrets and variables → Actions → New repository secret**:

| Tên Secret | Giá trị |
|---|---|
| `SERVER_HOST` | `100.109.65.2` |
| `SERVER_USER` | `danghoa` |
| `SERVER_SSH_KEY` | Nội dung Private Key SSH (tạo ở bước 1 bên dưới) |
| `TS_AUTHKEY` | Auth key từ Tailscale (`Keys → Auth keys → Generate auth key...`) |

---

## Bước 1: Tạo cặp SSH Key riêng cho CI/CD trên server `100.109.65.2`
Chạy trên server:
```bash
ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N ""
cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
cat ~/.ssh/github_deploy   # Copy toàn bộ nội dung này dán vào secret SERVER_SSH_KEY
```

## Bước 2: Tạo Tailscale Auth Key (để GitHub Actions kết nối vào IP `100.109.65.2`)
1. Ngay tại màn hình **Settings → Keys → Auth keys**, bấm **Generate auth key...**.
2. Bật cả 2 tùy chọn: **Reusable** (dùng lại nhiều lần cho các lần deploy) và **Ephemeral** (tự xóa node ảo sau khi deploy xong).
3. Copy key (`tskey-auth-...`) dán vào secret `TS_AUTHKEY` trên GitHub. *(Ghi chú: ở giao diện mới của Tailscale, OAuth clients nằm ở mục **Trust credentials** bên menu trái, nhưng dùng `Auth key` sẽ gọn hơn vì không cần cấu hình ACL tag.)*
