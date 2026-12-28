# NetWiz Design System — đặc tả dựng Figma

> Trạng thái: **chưa có Figma MCP trong phiên này**, nên file này là bản đặc tả để dựng tay.
> Mọi token dưới đây khớp 100% với `css/style.css` (`:root`). Không tự đổi tên khi dựng.
> Link Figma thật điền vào `design/figma-link.txt`; hiện file đang ghi “CHUA CO LINK”.

---

## 0. Cấu trúc file Figma

**Tên file:** `NetWiz Design System`
**Pages:**

| Page | Nội dung | Frame gốc |
|---|---|---|
| `Design System` | Foundations + Components + Mockups | — |
| `Foundations` (khuyến nghị tách) | Màu, chữ, khoảng cách, radius, shadow | `Foundations` 1600 × auto |
| `Components` (khuyến nghị tách) | Toàn bộ component + state | `Components` 1600 × auto |
| `Mockups` | 3 mockup | xem mục 7 |

**Quy ước layer:** `block/element/variant` viết thường, gạch chéo phân cấp.
Ví dụ: `btn/primary/md`, `form/input/focus`, `card/header/title`, `table/row/hover`, `modal/confirm`, `toast/success`.
**Auto layout:** dùng cho mọi component; spacing lấy đúng token bên dưới.
**Figma variables:** đặt tên trùng biến CSS (bỏ tiền tố `--`), ví dụ `color/primary/600`, `space/4`, `radius/md`.

---

## 1. Màu sắc (Figma color styles)

### Primary — Blue
| Token | Hex | Dùng cho |
|---|---|---|
| `color/primary/50` | `#EEF4FF` | nền nhấn, hover ghost |
| `color/primary/100` | `#DBE7FE` | ring focus, badge nền |
| `color/primary/200` | `#BFD4FE` | viền nhấn nhẹ |
| `color/primary/300` | `#93B6FD` | viền hover |
| `color/primary/400` | `#6193FA` | viền hover mạnh |
| `color/primary/500` | `#3B76F6` | focus ring |
| `color/primary/600` | `#2563EB` | **primary**, nền nút chính |
| `color/primary/700` | `#1D4ED8` | hover nút chính, link |
| `color/primary/800` | `#1E40AF` | active, sidebar active |
| `color/primary/900` | `#1E3A8A` | chữ trên nền sáng |

### Secondary — Teal
| Token | Hex |
|---|---|
| `color/secondary/50` | `#F0FDFA` |
| `color/secondary/100` | `#CCFBF1` |
| `color/secondary/200` | `#99F6E4` |
| `color/secondary/300` | `#5EEAD4` |
| `color/secondary/400` | `#2DD4BF` |
| `color/secondary/500` | `#14B8A6` |
| `color/secondary/600` | `#0D9488` |
| `color/secondary/700` | `#0F766E` — **secondary** |
| `color/secondary/800` | `#115E59` |
| `color/secondary/900` | `#134E4A` |

### Neutral — Slate
| Token | Hex |
|---|---|
| `color/neutral/50` | `#F8FAFC` |
| `color/neutral/100` | `#F1F5F9` |
| `color/neutral/200` | `#E2E8F0` |
| `color/neutral/300` | `#CBD5E1` |
| `color/neutral/400` | `#94A3B8` |
| `color/neutral/500` | `#64748B` |
| `color/neutral/600` | `#475569` |
| `color/neutral/700` | `#334155` |
| `color/neutral/800` | `#1E293B` |
| `color/neutral/900` | `#0F172A` |

### Ngữ nghĩa & bề mặt
| Token | Hex | Ghi chú |
|---|---|---|
| `color/success` | `#15803D` | nền 50 `#F0FDF4`, 100 `#DCFCE7` |
| `color/warning` | `#B45309` | nền 50 `#FFFBEB`, 100 `#FEF3C7` |
| `color/danger` | `#B91C1C` | nền 50 `#FEF2F2`, 100 `#FEE2E2` |
| `color/info` | `#0369A1` | nền 50 `#F0F9FF`, 100 `#E0F2FE` |
| `color/bg` | `#F4F7FB` | nền trang |
| `color/surface` | `#FFFFFF` | card, header |
| `color/surface-2` | `#F8FAFC` | hàng sọc, footer card |
| `color/text` | `#0F172A` | chữ chính |
| `color/text-muted` | `#475569` | chữ phụ |
| `color/text-subtle` | `#64748B` | caption |
| `color/border` | `#E2E8F0` | viền thường |
| `color/border-strong` | `#CBD5E1` | viền input |
| `color/sidebar-bg` | `#0E1B2E` | nền sidebar |
| `color/sidebar-hover` | `#17263C` | hover nav |
| `color/sidebar-text` | `#CBD5E1` | chữ nav |
| `color/sidebar-text-strong` | `#F8FAFC` | chữ nav active |
| `color/sidebar-border` | `#1E2F47` | viền sidebar |
| `color/overlay` | `#0F172A` 55% | nền modal |
| `color/focus` | `#3B76F6` | ring focus |

**Tương phản (đã kiểm):** text `#0F172A` trên `#FFFFFF` = 17,9:1; `#475569` trên `#FFFFFF` = 7,5:1; trắng trên primary `#2563EB` = 5,2:1; trắng trên danger `#B91C1C` = 6,5:1; trắng trên success `#15803D` = 5,0:1; trắng trên warning `#B45309` = 5,0:1. Đạt WCAG AA cho chữ thường.

---

## 2. Typography

| Vai trò | Token | Size / Line-height | Weight | Layer |
|---|---|---|---|---|
| H1 | `--fs-36` | 36 / 45 (1.25) | 700 | `type/h1` |
| H2 | `--fs-24` | 24 / 30 | 700 | `type/h2` |
| H3 | `--fs-20` | 20 / 25 | 600 | `type/h3` |
| H4 | `--fs-18` | 18 / 23 | 600 | `type/h4` |
| Body L | `--fs-18` | 18 / 29 | 400 | `type/body-lg` |
| Body | `--fs-16` | 16 / 26 | 400 | `type/body` |
| Body S | `--fs-14` | 14 / 22 | 400 | `type/body-sm` |
| Caption | `--fs-12` | 12 / 19 | 400 | `type/caption` |
| Stat number | `--fs-30` | 30 / 38 | 700 | `type/stat` |
| Code / IP | `--fs-14` | 14 / 21 | 400 mono | `type/code` |

**Font:** `Inter` (400/500/600/700/800) cho giao diện — hỗ trợ tiếng Việt đầy đủ.
`JetBrains Mono` (400/500/600) cho IP, subnet, lệnh, code.
Letter-spacing: heading `-0.01em`; nhãn uppercase `0.06em`; table header `0.04em`.

---

## 3. Spacing, radius, shadow

**Spacing (bước 4px):** `space/1` 4 · `2` 8 · `3` 12 · `4` 16 · `5` 20 · `6` 24 · `7` 28 · `8` 32 · `10` 40 · `12` 48 · `16` 64.
**Radius:** `radius/sm` 6 · `radius/md` 10 · `radius/lg` 16 · `radius/full` 999.
**Shadow:**
- `shadow/sm`: `0 1 2 rgba(15,23,42,.06)`
- `shadow/md`: `0 4 12 rgba(15,23,42,.08)`
- `shadow/lg`: `0 12 32 rgba(15,23,42,.14)`

**Khung:** header 64 (mobile 56) · sidebar 264 (thu gọn 76) · content max 1280 · page padding 24 (tablet 16, mobile 12).
**Breakpoint:** 1024 (icon rail) · 768 (off-canvas, 2 cột) · 480 (1 cột) · 360 (nén thêm).

---

## 4. Component — thông số & layer

### 4.1 Button
Layer: `btn/{variant}/{size}/{state}` — variants: primary, secondary, outline, ghost, danger; sizes sm/md/lg.

| Size | Height | Padding ngang | Font | Radius |
|---|---|---|---|---|
| sm | 32 | 12 | 12/600 | 6 |
| md | 40 | 16 | 14/600 | 10 |
| lg | 48 | 24 | 16/600 | 10 |

| Variant | Nền | Viền | Chữ | Hover | Active |
|---|---|---|---|---|---|
| primary | primary-600 | primary-600 | #FFF | primary-700 | primary-800 |
| secondary | secondary-700 | secondary-700 | #FFF | secondary-800 | secondary-800 |
| outline | surface | border-strong | text | bg primary-50, viền primary-400, chữ primary-700 | — |
| ghost | trong suốt | trong suốt | primary-700 | primary-50 | — |
| danger | danger | danger | #FFF | danger-600 | — |

Disabled: opacity 55%, cursor not-allowed, không đổ bóng. Focus: ring `#3B76F6` 2px, offset 2.
Nút icon: 40×40, radius 10, hover nền neutral-100.

### 4.2 Card
Layer: `card` → `card/header`, `card/body`, `card/footer`.
Nền surface, viền border 1px, radius 16, shadow sm. Header padding 16/20, có đường kẻ dưới. Body padding 20. Footer nền surface-2.
**Stat card:** padding 20, radius 16, nhãn 14/500 muted, số 30/700, icon 40×40 radius 10 nền primary-50.

### 4.3 Form
- `form/group`: gap 8, margin-bottom 20.
- `form/label`: 14/600, dấu `*` màu danger.
- `form/input`: cao 40, padding 8/12, radius 10, viền `#CBD5E1`, chữ 14. Placeholder `#94A3B8`.
  - hover: viền primary-300 · focus: viền primary-600 + ring 3px primary-100 · disabled: nền neutral-100.
  - error: viền danger + ring danger-100, helper chuyển `.form-error` màu danger 12/500.
- `form/select`: như input, mũi tên 5×5 ở phải, padding phải 32.
- `form/textarea`: min-height 104, resize dọc.
- `form/checkbox`, `form/radio`: 18×18, accent primary-600; disabled opacity 55%.
- `form/switch`: track 44×24 full, knob 18, cách mép 3; bật primary-600, knob dịch 20.

### 4.4 Table
Layer: `table` → `table/header`, `table/row`, `table/cell`, `table/pagination`.
Bọc ngoài `.table-wrapper` (overflow-x auto). Bảng min-width 640 (mobile 560).
Header: nền surface-2, chữ 12/600 uppercase `0.04em`, padding 12/20, viền dưới border.
Row: padding 12/20, cao tối thiểu 48; hàng chẵn nền surface-2; hover nền primary-50; viền dưới border (hàng cuối bỏ).
Ô số: tabular-nums. Ô IP/code: JetBrains Mono.
Pagination: nút 36×36 (mobile 44×44), radius 6, active nền primary-600 chữ trắng.

### 4.5 Badge
Cao 24, padding 0/8, radius full, 12/600, chấm tròn 6px cùng màu chữ.
Nền/chữ: default neutral-100/700 · success success-100/700 · warning warning-100/700 · danger danger-100/700 · info info-100/700 · primary primary-100/700. Biến thể `plain` bỏ chấm.

### 4.6 Modal
Layer: `modal` → `overlay`, `dialog`, `header`, `body`, `footer`.
Overlay `#0F172A` 55%. Dialog rộng 520 (wide 720), radius 16, shadow lg, max-height calc(100vh − 32).
Header padding 20, title 18/600, description 14 muted. Body padding 20, cuộn dọc. Footer padding 16/20, nền surface-2, nút căn phải.
Mobile ≤480: dialog gần full (padding ngoài 8), footer nút giãn đều.
Mở: `.is-open` — overlay fade, dialog từ `translateY(12px) scale(.98)` về 0/1.

### 4.7 Toast
Stack cố định góc phải trên, rộng 360 (mobile full hai mép). Toast padding 16, radius 10, viền trái 4px theo loại, shadow md.
Icon 24×24 nền 100 tương ứng; title 14/600; message 12 muted; nút đóng 24×24.
Success `#15803D` · warning `#B45309` · error `#B91C1C` · info `#0369A1`. Hiện/ẩn bằng `.is-visible` (opacity + translateX 16 → 0).

### 4.8 Sidebar / Header
Sidebar nền `#0E1B2E`, rộng 264; brand cao 64; nav item cao 44, radius 10, gap 12; active nền primary-800.
Thu gọn 76: ẩn nhãn, icon căn giữa. ≤768: off-canvas, trượt từ trái, overlay 55%, đóng bằng overlay/ESC.
Header cao 64, sticky, nền trắng, viền dưới; gồm nút menu, tiêu đề, tìm kiếm (max 360), chuông, avatar 36.

---

## 5. Trạng thái bắt buộc trong Figma

Mỗi component có đủ: `default`, `hover`, `focus`, `disabled`, `error` (form/table) — dùng component variants + properties, không nhân bản rời.

---

## 6. Bảng màu nền tảng — lưu ý dựng

- Dùng Figma **Color styles** đúng tên `color/...`, không dùng fill thủ công.
- Text styles đặt tên `type/h1`…`type/caption`, `type/code`.
- Effect styles: `shadow/sm|md|lg`.

---

## 7. Mockups — kích thước & bố cục

### 7.1 Frame `01 Dashboard Giảng viên`
- Kích thước: **1440 × 1180** (auto-height khi dựng).
- Sidebar 264 × full; header 64; vùng nội dung: padding 24, max 1280 (ở 1440 còn 1176 sau sidebar).
- Grid 12 cột, gap 20.

| Vùng | Kích thước | Nội dung |
|---|---|---|
| Page header | full × 64 | “Chào buổi sáng, Thầy Nam” + 2 nút |
| Hàng 1 | 4 × (col-3) | Lớp đang dạy 3 · Sinh viên 128 · Bài chờ chấm 42 · Điểm TB 7,8 |
| Hàng 2 | col-8 + col-4 | Bảng “Lớp học phần” (3 lớp, progress, badge) + “Lịch tháng 12” |
| Hàng 3 | col-8 + col-4 | Bar chart “Tiến độ chương 1–5” + list “Bài tập cần chấm” |
| Hàng 4 | col-8 + col-4 | Bar chart “Thống kê điểm” + timeline “Hoạt động gần đây” |

### 7.2 Frame `02 Dashboard Admin`
- Kích thước: **1440 × 1180**.
- Cùng khung sidebar/header; tiêu đề “Tổng quan hệ thống”.

| Vùng | Kích thước | Nội dung |
|---|---|---|
| Hàng 1 | 4 × (col-3) | Tổng người dùng 1.284 · Giảng viên 36 · Sinh viên 1.212 · Đang hoạt động 1.096 |
| Hàng 2 | col-8 + col-4 | Bảng “Quản lý tài khoản” (5 dòng, vai trò, trạng thái, phân trang) + “Sức khỏe hệ thống” (4 progress) |
| Hàng 3 | col-8 + col-4 | Bar chart “Tăng trưởng người dùng” (7 tháng) + timeline “Hoạt động gần đây” |

### 7.3 Frame `03 Mobile 375`
- Hai frame **375 × 812** đặt cạnh nhau, cách 32: `03a GV mobile`, `03b Admin mobile`.
- Sidebar ẩn (off-canvas 300px hoặc 84vw), overlay 55%; header 56; page padding 12.
- Nội dung 1 cột, stat card 1 cột, chart cao 130, bảng cuộn ngang trong khung (min-width 560).
- Nút/ô nhập cao ≥44, font ô nhập 16.

### 7.4 Layer map chung cho dashboard
```
page
├── sidebar (264)
│   ├── brand
│   ├── nav (nav-link × N)
│   └── footer
├── header (64)
└── main/page (padding 24)
    ├── page-header
    └── grid-12
        ├── stat-card × 4
        ├── card/…
```

---

## 8. Bàn giao
1. Dựng đúng token + component variants + 3 mockup theo bố cục trên.
2. Đặt tên layer theo mục 0; bật Auto layout, dùng constraints cho mobile.
3. Xuất link xem được (Anyone with link – Viewer), dán 1 dòng vào `design/figma-link.txt`.
4. Đối chiếu chéo với `design/design-system.html` và `design/preview.html` trước khi báo nhóm.
