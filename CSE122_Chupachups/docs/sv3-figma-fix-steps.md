# SV3 — Hướng dẫn sửa trực tiếp trên Figma (NetWiz)

> Link file: https://www.figma.com/design/et29pOodoV5lYv5nmRhPyZ/NetWiz (quyền xem/sửa: bất kỳ ai có link — đã dán vào `design/figma-link.txt`).
> Lý do phải tự làm trên Figma: công cụ AI không đăng nhập được vào Figma nên không sửa canvas giúp được; hướng dẫn dưới đây viết theo thao tác chuột/bàn phím cho người mới.
> Trang PDF tương ứng trong thư mục `bản mẫu btl cse122` được ghi trong ngoặc để bạn mở ra đối chiếu.

## Phím & thao tác dùng nhiều

| Việc | Cách làm |
|---|---|
| Mở panel Layers / Pages | Bấm biểu tượng Figma góc trên trái (hoặc bấm đúp tên page ở thanh trên cùng) |
| Tìm nhanh một frame | Bấm vào panel Layers rồi Ctrl + F, gõ tên frame |
| Nhái (duplicate) frame | Chọn frame → Ctrl + D → kéo bản mới sang phải, cách 100px |
| Đổi tên frame | Nhái đúp vào tên frame trong panel Layers → dán tên → Enter |
| Sửa chữ trong frame | Nhái đúp vào chữ → Ctrl + A → dán chữ mới → Esc |
| Copy định dạng (màu, chữ, bo góc) | Chọn lớp mẫu → Ctrl + Alt + C → chọn lớp cần đổi → Ctrl + Alt + V |
| Phóng to vừa frame | Chọn frame → Shift + 2 |
| Đổi màu chữ | Chọn lớp chữ → panel Design bên phải → mục Fill → dán mã màu (vd `#475569`) → Enter |

Quy ước tên frame (việc SV3-01): `Trang · Thiết bị · Trạng thái` — ví dụ `Bảng điều khiển · Desktop · Đang tải`.

---

## Việc 1 — SV3-01: Link + tên frame + tên file (đã làm sẵn phần link)

- [x] Link Figma: đã dán vào `design/figma-link.txt`.
- [ ] Đổi tên 2 frame Bảng điều khiển trong file: frame SV3 (cột cảnh báo "24" trên sidebar) đặt tên `Bảng điều khiển · Desktop · Mặc định` và bản mobile `Bảng điều khiển · Mobile · Mặc định`; đổi tên tương tự các frame khác của bạn theo mẫu `Trang · Thiết bị · Trạng thái`.
- [ ] Khi xuất PDF gửi nhóm: đặt tên file trùng tên HTML trong `docs/screen-list.md` (ví dụ trang Quản lý người dùng → `admin-user-management.pdf`).

---

## Việc 2 — SV3-02: 6 frame trạng thái cho Bảng điều khiển GV (làm trước, P0)

Nguồn để nhái:
- Khung dashboard GV: frame `Bảng điều khiển` của bạn (PDF `3_1` tr.1, cao 1440×1347).
- Khối trạng thái mẫu: 3 frame Phân tích lớp (`3_1` tr.27 Đang tải, tr.28 Chưa có, tr.29 Lỗi) — chứa đúng vòng tròn icon + tiêu đề + phụ đề + (nút Thử lại).
- Bản mobile: frame Bảng điều khiển mobile (`3_2` tr.1); khối trạng thái mobile lấy từ 3 dải `3_2` tr.13 (01 Đang tải), tr.14 (02 Chưa có dữ liệu), tr.15 (03 Lỗi kết nối).

Thao tác desktop (làm 3 lần):
1. Chọn frame `Bảng điều khiển` → Ctrl + D 3 lần → xếp 3 bản sang phải, mỗi bản cách 100px.
2. Đổi tên lần lượt: `Bảng điều khiển · Desktop · Đang tải`, `… · Chưa có dữ liệu`, `… · Lỗi`.
3. Trong mỗi bản: **giữ nguyên** sidebar, topbar (tìm kiếm, avatar TH), tiêu đề trang "Bảng điều khiển", dòng chào + phụ đề, footer. **Xoá** toàn bộ phần từ hàng 4 thẻ số liệu ("Lớp đang dạy 3 …") trở xuống dưới.
4. Copy khối trạng thái (vòng tròn icon + tiêu đề + phụ đề) từ frame Phân tích lớp tương ứng (`3_1` tr.27/28/29) → dán vào giữa vùng nội dung → sửa chữ theo bảng dưới.

| Frame | Icon | Tiêu đề (thay chữ cũ) | Phụ đề | Nút |
|---|---|---|---|---|
| Đang tải | vòng tròn ◌ như tr.27 | `Đang tải tổng quan` | `Vui lòng chờ trong giây lát.` | không |
| Chưa có dữ liệu | ô vuông □ như tr.28 | `Chưa có dữ liệu tổng quan` | `Số liệu sẽ hiển thị khi có hoạt động.` | không |
| Lỗi | dấu ! như tr.29 | `Không thể tải tổng quan` | `Kiểm tra kết nối rồi thử lại.` | giữ nút `Thử lại` |

Thao tác mobile (làm 3 lần):
1. Nhái frame Bảng điều khiển mobile → đổi tên `Bảng điều khiển · Mobile · Đang tải`, `… · Chưa có dữ liệu`, `… · Lỗi`.
2. Giữ thanh trên (☰, "Bảng điều khiển", chuông, avatar TH) + dòng chào; xoá phần thẻ số liệu và danh sách lớp phía dưới.
3. Dán khối trạng thái mobile từ `3_2` tr.13/14/15 → sửa chữ giống bảng trên. Riêng khối lỗi mobile ghi phụ đề `Không kết nối được máy chủ.`, giữ nút `Thử lại`; bỏ nút `Tạo mới` của khối tr.14 nếu có.

**Xong khi:** có đủ 3 frame desktop + 3 frame mobile, chữ đúng bảng, cùng tên quy ước.

---

## Việc 3 — SV3-03: Bổ sung CRUD cho 2 màn quản trị (P1)

Nguồn để nhái: modal "Thêm tài khoản" và "Khóa tài khoản?" ở bảng trạng thái thao tác (`3_1` tr.7, mục 01 và 04); nút "+ Thêm tài khoản" ở frame Quản lý tài khoản (`3_1` tr.5).

### 3a. Cấu hình thiết bị (`3_1` tr.6) — thêm nút + modal + toast
1. Trong frame `Cấu hình thiết bị mô phỏng`, copy nút "+ Thêm tài khoản" từ frame Quản lý tài khoản → dán vào góc phải hàng tiêu đề → sửa chữ thành `+ Thêm thiết bị`.
2. Nhái modal "Thêm tài khoản" (`3_1` tr.7 mục 01) → dán cạnh frame → sửa nội dung:

| Thành phần | Chữ mới |
|---|---|
| Tiêu đề | `Thêm thiết bị` |
| Phụ đề | `Điền thông tin bắt buộc để tạo thiết bị mẫu.` |
| Trường 1 | nhãn `Tên thiết bị *` · placeholder `Nhập tên thiết bị` |
| Trường 2 | nhãn `Mã thiết bị *` · placeholder `Nhập mã thiết bị` |
| Trường 3 | nhãn `Loại thiết bị *` · placeholder `Chọn loại thiết bị` (select: Router / Switch / PC) |
| Trường 4 | nhãn `Mô tả` · placeholder `Mô tả ngắn về thiết bị` |
| Nút | `Hủy` · `Tạo thiết bị` |

3. Nhái toast xanh (✓) ở `3_1` tr.7 → sửa: tiêu đề `Đã tạo thiết bị`, dòng dưới `Thiết bị RTR-02 · Router chi nhánh 2 đã được thêm vào danh sách.`

### 3b. Chương trình học (`3_1` tr.12) — thêm hành động + modal + toast
1. Cột Thao tác mỗi dòng đang là `Xem lớp | Sửa`: thêm `Vô hiệu hóa` (cho CSE122, CSE123 — đang Hoạt động) và `Kích hoạt` (cho CSE221 — đang Vô hiệu hóa); copy định dạng chữ của "Sửa" sang chữ mới.
2. Nhái modal "Khóa tài khoản?" (`3_1` tr.7 mục 04) → sửa: tiêu đề `Vô hiệu hóa học phần?`, dòng phụ `CSE122 · Mạng máy tính`, nội dung `Học phần sẽ bị ẩn khỏi danh sách mở lớp. Có thể kích hoạt lại sau.`, nút `Hủy` · `Vô hiệu hóa`.
3. Nhái toast xanh ✓ → `Đã vô hiệu hóa học phần` / `Học phần CSE122 đã được chuyển sang trạng thái Vô hiệu hóa.`
4. Nhái modal "Thêm tài khoản" (`3_1` tr.7 mục 01) → modal `Thêm học phần`:

| Thành phần | Chữ |
|---|---|
| Tiêu đề | `Thêm học phần` |
| Phụ đề | `Tạo học phần mới trong NetWiz.` |
| Trường 1 | nhãn `Mã học phần *` · placeholder `VD: CSE124` |
| Trường 2 | nhãn `Tên học phần *` · placeholder `Nhập tên học phần` |
| Trường 3 | nhãn `Số chương` · giá trị `5` |
| Trường 4 | nhãn `Trạng thái` · select `Hoạt động` / `Vô hiệu hóa` |
| Nút | `Hủy` · `Tạo học phần` |

5. Nhái modal "Chỉnh sửa tài khoản" (`3_1` tr.7 mục 02) → modal `Sửa học phần`: phụ đề `Cập nhật thông tin học phần CSE122.`, các trường điền sẵn `CSE122` / `Mạng máy tính` / `5` / `Hoạt động`, nút `Hủy` · `Lưu thay đổi`.

**Xong khi:** mỗi màn có đủ nút Thêm + Sửa + Vô hiệu hóa/Kích hoạt, mỗi hành động có modal và toast đi kèm.

---

## Việc 4 — SV3-04: Sửa màu tương phản trong Design System (P1)

1. Mở page chứa Design System (PDF `0.pdf`). Tìm các badge xanh (Hoàn thành, Hoạt động, Đang bật, Ổn định): chọn lớp chữ trong badge → Fill đổi `#15803D` → **`#166534`**.
2. Badge vàng (Đang chờ, Chờ duyệt, Sắp đến hạn, Cần hỗ trợ, Bảo trì): chữ đổi `#B45309` → **`#92400E`**.
3. Nếu badge là component: sửa ở component chính trước, các bản đã dán sẽ tự đổi; chỗ nào không tự đổi thì chọn chữ → dán mã màu.
4. Mũi tên phân trang `‹` `›` trong các frame của bạn (`3_1`, `3_2`): Fill đổi → **`#475569`**.
5. Ghi chú vào bảng màu trong `0.pdf` một dòng: `Chữ badge: success #166534 · warning #92400E` để cả nhóm dùng theo.

**Xong khi:** badge xanh/vàng đạt tương phản ≥ 4.5:1 (xanh ~6.3:1, vàng ~6.1:1), mũi tên phân trang ~7:1, ghi chú có trong `0.pdf`.

---

## Việc 5 — SV3-05: 2 frame tablet 768 (P1 — hỏi lại GV nếu được)

1. Trong frame `Khung chung` (`0.pdf` tr.4) đã có sẵn "Thanh bên — Ba thiết bị · hai vai trò": copy phiên bản **Tablet** của vai trò Quản trị.
2. Nhái frame `Bảng điều khiển quản trị` (desktop) → đổi tên `Bảng điều khiển quản trị · Tablet 768` → chọn frame → panel Design → ô **W** gõ `768`.
3. Thay sidebar desktop bằng sidebar Tablet vừa copy. Nội dung: 4 thẻ thống kê xếp **2 cột × 2 hàng**; các thẻ còn lại (Sức khỏe hệ thống, Tăng trưởng người dùng, Máy chủ mô phỏng, Hoạt động gần đây) xếp **1 cột**; bảng "Quản lý tài khoản" ẩn cột "Đăng nhập cuối" cho vừa.
4. Làm tương tự cho `Quản lý người dùng · Tablet 768`: hàng bộ lọc (Tìm kiếm, Vai trò, Trạng thái, Đặt lại) xuống 2 dòng; bảng ẩn cột "Đăng nhập cuối", giữ cột Thao tác (Sửa · Phân quyền · Khóa).

**Xong khi:** có 2 frame rộng đúng 768, không tràn chữ, dùng sidebar Tablet của `0.pdf`.

---

## Việc 6 — SV3-06: Phần AI (P2, chỉ làm nếu GV cộng điểm)

Chưa cần làm. Nếu GV xác nhận có điểm: mỗi tính năng AI cần đủ 5 bước Nhập → Xử lý → Kết quả → Giải thích → Chấp nhận/Sửa/Từ chối và 3 trạng thái thiếu dữ liệu / chưa chắc chắn / lỗi.

---

## Sau khi sửa xong

- [ ] Xuất lại PDF từ Figma (File → Export frames to PDF) và gửi lại cả nhóm + GV.
- [ ] Chụp/tick vào checklist mục 8 của `docs/figma-review-handoff.md`.
