/* NetWiz – packet-sim.js (Đã sửa lỗi thiếu window.api & chạy độc lập) */
(() => {
  const $ = id => document.getElementById(id);

  /* ---------- Sidebar toggle (dự phòng khi không có ui.js) ---------- */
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

  /* ---------- Dữ liệu mô phỏng ICMP 7 bước (dự phòng khi không có api.js) ---------- */
  const MOCK_PACKET_SIM = {
    title: 'Gói tin ICMP · PC-A → Server',
    labName: 'Lab 02 · Mạng nội bộ',
    packetId: 3,
    protocol: 'ICMP',
    nodes: [
      { id: 'pca', name: 'PC-A', ip: '192.168.10.10', type: 'pc', x: 95, y: 170 },
      { id: 'sw1', name: 'Switch-1', ip: 'Layer 2', type: 'switch', x: 270, y: 170 },
      { id: 'r1', name: 'Router-1', ip: '192.168.10.1', type: 'router', x: 450, y: 170 },
      { id: 'srv', name: 'Server', ip: '10.0.0.50', type: 'server', x: 625, y: 170 }
    ],
    links: [
      ['pca', 'sw1'],
      ['sw1', 'r1'],
      ['r1', 'srv']
    ],
    steps: [
      {
        activeNode: 'pca',
        edge: ['pca', 'sw1'],
        progress: 0.08,
        bubble: 'Tạo ICMP Echo Request',
        action: 'PC-A khởi tạo yêu cầu ping tới Server (10.0.0.50)',
        direction: '↓ Đi xuống: mỗi tầng bọc thêm header',
        modeLabel: 'Đóng header',
        layers: {
          app: { state: 'active', status: 'Tạo dữ liệu', text: 'Lệnh ping 10.0.0.50 tạo payload ICMP Echo Request (32 byte).' },
          trans: { state: 'muted', status: 'Bỏ qua', text: 'ICMP hoạt động trực tiếp ở tầng Internet, không dùng TCP/UDP.' },
          net: { state: 'muted', status: 'Chờ', text: 'Chờ đóng gói IP header.' },
          link: { state: 'muted', status: 'Chờ', text: 'Chờ đóng gói Ethernet frame.' }
        },
        pdu: {
          highlight: 'data',
          data: ['ICMP Echo', 'Payload'],
          packet: ['IP', 'ICMP Echo'],
          frame: ['Eth', 'IP', 'ICMP Echo', 'FCS']
        },
        logs: [
          { time: '00:00.012', node: 'PC-A', msg: 'Khởi tạo ICMP Echo Request → 10.0.0.50', badge: 'Tạo gói', badgeClass: 'info' }
        ]
      },
      {
        activeNode: 'pca',
        edge: ['pca', 'sw1'],
        progress: 0.16,
        bubble: 'Bọc IP Header (TTL=64)',
        action: 'Tầng Internet gắn IP nguồn và IP đích',
        direction: '↓ Đi xuống: mỗi tầng bọc thêm header',
        modeLabel: 'Đóng header',
        layers: {
          app: { state: 'ok', status: 'Hoàn tất', text: 'ICMP Echo Request sẵn sàng.' },
          trans: { state: 'muted', status: 'Bỏ qua', text: 'Không sử dụng Segment.' },
          net: {
            state: 'active', status: 'Đang đóng gói',
            kv: [['Src IP', '192.168.10.10'], ['Dst IP', '10.0.0.50'], ['TTL', '64'], ['Proto', 'ICMP (1)']]
          },
          link: { state: 'muted', status: 'Chờ', text: 'Chờ tra bảng ARP lấy MAC đích.' }
        },
        pdu: {
          highlight: 'packet',
          data: ['ICMP Echo', 'Payload'],
          packet: ['IP (10→50)', 'ICMP Echo'],
          frame: ['Eth', 'IP', 'ICMP Echo', 'FCS']
        },
        logs: [
          { time: '00:00.012', node: 'PC-A', msg: 'Khởi tạo ICMP Echo Request → 10.0.0.50', badge: 'Tạo gói', badgeClass: 'info' },
          { time: '00:00.025', node: 'PC-A', msg: 'Bọc IP header: 192.168.10.10 → 10.0.0.50 (TTL 64)', badge: 'Đóng IP', badgeClass: 'info' }
        ]
      },
      {
        activeNode: 'pca',
        edge: ['pca', 'sw1'],
        progress: 0.45,
        bubble: 'Gửi Frame tới Switch-1',
        action: 'Tầng Network Access bọc Ethernet frame và truyền ra dây',
        direction: '↓ Đi xuống: mỗi tầng bọc thêm header',
        modeLabel: 'Đóng header',
        layers: {
          app: { state: 'ok', status: 'Hoàn tất', text: 'ICMP Echo Request.' },
          trans: { state: 'muted', status: 'Bỏ qua', text: 'Không có TCP/UDP header.' },
          net: {
            state: 'ok', status: 'Hoàn tất',
            kv: [['Src IP', '192.168.10.10'], ['Dst IP', '10.0.0.50'], ['TTL', '64']]
          },
          link: {
            state: 'active', status: 'Đang truyền',
            kv: [['Src MAC', 'AA:BB:CC:01'], ['Dst MAC', 'RR:11:22:01 (GW)'], ['FCS', 'CRC-32']]
          }
        },
        pdu: {
          highlight: 'frame',
          data: ['ICMP Echo', 'Payload'],
          packet: ['IP', 'ICMP Echo'],
          frame: ['Eth', 'IP', 'ICMP Echo', 'FCS']
        },
        logs: [
          { time: '00:00.012', node: 'PC-A', msg: 'Khởi tạo ICMP Echo Request → 10.0.0.50', badge: 'Tạo gói', badgeClass: 'info' },
          { time: '00:00.025', node: 'PC-A', msg: 'Bọc IP header: 192.168.10.10 → 10.0.0.50 (TTL 64)', badge: 'Đóng IP', badgeClass: 'info' },
          { time: '00:00.041', node: 'PC-A', msg: 'Bọc Ethernet frame và đẩy tín hiệu tới Switch-1', badge: 'Đang gửi', badgeClass: 'ok' }
        ]
      },
      {
        activeNode: 'sw1',
        edge: ['sw1', 'r1'],
        progress: 0.45,
        bubble: 'Switch-1 chuyển tiếp theo MAC',
        action: 'Switch-1 đọc MAC đích và chuyển frame sang cổng nối Router-1',
        direction: '↔ Chuyển tiếp tầng 2 (không đổi IP/MAC)',
        modeLabel: 'Chuyển mạch',
        layers: {
          app: { state: 'muted', status: 'Không đọc', text: 'Switch tầng 2 không mở nội dung tầng trên.' },
          trans: { state: 'muted', status: 'Không đọc', text: 'Không kiểm tra.' },
          net: { state: 'muted', status: 'Không đọc', text: 'Giữ nguyên IP packet bên trong.' },
          link: {
            state: 'active', status: 'Chuyển tiếp',
            kv: [['In Port', 'Fa0/1'], ['Out Port', 'Fa0/24'], ['Dst MAC', 'RR:11:22:01']]
          }
        },
        pdu: {
          highlight: 'frame',
          data: ['ICMP Echo', 'Payload'],
          packet: ['IP', 'ICMP Echo'],
          frame: ['Eth', 'IP', 'ICMP Echo', 'FCS']
        },
        logs: [
          { time: '00:00.041', node: 'PC-A', msg: 'Đẩy Ethernet frame tới Switch-1', badge: 'Đang gửi', badgeClass: 'ok' },
          { time: '00:00.058', node: 'SW-1', msg: 'Tra bảng CAM → chuyển frame ra cổng Fa0/24 tới Router-1', badge: 'Chuyển tiếp', badgeClass: 'info' }
        ]
      },
      {
        activeNode: 'r1',
        edge: ['r1', 'srv'],
        progress: 0.2,
        bubble: 'Router-1 định tuyến (TTL=63)',
        action: 'Router-1 bóc frame cũ, giảm TTL, đóng frame mới đi sang Server',
        direction: '↕ Mở frame cũ → Tra bảng định tuyến → Đóng frame mới',
        modeLabel: 'Định tuyến',
        layers: {
          app: { state: 'muted', status: 'Không đọc', text: 'Giữ nguyên dữ liệu ICMP.' },
          trans: { state: 'muted', status: 'Không đọc', text: 'Không có Segment.' },
          net: {
            state: 'active', status: 'Định tuyến',
            kv: [['Next Hop', '10.0.0.50'], ['TTL', '64 → 63'], ['Interface', 'Gi0/1']]
          },
          link: {
            state: 'active', status: 'Đổi MAC',
            kv: [['Src MAC', 'RR:11:22:02'], ['Dst MAC', 'SS:99:88:50']]
          }
        },
        pdu: {
          highlight: 'packet',
          data: ['ICMP Echo', 'Payload'],
          packet: ['IP (TTL=63)', 'ICMP Echo'],
          frame: ['Eth mới', 'IP', 'ICMP Echo', 'FCS']
        },
        logs: [
          { time: '00:00.058', node: 'SW-1', msg: 'Chuyển frame ra cổng Fa0/24 tới Router-1', badge: 'Chuyển tiếp', badgeClass: 'info' },
          { time: '00:00.089', node: 'R-1', msg: 'Giảm TTL (64→63), đóng frame mới hướng tới Server', badge: 'Định tuyến', badgeClass: 'warn' }
        ]
      },
      {
        activeNode: 'srv',
        edge: ['r1', 'srv'],
        progress: 0.85,
        bubble: 'Server nhận & bóc Ethernet',
        action: 'Server kiểm tra FCS hợp lệ và bóc header Ethernet',
        direction: '↑ Đi lên: mỗi tầng mở bỏ header của mình',
        modeLabel: 'Mở header',
        layers: {
          app: { state: 'muted', status: 'Chờ', text: 'Chờ dữ liệu từ tầng Internet.' },
          trans: { state: 'muted', status: 'Bỏ qua', text: 'Không sử dụng Segment.' },
          net: { state: 'muted', status: 'Chờ', text: 'Sẵn sàng kiểm tra IP đích.' },
          link: {
            state: 'active', status: 'Mở Frame',
            kv: [['Dst MAC', 'SS:99:88:50 (Khớp)'], ['FCS', 'Hợp lệ']]
          }
        },
        pdu: {
          highlight: 'frame',
          data: ['ICMP Echo', 'Payload'],
          packet: ['IP', 'ICMP Echo'],
          frame: ['Eth (Bóc)', 'IP', 'ICMP Echo']
        },
        logs: [
          { time: '00:00.089', node: 'R-1', msg: 'Đóng frame mới hướng tới Server', badge: 'Định tuyến', badgeClass: 'warn' },
          { time: '00:00.120', node: 'SRV', msg: 'Nhận frame, kiểm tra FCS OK, bóc Ethernet header', badge: 'Mở header', badgeClass: 'info' }
        ]
      },
      {
        activeNode: 'srv',
        edge: ['r1', 'srv'],
        progress: 1.0,
        bubble: 'Hoàn tất: Tới đích Server!',
        action: 'Server xác nhận đúng IP đích và xử lý ICMP Echo Request',
        direction: '↑ Đi lên: gói tin đã tới đích thành công',
        modeLabel: 'Hoàn tất',
        layers: {
          app: { state: 'ok', status: 'Đã nhận', text: 'Xử lý ICMP Echo Request, sẵn sàng gửi Echo Reply.' },
          trans: { state: 'muted', status: 'Bỏ qua', text: 'Không có Segment.' },
          net: {
            state: 'ok', status: 'Khớp IP',
            kv: [['Dst IP', '10.0.0.50'], ['TTL', '63'], ['Status', 'OK']]
          },
          link: { state: 'ok', status: 'Hoàn tất', text: 'Frame đã được bóc hoàn toàn.' }
        },
        pdu: {
          highlight: 'data',
          data: ['ICMP Echo', 'Payload'],
          packet: ['IP (Đã bóc)', 'ICMP Echo'],
          frame: ['Eth (Đã bóc)', 'IP', 'ICMP Echo']
        },
        logs: [
          { time: '00:00.120', node: 'SRV', msg: 'Bóc Ethernet header thành công', badge: 'Mở header', badgeClass: 'info' },
          { time: '00:00.134', node: 'SRV', msg: 'Nhận thành công ICMP Echo Request từ 192.168.10.10', badge: 'Thành công', badgeClass: 'ok' }
        ]
      }
    ]
  };

  let data = null;
  let stepIndex = 0;
  let timer = null;

  const notify = (type, title, msg) => {
    if (window.NetWizUI && typeof window.NetWizUI.showToast === 'function') {
      window.NetWizUI.showToast(type, title, msg);
    }
  };

  function el(tag, attrs = {}, text) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function showView(name) {
    $('loadingView').hidden = name !== 'loading';
    $('errorView').hidden = name !== 'error';
    $('loadError').hidden = name !== 'error';
    $('emptyView').hidden = name !== 'empty';
    $('simView').hidden = name !== 'sim';
  }

  function stopPlay() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    $('playCtrl').textContent = '▶';
    $('runStatus').textContent = 'Tạm dừng';
  }

  function startPlay() {
    if (!data || !data.steps.length) return;
    if (stepIndex >= data.steps.length - 1) stepIndex = 0;
    $('playCtrl').textContent = '⏸';
    $('runStatus').textContent = 'Đang chạy';
    render();
    timer = setInterval(() => {
      if (stepIndex < data.steps.length - 1) {
        stepIndex++;
        render();
      } else {
        stopPlay();
        $('runStatus').textContent = 'Hoàn tất';
        notify('success', 'Hoàn tất mô phỏng', 'Gói tin đã tới đích Server.');
      }
    }, 1500);
  }

  function togglePlay() {
    if (timer) stopPlay();
    else startPlay();
  }

  /* Icon SVG nội tuyến cho các thiết bị (không phụ thuộc file ảnh ngoài) */
  function appendNodeIcon(g, type) {
    const color = '#e2e8f0';
    if (type === 'pc') {
      g.append(el('rect', { x: -11, y: -9, width: 22, height: 14, rx: 2, fill: 'none', stroke: color, 'stroke-width': '1.8' }));
      g.append(el('line', { x1: -6, y1: 9, x2: 6, y2: 9, stroke: color, 'stroke-width': '1.8' }));
      g.append(el('line', { x1: 0, y1: 5, x2: 0, y2: 9, stroke: color, 'stroke-width': '1.8' }));
    } else if (type === 'switch') {
      g.append(el('rect', { x: -13, y: -6, width: 26, height: 12, rx: 2, fill: 'none', stroke: color, 'stroke-width': '1.8' }));
      [-7, -2, 3, 8].forEach(cx => {
        g.append(el('circle', { cx, cy: 0, r: 1.5, fill: '#60a5fa' }));
      });
    } else if (type === 'router') {
      g.append(el('circle', { cx: 0, cy: 0, r: 11, fill: 'none', stroke: color, 'stroke-width': '1.8' }));
      g.append(el('line', { x1: -6, y1: -6, x2: 6, y2: 6, stroke: color, 'stroke-width': '1.6' }));
      g.append(el('line', { x1: 6, y1: -6, x2: -6, y2: 6, stroke: color, 'stroke-width': '1.6' }));
    } else {
      g.append(el('rect', { x: -9, y: -11, width: 18, height: 22, rx: 2, fill: 'none', stroke: color, 'stroke-width': '1.8' }));
      g.append(el('line', { x1: -5, y1: -5, x2: 5, y2: -5, stroke: '#60a5fa', 'stroke-width': '1.6' }));
      g.append(el('line', { x1: -5, y1: 0, x2: 5, y2: 0, stroke: color, 'stroke-width': '1.6' }));
      g.append(el('circle', { cx: 0, cy: 6, r: 1.5, fill: '#22c55e' }));
    }
  }

  function renderCanvas(step) {
    const svg = $('simCanvas');
    svg.replaceChildren();
    const find = id => data.nodes.find(n => n.id === id);

    // Links
    data.links.forEach(([a, b]) => {
      const p = find(a), q = find(b);
      if (!p || !q) return;
      const active = (step.edge[0] === a && step.edge[1] === b) || (step.edge[0] === b && step.edge[1] === a);
      svg.append(el('line', {
        x1: p.x, y1: p.y, x2: q.x, y2: q.y,
        stroke: active ? '#3b82f6' : '#334155',
        'stroke-width': active ? '2.5' : '1.5'
      }));
    });

    // Nodes
    data.nodes.forEach(n => {
      const isAct = step.activeNode === n.id;
      const g = el('g', { transform: `translate(${n.x} ${n.y})` });
      if (isAct) {
        g.append(el('rect', {
          x: -36, y: -36, width: 72, height: 72, rx: 12,
          fill: 'none', stroke: '#3b82f6', 'stroke-width': '1.5', 'stroke-dasharray': '4 3'
        }));
      }
      g.append(el('rect', {
        x: -26, y: -26, width: 52, height: 52, rx: 10,
        fill: isAct ? '#172554' : '#0f172a',
        stroke: isAct ? '#60a5fa' : '#475569',
        'stroke-width': '1.5'
      }));
      appendNodeIcon(g, n.type);
      g.append(el('text', { y: 46, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': '12', 'font-weight': '600' }, n.name));
      g.append(el('text', { y: 62, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': '10.5' }, n.ip));
      svg.append(g);
    });

    // Animated packet marker & bubble
    const p1 = find(step.edge[0]), p2 = find(step.edge[1]);
    if (p1 && p2) {
      const px = p1.x + (p2.x - p1.x) * step.progress;
      const py = p1.y + (p2.y - p1.y) * step.progress;

      svg.append(el('circle', { cx: px, cy: py, r: 10, fill: '#2563eb', opacity: '0.35' }));
      svg.append(el('circle', { cx: px, cy: py, r: 6, fill: '#60a5fa', stroke: '#ffffff', 'stroke-width': '2' }));

      const bw = Math.max(160, step.bubble.length * 7.4);
      const bx = Math.min(720 - bw - 10, Math.max(10, px - bw / 2));
      const by = Math.max(14, py - 52);
      svg.append(el('rect', { x: bx, y: by, width: bw, height: 26, rx: 6, fill: '#ffffff' }));
      svg.append(el('text', { x: bx + bw / 2, y: by + 17, 'text-anchor': 'middle', fill: '#0f172a', 'font-size': '11', 'font-weight': '700' }, step.bubble));
    }
  }

  function renderLayers(step) {
    const stack = $('layerStack');
    stack.replaceChildren();
    const defs = [
      { key: 'app', name: 'Application', sub: '· Data' },
      { key: 'trans', name: 'Transport', sub: '· Segment' },
      { key: 'net', name: 'Internet', sub: '· Packet' },
      { key: 'link', name: 'Network Access', sub: '· Frame' }
    ];
    defs.forEach(d => {
      const info = step.layers[d.key];
      const card = document.createElement('div');
      card.className = 'layer-card' + (info.state === 'active' ? ' active' : '');
      const head = document.createElement('div');
      head.className = 'layer-head';
      head.innerHTML = `<div class="layer-name">${d.name} <span>${d.sub}</span></div><span class="layer-status ${info.state}">${info.status}</span>`;
      const body = document.createElement('div');
      body.className = 'layer-body';
      if (info.kv) {
        info.kv.forEach(([k, v]) => {
          const row = document.createElement('div');
          row.className = 'kv-row';
          row.innerHTML = `<span>${k}</span><span>${v}</span>`;
          body.append(row);
        });
      } else {
        body.textContent = info.text;
      }
      card.append(head, body);
      stack.append(card);
    });
  }

  function renderPDU(step) {
    $('pduModeLabel').textContent = step.modeLabel;
    const rows = $('pduRows');
    rows.replaceChildren();

    const makeChips = arr => arr.map(t => {
      const c = document.createElement('span');
      let cls = 'chip';
      if (/eth|fcs/i.test(t)) cls += ' eth';
      else if (/ip/i.test(t)) cls += ' ip';
      else if (/icmp/i.test(t)) cls += ' icmp';
      c.className = cls;
      c.textContent = t;
      return c;
    });

    const items = [
      { key: 'data', label: 'Data', chips: step.pdu.data },
      { key: 'segment', label: 'Segment', text: 'không có (ICMP)' },
      { key: 'packet', label: 'Packet', chips: step.pdu.packet },
      { key: 'frame', label: 'Frame', chips: step.pdu.frame }
    ];
    items.forEach(it => {
      const row = document.createElement('div');
      row.className = 'pdu-row' + (step.pdu.highlight === it.key ? ' highlight' : '');
      const lbl = document.createElement('span');
      lbl.className = 'pdu-label';
      lbl.textContent = it.label;
      row.append(lbl);
      if (it.chips) {
        const box = document.createElement('div');
        box.className = 'pdu-chips';
        box.append(...makeChips(it.chips));
        row.append(box);
      } else {
        const txt = document.createElement('span');
        txt.style.color = '#64748b';
        txt.textContent = it.text;
        row.append(txt);
      }
      rows.append(row);
    });
  }

  function renderLogs(step) {
    const list = $('logList');
    list.replaceChildren();
    $('logCount').textContent = `${step.logs.length} sự kiện`;
    step.logs.forEach(l => {
      const li = document.createElement('li');
      li.className = 'log-item';
      li.innerHTML = `<span class="log-time">${l.time}</span><span class="log-node">${l.node}</span><span>${l.msg}</span><span class="log-badge ${l.badgeClass}">${l.badge}</span>`;
      list.append(li);
    });
  }

  function render() {
    if (!data) return;
    const total = data.steps.length;
    const step = data.steps[stepIndex];
    $('simTitle').textContent = data.title;
    $('labName').textContent = data.labName;
    $('packetTitle').textContent = `Chi tiết gói tin #${data.packetId}`;
    $('protoBadge').textContent = data.protocol;
    $('packetAction').textContent = step.action;
    $('directionBanner').textContent = step.direction;
    $('stepBadge').textContent = `Bước ${stepIndex + 1}/${total}`;
    $('playerStep').textContent = `Bước ${stepIndex + 1}/${total}`;
    $('stepSlider').max = total - 1;
    $('stepSlider').value = stepIndex;

    $('prevBtn').disabled = $('prevCtrl').disabled = stepIndex === 0;
    $('nextBtn').disabled = $('nextCtrl').disabled = stepIndex >= total - 1;

    renderCanvas(step);
    renderLayers(step);
    renderPDU(step);
    renderLogs(step);
  }

  async function loadSim() {
    stopPlay();
    showView('loading');
    try {
      if (window.api && typeof window.api.getPacketSim === 'function') {
        data = await window.api.getPacketSim();
      } else {
        // Dùng dữ liệu mẫu trực tiếp khi mở file HTML độc lập
        data = MOCK_PACKET_SIM;
      }
      if (!data || !data.steps || !data.steps.length) {
        showView('empty');
        return;
      }
      stepIndex = 2; // Mặc định hiển thị Bước 3/7
      showView('sim');
      $('runStatus').textContent = 'Sẵn sàng';
      render();
    } catch (e) {
      console.error(e);
      showView('error');
    }
  }

  $('playCtrl').onclick = togglePlay;
  $('runBtn').onclick = togglePlay;
  $('resetBtn').onclick = () => { stopPlay(); stepIndex = 0; render(); notify('info', 'Đã đặt lại', 'Quay về Bước 1.'); };
  $('prevBtn').onclick = $('prevCtrl').onclick = () => { stopPlay(); if (stepIndex > 0) { stepIndex--; render(); } };
  $('nextBtn').onclick = $('nextCtrl').onclick = () => { stopPlay(); if (data && stepIndex < data.steps.length - 1) { stepIndex++; render(); } };
  $('stepSlider').oninput = e => { stopPlay(); stepIndex = Number(e.target.value); render(); };
  $('retry').onclick = loadSim;
  $('loadSampleBtn').onclick = loadSim;

  // A11y: phím tắt bàn phím (Space = chạy/tạm dừng, ←/→ = chuyển bước)
  document.addEventListener('keydown', e => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || $('simView').hidden) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); $('prevBtn').click(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); $('nextBtn').click(); }
  });

  loadSim();
})();
