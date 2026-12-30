/* NetWiz – packet-sim.js (Đã sửa lỗi thiếu window.api & chạy theo sơ đồ đã lưu) */
(() => {
  const $ = id => document.getElementById(id);

  /* ---------- Dựng mô phỏng từ sơ đồ đã lưu ở trang xây sơ đồ ---------- */
  const labId = new URLSearchParams(location.search).get('lab') || 'lab-03';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isHost = n => ['PC', 'Laptop', 'Server'].includes(n.type);
  const num = ip => ip.split('.').reduce((a, o) => a * 256 + Number(o), 0) >>> 0;
  const sameNet = (a, b, mask) => !!(a && b && mask) && ((num(a) & num(mask)) >>> 0) === ((num(b) & num(mask)) >>> 0);
  const userId = () => {
    const id = ((window.NetWizAuth && window.NetWizAuth.getSession()) || {}).id;
    return !id || id === 'u-demo-sv' ? 'u4' : id;
  };
  const storageKey = () => `topology_${userId()}` + (labId === 'lab-03' ? '' : `_${labId}`);
  let topo = null, srcId = null, dstId = null;

  function findPath(a, b) {
    const queue = [[a]], seen = new Set([a]);
    while (queue.length) {
      const path = queue.shift(), last = path[path.length - 1];
      if (last === b) return path;
      topo.links.forEach(([x, y]) => {
        const next = x === last ? y : y === last ? x : null;
        const node = topo.nodes.find(n => n.id === next);
        if (!node || seen.has(next) || (next !== b && isHost(node))) return;
        seen.add(next);
        queue.push([...path, next]);
      });
    }
    return null;
  }

  // Interface của router trên sợi cáp nối với hàng xóm
  function ifaceToward(router, neighbor) {
    const link = topo.links.find(l => l.includes(router.id) && l.includes(neighbor));
    const port = link?.[2]?.[router.id];
    return { port, ...(router.ifs?.[port] || {}) };
  }

  function buildSim() {
    const node = id => topo.nodes.find(n => n.id === id);
    const src = node(srcId), dst = node(dstId);
    const fail = msg => ({ error: msg });
    if (!src || !dst) return fail('Sơ đồ cần ít nhất 2 máy (PC, Laptop hoặc Server).');
    if (src.id === dst.id) return fail('Hãy chọn máy gửi và máy nhận khác nhau.');
    if (!src.ip || !src.mask || !dst.ip || !dst.mask) return fail('Máy gửi và máy nhận phải có IP và subnet mask.');
    if (src.ip === dst.ip) return fail('Hai máy đang trùng địa chỉ IP.');
    const path = findPath(src.id, dst.id);
    if (!path) return fail(`${src.name} và ${dst.name} chưa được nối cáp với nhau.`);
    const routers = path.map((id, i) => ({ n: node(id), i })).filter(x => x.n.type === 'Router');
    const local = sameNet(src.ip, dst.ip, src.mask);
    if (local && routers.length) return fail('Hai máy cùng mạng con nhưng bị router ngăn ở giữa. Kiểm tra lại IP.');
    if (!local) {
      if (!routers.length) return fail('Hai máy khác mạng con nên cần có router ở giữa.');
      const first = routers[0], last = routers[routers.length - 1];
      const inIf = ifaceToward(first.n, path[first.i - 1]), outIf = ifaceToward(last.n, path[last.i + 1]);
      if (!sameNet(inIf.ip, src.ip, inIf.mask)) return fail(`Cổng ${inIf.port || ''} của ${first.n.name} chưa cùng mạng với ${src.name}.`);
      if (!sameNet(outIf.ip, dst.ip, outIf.mask)) return fail(`Cổng ${outIf.port || ''} của ${last.n.name} chưa cùng mạng với ${dst.name}.`);
    }

    const mac = id => '02:00:00:00:00:' + (topo.nodes.findIndex(n => n.id === id) + 1).toString(16).padStart(2, '0').toUpperCase();
    // Thiết bị tầng 3 kế tiếp / liền trước (để ghi MAC đúng theo từng chặng)
    const l3 = (i, dir) => { do { i += dir; } while (['Switch', 'Hub'].includes(node(path[i]).type)); return path[i]; };
    const steps = [], logs = [];
    let ttl = 64;

    function add(i, o) {
      const at = node(path[i]);
      const edge = i < path.length - 1 ? [path[i], path[i + 1]] : [path[i - 1], path[i]];
      logs.push({ time: `00:00.${String((logs.length + 1) * 15).padStart(3, '0')}`, node: esc(at.name), msg: esc(o.action), badge: o.mode, badgeClass: o.badge || 'info' });
      const layer = (on, kv, text) => on
        ? { state: 'active', status: o.mode, ...(kv ? { kv: kv.map(([k, v]) => [k, esc(v)]) } : { text }) }
        : { state: 'muted', status: 'Không xử lý', text };
      steps.push({
        activeNode: at.id, edge, progress: i < path.length - 1 ? o.progress ?? 0.15 : 1,
        bubble: o.bubble, action: o.action, direction: o.direction, modeLabel: o.mode,
        layers: {
          app: layer(o.on === 'app', null, 'Dữ liệu ICMP Echo.'),
          trans: { state: 'muted', status: 'Bỏ qua', text: 'ICMP không dùng TCP/UDP.' },
          net: layer(o.on === 'net', o.net, `IP ${src.ip} → ${dst.ip}`),
          link: layer(o.on === 'link', o.link, 'Ethernet frame.')
        },
        pdu: {
          highlight: o.on === 'app' ? 'data' : o.on === 'net' ? 'packet' : 'frame',
          data: ['ICMP Echo', 'Payload'], packet: [`IP (TTL=${ttl})`, 'ICMP Echo'], frame: ['Eth', 'IP', 'ICMP Echo', 'FCS']
        },
        logs: logs.slice(-3)
      });
    }

    add(0, { on: 'app', mode: 'Tạo gói', bubble: 'Tạo ICMP Echo Request', action: `${src.name} tạo yêu cầu ping tới ${dst.name} (${dst.ip})`, direction: '↓ Đi xuống: mỗi tầng bọc thêm header' });
    add(0, { on: 'net', mode: 'Đóng IP', bubble: 'Bọc IP header', net: [['Src IP', src.ip], ['Dst IP', dst.ip], ['TTL', ttl]],
      action: local ? 'Đích cùng mạng con: gửi trực tiếp' : `Đích khác mạng con: gửi qua ${routers[0].n.name}`, direction: '↓ Đi xuống: mỗi tầng bọc thêm header' });
    add(0, { on: 'link', mode: 'Đang gửi', badge: 'ok', progress: 0.5, bubble: 'Đẩy frame ra dây', link: [['Src MAC', mac(src.id)], ['Dst MAC', mac(l3(0, 1))]],
      action: `${src.name} đóng Ethernet frame và gửi đi`, direction: '↓ Đi xuống: mỗi tầng bọc thêm header' });

    for (let i = 1; i < path.length - 1; i++) {
      const n = node(path[i]);
      if (n.type === 'Router') {
        const out = ifaceToward(n, path[i + 1]);
        ttl--;
        add(i, { on: 'net', mode: 'Định tuyến', badge: 'warn', bubble: `${n.name} định tuyến (TTL=${ttl})`,
          net: [['Dst IP', dst.ip], ['TTL', `${ttl + 1} → ${ttl}`], ['Cổng ra', out.port || '?']],
          action: `${n.name} mở frame, giảm TTL, đóng frame mới (MAC đích ${mac(l3(i, 1))})`, direction: '↕ Mở frame cũ → định tuyến → đóng frame mới' });
      } else {
        const hub = n.type === 'Hub';
        add(i, { on: 'link', mode: 'Chuyển tiếp', bubble: hub ? `${n.name} phát ra mọi cổng` : `${n.name} chuyển frame`,
          link: [['Src MAC', mac(l3(i, -1))], ['Dst MAC', mac(l3(i, 1))]],
          action: hub ? `${n.name} phát tín hiệu ra tất cả các cổng còn lại` : `${n.name} tra bảng MAC và chuyển frame đúng cổng`, direction: '→ Chuyển tiếp ở tầng Network Access' });
      }
    }

    const end = path.length - 1;
    add(end, { on: 'link', mode: 'Mở header', bubble: `${dst.name} nhận frame`, link: [['Dst MAC', mac(dst.id)], ['FCS', 'Hợp lệ']],
      action: `${dst.name} kiểm tra FCS và bóc Ethernet header`, direction: '↑ Đi lên: mỗi tầng bóc header của mình' });
    add(end, { on: 'net', mode: 'Hoàn tất', badge: 'ok', bubble: `Đã tới ${dst.name}`, net: [['Dst IP', dst.ip], ['TTL', ttl]],
      action: `${dst.name} nhận thành công ICMP Echo Request từ ${src.ip}`, direction: '↑ Đi lên: gói tin đã tới đích' });

    // Co giãn toạ độ cho vừa khung 720×340
    const xs = topo.nodes.map(n => n.x), ys = topo.nodes.map(n => n.y);
    const fit = (v, all, a, b) => { const lo = Math.min(...all), hi = Math.max(...all); return hi === lo ? (a + b) / 2 : a + (v - lo) * (b - a) / (hi - lo); };
    const kind = { PC: 'pc', Laptop: 'pc', Switch: 'switch', Hub: 'switch', Router: 'router', Server: 'server' };
    return {
      title: `Gói tin ICMP · ${src.name} → ${dst.name}`,
      labName: topo.name || 'Sơ đồ của bạn', packetId: 1, protocol: 'ICMP',
      nodes: topo.nodes.map(n => ({ id: n.id, name: n.name, ip: n.ip || '', type: kind[n.type], x: fit(n.x, xs, 70, 650), y: fit(n.y, ys, 60, 260) })),
      links: topo.links, steps
    };
  }

  // Hai ô chọn máy gửi / máy nhận
  function renderPickers() {
    const hosts = topo.nodes.filter(isHost);
    if (!hosts.some(h => h.id === srcId)) srcId = hosts[0]?.id;
    if (!hosts.some(h => h.id === dstId)) dstId = (hosts.find(h => h.type === 'Server' && h.id !== srcId) || hosts.find(h => h.id !== srcId))?.id;
    [['pickSrc', 'Máy gửi', srcId, v => { srcId = v; }], ['pickDst', 'Máy nhận', dstId, v => { dstId = v; }]].forEach(([id, label, value, set]) => {
      let box = $(id);
      if (!box) {
        box = document.createElement('select');
        box.id = id;
        box.className = 'btn';
        box.setAttribute('aria-label', label);
        $('resetBtn').before(box);
      }
      box.replaceChildren(...hosts.map(h => new Option(`${label}: ${h.name}`, h.id, false, h.id === value)));
      box.onchange = e => { set(e.target.value); showSim(); };
    });
  }

  function showEmpty(title, message) {
    data = null;
    const view = $('emptyView');
    view.querySelector('h3').textContent = title;
    view.querySelector('p').textContent = message;
    $('loadSampleBtn').textContent = 'Mở trang xây sơ đồ';
    showView('empty');
  }

  function showSim() {
    stopPlay();
    const sim = buildSim();
    if (sim.error) return showEmpty('Chưa mô phỏng được', sim.error);
    data = sim;
    stepIndex = 0;
    showView('sim');
    render();
    $('runStatus').textContent = 'Sẵn sàng';
  }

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
        notify('success', 'Hoàn tất mô phỏng', 'Gói tin đã tới đích.');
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
      const wrap = svg.parentElement; // điện thoại: cuộn theo gói tin
      requestAnimationFrame(() => { wrap.scrollLeft = px / 720 * wrap.scrollWidth - wrap.clientWidth / 2; });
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

  function loadSim() {
    stopPlay();
    try {
      topo = JSON.parse(localStorage.getItem(storageKey()) || 'null');
      if (!topo) {
        const old = JSON.parse(localStorage.getItem(`netwiz-topology-${labId}`) || 'null');
        if (old && old.ownerId === userId()) topo = old;
      }
      if (!topo?.nodes?.length) return showEmpty('Chưa có sơ đồ mạng', 'Hãy dựng sơ đồ, bấm Lưu rồi quay lại trang này.');
      renderPickers();
      showSim();
    } catch (e) {
      console.error(e);
      showView('error');
    }
  }

  $('playCtrl').onclick = togglePlay;
  $('runBtn').onclick = togglePlay;
  $('resetBtn').onclick = () => { if (!data) return; stopPlay(); stepIndex = 0; render(); notify('info', 'Đã đặt lại', 'Quay về Bước 1.'); };
  $('prevBtn').onclick = $('prevCtrl').onclick = () => { stopPlay(); if (stepIndex > 0) { stepIndex--; render(); } };
  $('nextBtn').onclick = $('nextCtrl').onclick = () => { stopPlay(); if (data && stepIndex < data.steps.length - 1) { stepIndex++; render(); } };
  $('stepSlider').oninput = e => { stopPlay(); stepIndex = Number(e.target.value); render(); };
  $('retry').onclick = loadSim;
  $('loadSampleBtn').onclick = () => { location.href = 'topology-editor.html'; };
  window.addEventListener('storage', loadSim);

  // A11y: phím tắt bàn phím (Space = chạy/tạm dừng, ←/→ = chuyển bước)
  document.addEventListener('keydown', e => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || $('simView').hidden) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); $('prevBtn').click(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); $('nextBtn').click(); }
  });

  loadSim();
})();
