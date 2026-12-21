# SV3 – Kế hoạch cá nhân (NetWiz CSE122)

> Kế hoạch nén 5 ngày: nộp **21/12/2026**, nội bộ 20/12. Giữ nguyên phạm vi, nhánh và sản phẩm theo file phân công gốc.

## 1. Bạn phụ trách 8 trang

| Nhóm | Trang | File |
|---|---|---|
| Chung | Thông báo | pages/common/notifications.html |
| Chung | 403 | pages/common/403.html |
| Chung | 404 | pages/common/404.html |
| Admin | Dashboard | pages/admin/admin-dashboard.html |
| Admin | Quản lý người dùng | pages/admin/admin-user-management.html |
| Admin | Cấu hình thiết bị | pages/admin/admin-device-config.html |
| Giảng viên | Dashboard | pages/teacher/teacher-dashboard.html |
| Giảng viên | Phân tích lớp | pages/teacher/teacher-class-analysis.html |

## 2. Lộ trình

| Ngày | Việc | Sản phẩm |
|---|---|---|
| 08/12 | Design system + mockup Dashboard GV/Admin + CSS dùng chung | style.css, responsive.css, link Figma |
| 11/12 | Điều hướng, phân quyền, thông báo, 403, 404 | 3 trang common + logic menu |
| 12/12 | Admin Dashboard | admin-dashboard.html |
| 13/12 | Quản lý người dùng | admin-user-management.html |
| 14/12 | Cấu hình thiết bị mẫu | admin-device-config.html |
| 15/12 | Dashboard GV + Phân tích lớp | 2 trang teacher |
| 17/12 | Trạng thái + accessibility + tối/sáng | style.css cập nhật |
| 18/12 | Test 3 trình duyệt + merge dev + review PR SV1 | dev đầy đủ |
| 19–20/12 | README, ai-usage-report, merge main, 8 video | bản nộp |
| 21/12 | Nộp bài | — |

## 3. Thẻ Trello cho SV3 (dán thẳng, không Markdown)

Mỗi thẻ: gán nhãn **SV3 (cam)**, đặt **Due date**, dán tên vào ô tên thẻ, dán mô tả vào Description, các dòng còn lại thêm vào Checklist.

### Thẻ 1 – 08/12

Tên thẻ:
```
[08/12] Design system + mockup Dashboard GV/Admin + CSS dùng chung
```
Mô tả:
```
Nhánh: design/sv3-system, feature/design-system
```
Checklist:
```
Chốt bảng màu, font, cỡ nút, card, form, bảng, modal, toast
Mockup Dashboard Giảng viên + Dashboard Admin + bản mobile 375px
Viết css/style.css: biến CSS, reset, class header/sidebar/card/table/form/modal/toast
Viết css/responsive.css: breakpoint 768px và 480px
Điền link Figma vào design/figma-link.txt
Commit và báo nhóm CSS đã sẵn sàng
```

### Thẻ 2 – 11/12

Tên thẻ:
```
[11/12] Điều hướng, phân quyền, thông báo, 403, 404
```
Mô tả:
```
Nhánh: feature/navigation-errors
```
Checklist:
```
Menu hiện theo vai trò sau khi đăng nhập
Sinh viên mở trang Admin thì hiện 403
Link sai hiện 404
Trang thông báo có trạng thái đã đọc/chưa đọc
Kiểm tra quyền bằng role lưu trong localStorage
Test 3 trang common trên desktop và 375px
```

### Thẻ 3 – 12/12

Tên thẻ:
```
[12/12] Admin Dashboard
```
Mô tả:
```
Nhánh: feature/admin-dashboard
```
Checklist:
```
Thẻ số liệu: số user, số bài, số bài nộp
Biểu đồ tổng quan
Báo cáo tổng quan
Lấy dữ liệu qua api.js của SV2
Có trạng thái rỗng và đang tải
```

### Thẻ 4 – 13/12

Tên thẻ:
```
[13/12] Quản lý người dùng (Admin)
```
Mô tả:
```
Nhánh: feature/admin-user-management
```
Checklist:
```
Bảng tài khoản SV/GV
Thêm và sửa tài khoản
Đổi quyền, vô hiệu hóa thay cho xóa
Tìm kiếm theo tên/email
Lọc theo vai trò
```

### Thẻ 5 – 14/12

Tên thẻ:
```
[14/12] Cấu hình thiết bị mẫu (Admin)
```
Mô tả:
```
Nhánh: feature/admin-device-config
```
Checklist:
```
Thêm/sửa/vô hiệu hóa thiết bị chuẩn: PC, switch, router, hub
Quản lý chương trình học
Dữ liệu này là nguồn cho Topology Editor của SV1
Có trạng thái rỗng và lỗi
```

### Thẻ 6 – 15/12

Tên thẻ:
```
[15/12] Dashboard GV + Phân tích lớp
```
Mô tả:
```
Nhánh: feature/teacher-dashboard-analysis
```
Checklist:
```
Dashboard: tổng quan lớp, chương, mức thực hành
Phân tích: biểu đồ năng lực theo chương
Phân tích: biểu đồ theo tô pô và giao thức
Có trạng thái rỗng
```

### Thẻ 7 – 17/12

Tên thẻ:
```
[17/12] Trạng thái + accessibility + tối/sáng
```
Mô tả:
```
Nhánh: style/states-a11y
```
Checklist:
```
Bộ trạng thái: Đang tải, Rỗng, Lỗi, Vô hiệu hóa, Đang chờ, Bị từ chối, Hoàn thành
Nhãn form đầy đủ, độ tương phản đạt
Dùng được bằng bàn phím
Nút chuyển tối/sáng
Test lại 375px, 768px, desktop
```

### Thẻ 8 – 18/12

Tên thẻ:
```
[18/12] Test đa trình duyệt + merge dev + review PR SV1
```
Mô tả:
```
Nhánh: release/test-dev
```
Checklist:
```
Mở từng trang trên Chrome, Edge, Firefox và ghi lỗi
Nhờ người phụ trách sửa lỗi
Gom các nhánh feature đã review vào dev
Review PR của SV1: đọc code, chạy thử, comment, approve
```

### Thẻ 9 – 20/12

Tên thẻ:
```
[20/12] README + ai-usage-report + merge main
```
Mô tả:
```
Nhánh: release/v1.0
```
Checklist:
```
README: cách chạy, cấu trúc thư mục, bảng kiểm kê
ai-usage-report.md: công cụ, prompt chính, phần AI sinh, phần tự sửa, cách kiểm chứng
Merge dev vào main
Kiểm tra main chạy được trước khi nộp
```

### Thẻ 10 – 20/12

Tên thẻ:
```
[20/12] Quay 8 video OBS SV3
```
Mô tả:
```
Nhánh: docs/sv3-videos
```
Checklist:
```
Đủ 8 video, tên SV3-01-ten-man-hinh.mp4 đến SV3-08
Mỗi video: lộ mặt + giọng
Mở mockup và giải thích thiết kế
Mở HTML/CSS/JS giải thích logic
Sửa nhỏ tại chỗ rồi commit
Làm lại một thao tác theo yêu cầu
```

### Thẻ 11 – 21/12

Tên thẻ:
```
[21/12] Nộp bài
```
Checklist:
```
Kiểm tra link repo, đủ 24 video, README, báo cáo AI
Xác nhận main là bản cuối
Không sửa code trong ngày này
```

## 4. Việc hôm nay 08/12 (theo thứ tự)

1. Hoàn thiện Trello: 5 cột, 4 nhãn, mời 2 bạn, dán thẻ.
2. Tạo Figma design system + mockup 2 dashboard + bản mobile.
3. Viết style.css và responsive.css.
4. Điền design/figma-link.txt.
5. Commit nhánh `design/sv3-system` / `feature/design-system`, báo nhóm.

## 5. Phụ thuộc

- SV2 xong db.json + api.js hôm nay để các màn Admin có dữ liệu.
- SV1 xong topology.js trưa 09/12 để SV2 làm màn #10.
- 17/12 khóa CSS/trạng thái; sau đó chỉ sửa lỗi, không đổi design system.
- 18/12 review PR của SV1 ngay khi có, không dồn.
