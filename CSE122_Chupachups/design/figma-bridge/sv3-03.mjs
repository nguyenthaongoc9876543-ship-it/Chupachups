// SV3-03: add device / curriculum actions + modal samples.
import { exec } from './lib.mjs';

const r = await exec(`
  const log = [];
  const p31 = await figma.getNodeByIdAsync('8:1252'); await p31.loadAsync();
  const T = (root, name, idx) => {
    const all = root.findAll(n => n.type === 'TEXT' && n.name === name);
    return all[idx || 0];
  };
  async function setT(node, text) {
    if (!node) { log.push('  (thiếu text cho: ' + text + ')'); return; }
    await figma.loadFontAsync(node.fontName);
    node.characters = text;
  }
  async function setIn(root, name, idx, text) { await setT(T(root, name, idx), text); }

  // ---------- 1. "+ Thêm thiết bị" on Cấu hình thiết bị ----------
  const devHeader = await figma.getNodeByIdAsync('22:1333');
  if (!devHeader.children.some(c => c.name === 'action-button')) {
    const src = await figma.getNodeByIdAsync('333:2030');
    const b = src.clone();
    devHeader.appendChild(b);
    await setIn(b, 'button-label', 0, '+ Thêm thiết bị');
    log.push('thêm nút "+ Thêm thiết bị" id=' + b.id);
  } else log.push('đã có nút ở Cấu hình thiết bị');

  // ---------- 2. Vô hiệu hóa / Kích hoạt buttons in curriculum table ----------
  const COL_LOP = ['333:2050', '333:2065', '333:2080', '333:2095'];
  const cellAct = [['333:2069', 'Vô hiệu hóa'], ['333:2084', 'Vô hiệu hóa'], ['333:2099', 'Kích hoạt']];
  const firstCell = await figma.getNodeByIdAsync('333:2069');
  if (firstCell.children.length < 3) {
    for (const id of COL_LOP) { const c = await figma.getNodeByIdAsync(id); c.resize(100, c.height); }
    for (const [cid, label] of cellAct) {
      const cell = await figma.getNodeByIdAsync(cid);
      const edit = cell.children[1];
      const b = edit.clone();
      cell.appendChild(b);
      await setIn(b, 'button-label', 0, label);
      b.resize(label === 'Vô hiệu hóa' ? 104 : 92, b.height);
      b.name = 'action-button';
    }
    log.push('thêm nút Vô hiệu hóa/Kích hoạt vào 3 dòng; cột Lớp mở 168→100');
  } else log.push('đã có nút Vô hiệu hóa trong bảng');

  // ---------- 3. Samples 09–12 on admin action board ----------
  const board = await figma.getNodeByIdAsync('22:1629');
  if (board.children.some(c => c.name === 'device-curriculum-states')) {
    log.push('đã có mẫu 09–12');
    return log;
  }
  const rowSrc = await figma.getNodeByIdAsync('22:1632');
  const lockEx = await figma.getNodeByIdAsync('22:1706');
  const toastOk = await figma.getNodeByIdAsync('22:1781');

  // Row A: 09 Thêm thiết bị + 10 Vô hiệu hóa học phần
  const rowA = rowSrc.clone();
  board.appendChild(rowA);
  rowA.name = 'device-curriculum-states';
  const exAdd = rowA.children[0];
  rowA.children[1].remove();
  const exDis = lockEx.clone();
  rowA.appendChild(exDis);

  {
    const ex = exAdd;
    await setIn(ex, 'state-label', 0, '09 · THÊM THIẾT BỊ');
    const panel = ex.findOne(n => n.name === 'sample-panel');
    await setIn(panel, 'state-heading', 0, 'Thêm thiết bị');
    await setIn(panel, 'state-description', 0, 'Điền thông tin bắt buộc để tạo thiết bị mẫu.');
    const inputs = panel.children.filter(c => c.name === 'input');
    const sel = panel.children.find(c => c.name === 'select');
    const actions = panel.children.find(c => c.name === 'form-actions');
    await setIn(inputs[0], 'input-label', 0, 'Tên thiết bị *');
    await setIn(inputs[0], 'input-placeholder', 0, 'Nhập tên thiết bị');
    await setIn(inputs[1], 'input-label', 0, 'Mã thiết bị *');
    await setIn(inputs[1], 'input-placeholder', 0, 'VD: RTR-02');
    await setIn(sel, 'label', 0, 'Loại thiết bị *');
    await setIn(sel, 'select-value', 0, 'Chọn loại thiết bị');
    const extra = inputs[0].clone();
    panel.insertChild(panel.children.indexOf(actions), extra);
    await setIn(extra, 'input-label', 0, 'Mô tả');
    await setIn(extra, 'input-placeholder', 0, 'Mô tả ngắn về thiết bị');
    await setIn(actions, 'button-label', 1, 'Tạo thiết bị');
    const toast = toastOk.clone();
    panel.appendChild(toast);
    await setIn(toast, 'toast-title', 0, 'Đã tạo thiết bị');
    await setIn(toast, 'toast-message', 0, 'Thiết bị RTR-02 đã được thêm vào danh sách.');
  }
  {
    const ex = exDis;
    await setIn(ex, 'state-label', 0, '10 · VÔ HIỆU HÓA HỌC PHẦN');
    await setIn(ex, 'modal-title', 0, 'Vô hiệu hóa học phần?');
    await setIn(ex, 'modal-description', 0, 'CSE122 · Mạng máy tính');
    await setIn(ex, 'modal-copy', 0, 'Học phần sẽ bị ẩn khỏi danh sách mở lớp. Có thể kích hoạt lại sau.');
    const prim = ex.findOne(n => n.name === 'modal-button-primary');
    await setIn(prim, 'button-label', 0, 'Vô hiệu hóa');
    await setIn(ex, 'toast-title', 0, 'Đã vô hiệu hóa học phần');
    await setIn(ex, 'toast-message', 0, 'Học phần CSE122 đã chuyển sang Vô hiệu hóa.');
  }

  // Row B: 11 Thêm học phần + 12 Sửa học phần
  const rowB = rowSrc.clone();
  board.appendChild(rowB);
  rowB.name = 'curriculum-forms';
  const COURSE = [
    [rowB.children[0], '11 · THÊM HỌC PHẦN', 'Thêm học phần', 'Tạo học phần mới trong NetWiz.', ['VD: CSE124', 'Nhập tên học phần', 'VD: 5'], 'Chọn trạng thái', 'Tạo học phần'],
    [rowB.children[1], '12 · SỬA HỌC PHẦN', 'Sửa học phần', 'Cập nhật thông tin học phần CSE122.', ['CSE122', 'Mạng máy tính', '5'], 'Hoạt động', 'Lưu thay đổi']
  ];
  for (const [ex, label, head, desc, vals, selVal, primary] of COURSE) {
    await setIn(ex, 'state-label', 0, label);
    const panel = ex.findOne(n => n.name === 'sample-panel');
    await setIn(panel, 'state-heading', 0, head);
    await setIn(panel, 'state-description', 0, desc);
    const inputs = panel.children.filter(c => c.name === 'input');
    const sel = panel.children.find(c => c.name === 'select');
    const actions = panel.children.find(c => c.name === 'form-actions');
    const extra = inputs[1].clone();
    panel.insertChild(panel.children.indexOf(sel), extra);
    const ins = [inputs[0], inputs[1], extra];
    const labels = ['Mã học phần *', 'Tên học phần *', 'Số chương'];
    for (let i = 0; i < 3; i++) {
      await setIn(ins[i], 'input-label', 0, labels[i]);
      await setIn(ins[i], 'input-placeholder', 0, vals[i]);
    }
    await setIn(sel, 'label', 0, 'Trạng thái');
    await setIn(sel, 'select-value', 0, selVal);
    await setIn(actions, 'button-label', 1, primary);
  }

  const sub = board.findOne(n => n.name === 'state-board-subtitle');
  await setT(sub, 'Biểu mẫu, xác nhận thao tác và phản hồi cho tài khoản, thiết bị mô phỏng và học phần.');
  log.push('thêm mẫu 09–12; board cao ' + Math.round(board.height));
  return log;
`);
console.log(r.join('\n'));
