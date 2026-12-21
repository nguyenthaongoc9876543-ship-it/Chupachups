# NetWiz Figma bridge

Bộ script hỗ trợ sửa trực tiếp file Figma NetWiz từ terminal thông qua plugin cục bộ `design/figma-plugin-sv3/`.

## Cách chạy

1. Cài Node.js và Figma Desktop; import plugin theo hướng dẫn trong `design/figma-plugin-sv3/README.md`.
2. Mở file NetWiz trong Figma Desktop và chạy plugin **NetWiz SV3 Fixer** (để cửa sổ plugin mở).
3. Chạy bridge từ thư mục này:

   ```bash
   node bridge.mjs
   ```

   Bridge mở WebSocket cổng `3055` và HTTP điều khiển cổng `3056`.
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
| `sv3-02.mjs` | Tạo 6 frame trạng thái Đang tải/Rỗng/Lỗi cho bảng điều khiển giảng viên |
| `sv3-03.mjs` | Thêm nút, mẫu hàng, dịch chuyển section |
| `sv3-04.mjs` | Đổi màu tương phản badge, rebind biến màu |
| `sv305-dash.mjs`, `sv305-users.mjs` | Dựng 2 frame tablet 768 cho quản trị |
| `verify02.mjs`, `verify04.mjs`, `verify05.mjs` | Kiểm tra kết quả sau khi sửa |
| `shots/` | Ảnh xem trước kết quả kiểm tra |

Lưu ý: script thao tác trên file đang mở trong Figma — sao lưu (File → Duplicate) trước khi chạy và kiểm tra lại kết quả sau mỗi lần chạy.
