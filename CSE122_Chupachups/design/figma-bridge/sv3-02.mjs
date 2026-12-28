// SV3-02: 3 desktop + 3 mobile states for "Bảng điều khiển giảng viên".
import { exec } from './lib.mjs';

const r = await exec(`
  const log = [];
  async function setTxt(root, name, text) {
    const t = root.findOne(n => n.type === 'TEXT' && n.name === name);
    if (!t) { log.push('  (không thấy text ' + name + ')'); return; }
    await figma.loadFontAsync(t.fontName);
    t.characters = text;
  }
  async function existsByName(parent, name) {
    return parent.children.find(c => c.name === name);
  }

  // ---------- Desktop ----------
  const page31 = await figma.getNodeByIdAsync('8:1252'); await page31.loadAsync();
  const sec = await figma.getNodeByIdAsync('355:1780');
  const DESK = [
    ['355:4391', 'Đang tải', 'Đang tải tổng quan', 'Vui lòng chờ trong giây lát.'],
    ['355:4691', 'Rỗng', 'Chưa có dữ liệu tổng quan', 'Số liệu sẽ hiển thị khi có lớp học và bài nộp.'],
    ['355:4991', 'Lỗi', 'Không thể tải tổng quan', 'Kiểm tra kết nối rồi thử lại.']
  ];
  const deskX = [60, 1580, 3100], deskY = 3980;
  for (let i = 0; i < DESK.length; i++) {
    const [srcId, state, title, desc] = DESK[i];
    const name = 'Bảng điều khiển giảng viên · Desktop · ' + state;
    if (await existsByName(sec, name)) { log.push('đã có: ' + name); continue; }
    const src = await figma.getNodeByIdAsync(srcId);
    const c = src.clone();
    sec.appendChild(c);
    c.x = deskX[i]; c.y = deskY;
    c.name = name;
    // sidebar: active item = Tổng quan
    const sb = c.findOne(n => n.type === 'INSTANCE' && n.name === 'teacher-sidebar');
    const ref = await figma.getNodeByIdAsync('22:250');
    try {
      const navD = sb.findOne(n => n.name === 'nav-dashboard');
      const navA = sb.findOne(n => n.name === 'nav-analytics');
      const refD = ref.findOne(n => n.name === 'nav-dashboard');
      const refA = ref.findOne(n => n.name === 'nav-analytics');
      if (navD && refD && navD.type === 'INSTANCE' && refD.type === 'INSTANCE') {
        const mcD = await refD.getMainComponentAsync(); if (mcD) navD.swapComponent(mcD);
      }
      if (navA && refA && navA.type === 'INSTANCE' && refA.type === 'INSTANCE') {
        const mcA = await refA.getMainComponentAsync(); if (mcA) navA.swapComponent(mcA);
      }
    } catch (e) { log.push('  sidebar: ' + e.message); }
    await setTxt(c, 'header-title', 'Bảng điều khiển');
    await setTxt(c, 'heading-title', 'Chào buổi sáng, Cô Thu Hà');
    await setTxt(c, 'heading-description', 'Tổng quan giảng dạy · Học kỳ 2, 2026–2027');
    // replace class-select with outline button like default page
    const sel = c.findOne(n => n.name === 'class-select');
    if (sel) {
      const btnRef = await figma.getNodeByIdAsync('22:743');
      const btn = btnRef.clone();
      sel.parent.insertChild(sel.parent.children.indexOf(sel), btn);
      sel.remove();
    }
    const sbk = c.findOne(n => n.name === 'state-block');
    await setTxt(sbk, 'state-title', title);
    await setTxt(sbk, 'state-description', desc);
    log.push('tạo: ' + name + ' id=' + c.id);
  }
  // grow section height
  if (sec.height < deskY + 900 + 80) sec.resizeWithoutConstraints(sec.width, deskY + 900 + 80);

  // ---------- Mobile ----------
  const page32 = await figma.getNodeByIdAsync('8:1253'); await page32.loadAsync();
  const msec = await figma.getNodeByIdAsync('353:946');
  const MOB = [
    ['353:947', 'Đang tải', 'Đang tải tổng quan', 'Vui lòng chờ trong giây lát.'],
    ['353:1013', 'Rỗng', 'Chưa có dữ liệu tổng quan', 'Số liệu sẽ hiển thị khi có lớp học và bài nộp.'],
    ['353:1079', 'Lỗi', 'Không thể tải tổng quan', 'Kiểm tra kết nối rồi thử lại.']
  ];
  const mobX = [40, 455, 870], mobY = 2596;
  const teacherHdrRef = await figma.getNodeByIdAsync('132:1121');
  const teacherHdrMain = await teacherHdrRef.getMainComponentAsync();
  for (let i = 0; i < MOB.length; i++) {
    const [srcId, state, title, desc] = MOB[i];
    const name = 'Bảng điều khiển giảng viên · Mobile · ' + state;
    if (await existsByName(msec, name)) { log.push('đã có: ' + name); continue; }
    const src = await figma.getNodeByIdAsync(srcId);
    const c = src.clone();
    msec.appendChild(c);
    c.x = mobX[i]; c.y = mobY;
    c.name = name;
    const hdr = c.findOne(n => n.type === 'INSTANCE' && n.name === 'header');
    if (hdr && teacherHdrMain) hdr.swapComponent(teacherHdrMain);
    await setTxt(hdr, 'header-title', 'Bảng điều khiển');
    const av = hdr.findOne(n => n.name === 'avatar-initials');
    if (av) { await figma.loadFontAsync(av.fontName); av.characters = 'TH'; }
    const sbk = c.findOne(n => n.name === 'state-block');
    await setTxt(sbk, 'state-title', title);
    await setTxt(sbk, 'state-description', desc);
    log.push('tạo: ' + name + ' id=' + c.id);
  }
  if (msec.height < mobY + 812 + 40) msec.resizeWithoutConstraints(msec.width, mobY + 812 + 40);
  return log;
`);
console.log(r.join('\n'));
