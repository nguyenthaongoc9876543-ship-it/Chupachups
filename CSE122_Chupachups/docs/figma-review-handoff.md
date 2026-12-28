# Biên bản chấm Figma & việc cần sửa — NetWiz (CSE122)

> Ngày chấm: 18/12/2026 · Người chấm: giảng viên (chấm theo bộ tiêu chí mục 08, 09, 11, 19, UI/UX, AI).
> Nguồn chấm: 8 file PDF xuất từ Figma trong thư mục `bản mẫu btl cse122` (197 frame): `0.pdf`, `0_1.pdf`, `1_1.pdf`, `1_2.pdf`, `2_!.pdf`, `2_2.pdf`, `3_1.pdf`, `3_2.pdf`.
> **Chưa có link Figma** (ô link vẫn ghi `[DÁN LINK FIGMA VÀO ĐÂY]`) nên **không kiểm chứng được**: tên frame/file, sơ đồ trang, bảng inventory, component/variant thật, link prototype.

## Cách dùng tài liệu

- Cả nhóm đọc **mục 1 (việc chung)** + **mục 2 (số liệu chuẩn)**.
- Mỗi bạn đọc thêm phần của mình: SV1 → mục 3, SV2 → mục 4, SV3 → mục 5.
- Mã việc: `P0` = sửa trước khi code màn đó · `P1` = nên sửa trước khi nộp · `P2` = làm thêm nếu còn thời gian.
- Cột **"Tr."** là số trang trong file PDF tương ứng (thứ tự trang xuất ra, không phải tên frame).
- Cột **"Xong khi"** là tiêu chí nghiệm thu — tự tick được.

---

## 0. Tình trạng chấm nhanh

| Nhóm kiểm tra | Kết quả | Ghi chú ngắn |
|---|---|---|
| 1. Kho màn hình (mục 08) | **Thiếu** | 16/16 màn chính có desktop + mobile; 2 màn GV bị làm 2 bản trùng; thiếu 5/8 màn dùng chung; tên frame: chưa rõ |
| 2. Tài liệu trước khi code (mục 19) | **Thiếu** | Design system + mockup desktop/mobile tốt; thiếu tablet 768, sơ đồ trang, user flow, inventory, wireframe |
| 3. Trạng thái UI (mục 09) | **Đạt một phần** | Phủ khá tốt; thiếu lẻ vài trạng thái; nghiệp vụ (Đang chờ/Đạt/Chưa đạt/Vô hiệu hóa/Hoàn thành/Bị từ chối) đủ; CRUD quản trị thiếu vài nút |
| 4. Truyền đạt kiến thức trực quan (mục 11) | **Thiếu** | Cả 4 màn đều thiếu phần lõi (xem SV1-01 → SV1-04) |
| 5. Chất lượng UI/UX | **Đạt một phần** | Điều hướng 4 vai trò nhất quán; lỗi tương phản, lệch số liệu, trộn ngôn ngữ, cỡ chữ mobile nhỏ, lệch width mobile |
| 6. Phần AI (tùy chọn) | **Không có** | Không có frame AI nào; nếu đề chỉ tùy chọn thì không trừ |

**Điểm mạnh (giữ nguyên, đừng làm lại):** design system `0.pdf` rất đầy đủ; 16/16 màn chính đều có desktop + mobile; phần lớn màn có đủ loading/empty/error; màu sắc, typography, component nhất quán giữa 3 bạn.

**Ước lượng tiêu chí "truyền đạt kiến thức trực quan" (25%):** ~6,5–7/10. Làm xong nhóm P0 có thể lên ~8–8,5/10.

---

## 1. Việc chung (cả nhóm)

| Mã | Ưu tiên | Việc | Bằng chứng | Cách làm | Xong khi |
|---|---|---|---|---|---|
| G-01 | P0 | Dán link Figma thật | `design/figma-link.txt` vẫn ghi `CHUA CO LINK` | Trong Figma: **Share → Anyone with the link → Viewer**, copy link, dán 1 dòng vào `design/figma-link.txt` | Link mở được ở tab ẩn danh |
| G-02 | P0 | Đặt tên frame & file đúng quy ước | PDF không xuất tên layer; quy tắc `0_1.pdf`: "Frame: Trang · Thiết bị · Trạng thái" | Đổi tên frame theo mẫu `Xây tô pô · Desktop 1440 · Mặc định`; đặt tên file trùng tên HTML trong `docs/screen-list.md` (vd `student-topology-editor`); đổi tên `2_!.pdf` → `2_1.pdf` | Mỗi frame có tên; file xuất ra trùng tên file HTML |
| G-03 | P0 | Chốt 1 bản cho 2 màn giảng viên | Bảng điều khiển GV: `2_!` tr.1 vs `3_1` tr.1; Phân tích lớp: `2_!` tr.5 vs `3_1` tr.2. Theo `screen-list.md` cả 2 màn thuộc SV3 | SV3 giữ bản của mình; SV2 xoá 4 frame trùng (`2_!` tr.1, tr.5; `2_2` tr.1, tr.6). Riêng Dashboard GV bản SV3 thiếu 3 trạng thái → SV3 bổ sung (SV3-02) | Mỗi màn chỉ còn 1 bản desktop + 1 bản mobile |
| G-04 | P1 | Bổ sung frame tablet 768 | Quy tắc `0_1.pdf`: "Desktop 1440×900. Tablet 768. Mobile 375." — không có frame nào rộng 768 | Mỗi bạn vẽ 768 cho 2–3 màn chính (xem việc riêng từng người). Nếu GV xác nhận chỉ cần 2 breakpoint thì ghi chú lại và bỏ mục này | Có frame 768 cho các màn đã phân công |
| G-05 | P0 | Đồng bộ số liệu mẫu theo **mục 2** | 8,2 vs 8,5; "5/6" vs thực tế 4/6; "12/40" vs "28/40"; log Gi0/1 vs bảng Gi0/0 | Dùng đúng bảng số liệu chuẩn ở mục 2 cho mọi màn (desktop + mobile + trạng thái) | Không còn 2 con số mâu thuẫn cho cùng 1 dữ liệu |
| G-06 | P1 | Sửa token tương phản trong `0.pdf` | Xem bảng dưới | SV3 sửa trong design system (0.pdf tr.1, tr.7), sau đó SV1/SV2/SV3 áp dụng lại trong frame của mình | Các dòng trong bảng dưới đạt ≥ 4.5:1 |

### G-06 — Các lỗi tương phản đo được (ước lượng trên PDF)

| Chỗ | Hiện tại | Tỷ lệ | Sửa thành |
|---|---|---|---|
| Thời gian hoạt động "10 phút trước / Hôm qua" (`1_1` tr.4, `1_2` tr.17) | #93A3B8 trên #F8F8F8, 12px | 2,42:1 | #475569 (hoặc #334155) |
| "Nhấn để lật thẻ" (`1_1` tr.9, `1_2` tr.34) | #93A3B8, 12px | 2,42:1 | #475569 |
| "Liên kết R1 ↔ SW1 hợp lệ" (`1_1` tr.6, `1_2` tr.21) | #16A349 trên #D8F8E0, 12px | 2,89:1 | #166534 |
| Badge xanh "Hoàn thành / Hoạt động / Đang bật" (mọi file) | #15803D trên #D8F8E0, 12px | 4,4:1 | Chữ badge xanh → #166534 |
| Badge vàng "Chờ duyệt / Sắp đến hạn / Cần hỗ trợ" | #B35208 trên #F8F0C0, 12px | 4,41:1 | Chữ badge vàng → #92400E |
| Nav đang chọn trên trang chủ (`1_1` tr.1) | #2462EB trên #D8E0F8, 14px | 3,96:1 | #1D4ED8 hoặc nền #DBE7FE |
| Mũi tên phân trang ‹ › (`3_1`, `3_2`) | #878A94, 14px | 3,25:1 | #475569 |
| Sub-label stat card dashboard SV2 (`2_!` tr.1) | teal 2,41:1 · cam 2,03:1 | 2,03–2,41:1 | #475569 (nếu giữ bản này; xoá bản trùng thì bỏ qua) |

---

## 2. Bảng số liệu chuẩn (đề xuất chốt — mọi màn dùng chung)

| Dữ liệu | Giá trị chuẩn | Đang áp dụng ở |
|---|---|---|
| Học phần / lớp | CSE122 · Q11: 44 SV (11 nhóm, 79,5%, 10 chờ) · Q12: 42 SV (10 nhóm, 76,2%, 8 chờ) · Q13: 42 SV (11 nhóm, 83,3%, 6 chờ) → tổng **128 SV, 32 nhóm, 24 chờ chấm** | `3_1` tr.1, `3_2` tr.1 ✓ |
| Giảng viên | Cô Thu Hà (TH) · HK2 2026–2027 | ✓ |
| Sinh viên | Nguyễn Minh Anh (MA) · Tuần 9 | ✓ |
| Tiến độ học phần | 68% · Sơ đồ đã lưu 12 | `1_1` tr.4, `1_2` tr.17 ✓ |
| Điểm tính toán TB của MA | **8,5/10** · 6 bài đã nộp · **4/6 bài ≥ 8** (10, 7, 10, 10, 4, 10) | Sửa dashboard `1_1` tr.4 ("8,2" → "8,5") và nhãn "5/6" → "4/6" ở `1_1` tr.53, `1_2` tr.33. (Cách khác: giữ 5/6 thì phải sửa bảng điểm cho có 5 bài ≥8 và tính lại ĐTB.) |
| Thẻ giao thức của MA | **28/40 thẻ đã thuộc** (còn 12 thẻ) | Sửa `1_1` tr.9 "Tiến độ 12/40" → "28/40 thẻ"; `1_2` tr.34; `1_2` tr.37 "Tiến độ 12/40 thẻ" → "Tiến độ 28/40 thẻ" |
| Cổng R1 | 10.0.0.0/24 → **Gi0/0** · 192.168.10.0/24 → Gi0/1 · 192.168.20.0/24 → Gi0/2 | Sửa log Packet Sim `1_1` tr.7: "qua Gi0/1" → "qua Gi0/0" |
| Hệ thống (Admin) | 1.284 người dùng · 36 GV · 1.240 SV · 982 đang hoạt động (76,5%) | `3_1` tr.4 ✓ |
| Thiết bị mẫu (Admin) | RTR-01 Router chi nhánh · SW-01 Switch phòng lab · PC-01 Máy trạm sinh viên | `3_1` tr.6 ✓ |

---

## 3. Việc của SV1 — file `1_1.pdf` (desktop) và `1_2.pdf` (mobile)

| Mã | Ưu tiên | Việc | Bằng chứng | Cách sửa | Xong khi |
|---|---|---|---|---|---|
| SV1-01 | P0 | Packet Flow Sim thiếu phần lõi trực quan | `1_1` tr.7 (mobile `1_2` tr.25): chi tiết gói tin chỉ có Layer 2 · Ethernet và Layer 3 · IPv4; không có Application/Transport; không có nút bước trước/sau (chỉ Đặt lại, Chạy mô phỏng, 1.0x); không có minh họa đóng/mở header | Thêm panel 4 tầng giống màn Xem mô phỏng mẫu (`1_1` tr.2) — Application (Data) / Transport (Segment) / Internet (Packet) / Network Access (Frame) — với nút **Bước trước / Bước sau**; thêm khối minh họa PDU bọc header khi đi xuống, gỡ header khi đi lên; riêng ICMP ghi rõ "Tầng Transport: không có — ICMP nằm trực tiếp trên IP" | Có frame desktop + mobile ở 2 bước (đóng header và mở header), có nút bước trước/sau |
| SV1-02 | P0 | Topology Editor (HS) thiếu Hub và 2 cảnh báo | `1_1` tr.6, `1_2` tr.21: palette chỉ có PC, Laptop, Switch L2, Router, Server, Cáp mạng; kiểm tra chỉ có "IP trùng" + "Liên kết R1 ↔ SW1 hợp lệ" | Thêm **Hub** vào palette; vẽ thêm 2 frame kết quả "Chạy kiểm tra": (a) "PC3 chưa cấu hình IP" (b) "Mất liên kết: SW2 ↔ R1 chưa nối cáp" | Palette có đủ PC, Switch, Router, Hub; có frame cảnh báo chưa cấu hình IP và mất liên kết |
| SV1-03 | P0 | Bài tập tính toán thiếu nội dung 2/3 tab và minh họa bit | `1_1` tr.8, `1_2` tr.29: chỉ có frame Chia subnet; "Đổi IP/Binary" và "Số cổng Port" chỉ là nhãn tab | Mỗi tab vẽ 1 frame desktop + mobile: **Đổi IP/Binary** (ô nhập IP → kết quả 4 octet nhị phân, bảng trọng số 128…1) và **Số cổng Port** (câu hỏi dịch vụ → cổng, bảng cổng phổ biến); tab Chia subnet thêm dải **32 ô bit** tô màu phần network / host + 1 bước trong lời giải tham chiếu dải bit | Có frame nội dung cho cả 3 tab; có hình minh họa bit |
| SV1-04 | P0 | Thẻ giao thức thiếu chế độ Trắc nghiệm nhanh và mặt sau mặc định | `1_1` tr.9, `1_2` tr.34: toggle chỉ có nhãn; mặt sau (Port 443) chỉ xuất hiện trong frame lỗi `1_1` tr.48 | Vẽ frame **Trắc nghiệm nhanh** (câu hỏi, 4 đáp án, phản hồi đúng/sai, điểm) và frame **mặt sau thẻ mặc định** (Port 443 + giải thích) cho desktop + mobile | Có frame quiz + frame mặt sau; toggle đổi trạng thái được mô tả bằng 2 frame |
| SV1-05 | P0 | Thiếu 3 màn dùng chung: Đăng nhập, Đăng ký, Quên mật khẩu | Không có frame nào trong 8 PDF; chỉ có nút "Đăng nhập" trên navbar | Vẽ 3 màn × desktop 1440 + mobile 375, kèm trạng thái: lỗi validate, sai mật khẩu, gửi thành công; theo AppShell/khung khách trong `0.pdf` tr.4–6 | Có 3 màn desktop + mobile + tối thiểu 2 trạng thái mỗi màn |
| SV1-06 | P1 | Trang chủ desktop thiếu trạng thái loading | `1_1` tr.1, tr.35 (empty), tr.54 (error) — không có loading; mobile có (`1_2` tr.6) | Thêm frame "Trang chủ · Đang tải" (skeleton) cho desktop | Có frame loading desktop |
| SV1-07 | P1 | Lệch số liệu | Xem mục 2: `1_1` tr.4, tr.53; `1_2` tr.17, tr.33, tr.37 | Sửa theo bảng số liệu chuẩn | Các số khớp mục 2 |
| SV1-08 | P1 | Log định tuyến sai cổng | `1_1` tr.7: "R1 Tra bảng định tuyến: 10.0.0.0/24 qua Gi0/1" trái với bảng định tuyến `1_1` tr.6: "10.0.0.0/24 → Gi0/0" | Sửa log thành "qua Gi0/0" (cả bản mobile `1_2` tr.25) | Log khớp bảng định tuyến |
| SV1-09 | P1 | Tương phản kém | Xem G-06: `1_1` tr.4, tr.6, tr.9, tr.1; `1_2` tr.17, tr.21, tr.34 | Đổi màu chữ theo cột "Sửa thành" ở G-06 | Đạt ≥ 4.5:1 |
| SV1-10 | P1 | Trộn ngôn ngữ / tên tầng không thống nhất | `1_1` tr.1: "[12:04:31] SW1 forward frame → port Fa0/2"; `1_1` tr.2: nút "Play"/"Step"; tên tầng "Internet/Network Access" (tr.2) vs "Layer 3 · IPv4" (tr.7) | Log → "SW1 chuyển tiếp frame ra cổng Fa0/2"; nút → "Phát" / "Bước tiếp"; dùng 1 bộ tên tầng: Application · Transport · Internet · Network Access cho cả 2 màn | Không còn chuỗi tiếng Anh trong UI; tên tầng giống nhau ở 2 màn |
| SV1-11 | P1 | Cỡ chữ nhỏ hơn quy tắc nhóm | `0_1.pdf`: "Chữ tối thiểu 12px trên desktop, 14px cho nội dung chính trên mobile". `1_1` tr.1, tr.6, tr.7: nhãn IP/VLAN 10px; `1_2`: nội dung chính 12–13px, nhãn canvas 9–10px | Nâng nhãn desktop lên ≥ 12px; mobile: nội dung chính ≥ 14px, caption ≥ 12px (bỏ 9–10px) | Không còn text < 12px desktop / < 14px nội dung chính mobile |
| SV1-12 | P1 | Mobile lệch chiều rộng | Topology `1_2` tr.21–24: 390px; Packet Sim `1_2` tr.25–28: 358px; quy tắc nhóm: mobile 375 | Kéo 2 nhóm frame về 375px | Tất cả frame mobile rộng 375 |
| SV1-13 | P1 | Thiếu tablet 768 (G-04) | Không có frame 768 | Vẽ 768 cho: Trang chủ, Topology Editor, Packet Flow Sim | Có 3 frame 768 |
| SV1-14 | P2 | Dọn file | `1_2` tr.1–4 là 4 mảnh header 390×65 rời | Xoá hoặc gom vào frame tương ứng | Không còn frame rời |

---

## 4. Việc của SV2 — file `2_!.pdf` (desktop) và `2_2.pdf` (mobile)

| Mã | Ưu tiên | Việc | Bằng chứng | Cách sửa | Xong khi |
|---|---|---|---|---|---|
| SV2-01 | P0 | Thiếu 2 màn dùng chung: Hồ sơ, Cài đặt (người dùng) | Không có frame nào; sidebar SV/GV có link "Cài đặt" (`1_1` tr.4) và avatar (MA/TH) nhưng không có màn. Frame "Cài đặt" `3_1` tr.14 / `3_2` tr.6 là cài đặt **hệ thống** của Quản trị, không phải màn dùng chung | Vẽ 2 màn × desktop 1440 + mobile 375 + 3 trạng thái: **Hồ sơ** (ảnh đại diện, họ tên, email, MSSV/lớp, đổi mật khẩu) và **Cài đặt người dùng** (thông báo, giao diện sáng/tối, ngôn ngữ, bảo mật) | Có 2 màn desktop + mobile + loading/empty/error |
| SV2-02 | P0 | Xoá 4 frame trùng với SV3 (G-03) | `2_!` tr.1 (Bảng điều khiển GV), `2_!` tr.5 (Phân tích lớp), `2_2` tr.1, `2_2` tr.6 — trùng `3_1` tr.1–2, `3_2` tr.1, tr.11 | Xoá 4 frame này khỏi file Figma (và các trạng thái chỉ phục vụ chúng: `2_!` tr.6, tr.10, tr.11, tr.15, tr.16, tr.20; `2_2` tr.7, tr.11, tr.12, tr.16, tr.17, tr.21) sau khi SV3 xác nhận đã có bản tương đương | Mỗi màn GV chỉ còn 1 bộ frame |
| SV2-03 | P1 | Xây tô pô mẫu thiếu trạng thái lỗi trên desktop | `2_!` tr.2 (mặc định), tr.7 (loading), tr.12 (empty), tr.17 (cảnh báo "PC2 chưa có địa chỉ IP") — không có error; mobile có (`2_2` tr.18) | Thêm frame desktop "Không tải được dữ liệu tô pô mẫu" + nút Thử lại (dùng lại state block trong `0.pdf` tr.3) | Có đủ loading/empty/error/cảnh báo trên desktop |
| SV2-04 | P1 | Chấm bài thiếu trạng thái lỗi | `2_!` tr.4, tr.9 (loading), tr.14 (empty), tr.19 (validation "Vui lòng nhập nhận xét khi chọn Chưa đạt") — không có error | Thêm frame "Không tải được danh sách bài nộp" + Thử lại | Có đủ 4 trạng thái |
| SV2-05 | P1 | Xây bài tập gán sai loại | `2_!` tr.3: "Theo dõi gói tin ICMP" và "Phân tích đường đi gói tin" đang để loại "Đổi IP–Binary" | Đổi sang loại phù hợp (thêm loại "Mô phỏng gói tin" hoặc "Bài tập tô pô"); sửa cả bản mobile `2_2` tr.3 | Loại bài khớp nội dung tiêu đề |
| SV2-06 | P1 | Cỡ chữ mobile quá nhỏ | `2_2` gần như toàn bộ chữ là 12px (vd tr.1: 412/483 ký tự ở 12px); quy tắc `0_1.pdf`: nội dung chính mobile ≥ 14px | Nâng body/label chính lên ≥ 14px, chỉ giữ 12px cho caption phụ | Nội dung chính ≥ 14px |
| SV2-07 | P1 | Tương phản dashboard SV2 | `2_!` tr.1: sub-label teal 2,41:1, cam 2,03:1 | Chỉ sửa nếu giữ bản này; đã xoá theo SV2-02 thì bỏ qua | — |
| SV2-08 | P1 | Thiếu tablet 768 (G-04) | Không có frame 768 | Vẽ 768 cho: Xây bài tập, Chấm bài | Có 2 frame 768 |
| SV2-09 | P2 | Tên file | `2_!.pdf` có dấu `!` | Xuất lại thành `2_1.pdf` (G-02) | Tên file sạch |

---

## 5. Việc của SV3 — file `3_1.pdf`, `3_2.pdf`, `0.pdf`

| Mã | Ưu tiên | Việc | Bằng chứng | Cách sửa | Xong khi |
|---|---|---|---|---|---|
| SV3-01 | P0 | Dán link Figma + rà tên frame/file toàn bộ (G-01, G-02) | `design/figma-link.txt` ghi `CHUA CO LINK`; PDF không có tên layer | Dán link Viewer; đặt tên frame theo `Trang · Thiết bị · Trạng thái`; kiểm tra tên file trùng tên HTML trong `screen-list.md` | Link mở được; mọi frame có tên |
| SV3-02 | P0 | Bảng điều khiển GV bản SV3 thiếu cả 3 trạng thái | `3_1` tr.1 (mặc định); `3_1` tr.27–29 là trạng thái của **Phân tích lớp** (tr.2), không phải dashboard | Vẽ thêm 3 frame desktop + 3 frame mobile cho dashboard: "Đang tải tổng quan", "Chưa có dữ liệu tổng quan", "Không thể tải tổng quan" (dùng lại state block `0.pdf` tr.3) | Dashboard GV có đủ loading/empty/error trên cả desktop + mobile |
| SV3-03 | P1 | CRUD quản trị chưa đủ | Cấu hình thiết bị (`3_1` tr.6): chỉ có sửa cấu hình + bật/tắt, **không có "Thêm thiết bị"**. Chương trình học (`3_1` tr.12): có "+ Thêm học phần" và "Sửa" nhưng **thiếu hành động Vô hiệu hóa/Xóa** và form thêm/sửa | Thêm nút "+ Thêm thiết bị" + modal form; thêm nút "Vô hiệu hóa/Kích hoạt" ở cột Thao tác Chương trình học + modal thêm/sửa học phần (theo mẫu modal ở `3_1` tr.7) | Mỗi màn có đủ Thêm / Sửa / Vô hiệu hóa (hoặc Xóa) kèm form |
| SV3-04 | P1 | Sửa token tương phản trong design system (G-06) | `0.pdf` tr.1, tr.7: badge xanh 4,4:1, badge vàng 4,41:1; `3_1` tr.4–6, tr.12: mũi tên phân trang 3,25:1 | Cập nhật token badge: chữ xanh → #166534, chữ vàng → #92400E; icon phân trang → #475569; ghi chú vào `0.pdf` rồi báo cả nhóm áp dụng | Token mới đạt ≥ 4.5:1 và được ghi trong `0.pdf` |
| SV3-05 | P1 | Thiếu tablet 768 (G-04) | Không có frame 768 | Vẽ 768 cho: Bảng điều khiển quản trị, Quản lý người dùng | Có 2 frame 768 |
| SV3-06 | P2 | Phần AI (tùy chọn) | Không có frame AI nào; `db.json` có bảng `aiTutorLogs` nhưng rỗng | Chỉ làm nếu GV cộng điểm: mỗi tính năng AI cần đủ luồng Nhập → Xử lý → Kết quả → Giải thích → Chấp nhận/Sửa/Từ chối + trạng thái thiếu dữ liệu / chưa chắc chắn / lỗi | — |

---

## 6. Ước lượng điểm "truyền đạt kiến thức trực quan" (25%)

| Màn | Có gì tốt | Thiếu gì | Ước điểm hiện tại | Sau khi sửa P0 |
|---|---|---|---|---|
| Packet Flow Simulation | Canvas topology, nhật ký sự kiện có mốc thời gian, chi tiết header L2/L3, tốc độ, bước 3/7 | Application/Transport, nút bước trước/sau, minh họa đóng/mở header | ~6,5/10 | ~8,5/10 |
| Topology Editor | Palette kéo-thả, canvas có nhãn IP/VLAN, Kéo cáp/Xoá, zoom, bảng thuộc tính + định tuyến, cảnh báo IP trùng | Hub, cảnh báo chưa cấu hình IP, mất liên kết | ~7,5/10 | ~9/10 |
| Network Calculation | Ô nhập host/prefix, 3 đáp án, lời giải 5 bước | Minh họa bit, nội dung 2 tab còn lại | ~6/10 | ~8,5/10 |
| Protocol Flashcards | Mặt trước đẹp, lọc theo tầng, tiến độ, nút đánh dấu đã thuộc | Chế độ Trắc nghiệm nhanh, mặt sau mặc định | ~6,5/10 | ~8,5/10 |

**Tổng hiện tại ~6,5–7/10** (≈ 1,6–1,75/2,5 nếu tiêu chí chiếm 25% tổng). Xong nhóm P0 ước ~8–8,5/10.

---

## 7. Thứ tự làm & mốc

| Bước | Việc | Ai |
|---|---|---|
| 1 (ngay, trước khi code tiếp) | Dán link Figma, đặt tên frame/file (G-01, G-02, SV3-01) | SV3 |
| 1 | SV1-01 → SV1-05 (4 màn trực quan + 3 màn auth) | SV1 |
| 1 | SV2-01, SV2-02 (Hồ sơ, Cài đặt + xoá bản trùng) | SV2 |
| 1 | SV3-02 (3 trạng thái Dashboard GV) | SV3 |
| 2 | Toàn bộ P1: G-04 (tablet), G-06 (token), số liệu mục 2, trạng thái còn thiếu, CRUD quản trị | Cả nhóm |
| 3 | P2: AI (nếu có điểm), dọn file | Ai rảnh trước |

- Mốc: xong P0 **trước khi code màn tương ứng**; xong P1 chậm nhất trước mốc nộp nội bộ (20/12 theo `docs/sv3-plan.md`, nộp 21/12 — cả nhóm kiểm tra lại với GV).
- Hai câu nên hỏi GV cho rõ: (1) Tablet 768 có bắt buộc vẽ mockup không hay chỉ cần code responsive? (2) Phần AI là tùy chọn hay có cộng điểm?

---

## 8. Checklist nghiệm thu (Definition of Done)

- [ ] Link Figma đã dán trong `design/figma-link.txt`, quyền Anyone with the link – Viewer, mở được ở tab ẩn danh.
- [ ] Mọi frame đặt tên `Trang · Thiết bị · Trạng thái`; file xuất ra đặt tên trùng file HTML (`student-topology-editor`…).
- [ ] Mỗi màn chỉ còn 1 bản desktop + 1 bản mobile (hết trùng lặp 2 màn GV).
- [ ] 8/8 màn dùng chung có frame desktop + mobile + trạng thái.
- [ ] 4 màn trực quan có đủ phần lõi: Packet Flow 4 tầng + bước trước/sau + minh họa header; Topology HS có Hub + 2 cảnh báo; Tính toán có 3 tab + minh họa bit; Flashcard có quiz + mặt sau.
- [ ] Số liệu khớp bảng mục 2 ở cả desktop và mobile.
- [ ] Không còn text dưới 12px desktop / dưới 14px nội dung chính mobile; mobile rộng 375.
- [ ] Các dòng tương phản ở G-06 đạt ≥ 4.5:1.
- [ ] Xuất lại PDF mới sau khi sửa và gửi lại cả nhóm + GV.
