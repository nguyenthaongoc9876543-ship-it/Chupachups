# Trello board – NetWiz CSE122 (kế hoạch nén 5 ngày)

> Giữ nguyên 100% công việc, người phụ trách, tên nhánh và sản phẩm theo file phân công gốc. Chỉ dời mốc –5 ngày. Hạn nộp: **21/12/2026** (nội bộ 20/12).

## Cách dùng (khoảng 10 phút)

1. Tạo board `NetWiz – CSE122 BTL`, tạo 5 cột theo thứ tự bên dưới.
2. Tạo 4 nhãn màu: **SV1 xanh dương**, **SV2 xanh lá**, **SV3 cam**, **Mốc tím**.
3. Copy từng thẻ vào đúng cột, đặt hạn (Due date) và gán thành viên.
4. Mỗi tối 21h họp 10 phút và kéo thẻ theo trạng thái thực tế.

### Lưu ý khi dán vào Trello

Trello không hiển thị Markdown trong mô tả. Vì vậy khi copy từ file này:

- **Tên thẻ:** chỉ dán phần tên, bỏ `**`, dấu backtick và có thể bỏ tiền tố `[08/12]`.
- **Hạn:** đặt bằng ô **Due date** của thẻ, không ghi vào mô tả.
- **Nhãn:** gán bằng **Labels** (SV1/SV2/SV3/Mốc).
- **Checklist:** bấm **Checklist** trong thẻ rồi thêm từng dòng; bỏ ký hiệu `- [ ]`.
- **Mô tả:** chỉ dán dòng nhánh, ví dụ: `Nhánh: design/sv1-mockup, feature/topology-module`.

## 5 cột

| Cột | Dùng để |
|---|---|
| Backlog | Các thẻ từ 09/12 đến 21/12 |
| Hôm nay | Việc của ngày 08/12 |
| Đang làm | Thẻ đang thực hiện (mỗi người tối đa 2 thẻ) |
| Chờ review | PR/thẻ đã xong, chờ người khác xem |
| Hoàn thành | Đã merge + đã quay video |

## Cột "Hôm nay" – 08/12

### [08/12] SV1 – Chốt mockup 3 màn + bắt đầu topology.js
**Nhãn:** SV1 · **Hạn:** 08/12/2026 · **Nhánh:** `design/sv1-mockup`, `feature/topology-module`

- [ ] Mockup Trang chủ: header, banner, giới thiệu khóa, 3 card module, nút Đăng nhập/Đăng ký
- [ ] Mockup Topology Editor: thanh thiết bị trái, canvas giữa, bảng thuộc tính phải, nút Lưu/Lưu nháp, vùng lỗi
- [ ] Mockup Packet Sim: máy gửi → router → máy nhận, nút Tiến/Lùi/Tự chạy/Reset
- [ ] Cả 3 màn có trạng thái rỗng / đang tải / lỗi
- [ ] Ghi đặc tả topology.js: thêm, kéo–thả, nối dây, xóa, cảnh báo PC thiếu IP & thiết bị mồ côi, xuất/nhập JSON
- [ ] Bắt đầu khung module topology.js

### [08/12] SV2 – Chốt mockup 4 màn + db.json/api.js
**Nhãn:** SV2 · **Hạn:** 08/12/2026 · **Nhánh:** `design/sv2-mockup`, `feature/mock-api`

- [ ] Mockup Tính toán subnet, Flashcard, Xây bài tập, Chấm bài (kèm trạng thái rỗng/lỗi)
- [ ] db.json đủ 10 bảng: users, courses, chapters, lessons, topologies, devices, protocols, exercises, submissions, aiTutorLogs
- [ ] Mỗi bảng 5–8 bản ghi mẫu
- [ ] api.js gom hàm lấy/thêm/sửa/xóa dùng chung
- [ ] Báo SV1 và SV3 gọi thử dữ liệu thành công

### [08/12] SV3 – Design system + CSS dùng chung + figma-link
**Nhãn:** SV3 · **Hạn:** 08/12/2026 · **Nhánh:** `design/sv3-system`, `feature/design-system`

- [ ] Chốt bảng màu, font, cỡ nút, card, form, bảng, modal, toast
- [ ] Mockup Dashboard Giảng viên, Dashboard Admin và bản mobile
- [ ] style.css + responsive.css có biến CSS và class dùng lại
- [ ] Điền link Figma vào design/figma-link.txt
- [ ] Push để cả nhóm dùng chung

## Cột "Backlog" – 09/12 → 21/12

### [09/12] SV1 – topology.js xong (Mốc 4)
**Nhãn:** SV1 · **Hạn:** 09/12/2026 (hạn nén 08/12) · **Nhánh:** `feature/topology-module`

- [ ] Thêm thiết bị lên canvas, kéo–thả, nối dây, xóa
- [ ] Cảnh báo PC chưa có IP, thiết bị bị bỏ rơi
- [ ] Xuất/nhập sơ đồ dạng JSON
- [ ] SV2 chạy thử được để dùng cho màn #10

### [09/12] SV1 – Trang chủ index
**Nhãn:** SV1 · **Hạn:** 09/12/2026 · **Nhánh:** `feature/visitor-home`

- [ ] Header, banner, giới thiệu khóa
- [ ] 3 card module: tô pô / gói tin / giao thức
- [ ] Nút Đăng nhập / Đăng ký
- [ ] Hiển thị tốt ở desktop và 375px

### [09/12] SV3 – Review mockup cả nhóm
**Nhãn:** SV3 · **Hạn:** 09/12/2026 · **Nhánh:** `design/sv3-system`

- [ ] Xem mockup của SV1 và SV2
- [ ] Đối chiếu design system, góp ý trước khi code
- [ ] Chốt màu/font cuối cùng cho cả nhóm

### [10/12] SV2 – Flashcard + minigame trắc nghiệm
**Nhãn:** SV2 · **Hạn:** 10/12/2026 · **Nhánh:** `feature/student-flashcards`

- [ ] Mặt trước tên giao thức, mặt sau cổng + TCP/UDP + mô tả
- [ ] Bấm để lật, đánh dấu Đã nhớ/Chưa nhớ
- [ ] Minigame 4 đáp án có tính điểm

### [11/12] SV1 – Xem mô phỏng mẫu + Góp ý chủ đề
**Nhãn:** SV1 · **Hạn:** 11/12/2026 · **Nhánh:** `feature/visitor-pages`

- [ ] Demo rút gọn 1 gói tin qua các lớp TCP/IP, không cần đăng nhập
- [ ] Form góp ý có validate, lưu qua mock API
- [ ] Hiện danh sách góp ý

### [11/12] SV1 – Đăng nhập / Đăng ký / Quên mật khẩu
**Nhãn:** SV1 · **Hạn:** 11/12/2026 · **Nhánh:** `feature/auth-pages`

- [ ] 3 form có validate
- [ ] Đăng nhập kiểm tra bảng users rồi chuyển trang theo vai trò
- [ ] Quên mật khẩu mô phỏng thông báo "đã gửi email"

### [11/12] SV2 – Xây bài tập (Giảng viên)
**Nhãn:** SV2 · **Hạn:** 11/12/2026 · **Nhánh:** `feature/teacher-exercise-build`

- [ ] Tạo bài: tiêu đề, loại (subnet/cổng/luồng gói tin), đề, đáp án, lời giải
- [ ] Bảng danh sách, tìm kiếm, lọc theo loại
- [ ] Sửa và vô hiệu hóa thay cho xóa

### [11/12] SV3 – Điều hướng, phân quyền, Thông báo, 403, 404
**Nhãn:** SV3 · **Hạn:** 11/12/2026 · **Nhánh:** `feature/navigation-errors`

- [ ] Menu theo vai trò
- [ ] SV mở trang Admin thì hiện 403; link sai hiện 404
- [ ] Trang thông báo có đã đọc/chưa đọc

### [12/12] SV3 – Bảng điều khiển Admin
**Nhãn:** SV3 · **Hạn:** 12/12/2026 · **Nhánh:** `feature/admin-dashboard`

- [ ] Thẻ số liệu: số user, số bài, số bài nộp
- [ ] Biểu đồ và báo cáo tổng quan

### [13/12] SV2 – Bài tập tính toán subnet
**Nhãn:** SV2 · **Hạn:** 13/12/2026 · **Nhánh:** `feature/student-network-calc`

- [ ] Nhập IP + mask → địa chỉ mạng, broadcast, số host, dải host hợp lệ
- [ ] Hiện dạng nhị phân, tô màu bit mạng/bit host
- [ ] Giải thích từng bước; SV làm bài GV giao và nộp bài

### [13/12] SV3 – Quản lý người dùng (Admin)
**Nhãn:** SV3 · **Hạn:** 13/12/2026 · **Nhánh:** `feature/admin-user-management`

- [ ] Bảng tài khoản SV/GV: thêm, sửa, đổi quyền, vô hiệu hóa
- [ ] Tìm kiếm, lọc theo vai trò

### [14/12] SV1 – Topology Editor (Sinh viên)
**Nhãn:** SV1 · **Hạn:** 14/12/2026 · **Nhánh:** `feature/student-topology-editor`

- [ ] Thanh thiết bị trái, canvas giữa, bảng thuộc tính phải (tên, IP)
- [ ] Nút Lưu/Lưu nháp, vùng hiện lỗi
- [ ] Canvas trống hiện hướng dẫn

### [14/12] SV2 – Bảng điều khiển (Sinh viên)
**Nhãn:** SV2 · **Hạn:** 14/12/2026 · **Nhánh:** `feature/student-dashboard`

- [ ] Thẻ tổng kết: tiến độ %, điểm TB
- [ ] Tiến độ 3 module, bảng bài đã nộp kèm trạng thái
- [ ] 1 biểu đồ, có trạng thái rỗng

### [14/12] SV3 – Cấu hình thiết bị mẫu (Admin)
**Nhãn:** SV3 · **Hạn:** 14/12/2026 · **Nhánh:** `feature/admin-device-config`

- [ ] Thêm/sửa/vô hiệu hóa thiết bị chuẩn: PC, switch, router, hub
- [ ] Quản lý chương trình học
- [ ] Dữ liệu này là nguồn cho Topology Editor

### [15/12] SV1 – Packet Flow Simulation
**Nhãn:** SV1 · **Hạn:** 15/12/2026 · **Nhánh:** `feature/student-packet-sim`

- [ ] Gói tin chạy Application → Transport → Network → Data link ở máy gửi
- [ ] Qua router rồi mở gói ngược ở máy nhận
- [ ] Nút Tiến/Lùi/Tự chạy/Reset, hiện header thêm ở mỗi lớp

### [15/12] SV2 – Xây tô pô mẫu (Giảng viên)
**Nhãn:** SV2 · **Hạn:** 15/12/2026 · **Nhánh:** `feature/teacher-topology-builder`

- [ ] Dựng sơ đồ chuẩn, đặt tên, mô tả, lưu làm học liệu
- [ ] Danh sách để sửa/lưu trữ
- [ ] Dùng lại topology.js của SV1

### [15/12] SV2 – Chấm bài (Giảng viên)
**Nhãn:** SV2 · **Hạn:** 15/12/2026 · **Nhánh:** `feature/teacher-grading`

- [ ] Danh sách bài nộp, lọc Đang chờ/Đạt/Chưa đạt
- [ ] Xem câu trả lời cạnh đáp án đúng
- [ ] Nhập điểm + nhận xét, đổi trạng thái

### [15/12] SV3 – Dashboard GV + Phân tích lớp
**Nhãn:** SV3 · **Hạn:** 15/12/2026 · **Nhánh:** `feature/teacher-dashboard-analysis`

- [ ] Dashboard: tổng quan lớp, chương, mức thực hành
- [ ] Phân tích: biểu đồ năng lực theo chương/tô pô/giao thức

### [15/12] Mốc 5 – Xong 16 màn chính
**Nhãn:** Mốc · **Hạn:** 15/12/2026

- [ ] Đủ 16 màn chính chạy được với dữ liệu mock
- [ ] Không còn màn nào ở trạng thái khung

### [16/12] Cả nhóm – Đệm sửa lỗi + hỗ trợ review
**Nhãn:** Cả nhóm · **Hạn:** 16/12/2026

- [ ] Sửa lỗi phát sinh sau Mốc 5
- [ ] Hỗ trợ người khác review PR

### [17/12] SV1 – Responsive toàn dự án
**Nhãn:** SV1 · **Hạn:** 17/12/2026 · **Nhánh:** `style/responsive-all`

- [ ] Kiểm tra mọi trang ở 375px, 768px, desktop
- [ ] Sửa menu, bảng cuộn ngang, thu nhỏ canvas

### [17/12] SV2 – Hồ sơ + Cài đặt
**Nhãn:** SV2 · **Hạn:** 17/12/2026 · **Nhánh:** `feature/profile-settings`

- [ ] Xem/sửa thông tin cá nhân, đổi mật khẩu có validate
- [ ] Bật/tắt thông báo, chế độ tối/sáng

### [17/12] SV3 – Trạng thái + accessibility + tối/sáng
**Nhãn:** SV3 · **Hạn:** 17/12/2026 · **Nhánh:** `style/states-a11y`

- [ ] Bộ trạng thái: Đang tải, Rỗng, Lỗi, Vô hiệu hóa, Đang chờ, Bị từ chối, Hoàn thành
- [ ] Nhãn form, độ tương phản, dùng bàn phím, nút tối/sáng

### [17/12] Mốc 6 – Responsive + trạng thái + a11y xong
**Nhãn:** Mốc · **Hạn:** 17/12/2026

### [18/12] Cả nhóm – Review PR chéo
**Nhãn:** Cả nhóm · **Hạn:** 18/12/2026

- [ ] SV1 xem PR của SV2
- [ ] SV2 xem PR của SV3
- [ ] SV3 xem PR của SV1
- [ ] Comment rồi approve ngay khi có PR, không dồn

### [18/12] SV3 – Test đa trình duyệt + merge vào dev
**Nhãn:** SV3 · **Hạn:** 18/12/2026 · **Nhánh:** `release/test-dev`

- [ ] Mở từng trang trên Chrome/Edge/Firefox, ghi lỗi
- [ ] Nhờ người phụ trách sửa
- [ ] Gom các nhánh feature đã review vào dev

### [18/12] Mốc 7 – Test xong, merge hết vào dev
**Nhãn:** Mốc · **Hạn:** 18/12/2026

### [19/12] SV1 – Quay 8 video OBS
**Nhãn:** SV1 · **Hạn:** 20/12/2026 · **Nhánh:** `docs/sv1-videos`

- [ ] Đủ 8 video SV1-01…08, mỗi trang 1 video
- [ ] Lộ mặt + giọng, mở mockup, giải thích code, sửa nhỏ tại chỗ rồi commit

### [19/12] SV2 – Quay 8 video OBS
**Nhãn:** SV2 · **Hạn:** 20/12/2026 · **Nhánh:** `docs/sv2-videos`

- [ ] Đủ 8 video SV2-01…08
- [ ] Cùng yêu cầu như SV1

### [19/12] SV3 – README + ai-usage-report
**Nhãn:** SV3 · **Hạn:** 20/12/2026 · **Nhánh:** `release/v1.0`

- [ ] README: cách chạy, cấu trúc, bảng kiểm kê
- [ ] ai-usage-report.md: công cụ, prompt chính, phần AI sinh, phần tự sửa, cách kiểm chứng

### [20/12] SV3 – 8 video + merge main
**Nhãn:** SV3 · **Hạn:** 20/12/2026 · **Nhánh:** `docs/sv3-videos`, `release/v1.0`

- [ ] Đủ 8 video SV3-01…08
- [ ] Merge dev vào main

### [20/12] Mốc 8 – Video + README + merge main xong
**Nhãn:** Mốc · **Hạn:** 20/12/2026

- [ ] Đủ 24 video (8/người)
- [ ] main chứa bản hoàn chỉnh

### [21/12] Nộp bài
**Nhãn:** Mốc · **Hạn:** 21/12/2026

- [ ] Kiểm tra link repo, video, README, báo cáo AI
- [ ] Không sửa code trong ngày này

## Cột "Đang làm", "Chờ review", "Hoàn thành"

- **Đang làm:** kéo thẻ từ Backlog/Hôm nay sang khi bắt đầu; mỗi người tối đa 2 thẻ.
- **Chờ review:** thẻ đã code xong + đã mở PR; ghi link PR vào mô tả thẻ.
- **Hoàn thành:** chỉ chuyển vào khi đã merge và đã quay video.

## Nhắc nhanh

- Mốc 1–3 đã trễ so với lịch nén, nên 08/12 là ngày bù: mockup + db.json/api.js + CSS phải xong trước 23h.
- topology.js là điểm nghẽn: chốt trưa 09/12 để SV2 làm màn #10.
- Review chéo chạy song song từ 11/12, không đợi đến 18/12.
