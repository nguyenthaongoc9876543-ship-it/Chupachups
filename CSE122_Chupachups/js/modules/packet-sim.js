/* NetWiz – packet-sim.js */
(() => {
  const $ = id => document.getElementById(id);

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
      const iconPath = `../../assets/icons/${n.type.toLowerCase()}.svg`;
      g.append(el('image', { href: iconPath, x: -12, y: -12, width: 24, height: 24 }));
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

      const bw = Math.max(150, step.bubble.length * 7.2);
      const bx = Math.min(720 - bw - 10, Math.max(10, px - bw / 2));
      const by = Math.max(14, py - 48);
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
      data = await window.api.getPacketSim();
      if (!data || !data.steps || !data.steps.length) {
        showView('empty');
        return;
      }
      stepIndex = 2; // Mặc định bước 3/7 giống Figma "thường"
      showView('sim');
      $('runStatus').textContent = 'Đang chạy';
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
