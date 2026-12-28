# Danh sách màn hình – NetWiz

16 màn chính + 8 màn dùng chung = 24 trang.

## Màn chính

| # | Trang | File | Người phụ trách | Nhánh | Hạn |
|---|---|---|---|---|---|
| 1 | Trang chủ | pages/visitor/index.html | SV1 | feature/visitor-home | 14/12 |
| 2 | Xem mô phỏng mẫu | pages/visitor/visitor-packet-preview.html | SV1 | feature/visitor-pages | 16/12 |
| 3 | Góp ý chủ đề | pages/visitor/visitor-topic-feedback.html | SV1 | feature/visitor-pages | 16/12 |
| 4 | Bảng điều khiển sinh viên | pages/student/student-dashboard.html | SV2 | feature/student-dashboard | 19/12 |
| 5 | Topology Editor | pages/student/topology-editor.html | SV1 | feature/student-topology-editor | 19/12 |
| 6 | Mô phỏng gói tin | pages/student/packet-sim.html | SV1 | feature/student-packet-sim | 20/12 |
| 7 | Tính toán subnet | pages/student/network-calculation.html | SV2 | feature/student-network-calc | 18/12 |
| 8 | Thẻ giao thức | pages/student/protocol-flashcards.html | SV2 | feature/student-flashcards | 15/12 |
| 9 | Bảng điều khiển giảng viên | pages/teacher/teacher-dashboard.html | SV3 | feature/teacher-dashboard-analysis | 20/12 |
| 10 | Xây tô pô mẫu | pages/teacher/teacher-topology-builder.html | SV2 | feature/teacher-topology-builder | 20/12 |
| 11 | Xây bài tập | pages/teacher/teacher-exercise-build.html | SV2 | feature/teacher-exercise-build | 16/12 |
| 12 | Chấm bài | pages/teacher/teacher-grading.html | SV2 | feature/teacher-grading | 20/12 |
| 13 | Phân tích lớp | pages/teacher/teacher-class-analysis.html | SV3 | feature/teacher-dashboard-analysis | 20/12 |
| 14 | Bảng điều khiển quản trị | pages/admin/admin-dashboard.html | SV3 | feature/admin-dashboard | 17/12 |
| 15 | Quản lý người dùng | pages/admin/admin-user-management.html | SV3 | feature/admin-user-management | 18/12 |
| 16 | Cấu hình thiết bị | pages/admin/admin-device-config.html | SV3 | feature/admin-device-config | 19/12 |

## Màn dùng chung

| Trang | File | Người phụ trách | Nhánh | Hạn |
|---|---|---|---|---|
| Đăng nhập | pages/common/login.html | SV1 | feature/auth-pages | 16/12 |
| Đăng ký | pages/common/register.html | SV1 | feature/auth-pages | 16/12 |
| Quên mật khẩu | pages/common/forgot-password.html | SV1 | feature/auth-pages | 16/12 |
| Hồ sơ | pages/common/profile.html | SV2 | feature/profile-settings | 22/12 |
| Cài đặt | pages/common/settings.html | SV2 | feature/profile-settings | 22/12 |
| Thông báo | pages/common/notifications.html | SV3 | feature/navigation-errors | 16/12 |
| 403 | pages/common/403.html | SV3 | feature/navigation-errors | 16/12 |
| 404 | pages/common/404.html | SV3 | feature/navigation-errors | 16/12 |

## Ghi chú phụ thuộc

- Màn #10 dùng lại `js/modules/topology.js` của SV1 (phải xong trước 13/12).
- `db.json` + `js/api.js` (SV2) và CSS dùng chung (SV3) phải xong trước 11/12 để cả nhóm bắt đầu code màn hình.
