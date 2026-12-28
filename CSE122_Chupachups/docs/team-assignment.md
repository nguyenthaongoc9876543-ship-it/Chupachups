# Phân công BTL NetWiz – CSE122

Nhóm 3 sinh viên · Hạn nộp 26/12/2026 (hạn nội bộ 25/12, ngày 26/12 để dự phòng).

## Cách chia

Đề gợi ý chia theo vai trò nhưng bị lệch (8/5/3 màn). Bản này chia lại theo số trang: 16 màn chính + 8 màn dùng chung = 24 trang, mỗi người 8 trang.

- SV1: Khách + trực quan hóa
- SV2: Giảng viên + luyện tập
- SV3: Quản trị + tích hợp

## SV1 – Khách + trực quan hóa

| Công việc | Hạn | Nhánh |
|---|---|---|
| Mockup Figma (Trang chủ, Topology Editor, Packet Sim) | 09/12 | design/sv1-mockup |
| Module topology.js (thêm/kéo-thả/nối dây/xóa, cảnh báo lỗi, xuất–nhập JSON) | 13/12 | feature/topology-module |
| Trang chủ index.html | 14/12 | feature/visitor-home |
| Xem mô phỏng mẫu + Góp ý chủ đề | 16/12 | feature/visitor-pages |
| Đăng nhập / Đăng ký / Quên mật khẩu | 16/12 | feature/auth-pages |
| Topology Editor (sinh viên) | 19/12 | feature/student-topology-editor |
| Packet Flow Simulation | 20/12 | feature/student-packet-sim |
| Responsive toàn dự án (375px, 768px, desktop) | 22/12 | style/responsive-all |
| Quay 8 video OBS (SV1-01…08) | 25/12 | docs/sv1-videos |

## SV2 – Giảng viên + luyện tập

| Công việc | Hạn | Nhánh |
|---|---|---|
| Mockup Figma (Tính toán, Flashcard, Xây bài tập, Chấm bài) | 09/12 | design/sv2-mockup |
| db.json + api.js (10 bảng, 5–8 bản ghi mỗi bảng) | 11/12 | feature/mock-api |
| Thẻ giao thức (Flashcard) + minigame trắc nghiệm | 15/12 | feature/student-flashcards |
| Xây bài tập (Giảng viên) | 16/12 | feature/teacher-exercise-build |
| Bài tập tính toán subnet | 18/12 | feature/student-network-calc |
| Bảng điều khiển (Sinh viên) | 19/12 | feature/student-dashboard |
| Xây tô pô mẫu (Giảng viên) | 20/12 | feature/teacher-topology-builder |
| Chấm bài (Giảng viên) | 20/12 | feature/teacher-grading |
| Hồ sơ + Cài đặt | 22/12 | feature/profile-settings |
| Quay 8 video OBS (SV2-01…08) | 25/12 | docs/sv2-videos |

## SV3 – Quản trị + tích hợp

| Công việc | Hạn | Nhánh |
|---|---|---|
| Khởi tạo repo + Trello + kiểm kê | 07/12 | main / dev |
| Figma: design system + mockup Dashboard GV, Admin | 09/12 | design/sv3-system |
| CSS + component dùng chung | 11/12 | feature/design-system |
| Điều hướng, phân quyền, Thông báo, 403, 404 | 16/12 | feature/navigation-errors |
| Bảng điều khiển Admin | 17/12 | feature/admin-dashboard |
| Quản lý người dùng (Admin) | 18/12 | feature/admin-user-management |
| Cấu hình thiết bị mẫu (Admin) | 19/12 | feature/admin-device-config |
| Bảng điều khiển GV + Phân tích lớp | 20/12 | feature/teacher-dashboard-analysis |
| Bao phủ trạng thái + accessibility + tối/sáng | 22/12 | style/states-a11y |
| Test đa trình duyệt, merge vào dev | 23/12 | release/test-dev |
| README + ai-usage-report.md + merge main | 25/12 | release/v1.0 |
| Quay 8 video OBS (SV3-01…08) | 25/12 | docs/sv3-videos |

## Việc chung

Review PR chéo: SV1 xem PR của SV2, SV2 xem PR của SV3, SV3 xem PR của SV1. Hoàn thành trước 23/12.

## Mốc thời gian

| Mốc | Ngày | Nội dung |
|---|---|---|
| 1 | 07/12 | Repo, Trello, bảng kiểm kê xong |
| 2 | 09/12 | Mockup Figma xong (phải có trước khi code) |
| 3 | 11/12 | CSS dùng chung + db.json/api.js xong |
| 4 | 13/12 | topology.js xong (SV2 cần dùng) |
| 5 | 20/12 | Xong toàn bộ màn hình chính |
| 6 | 22/12 | Responsive, trạng thái, accessibility xong |
| 7 | 23/12 | Test xong, merge hết vào dev |
| 8 | 25/12 | Video, README, merge main xong |
| – | 26/12 | Hạn nộp |
