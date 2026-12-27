# NetWiz – CSE122 Bài tập lớn

Website học mạng máy tính cho sinh viên: mô phỏng gói tin, tô pô kéo–thả, tính subnet, thẻ giao thức, cùng các màn hình cho giảng viên và quản trị.

- Nhóm: 3 sinh viên
- Hạn nộp: 26/12/2026 (hạn nội bộ 25/12)
- 16 màn chính + 8 màn dùng chung = 24 trang, mỗi người 8 trang

## Cách chạy

Cần cài Node.js (để chạy mock API).

```bash
# 1. Chạy mock API từ thư mục gốc dự án
npx json-server --watch db.json --port 3000

# 2. Mở trang bằng Live Server (VS Code) hoặc trình duyệt
#    ví dụ: pages/visitor/index.html
```

Mock API chạy tại `http://localhost:3000` (users, courses, chapters, lessons, topologies, devices, protocols, exercises, submissions, aiTutorLogs).

## Cấu trúc thư mục

```
btl/
├── README.md
├── .gitignore
├── db.json                  # Mock API (JSON Server)
├── docs/
│   ├── project-proposal.md
│   ├── screen-list.md
│   ├── team-assignment.md
│   └── ai-usage-report.md
├── design/
│   ├── figma-link.txt
│   └── mockups/
│       ├── sv1/
│       ├── sv2/
│       └── sv3/
├── pages/
│   ├── visitor/             # index, packet-preview, topic-feedback
│   ├── student/             # dashboard, topology, packet-sim, subnet, flashcards
│   ├── teacher/             # dashboard, analysis, topology-builder, exercise-build, grading
│   ├── admin/               # dashboard, user-management, device-config
│   └── common/              # login, register, forgot-password, profile, settings, notifications, 403, 404
├── assets/
│   ├── images/
│   ├── icons/
│   └── data/
├── css/
│   ├── style.css
│   └── responsive.css
└── js/
    ├── main.js
    ├── api.js
    └── modules/
        ├── topology.js
        └── packet-sim.js
```

## Phân công

| Thành viên | Vai trò | Màn chính | Màn dùng chung |
|---|---|---|---|
| SV1 | Khách + trực quan hóa | #1 index, #2 packet-preview, #3 topic-feedback, #5 topology-editor, #6 packet-sim | login, register, forgot-password |
| SV2 | Giảng viên + luyện tập | #4 student-dashboard, #7 network-calculation, #8 protocol-flashcards, #10 teacher-topology-builder, #11 teacher-exercise-build, #12 teacher-grading | profile, settings |
| SV3 | Quản trị + tích hợp | #9 teacher-dashboard, #13 teacher-class-analysis, #14 admin-dashboard, #15 admin-user-management, #16 admin-device-config | notifications, 403, 404 |

Trách nhiệm chéo: SV1 phụ trách JS/DOM tô pô, packet-sim, responsive; SV2 phụ trách db.json/mock API và review PR; SV3 phụ trách design system, điều hướng, trạng thái, QA, phát hành.

## Tiến độ màn hình

Các màn đã dựng xong theo thẻ Trello (cập nhật dần khi từng thẻ hoàn thành):

| Màn hình | Tệp | Xem thử | Nội dung chính |
|---|---|---|---|
| Tổng quan hệ thống | `pages/admin/admin-dashboard.html` | `?demo=admin` | Số liệu tổng quan toàn hệ thống |
| Quản lý tài khoản | `pages/admin/admin-user-management.html` | `?demo=admin` | Thêm/sửa tài khoản, phân quyền, khóa/mở khóa, tìm kiếm, lọc vai trò + trạng thái, phân trang, xuất CSV |
| Thông báo | `pages/common/notifications.html` | mọi vai trò | Lọc tất cả/chưa đọc/đã đọc, đánh dấu đã đọc |
| 403 / 404 | `pages/common/403.html`, `pages/common/404.html` | mọi vai trò | Báo không có quyền / không tìm thấy trang, có link về trang chủ theo vai trò |
| Bảng điều khiển giảng viên | `pages/teacher/teacher-dashboard.html` | `?demo=teacher` | Số liệu lớp đang dạy, bài chờ chấm, học phần phụ trách, bài tập đã giao, thông báo |
| Phân tích lớp | `pages/teacher/teacher-class-analysis.html` | `?demo=teacher` | Điểm trung bình, phân bố điểm, tỉ lệ đạt theo bài tập và theo học viên, lọc theo bài tập, xuất CSV |
| Cấu hình thiết bị mẫu | `pages/admin/admin-device-config.html` | `?demo=admin` | Thêm/sửa/bật-tắt thiết bị mẫu, tìm kiếm + lọc, chương trình học, nhật ký thao tác, xuất CSV |

Các trang dùng chung cho mọi màn: `css/style.css`, `css/responsive.css`, `js/api.js`, `js/main.js`, `js/ui.js`.

## Nhánh Git

- `main` – bản ổn định, chỉ merge từ `dev` khi phát hành
- `dev` – nhánh tích hợp của cả nhóm
- Nhánh công việc: `feature/*`, `design/*`, `style/*`, `docs/*`, `release/*`

Quy trình mỗi màn hình: mockup → HTML → CSS responsive → JS → dữ liệu mock → validate → nhánh Git → commit → PR (người khác review) → merge `dev` → video OBS → cập nhật README.

## Mốc thời gian

| Mốc | Ngày | Nội dung |
|---|---|---|
| 1 | 07/12 | Repo, Trello, bảng kiểm kê xong |
| 2 | 09/12 | Mockup Figma xong |
| 3 | 11/12 | CSS dùng chung + db.json/api.js xong |
| 4 | 13/12 | topology.js xong |
| 5 | 20/12 | Xong toàn bộ màn hình chính |
| 6 | 22/12 | Responsive, trạng thái, accessibility xong |
| 7 | 23/12 | Test xong, merge hết vào dev |
| 8 | 25/12 | Video, README, merge main xong |
| – | 26/12 | Hạn nộp |

## Màn hình SV2

| Thẻ | Trang | Video OBS |
|---|---|---|
| T-15 | pages/teacher/teacher-exercise-build.html | SV2-15-xay-bai-tap.mp4 |
| T-16 | pages/teacher/teacher-topology-builder.html | SV2-16-xay-to-po.mp4 |
| T-17 | pages/teacher/teacher-grading.html | SV2-17-cham-bai.mp4 |
| T-18 | pages/common/profile.html, settings.html | SV2-18-ho-so-cai-dat.mp4 |
