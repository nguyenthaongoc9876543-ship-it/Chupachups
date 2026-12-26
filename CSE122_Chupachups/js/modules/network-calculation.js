/* NetWiz – network-calculation.js */
(() => {
  const $ = id => document.getElementById(id);

  /* ---------- Sidebar toggle ---------- */
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  const toggleBtn = document.querySelector('[data-sidebar-toggle]');
  if (toggleBtn && sidebar) {
    toggleBtn.onclick = () => {
      if (window.innerWidth <= 768) {
        sidebar.classList.toggle('is-open');
        overlay?.classList.toggle('is-visible');
      } else {
        sidebar.classList.toggle('is-collapsed');
      }
    };
    overlay?.addEventListener('click', () => {
      sidebar.classList.remove('is-open');
      overlay.classList.remove('is-visible');
    });
  }

  const COMMON_PORTS = [
    { service: 'HTTP', port: '80', proto: 'TCP', desc: 'HTTP không mã hóa' },
    { service: 'HTTPS', port: '443', proto: 'TCP', desc: 'HTTP bảo mật (mã hóa bằng TLS)' },
    { service: 'FTP', port: '21', proto: 'TCP', desc: 'Truyền tệp điều khiển' },
    { service: 'SSH', port: '22', proto: 'TCP', desc: 'Đăng nhập từ xa an toàn' },
    { service: 'SMTP', port: '25', proto: 'TCP', desc: 'Gửi thư điện tử' },
    { service: 'DNS', port: '53', proto: 'UDP / TCP', desc: 'Phân giải tên miền' },
    { service: 'DHCP', port: '67 / 68', proto: 'UDP', desc: 'Cấp phát IP động' },
    { service: 'Telnet', port: '23', proto: 'TCP', desc: 'Đăng nhập từ xa không mã hóa' }
  ];

  let submissions = [
    { id: 's1', title: '192.168.10.77/26', type: 'Chia subnet', time: '16/12 · 09:41', score: 10, result: 'Đúng 3/3', status: 'ok' },
    { id: 's2', title: '10.0.5.200/22', type: 'Chia subnet', time: '15/12 · 20:15', score: 7, result: 'Đúng 2/3', status: 'warn' },
    { id: 's3', title: '172.16.4.9 → nhị phân', type: 'Đổi IP/Binary', time: '14/12 · 19:02', score: 10, result: 'Đúng 1/1', status: 'ok' },
    { id: 's4', title: 'Cổng dịch vụ SSH', type: 'Số cổng Port', time: '12/12 · 14:30', score: 10, result: 'Đúng 1/1', status: 'ok' },
    { id: 's5', title: '192.168.1.130/25', type: 'Chia subnet', time: '10/12 · 08:55', score: 4, result: 'Đúng 1/3', status: 'bad' }
  ];

  let currentMode = 'subnet';
  let historyFilter = 'all';

  /* ---------- Helper: Subnet math ---------- */
  function ipToInt(ip) {
    const parts = ip.trim().split('.').map(Number);
    if (parts.length !== 4 || parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) return null;
    return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
  }

  function intToIp(num) {
    return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join('.');
  }

  function calcSubnet(cidrStr) {
    const [ipStr, prefixStr] = cidrStr.trim().split('/');
    const prefix = Number(prefixStr);
    const ipInt = ipToInt(ipStr || '');
    if (ipInt === null || Number.isNaN(prefix) || prefix < 1 || prefix > 30) return null;
    const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const netInt = (ipInt & maskInt) >>> 0;
    const bcastInt = (netInt | (~maskInt >>> 0)) >>> 0;
    const hostBits = 32 - prefix;
    const usable = Math.pow(2, hostBits) - 2;
    const octets = ipStr.split('.').map(Number);
    const bits = octets.map(o => o.toString(2).padStart(8, '0')).join('');
    return {
      ipStr, prefix, mask: intToIp(maskInt), network: intToIp(netInt),
      broadcast: intToIp(bcastInt), usable, hostBits, octets, bits
    };
  }

  function renderSubnetGuide(cidrStr) {
    const info = calcSubnet(cidrStr);
    if (!info) return;
    $('bitStripTitle').textContent = `Dải 32 bit của ${info.ipStr}/${info.prefix}`;
    const strip = $('bitStrip');
    strip.replaceChildren();
    for (let i = 0; i < 32; i++) {
      const cell = document.createElement('span');
      cell.className = 'bit-cell ' + (i < info.prefix ? 'net' : 'host');
      cell.textContent = info.bits[i];
      strip.append(cell);
    }
    const oct = $('bitOctets');
    oct.replaceChildren();
    info.octets.forEach(o => {
      const s = document.createElement('span');
      s.textContent = o;
      oct.append(s);
    });
    $('netBitsLegend').textContent = `Phần mạng (${info.prefix} bit)`;
    $('hostBitsLegend').textContent = `Phần host (${info.hostBits} bit)`;

    const lastOct = info.octets[3];
    const netLast = Number(info.network.split('.')[3]);
    const bcastLast = Number(info.broadcast.split('.')[3]);
    const blockSize = bcastLast - netLast + 1;
    const steps = [
      ['Xác định subnet mask', `/${info.prefix} → ${info.mask}`],
      ['Tính kích thước khối', `256 - ${info.mask.split('.')[3]} = ${blockSize}`],
      ['Tìm địa chỉ mạng', `${lastOct} nằm trong khối ${netLast}–${bcastLast} → .${netLast}`],
      ['Tìm địa chỉ broadcast', `${netLast} + ${blockSize} - 1 = ${bcastLast}`],
      ['Tính số host khả dụng', `2^${info.hostBits} - 2 = ${info.usable}`],
      ['Đối chiếu dải 32 bit', `${info.prefix} bit đầu = phần mạng (xanh), ${info.hostBits} bit cuối = phần host (cam)`]
    ];
    renderSteps('subnetSteps', steps);
  }

  /* ---------- Helper: Binary ---------- */
  function renderBinaryGuide(ipStr) {
    const parts = ipStr.trim().split('.').map(Number);
    if (parts.length !== 4 || parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) return;

    const inputsWrap = $('binOctetInputs');
    inputsWrap.replaceChildren();
    const tbody = $('bitWeightBody');
    tbody.replaceChildren();

    const bins = [];
    parts.forEach((n, idx) => {
      const bin = n.toString(2).padStart(8, '0');
      bins.push(bin);

      const row = document.createElement('div');
      row.className = 'octet-row';
      row.innerHTML = `<span>Octet ${idx + 1} · ${n}</span><input type="text" data-octet="${idx}" value="${bin}" maxlength="8" />`;
      inputsWrap.append(row);

      const tr = document.createElement('tr');
      let tds = `<td>${n}</td>`;
      for (let b = 0; b < 8; b++) {
        tds += `<td class="${bin[b] === '1' ? 'bit-on' : ''}">${bin[b]}</td>`;
      }
      tr.innerHTML = tds;
      tbody.append(tr);
    });

    renderSteps('binSteps', [
      ['Tách 4 octet', parts.join(' · ')],
      ['Phân tích octet 1', `${parts[0]} → ${bins[0]}`],
      ['Phân tích octet 2', `${parts[1]} → ${bins[1]}`],
      ['Ghép kết quả', bins.join('.')]
    ]);
  }

  /* ---------- Helper: Port ---------- */
  function initPorts() {
    const sel = $('portServiceSelect');
    sel.replaceChildren();
    COMMON_PORTS.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.service;
      opt.textContent = p.service;
      if (p.service === 'HTTPS') opt.selected = true;
      sel.append(opt);
    });
    renderPortGuide('HTTPS');
  }

  function renderPortGuide(serviceName) {
    const item = COMMON_PORTS.find(p => p.service === serviceName) || COMMON_PORTS[1];
    const tbody = $('commonPortsBody');
    tbody.replaceChildren();
    COMMON_PORTS.forEach(p => {
      const tr = document.createElement('tr');
      if (p.service === item.service) tr.className = 'is-active';
      tr.innerHTML = `<td>${p.service}</td><td>${p.port}</td><td>${p.proto}</td>`;
      tr.onclick = () => {
        $('portServiceSelect').value = p.service;
        $('portNumberInput').value = p.port;
        $('portProtoInput').value = p.proto;
        renderPortGuide(p.service);
      };
      tbody.append(tr);
    });
    renderSteps('portSteps', [
      ['Xác định dịch vụ', `${item.service} = ${item.desc}`],
      ['Tra bảng cổng', `${item.service} → cổng ${item.port}`],
      ['Chọn giao thức Transport', `${item.service} chạy trên ${item.proto}`]
    ]);
  }

  function renderSteps(id, steps) {
    const ol = $(id);
    ol.replaceChildren();
    steps.forEach(([title, detail], idx) => {
      const li = document.createElement('li');
      li.className = 'step-item';
      li.innerHTML = `<span class="step-num">${idx + 1}</span><div><strong>${title}</strong><span>${detail}</span></div>`;
      ol.append(li);
    });
  }

  /* ---------- History ---------- */
  function renderHistory() {
    $('submittedCount').textContent = submissions.length;
    const total = submissions.length;
    const avg = total ? (submissions.reduce((s, r) => s + r.score, 0) / total) : 0;
    const pass = submissions.filter(r => r.score >= 8).length;
    $('kpiAvg').textContent = avg.toFixed(1).replace('.', ',');
    $('kpiTotal').textContent = total;
    $('kpiPass').textContent = pass;
    $('kpiPassSub').textContent = `/${total} bài`;

    const list = historyFilter === 'all' ? submissions : submissions.filter(s => s.type === historyFilter);
    const tbody = $('historyBody');
    tbody.replaceChildren();
    list.forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${s.title}</strong></td>
        <td>${s.type}</td>
        <td>${s.time}</td>
        <td><strong>${s.score}/10</strong></td>
        <td><span class="res-pill ${s.status}">${s.result}</span></td>
        <td><button type="button" class="link-btn">Xem lại</button></td>
      `;
      tr.querySelector('.link-btn').onclick = () => {
        const map = { 'Chia subnet': 'subnet', 'Đổi IP/Binary': 'binary', 'Số cổng Port': 'port' };
        openPracticeMode(map[s.type] || 'subnet');
      };
      tbody.append(tr);
    });
  }

  function addSubmission(title, type, okCount, totalCount) {
    const score = Math.round((okCount / totalCount) * 10);
    const now = new Date();
    const time = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')} · ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const status = score >= 8 ? 'ok' : score >= 5 ? 'warn' : 'bad';
    submissions.unshift({ id: 's' + Date.now(), title, type, time, score, result: `Đúng ${okCount}/${totalCount}`, status });
    renderHistory();
  }

  /* ---------- View Switching ---------- */
  function hideAllPractice() {
    $('loadingView').hidden = true;
    $('emptyView').hidden = true;
    $('errorPlaceholder').hidden = true;
    $('subnetView').hidden = true;
    $('binaryView').hidden = true;
    $('portView').hidden = true;
  }

  function openPracticeMode(mode) {
    currentMode = mode;
    $('practiceContainer').hidden = false;
    $('historyView').hidden = true;
    $('loadError').hidden = true;
    hideAllPractice();
    document.querySelectorAll('#practiceToolbar .pill-tab').forEach(b => {
      const active = b.dataset.mode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    if (mode === 'subnet') { $('subnetView').hidden = false; renderSubnetGuide($('subnetHostInput').value); }
    if (mode === 'binary') { $('binaryView').hidden = false; renderBinaryGuide($('binIpInput').value); }
    if (mode === 'port') { $('portView').hidden = false; renderPortGuide($('portServiceSelect').value); }
  }

  function showFeedback(id, ok, text) {
    const el = $(id);
    el.hidden = false;
    el.className = 'feedback-msg ' + (ok ? 'ok' : 'wrong');
    el.textContent = text;
  }

  /* ---------- Check / Submit Handlers ---------- */
  function evaluateSubnet() {
    const info = calcSubnet($('subnetHostInput').value);
    if (!info) return { okCount: 0, total: 3, msg: 'Địa chỉ IP/CIDR không hợp lệ (VD: 192.168.10.77/26).' };
    const netOk = $('subnetNetInput').value.trim() === info.network;
    const bcOk = $('subnetBcastInput').value.trim() === info.broadcast;
    const hOk = $('subnetHostsInput').value.trim() === String(info.usable);
    $('subnetNetInput').className = netOk ? 'is-correct' : 'is-wrong';
    $('subnetBcastInput').className = bcOk ? 'is-correct' : 'is-wrong';
    $('subnetHostsInput').className = hOk ? 'is-correct' : 'is-wrong';
    const ok = (netOk ? 1 : 0) + (bcOk ? 1 : 0) + (hOk ? 1 : 0);
    return { okCount: ok, total: 3, msg: ok === 3 ? 'Chính xác 3/3 thông số!' : `Đúng ${ok}/3 thông số. Hãy đối chiếu lời giải từng bước bên phải.` };
  }

  $('subnetCheckBtn').onclick = () => { const r = evaluateSubnet(); showFeedback('subnetFeedback', r.okCount === r.total, r.msg); };
  $('subnetSubmitBtn').onclick = () => {
    const r = evaluateSubnet();
    showFeedback('subnetFeedback', r.okCount === r.total, `Đã nộp bài: ${r.msg}`);
    addSubmission($('subnetHostInput').value.trim(), 'Chia subnet', r.okCount, r.total);
  };
  $('subnetHostInput').onchange = () => renderSubnetGuide($('subnetHostInput').value);

  function evaluateBinary() {
    const parts = $('binIpInput').value.trim().split('.').map(Number);
    if (parts.length !== 4 || parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) {
      return { okCount: 0, total: 1, msg: 'Địa chỉ IPv4 không hợp lệ.' };
    }
    const inputs = Array.from(document.querySelectorAll('#binOctetInputs input'));
    const allOk = inputs.every((inp, idx) => inp.value.trim() === parts[idx].toString(2).padStart(8, '0'));
    return { okCount: allOk ? 1 : 0, total: 1, msg: allOk ? 'Chính xác cả 4 octet nhị phân!' : 'Có octet chưa đúng, hãy kiểm tra bảng trọng số bit.' };
  }
  $('binCheckBtn').onclick = () => { const r = evaluateBinary(); showFeedback('binFeedback', r.okCount === 1, r.msg); };
  $('binSubmitBtn').onclick = () => {
    const r = evaluateBinary();
    showFeedback('binFeedback', r.okCount === 1, `Đã nộp bài: ${r.msg}`);
    addSubmission(`${$('binIpInput').value.trim()} → nhị phân`, 'Đổi IP/Binary', r.okCount, r.total);
  };
  $('binIpInput').onchange = () => renderBinaryGuide($('binIpInput').value);

  function evaluatePort() {
    const item = COMMON_PORTS.find(p => p.service === $('portServiceSelect').value);
    if (!item) return { okCount: 0, total: 1, msg: 'Không tìm thấy dịch vụ.' };
    const pOk = $('portNumberInput').value.trim() === item.port;
    const prOk = $('portProtoInput').value.trim().toUpperCase() === item.proto.toUpperCase();
    $('portNumberInput').className = pOk ? 'is-correct' : 'is-wrong';
    $('portProtoInput').className = prOk ? 'is-correct' : 'is-wrong';
    const allOk = pOk && prOk;
    return { okCount: allOk ? 1 : 0, total: 1, msg: allOk ? 'Chính xác cổng mặc định và giao thức!' : 'Chưa đúng, hãy tra bảng cổng phổ biến bên phải.' };
  }
  $('portCheckBtn').onclick = () => { const r = evaluatePort(); showFeedback('portFeedback', r.okCount === 1, r.msg); };
  $('portSubmitBtn').onclick = () => {
    const r = evaluatePort();
    showFeedback('portFeedback', r.okCount === 1, `Đã nộp bài: ${r.msg}`);
    addSubmission(`Cổng dịch vụ ${$('portServiceSelect').value}`, 'Số cổng Port', r.okCount, r.total);
  };
  $('portServiceSelect').onchange = () => renderPortGuide($('portServiceSelect').value);

  /* ---------- Toolbar & History Nav ---------- */
  document.querySelectorAll('#practiceToolbar .pill-tab').forEach(btn => {
    btn.onclick = () => openPracticeMode(btn.dataset.mode);
  });
  $('openHistoryBtn').onclick = () => {
    $('practiceContainer').hidden = true;
    $('historyView').hidden = false;
    renderHistory();
  };
  $('newPracticeBtn').onclick = () => openPracticeMode('subnet');
  $('historyFilters').onclick = e => {
    const btn = e.target.closest('button[data-type]');
    if (!btn) return;
    historyFilter = btn.dataset.type;
    document.querySelectorAll('#historyFilters .pill-tab').forEach(b => {
      const act = b === btn;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', String(act));
    });
    renderHistory();
  };
  $('retryBtn').onclick = () => openPracticeMode(currentMode);

  /* ---------- Init ---------- */
  initPorts();
  renderHistory();
  openPracticeMode('subnet');
})();
