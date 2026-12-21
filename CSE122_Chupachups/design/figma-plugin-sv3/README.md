# NetWiz SV3 Fixer — plugin Figma cục bộ

Plugin chạy trong Figma Desktop, không gửi dữ liệu ra mạng (`networkAccess: none`).

## Cài 1 lần

1. Cài **Figma Desktop** cho Windows (nếu chưa có): https://www.figma.com/downloads/ → đăng nhập.
2. Mở file NetWiz. **Sao lưu trước:** menu File → Duplicate (bản gốc vẫn giữ nguyên).
3. Menu **Plugins → Development → Import plugin from manifest…** → chọn file `manifest.json` trong thư mục này.
4. Chạy: **Plugins → Development → NetWiz SV3 Fixer**. Nếu Figma hỏi quyền đọc file → bấm Allow.

## Dùng

- Nút **① Quét file → xuất báo cáo**: liệt kê các page, frame, kích thước và chữ trong từng frame (chỉ đọc, không sửa gì). Bấm **Sao chép kết quả** → dán vào file `design/figma-scan.txt` hoặc gửi lại cho AI để viết tiếp phần sửa các việc SV3-01, 02, 03, 05.
- Nút **② Sửa màu tương phản (SV3-04)**: đổi chữ badge xanh `#15803D → #166534`, vàng `#B45309 → #92400E`, mũi tên `‹ ›` màu xám nhạt (`#878A94`…) → `#475569`. Bảng kết quả liệt kê từng node đã sửa / bỏ qua. Sai thì Ctrl + Z để hoàn tác.
- Nút **③ Xuất cấu trúc chi tiết**: chỉ đọc, đổ cây layer (tên, toạ độ, màu, chữ, component + props của instance, cả các lớp con bên trong instance) của 12 frame đích + bảng thống kê màu chữ. Bấm **Sao chép kết quả** → lưu (ghi đè) vào `design/figma-inspect.txt`.
- Nút **④ Đổi tên frame (SV3-01)**: đổi tên toàn bộ 57 frame trên page 3.1 + 3.2 theo quy ước `Trang · Thiết bị · Trạng thái` (vd `admin-dashboard` → `Bảng điều khiển quản trị · Desktop · Mặc định`, `teacher-class-analysis · loading` → `Phân tích lớp · Desktop · Đang tải`). Bảng kết quả liệt kê từng frame đã đổi / đã đúng / không tìm thấy. Sai thì Ctrl + Z để hoàn tác.
