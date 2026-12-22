# NetWiz Figma bridge

Bộ script hỗ trợ sửa trực tiếp file Figma NetWiz từ terminal thông qua plugin cục bộ `design/figma-plugin-sv3/`.

## Cách chạy

1. Cài Node.js và Figma Desktop; import plugin theo hướng dẫn trong `design/figma-plugin-sv3/README.md`.
2. Mở file NetWiz trong Figma Desktop và chạy plugin **NetWiz SV3 Fixer** (để cửa sổ plugin mở).
3. Chạy bridge từ thư mục này:

   ```bash
   node bridge.mjs
   ```

   Bridge mở WebSocket cổng `3055` và HTTP điều khiển cổng `3056`. Kiểm tra plugin đã kết nối: `curl http://127.0.0.1:3056/status` → `"clients"` ≥ 1.
4. Chạy script cần dùng, ví dụ:

   ```bash
   node sv3-04.mjs
   node sv305-dash.mjs
   node verify05.mjs 477:11409
   ```

## Thành phần

| File | Việc |
|---|---|
| `bridge.mjs` | WebSocket server + HTTP control API |
| `lib.mjs` | Hàm gọi bridge (`exec`, `info`, `shot`, …) |
| `shotx.mjs` | Xuất ảnh node ra `shots/` |
| `fix-remote.mjs` | Đổi instance trỏ component ngoài file về component trang 0 (xem bên dưới) |
| `sv3-02.mjs` | Tạo 6 frame trạng thái Đang tải/Rỗng/Lỗi cho bảng điều khiển giảng viên |
| `sv3-03.mjs` | Thêm nút, mẫu hàng, dịch chuyển section |
| `sv3-04.mjs` | Đổi màu tương phản badge, rebind biến màu |
| `sv305-dash.mjs`, `sv305-users.mjs` | Dựng 2 frame tablet 768 cho quản trị |
| `verify02.mjs`, `verify04.mjs`, `verify05.mjs` | Kiểm tra kết quả sau khi sửa |
| `shots/` | Ảnh xem trước kết quả kiểm tra; `before-*` / `after-*` là ảnh trước/sau khi gộp 3 phần (22/12/2026) |

## fix-remote.mjs — đổi instance trỏ ra ngoài file về component trang 0

Dùng khi ai đó copy màn hình từ file Figma khác sang: các instance (sidebar, header, navbar, button…) sẽ trỏ tới component của file kia, sửa trang 0 không cập nhật theo.

```bash
node fix-remote.mjs                    # chạy thử, chỉ in báo cáo, không đổi gì
node fix-remote.mjs --apply            # lưu version sao lưu rồi đổi thật
node fix-remote.mjs --page 1.2         # chỉ xử lý trang có tên bắt đầu bằng "1.2"
node fix-remote.mjs --page 1.2 --apply
```

- Bỏ qua trang "0 …" (component chuẩn) và trang "9 Lưu trữ …".
- Khớp component theo **tên set + bộ thuộc tính** (ví dụ `sidebar | device=desktop, role=student`), không phụ thuộc thứ tự thuộc tính.
- Chạy từng đợt (tối đa 5 lượt) để xử lý cả instance lồng bên trong instance ngoài.
- Khi `--apply` và thực sự có instance cần đổi, tự lưu version Figma "Trước fix-remote – <giờ>" trước khi đổi.
- Báo cáo lưu ở `reports/fix-remote-<giờ>.txt` (không đưa lên git), gồm:
  - số instance đã đổi / còn trỏ ngoài file;
  - `!` component ngoài không có bản cùng tên ở trang 0 (để nguyên, cần SV3 thêm component);
  - `~` component ngoài khác chữ hoặc kích thước so với bản chuẩn;
  - `-` chữ đã gõ đè trong instance bị mất sau khi đổi (cần gõ lại nếu còn cần).

Sau khi chạy `--apply`, nên chạy lại lệnh không có `--apply` để xác nhận "Tổng: sẽ đổi 0 instance".

Lưu ý: script thao tác trên file đang mở trong Figma — sao lưu (lưu version hoặc File → Duplicate) trước khi chạy và kiểm tra lại kết quả sau mỗi lần chạy.
