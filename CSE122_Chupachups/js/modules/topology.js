/* NetWiz – topology.js: mã riêng của trang topology-editor.html */
    // --- Initial Network Topology State ---
    let nodes = [
      { id: 'n1', label: 'PC-1', type: 'PC', x: 100, y: 210, ip: '192.168.1.10', mask: '255.255.255.0', gw: '192.168.1.1', status: 'UP', mac: 'AA:BB:CC:01:10:01' },
      { id: 'n2', label: 'Switch-1', type: 'Switch', x: 280, y: 120, ip: '192.168.1.2', mask: '255.255.255.0', gw: '192.168.1.1', status: 'UP', mac: 'AA:BB:CC:02:20:02' },
      { id: 'n3', label: 'Router-1', type: 'Router', x: 460, y: 210, ip: '192.168.1.1', mask: '255.255.255.0', gw: '10.0.0.1', status: 'UP', mac: 'AA:BB:CC:03:30:03' },
      { id: 'n4', label: 'Server-1', type: 'Server', x: 640, y: 140, ip: '10.0.0.100', mask: '255.255.255.0', gw: '10.0.0.1', status: 'UP', mac: 'AA:BB:CC:04:40:04' }
    ];

    let links = [
      { id: 'l1', from: 'n1', to: 'n2' },
      { id: 'l2', from: 'n2', to: 'n3' },
      { id: 'l3', from: 'n3', to: 'n4' }
    ];

    let selectedNodeId = 'n1';
    let linkMode = false;
    let linkSourceId = null;
    let nodeCounter = 5;
    let simTimer = null;
    let sentPacketsCount = 0;

    const PAGE = 'topology';
    // --- Dữ liệu dùng chung giữa 2 trang ---
    const KEY = 'netwiz_topology';
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(saved?.nodes) && saved.nodes.length && Array.isArray(saved.links)) {
        nodes = saved.nodes;
        links = saved.links;
        nodeCounter = saved.nodeCounter || nodes.length + 1;
        selectedNodeId = nodes[0].id;
      }
    } catch (e) { console.warn('Không đọc được tô pô đã lưu', e); }

    function persist() {
      if (PAGE !== 'topology') return;
      const isValid = nodes.every(n => (['Switch', 'Hub'].includes(n.type) || n.ip.trim()) && n.status !== 'DOWN');
      try {
        localStorage.setItem(KEY, JSON.stringify({ nodes, links, nodeCounter, isValid, validatedAt: new Date().toISOString() }));
      } catch (e) { console.warn('Không lưu được tô pô', e); }
    }

    function switchView(view) {
      if (view === PAGE) return toggleSidebar(false);
      persist();
      location.href = view === 'packet' ? './packet-sim.html' : './topology-editor.html';
    }

    // --- Icon SVG Generators by Device Type ---
    function getDeviceIcon(type) {
      if (type === 'PC' || type === 'Laptop') return `<svg class="w-6 h-6 text-netwiz-blue" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>`;
      if (type === 'Switch' || type === 'Hub') return `<svg class="w-6 h-6 text-amber-500" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 12h.01M10 12h.01M14 12h.01M18 12h.01"/></svg>`;
      if (type === 'Router') return `<svg class="w-6 h-6 text-netwiz-purple" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12h8m-4-4v8"/></svg>`;
      return `<svg class="w-6 h-6 text-netwiz-green" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/></svg>`;
    }

    function getDeviceBadgeBg(type) {
      if (type === 'PC') return 'bg-blue-50 dark:bg-blue-900/30';
      if (type === 'Switch' || type === 'Hub') return 'bg-amber-50 dark:bg-amber-900/30';
      if (type === 'Router') return 'bg-purple-50 dark:bg-purple-900/30';
      return 'bg-emerald-50 dark:bg-emerald-900/30';
    }

    // --- UI Navigation & Theme ---
    function showView(view) {
      const topSection = document.getElementById('view-topology');
      const pktSection = document.getElementById('view-packet');
      const navTop = document.getElementById('nav-topology');
      const navPkt = document.getElementById('nav-packet');
      const pillTop = document.getElementById('pill-topology');
      const pillPkt = document.getElementById('pill-packet');
      const headerTitle = document.getElementById('header-title');

      if (view === 'topology') {
        topSection.classList.remove('hidden');
        pktSection.classList.add('hidden');
        headerTitle.textContent = 'Thiết kế tô pô';
        navTop.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-semibold transition bg-netwiz-blue text-white shadow-pill';
        navPkt.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/70 transition';
        if (pillTop) pillTop.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-700 text-netwiz-blue dark:text-blue-300 shadow-xs transition';
        if (pillPkt) pillPkt.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 transition';
        renderTopology();
      } else {
        topSection.classList.add('hidden');
        pktSection.classList.remove('hidden');
        headerTitle.textContent = 'Mô phỏng gói tin';
        navPkt.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-semibold transition bg-netwiz-blue text-white shadow-pill';
        navTop.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/70 transition';
        if (pillPkt) pillPkt.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-700 text-netwiz-blue dark:text-blue-300 shadow-xs transition';
        if (pillTop) pillTop.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 transition';
        populateSimDropdowns();
        renderSimCanvas();
      }
      toggleSidebar(false);
    }

    function toggleSidebar(force) {
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('sidebar-backdrop');
      const isOpen = !sb.classList.contains('-translate-x-full');
      const next = typeof force === 'boolean' ? force : !isOpen;
      if (next) {
        sb.classList.remove('-translate-x-full');
        bd.classList.remove('hidden');
      } else {
        sb.classList.add('-translate-x-full');
        bd.classList.add('hidden');
      }
    }

    function toggleTheme() {
      const dark = document.documentElement.classList.toggle('dark');
      try { localStorage.setItem('netwiz_theme', dark ? 'dark' : 'light'); } catch (e) {}
      renderTopology();
      renderSimCanvas();
    }

    function showToast(msg, type = 'info') {
      const container = document.getElementById('toast-container');
      const el = document.createElement('div');
      const colors = {
        success: 'bg-emerald-600 text-white',
        info: 'bg-slate-900 dark:bg-blue-600 text-white',
        warn: 'bg-amber-500 text-white'
      };
      el.className = `px-4 py-3 rounded-xl shadow-lg text-[13px] font-semibold flex items-center gap-2 transition-all duration-300 translate-y-2 opacity-0 ${colors[type] || colors.info}`;
      el.innerHTML = `<span>${msg}</span>`;
      container.appendChild(el);
      requestAnimationFrame(() => {
        el.classList.remove('translate-y-2', 'opacity-0');
      });
      setTimeout(() => {
        el.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => el.remove(), 300);
      }, 3000);
    }

    // --- Topology Editor Rendering & Interaction ---
    function renderTopology() {
      const svg = document.getElementById('topology-svg');
      const nodeLayer = document.getElementById('topology-nodes');
      if (!svg || !nodeLayer) return;
      persist();

      // Update KPI counts
      document.getElementById('kpi-nodes').textContent = nodes.length;
      document.getElementById('kpi-links').textContent = links.length;
      const errCount = nodes.filter(n => (!['Switch', 'Hub'].includes(n.type) && !n.ip.trim()) || n.status === 'DOWN').length;
      document.getElementById('kpi-errors').textContent = errCount;
      document.getElementById('kpi-error-badge').textContent = errCount === 0 ? 'Cấu hình IP hợp lệ' : `${errCount} thiết bị cần kiểm tra`;

      // Render SVG Links
      const isDark = document.documentElement.classList.contains('dark');
      svg.innerHTML = links.map(l => {
        const a = nodes.find(n => n.id === l.from);
        const b = nodes.find(n => n.id === l.to);
        if (!a || !b) return '';
        return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${isDark ? '#475569' : '#94A3B8'}" stroke-width="3" stroke-linecap="round" class="link-line" />`;
      }).join('');

      // Render Draggable Nodes
      nodeLayer.innerHTML = '';
      nodes.forEach(n => {
        const el = document.createElement('div');
        el.className = `node-card absolute -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-800 border-2 ${n.id === selectedNodeId ? 'selected' : 'border-slate-200 dark:border-slate-700'} ${linkSourceId === n.id ? 'ring-4 ring-amber-400/50' : ''} rounded-2xl px-3 py-2.5 flex flex-col items-center gap-1 cursor-grab active:cursor-grabbing shadow-soft min-w-[96px]`;
        el.style.left = `${n.x}px`;
        el.style.top = `${n.y}px`;
        el.innerHTML = `
          <div class="w-10 h-10 rounded-xl ${getDeviceBadgeBg(n.type)} flex items-center justify-center relative">
            ${getDeviceIcon(n.type)}
            <span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-800 ${n.status === 'UP' ? 'bg-emerald-500' : 'bg-red-500'}"></span>
          </div>
          <span class="text-[12px] font-bold text-slate-800 dark:text-slate-100 leading-tight">${n.label}</span>
          <span class="text-[10px] font-mono text-slate-500 dark:text-slate-400">${n.ip}</span>
        `;

        // Drag & Click Handler
        el.addEventListener('pointerdown', (e) => handleNodePointerDown(e, n));
        nodeLayer.appendChild(el);
      });

      syncInspector();
    }

    function handleNodePointerDown(e, node) {
      e.stopPropagation();

      if (linkMode) {
        if (!linkSourceId) {
          linkSourceId = node.id;
          document.getElementById('canvas-hint').textContent = `Đã chọn nguồn: ${node.label}. Hãy nhấn vào thiết bị đích để nối cáp.`;
          renderTopology();
        } else if (linkSourceId !== node.id) {
          const exists = links.some(l => (l.from === linkSourceId && l.to === node.id) || (l.from === node.id && l.to === linkSourceId));
          if (!exists) {
            links.push({ id: 'l' + Date.now(), from: linkSourceId, to: node.id });
            showToast(`Đã nối cáp thành công tới ${node.label}.`, 'success');
          } else {
            showToast('Kết nối này đã tồn tại.', 'warn');
          }
          linkSourceId = null;
          linkMode = false;
          updateLinkButtonUI();
          renderTopology();
        }
        return;
      }

      selectedNodeId = node.id;
      renderTopology();

      const canvas = document.getElementById('topology-canvas');
      const rect = canvas.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = node.x;
      const origY = node.y;

      function onMove(ev) {
        const dx = (ev.clientX - startX) / view.s;
        const dy = (ev.clientY - startY) / view.s;
        node.x = origX + dx;
        node.y = origY + dy;
        renderTopology();
      }

      function onUp() {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      }

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    }

    function addNode(type) {
      const id = 'n' + nodeCounter++;
      const x = Math.round((board.clientWidth * (0.25 + Math.random() * 0.5) - view.x) / view.s);
      const y = Math.round((board.clientHeight * (0.25 + Math.random() * 0.5) - view.y) / view.s);
      const ipLast = 10 + nodeCounter;
      const newNode = {
        id,
        label: `${type}-${nodeCounter - 1}`,
        type,
        x,
        y,
        ip: type === 'Hub' ? '' : `192.168.1.${ipLast}`,
        mask: type === 'Hub' ? '' : '255.255.255.0',
        gw: type === 'Hub' ? '' : '192.168.1.1',
        status: 'UP',
        mac: `AA:BB:CC:0${nodeCounter % 9}:${ipLast}:FF`
      };
      nodes.push(newNode);
      selectedNodeId = id;
      renderTopology();
      showToast(`Đã thêm ${newNode.label} vào sơ đồ.`, 'success');
    }

    function toggleLinkMode() {
      linkMode = !linkMode;
      linkSourceId = null;
      updateLinkButtonUI();
      renderTopology();
    }

    function updateLinkButtonUI() {
      const btn = document.getElementById('btn-link-mode');
      const hint = document.getElementById('canvas-hint');
      if (linkMode) {
        btn.className = 'w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-netwiz-blue text-white text-[13px] font-semibold shadow-pill transition';
        hint.textContent = 'Chế độ Nối cáp: Nhấn chọn thiết bị thứ nhất.';
      } else {
        btn.className = 'w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition';
        hint.textContent = 'Kéo thiết bị để sắp xếp · Nhấn vào thiết bị để chỉnh sửa IP';
      }
    }

    function deleteSelectedNode() {
      if (!selectedNodeId || nodes.length <= 1) {
        showToast('Cần giữ lại ít nhất 1 thiết bị trên sơ đồ.', 'warn');
        return;
      }
      nodes = nodes.filter(n => n.id !== selectedNodeId);
      links = links.filter(l => l.from !== selectedNodeId && l.to !== selectedNodeId);
      selectedNodeId = nodes[0]?.id || null;
      renderTopology();
      showToast('Đã xóa thiết bị và các dây nối liên quan.', 'info');
    }

    function syncInspector() {
      const node = nodes.find(n => n.id === selectedNodeId);
      if (!node) return;
      document.getElementById('insp-type-badge').textContent = node.type;
      document.getElementById('insp-name').value = node.label;
      document.getElementById('insp-ip').value = node.ip;
      document.getElementById('insp-mask').value = node.mask;
      document.getElementById('insp-gw').value = node.gw;
      document.getElementById('insp-status').value = node.status;
    }

    function updateSelectedNode(field, value) {
      const node = nodes.find(n => n.id === selectedNodeId);
      if (!node) return;
      node[field] = value;
      renderTopology();
    }

    function validateAndSave() {
      const errCount = findIssues().length;
      if (errCount > 0) {
        showToast(`Phát hiện ${errCount} lỗi cấu hình, xem mục Kiểm tra bài lab.`, 'warn');
      } else {
        showToast('Đã lưu sơ đồ tô pô & cấu hình hoàn toàn hợp lệ!', 'success');
      }
    }

    function exportTopologyJSON() {
      const data = JSON.stringify({ nodes, links }, null, 2);
      const ta = document.createElement('textarea');
      ta.value = data;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Đã sao chép cấu trúc JSON của tô pô vào clipboard!', 'success');
    }

    // --- Packet Simulator Logic ---
    function populateSimDropdowns() {
      const srcSel = document.getElementById('sim-src');
      const dstSel = document.getElementById('sim-dst');
      if (!srcSel || !dstSel) return;

      const hosts = nodes.filter(n => !['Switch', 'Hub'].includes(n.type));
      const options = hosts.map(n => `<option value="${n.id}">${n.label} (${n.ip})</option>`).join('');
      srcSel.innerHTML = options;
      dstSel.innerHTML = options;
      if (hosts.length > 1) {
        srcSel.value = hosts[0].id;
        dstSel.value = hosts[hosts.length - 1].id;
      }
    }

    function findPathBFS(startId, endId) {
      const queue = [[startId]];
      const visited = new Set([startId]);
      while (queue.length > 0) {
        const path = queue.shift();
        const curr = path[path.length - 1];
        if (curr === endId) return path;
        const neighbors = links
          .filter(l => l.from === curr || l.to === curr)
          .map(l => l.from === curr ? l.to : l.from);
        for (const nb of neighbors) {
          if (!visited.has(nb)) {
            visited.add(nb);
            queue.push([...path, nb]);
          }
        }
      }
      return null;
    }

    function renderSimCanvas(activeNodeId = null, activeEdge = null, packetPos = null) {
      const svg = document.getElementById('sim-svg');
      const nodeLayer = document.getElementById('sim-nodes');
      if (!svg || !nodeLayer) return;

      const isDark = document.documentElement.classList.contains('dark');
      let svgContent = links.map(l => {
        const a = nodes.find(n => n.id === l.from);
        const b = nodes.find(n => n.id === l.to);
        if (!a || !b) return '';
        const isEdgeActive = activeEdge && ((activeEdge.from === a.id && activeEdge.to === b.id) || (activeEdge.from === b.id && activeEdge.to === a.id));
        return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${isEdgeActive ? '#16A34A' : (isDark ? '#475569' : '#94A3B8')}" stroke-width="${isEdgeActive ? 4.5 : 3}" stroke-linecap="round" class="link-line${isEdgeActive ? ' flow' : ''}" style="animation-delay:-${Date.now() % 500}ms" />`;
      }).join('');

      svg.innerHTML = svgContent;

      nodeLayer.innerHTML = '';
      nodes.forEach(n => {
        const el = document.createElement('div');
        el.className = `node-card absolute -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-slate-800 border-2 ${n.id === activeNodeId ? 'sim-active' : 'border-slate-200 dark:border-slate-700'} rounded-2xl px-3 py-2 flex flex-col items-center gap-1 shadow-soft min-w-[92px]`;
        el.style.left = `${n.x}px`;
        el.style.top = `${n.y}px`;
        el.innerHTML = `
          <div class="w-9 h-9 rounded-xl ${getDeviceBadgeBg(n.type)} flex items-center justify-center">
            ${getDeviceIcon(n.type)}
          </div>
          <span class="text-[11.5px] font-bold text-slate-800 dark:text-slate-100 leading-tight">${n.label}</span>
          <span class="text-[9.5px] font-mono text-slate-500 dark:text-slate-400">${n.ip}</span>
        `;
        nodeLayer.appendChild(el);
      });

      if (packetPos) {
        const packet = document.createElement('div');
        packet.className = 'packet';
        packet.style.left = `${packetPos.x}px`;
        packet.style.top = `${packetPos.y - (activeEdge ? 0 : 60)}px`;
        packet.style.animationDelay = `-${Date.now() % 1000}ms`;
        packet.innerHTML = '<svg width="22" height="16" viewBox="0 0 22 16" fill="none" stroke="#fff" stroke-width="2"><rect x="1" y="1" width="20" height="14" rx="2"/><path d="M2 3l9 7 9-7"/></svg>';
        nodeLayer.appendChild(packet);
      }
    }

    function resetSimulation() {
      if (simTimer) clearInterval(simTimer);
      simTimer = null;
      document.getElementById('sim-log-list').innerHTML = `<div class="text-slate-400 dark:text-slate-500 italic py-4 text-center">Chưa có gói tin nào được gửi.</div>`;
      document.getElementById('sim-status-text').textContent = 'Chọn nguồn & đích rồi nhấn "Chạy mô phỏng"';
      document.getElementById('sim-live-badge').textContent = 'Sẵn sàng';
      document.getElementById('sim-live-badge').className = 'px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300';
      document.getElementById('sim-kpi-hops').textContent = '0';
      document.getElementById('sim-kpi-latency').textContent = '0 ms';
      document.getElementById('osi-l3').textContent = '—';
      document.getElementById('osi-l2').textContent = '—';
      renderSimCanvas();
    }

    function startSimulation() {
      if (simTimer) clearInterval(simTimer);
      const srcId = document.getElementById('sim-src').value;
      const dstId = document.getElementById('sim-dst').value;
      const proto = document.getElementById('sim-proto').value;
      const speedVal = parseInt(document.getElementById('sim-speed').value, 10);

      if (srcId === dstId) {
        showToast('Vui lòng chọn thiết bị Nguồn và Đích khác nhau.', 'warn');
        return;
      }

      const path = findPathBFS(srcId, dstId);
      if (!path) {
        showToast('Không tìm thấy đường đi giữa 2 thiết bị! Hãy kiểm tra dây nối.', 'warn');
        document.getElementById('sim-status-text').textContent = 'Lỗi: Mạng chưa được nối thông.';
        document.getElementById('sim-live-badge').textContent = 'Thất bại';
        document.getElementById('sim-live-badge').className = 'px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-50 text-red-600';
        return;
      }

      sentPacketsCount++;
      document.getElementById('sim-kpi-sent').textContent = sentPacketsCount;
      document.getElementById('sim-kpi-hops').textContent = path.length - 1;
      document.getElementById('sim-live-badge').textContent = 'Đang truyền...';
      document.getElementById('sim-live-badge').className = 'px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-900/40 text-netwiz-blue';

      const logList = document.getElementById('sim-log-list');
      logList.innerHTML = '';
      let stepIndex = 0;
      let progress = 0;
      let totalLatency = 0;
      const stepIncrement = 0.03 + speedVal * 0.015;

      const protoLabel = {
        ICMP: 'Không dùng · ICMP Echo Request thuộc lớp 3',
        HTTP: 'TCP Dst Port 80 · HTTP GET /',
        TCP: 'TCP SYN [Seq=0, Win=64240]',
        DNS: 'UDP Dst Port 53 · Query A'
      }[proto];
      document.getElementById('osi-l4').textContent = protoLabel;

      const srcNode = nodes.find(n => n.id === srcId);
      const dstNode = nodes.find(n => n.id === dstId);

      simTimer = setInterval(() => {
        const fromNode = nodes.find(n => n.id === path[stepIndex]);
        const toNode = nodes.find(n => n.id === path[stepIndex + 1]);

        if (!fromNode || !toNode) {
          clearInterval(simTimer);
          return;
        }

        if (progress === 0) {
          const hopLatency = (Math.random() * 4 + 1.5).toFixed(1);
          totalLatency += parseFloat(hopLatency);
          document.getElementById('sim-kpi-latency').textContent = `${totalLatency.toFixed(1)} ms`;
          document.getElementById('sim-status-text').textContent = `Đang chuyển gói ${proto}: ${fromNode.label} → ${toNode.label}`;
          document.getElementById('osi-l3').textContent = `${srcNode.ip} → ${dstNode.ip}`;
          document.getElementById('osi-l2').textContent = `${frameMac(path, stepIndex)}`;

          const logItem = document.createElement('div');
          logItem.className = 'p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2';
          logItem.innerHTML = `
            <div>
              <span class="font-bold text-slate-800 dark:text-slate-100">${fromNode.label} → ${toNode.label}</span>
              <span class="ml-2 px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-netwiz-blue text-[10px] font-bold">${proto}</span>
            </div>
            <span class="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">${hopLatency} ms</span>
          `;
          logList.prepend(logItem);
        }

        progress += stepIncrement;
        const px = fromNode.x + (toNode.x - fromNode.x) * Math.min(1, progress);
        const py = fromNode.y + (toNode.y - fromNode.y) * Math.min(1, progress);
        renderSimCanvas(toNode.id, { from: fromNode.id, to: toNode.id }, { x: px, y: py });

        if (progress >= 1) {
          progress = 0;
          stepIndex++;
          if (stepIndex >= path.length - 1) {
            clearInterval(simTimer);
            simTimer = null;
            renderSimCanvas(dstId, null, { x: dstNode.x, y: dstNode.y });
            document.getElementById('sim-status-text').textContent = `Hoàn tất! Gói tin ${proto} đã tới ${dstNode.label} sau ${totalLatency.toFixed(1)} ms.`;
            document.getElementById('sim-live-badge').textContent = 'Thành công';
            document.getElementById('sim-live-badge').className = 'px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-900/40 text-netwiz-green';
            showToast(`Gói tin ${proto} đã đến đích (${dstNode.label}) thành công!`, 'success');
          }
        }
      }, 30);
    }

    // --- Initial Boot ---
    window.addEventListener('load', () => {
      showView(PAGE);
    });
  
;
  // --- Kéo và phóng to / thu nhỏ không gian sơ đồ ---
  const view = { x: 0, y: 0, s: 1 };
  const board = document.getElementById(PAGE === 'topology' ? 'topology-canvas' : 'sim-nodes').closest('.dot-canvas');
  const world = document.createElement('div');
  world.className = 'pz-world';
  world.append(...board.children);
  board.append(world);
  board.classList.add('pz-canvas');

  const apply = () => { world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`; };
  function zoomAt(factor, cx = board.clientWidth / 2, cy = board.clientHeight / 2) {
    const s = Math.min(2.5, Math.max(0.3, view.s * factor));
    view.x = cx - (cx - view.x) * s / view.s;
    view.y = cy - (cy - view.y) * s / view.s;
    view.s = s;
    apply();
  }
  function fitView() {
    if (!nodes.length || !board.clientWidth) return;
    const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y);
    const x0 = Math.min(...xs) - 70, x1 = Math.max(...xs) + 70, y0 = Math.min(...ys) - 80, y1 = Math.max(...ys) + 70;
    view.s = Math.min(1, board.clientWidth / (x1 - x0), board.clientHeight / (y1 - y0));
    view.x = (board.clientWidth - (x0 + x1) * view.s) / 2;
    view.y = (board.clientHeight - (y0 + y1) * view.s) / 2;
    apply();
  }

  const tools = document.createElement('div');
  tools.className = 'pz-tools';
  [['−', 'Thu nhỏ', () => zoomAt(0.8)], ['+', 'Phóng to', () => zoomAt(1.25)], ['Vừa khung', 'Hiện toàn bộ sơ đồ', fitView]].forEach(([text, title, fn]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text; b.title = title; b.onclick = fn;
    tools.append(b);
  });
  board.append(tools);

  // Lướt hai ngón trên touchpad: cuộn trang bình thường.
  // Chụm / xoè hai ngón (trình duyệt gửi kèm ctrlKey) hoặc Ctrl + lăn chuột: phóng to, thu nhỏ.
  board.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r = board.getBoundingClientRect();
    const delta = Math.max(-25, Math.min(25, e.deltaY));
    zoomAt(Math.exp(-delta * 0.01), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  const fingers = new Map();
  board.addEventListener('pointerdown', e => {
    if (e.target.closest('.pz-tools, .node-card')) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    board.setPointerCapture(e.pointerId);
    board.classList.add('panning');
  });
  board.addEventListener('pointermove', e => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (other) { // chụm hai ngón để phóng to / thu nhỏ
      const r = board.getBoundingClientRect();
      const before = Math.hypot(old.x - other.x, old.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (before) zoomAt(after / before, (e.clientX + other.x) / 2 - r.left, (e.clientY + other.y) / 2 - r.top);
    } else {
      view.x += e.clientX - old.x;
      view.y += e.clientY - old.y;
      apply();
    }
  });
  const release = e => { fingers.delete(e.pointerId); if (!fingers.size) board.classList.remove('panning'); };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);
  window.addEventListener('load', fitView);
;
  // --- Dữ liệu tô pô lấy từ db.json của repo (có bản chụp sẵn để chạy khi không đọc được file) ---
  let gitTopologies = [{"id": "t1", "title": "Mạng LAN hình sao cơ bản", "type": "template", "ownerId": "u2", "status": "saved", "nodes": [{"id": "n1", "deviceId": "d2", "type": "switch", "name": "SW1", "x": 300, "y": 140, "ip": "", "mask": ""}, {"id": "n2", "deviceId": "d1", "type": "pc", "name": "PC1", "x": 120, "y": 280, "ip": "192.168.1.10", "mask": "255.255.255.0"}, {"id": "n3", "deviceId": "d1", "type": "pc", "name": "PC2", "x": 300, "y": 300, "ip": "192.168.1.11", "mask": "255.255.255.0"}, {"id": "n4", "deviceId": "d1", "type": "pc", "name": "PC3", "x": 480, "y": 280, "ip": "192.168.1.12", "mask": "255.255.255.0"}], "links": [{"id": "k1", "from": "n1", "to": "n2"}, {"id": "k2", "from": "n1", "to": "n3"}, {"id": "k3", "from": "n1", "to": "n4"}]}, {"id": "t2", "title": "Hai mạng nối qua router", "type": "template", "ownerId": "u2", "status": "saved", "nodes": [{"id": "n1", "deviceId": "d3", "type": "router", "name": "R1", "x": 300, "y": 80, "ip": "192.168.1.1", "mask": "255.255.255.0"}, {"id": "n2", "deviceId": "d2", "type": "switch", "name": "SW1", "x": 140, "y": 200, "ip": "", "mask": ""}, {"id": "n3", "deviceId": "d2", "type": "switch", "name": "SW2", "x": 460, "y": 200, "ip": "", "mask": ""}, {"id": "n4", "deviceId": "d1", "type": "pc", "name": "PC1", "x": 140, "y": 330, "ip": "192.168.1.10", "mask": "255.255.255.0"}, {"id": "n5", "deviceId": "d1", "type": "pc", "name": "PC2", "x": 460, "y": 330, "ip": "192.168.2.10", "mask": "255.255.255.0"}], "links": [{"id": "k1", "from": "n1", "to": "n2"}, {"id": "k2", "from": "n1", "to": "n3"}, {"id": "k3", "from": "n2", "to": "n4"}, {"id": "k4", "from": "n3", "to": "n5"}]}, {"id": "t3", "title": "Mạng dùng hub", "type": "template", "ownerId": "u3", "status": "saved", "nodes": [{"id": "n1", "deviceId": "d4", "type": "hub", "name": "HUB1", "x": 300, "y": 160, "ip": "", "mask": ""}, {"id": "n2", "deviceId": "d1", "type": "pc", "name": "PC1", "x": 150, "y": 300, "ip": "10.0.0.2", "mask": "255.255.255.0"}, {"id": "n3", "deviceId": "d1", "type": "pc", "name": "PC2", "x": 450, "y": 300, "ip": "10.0.0.3", "mask": "255.255.255.0"}], "links": [{"id": "k1", "from": "n1", "to": "n2"}, {"id": "k2", "from": "n1", "to": "n3"}]}, {"id": "t4", "title": "Bài làm của Bình: mạng văn phòng", "type": "student", "ownerId": "u4", "status": "saved", "nodes": [{"id": "n1", "deviceId": "d2", "type": "switch", "name": "SW1", "x": 300, "y": 150, "ip": "", "mask": ""}, {"id": "n2", "deviceId": "d5", "type": "server", "name": "SRV1", "x": 300, "y": 20, "ip": "172.16.0.2", "mask": "255.255.255.0"}, {"id": "n3", "deviceId": "d1", "type": "pc", "name": "PC1", "x": 140, "y": 300, "ip": "172.16.0.10", "mask": "255.255.255.0"}, {"id": "n4", "deviceId": "d1", "type": "pc", "name": "PC2", "x": 460, "y": 300, "ip": "172.16.0.11", "mask": "255.255.255.0"}], "links": [{"id": "k1", "from": "n1", "to": "n2"}, {"id": "k2", "from": "n1", "to": "n3"}, {"id": "k3", "from": "n1", "to": "n4"}]}];
  const TYPE = { pc: 'PC', laptop: 'Laptop', switch: 'Switch', hub: 'Hub', router: 'Router', server: 'Server' };

  function useTopology(t) {
    nodes = t.nodes.map((n, i) => ({
      id: n.id, label: n.name, type: TYPE[n.type.toLowerCase()] || n.type, x: n.x, y: n.y,
      ip: n.ip || '', mask: n.mask || '', gw: n.gw || '', status: 'UP',
      ifaces: n.ifaces, routes: n.routes,
      mac: 'AA:BB:CC:00:00:' + (i + 1).toString(16).padStart(2, '0').toUpperCase()
    }));
    links = t.links.map(l => ({ id: l.id, from: l.from, to: l.to }));
    nodeCounter = nodes.length + 1;
    while (nodes.some(n => n.id === 'n' + nodeCounter)) nodeCounter++;
    selectedNodeId = nodes[0]?.id || null;
    showView(PAGE);
    if (PAGE === 'packet') resetSimulation();
    fitView();
  }

  window.addEventListener('load', async () => {
    async function loadTopologies() {
      NetWizData.status('loading', 'Đang tải dữ liệu…');
      try {
        const list = await NetWizAPI.list('topologies');
        NetWizData.status();
        gitTopologies = list.filter(t => t.type === 'template' ? t.status === 'saved' : t.ownerId === NetWizData.id && t.status !== 'archived');
        if (!list.some(t => t.type === 'template' && t.status === 'saved')) NetWizData.status('empty', 'Giảng viên chưa lưu tô pô mẫu nào.');
      } catch (e) {
        gitTopologies = [];
        NetWizData.status('error', 'Không tải được danh sách tô pô.');
      }
    }
    await loadTopologies();

    if (PAGE === 'topology') {
      const pick = document.createElement('select');
      pick.setAttribute('aria-label', 'Mở sơ đồ từ dữ liệu repo');
      pick.style.cssText = 'max-width:180px;height:32px;background:transparent;color:inherit';
      pick.add(new Option('Mở sơ đồ…', ''));
      // Mở ngay khi chọn (không dùng hộp thoại confirm vì trình duyệt có thể chặn); sơ đồ cũ được giữ lại để lấy về
      let previous = null;
      function fillPick() {
        pick.length = 1;
        pick.querySelectorAll('optgroup').forEach(g => g.remove());
        [['Tô pô mẫu của giảng viên', t => t.type === 'template'], ['Bài làm của bạn', t => t.type !== 'template']].forEach(([label, match]) => {
          const group = document.createElement('optgroup');
          group.label = label;
          gitTopologies.filter(match).forEach(t => group.append(new Option(t.title, t.id)));
          if (group.children.length) pick.append(group);
        });
        if (previous) pick.add(new Option('↩ Sơ đồ trước đó', 'back'));
      }
      // Giảng viên lưu ở tab khác thì danh sách tự cập nhật
      window.addEventListener('storage', e => { if (e.key === 'netwiz_db_v4') location.reload(); });
      fillPick();
      pick.onchange = () => {
        const t = pick.value === 'back' ? previous : gitTopologies.find(x => x.id === pick.value);
        pick.value = '';
        if (!t) return;
        previous = {
          nodes: nodes.map(n => ({ ...n, name: n.label })),
          links: links.map(l => ({ ...l }))
        };
        fillPick();
        useTopology(t);
        showToast(`Đã mở: ${t.title || 'sơ đồ trước đó'}`, 'success');
      };
      document.querySelector('.pz-tools').prepend(pick);
    }

    // Lần đầu (chưa vẽ gì, còn sơ đồ mẫu cũ) thì mở bài làm của sinh viên trong db.json
    const isDemo = nodes.map(n => n.label).join() === 'PC-1,Switch-1,Router-1,Server-1';
    const mine = gitTopologies.find(t => t.type === 'student' && t.ownerId === NetWizData.id) || gitTopologies[0];
    if (isDemo && mine) useTopology(mine);
  });
;
  // --- Đặt công cụ sát khung vẽ; đưa nút lưu / mô phỏng xuống sau phần thiết kế ---
  {
    const canvas = document.getElementById('topology-canvas');
    const linkBtn = document.getElementById('btn-link-mode');
    const oldBox = linkBtn.parentElement;
    const tools = document.createElement('div');
    tools.id = 'canvas-tools';
    const deviceBtns = [...document.querySelectorAll('[onclick^="addNode("]')];
    const palette = deviceBtns[0].parentElement.parentElement;
    deviceBtns.forEach(b => { b.className += ' device-btn'; b.title = 'Thêm vào sơ đồ'; });
    const divider = document.createElement('span');
    divider.className = 'tool-divider';
    tools.append(...deviceBtns, divider, linkBtn, document.querySelector('[onclick="deleteSelectedNode()"]'));
    canvas.before(tools);
    palette.remove();

    const actions = document.querySelector('[onclick="exportTopologyJSON()"]').parentElement;
    actions.removeAttribute('class');
    actions.id = 'main-actions';
    let workspace = canvas;
    while (workspace.parentElement.id !== 'view-topology') workspace = workspace.parentElement;
    workspace.after(actions);
  }
;
// --- Lịch sử sơ đồ ---
(() => {
  const STORE = 'netwiz_history_topology', VIEW = 'view-topology', TITLE = 'Lịch sử sơ đồ';
  const EMPTY = 'Chưa có bản lưu. Nhấn "Lưu & Kiểm tra" để lưu.';
  const copy = v => JSON.parse(JSON.stringify(v));
  const title = i => `${i.nodes.length} thiết bị · ${i.links.length} kết nối${i.auto ? ' · tự lưu trước khi mở lại' : ''}`;
  const snapshot = auto => ({ time: Date.now(), nodes: copy(nodes), links: copy(links), auto });
  const same = i => i && JSON.stringify([i.nodes, i.links]) === JSON.stringify([nodes, links]);
  function actions(item, acts) {
    const open = el('button', 'text-netwiz-blue', 'Mở lại');
    open.onclick = () => {
      if (!items.some(same)) add(snapshot(true));
      nodes = copy(item.nodes);
      links = copy(item.links);
      nodeCounter = nodes.length + 1;
      while (nodes.some(n => n.id === 'n' + nodeCounter)) nodeCounter++;
      selectedNodeId = nodes[0]?.id || null;
      showView(PAGE);
      fitView();
      showToast('Đã mở lại sơ đồ.', 'success');
    };
    acts.append(open);
  }

  const box = document.createElement('div');
  box.className = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-soft p-4 mt-5';
  box.innerHTML = '<div class="flex items-center justify-between gap-3"><h3 class="text-[14px] font-bold text-slate-900 dark:text-white"></h3><button type="button" class="text-[12px] font-semibold text-red-600">Xóa tất cả</button></div><ul class="mt-3 space-y-2 max-h-72 overflow-y-auto"></ul>';
  box.querySelector('h3').textContent = TITLE;
  document.getElementById(VIEW).append(box);
  const load = () => { try { const v = JSON.parse(localStorage.getItem(STORE)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  let items = load();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(items)); } catch (e) { showToast('Trình duyệt không cho lưu lịch sử.', 'warn'); } };
  const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
  const when = t => new Date(t).toLocaleString('vi-VN');
  function draw() {
    const ul = box.querySelector('ul');
    ul.replaceChildren();
    if (!items.length) ul.append(el('li', 'text-[12px] italic text-slate-400 text-center py-3', EMPTY));
    items.forEach(item => {
      const li = el('li', 'flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-[12px]');
      const info = el('div', 'text-slate-800 dark:text-slate-100');
      info.append(el('div', 'font-bold', title(item)), el('div', 'text-slate-500 dark:text-slate-400', when(item.time)));
      const acts = el('div', 'flex gap-3 font-semibold');
      actions(item, acts);
      const del = el('button', 'text-red-600', 'Xóa');
      del.onclick = () => { items = items.filter(x => x !== item); save(); draw(); };
      acts.append(del);
      li.append(info, acts);
      ul.append(li);
    });
  }
  const add = item => { items.unshift(item); items = items.slice(0, 20); save(); draw(); };
  box.querySelector('h3 + button').onclick = () => { items = []; save(); draw(); };

  const original = validateAndSave;
  validateAndSave = () => { original(); if (!same(items[0])) add(snapshot(false)); };
  draw();
})();
;
// --- Kiểm tra cấu hình, định tuyến và số liệu thật ---
const isL2 = n => n.type === 'Switch' || n.type === 'Hub';
const byId = id => nodes.find(n => n.id === id);
const ipNum = s => { const p = String(s || '').trim().split('.'); return p.length === 4 && p.every(x => /^\d{1,3}$/.test(x) && +x <= 255) ? p.reduce((a, x) => a * 256 + +x, 0) : null; };
const maskOk = s => { const m = ipNum(s); if (!m) return false; return /^1+0*$/.test(m.toString(2).padStart(32, '0')); };
const sameNet = (a, b, mask) => ((ipNum(a) & ipNum(mask)) >>> 0) === ((ipNum(b) & ipNum(mask)) >>> 0);
const neighbours = id => links.filter(l => l.from === id || l.to === id).map(l => byId(l.from === id ? l.to : l.from)).filter(Boolean);

// --- Cổng router, bảng định tuyến tĩnh và chuyển tiếp ---
const other = (l, id) => byId(l.from === id ? l.to : l.from);
const linksOf = id => links.filter(l => (l.from === id || l.to === id) && byId(l.from) && byId(l.to));
const ipOk = (ip, mask) => ipNum(ip) !== null && maskOk(mask);
function segment(linkId, fromId) { // các thiết bị (không phải switch/hub) thấy được từ một cổng
  const first = links.find(l => l.id === linkId), queue = [[other(first, fromId), first]], seen = new Set([fromId]), members = [];
  while (queue.length) {
    const [n, via] = queue.shift();
    if (!isL2(n)) { members.push({ node: n, link: via.id }); continue; }
    if (seen.has(n.id)) continue;
    seen.add(n.id);
    linksOf(n.id).forEach(l => queue.push([other(l, n.id), l]));
  }
  return members;
}
function ensurePorts() {
  nodes.filter(n => n.type === 'Router').forEach(r => {
    const mine = linksOf(r.id), ports = r.ifaces || {};
    const fresh = !Object.keys(ports).length;
    Object.keys(ports).forEach(id => { if (!mine.some(l => l.id === id)) delete ports[id]; });
    mine.forEach(l => {
      if (ports[l.id]) return;
      let k = 0;
      while (Object.values(ports).some(p => p.name === 'G0/' + k)) k++;
      ports[l.id] = { name: 'G0/' + k, ip: '', mask: '255.255.255.0', up: true, mac: `${r.mac.slice(0, -2)}${(160 + k).toString(16).toUpperCase()}` };
    });
    if (fresh && mine.length && ipOk(r.ip, r.mask)) { // sơ đồ cũ: chuyển IP của router sang cổng phù hợp
      const match = mine.find(l => segment(l.id, r.id).some(m => m.node.type !== 'Router' && ipOk(m.node.ip, r.mask) && sameNet(m.node.ip, r.ip, r.mask))) || mine[0];
      ports[match.id].ip = r.ip;
      ports[match.id].mask = r.mask;
    }
    r.ifaces = ports;
    if (mine.length) r.ip = Object.values(ports).map(p => p.ip).find(Boolean) || '';
  });
}
const addresses = () => nodes.flatMap(n => isL2(n) ? [] : n.type === 'Router'
  ? Object.values(n.ifaces || {}).map(p => ({ node: n, ip: p.ip, mask: p.mask, name: `${n.label} ${p.name}` }))
  : [{ node: n, ip: n.ip, mask: n.mask, name: n.label }]);
const parseRoutes = r => String(r.routes || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => {
  const [net, mask, via] = s.split(/\s+/);
  return { text: s, net, mask, via, ok: ipNum(net) !== null && ipNum(mask) !== null && (ipNum(mask) === 0 || maskOk(mask)) && ipNum(via) !== null };
});

function findIssues() {
  ensurePorts();
  const out = [], all = addresses();
  nodes.forEach(n => {
    if (n.status === 'DOWN') out.push(`${n.label}: thiết bị đang DOWN.`);
    if (nodes.length > 1 && !linksOf(n.id).length) out.push(`${n.label}: chưa nối cáp.`);
    if (n.type !== 'Router') return;
    const ports = Object.values(n.ifaces);
    ports.forEach(p => { if (!p.up) out.push(`${n.label} ${p.name}: cổng đang tắt.`); });
    ports.forEach((p, i) => ports.slice(i + 1).forEach(q => {
      if (ipOk(p.ip, p.mask) && ipOk(q.ip, q.mask) && (sameNet(p.ip, q.ip, p.mask) || sameNet(p.ip, q.ip, q.mask))) out.push(`${n.label}: ${p.name} và ${q.name} trùng subnet.`);
    }));
    parseRoutes(n).filter(x => !x.ok).forEach(x => out.push(`${n.label}: dòng route sai định dạng "${x.text}".`));
  });
  all.forEach(a => {
    const ip = ipNum(a.ip);
    if (ip === null) return out.push(`${a.name}: IP trống hoặc sai định dạng (ví dụ đúng: 192.168.1.1).`);
    if (all.some(o => o !== a && ipNum(o.ip) === ip)) out.push(`${a.name}: trùng địa chỉ IP ${a.ip}.`);
    if (!maskOk(a.mask)) return out.push(`${a.name}: Subnet Mask trống hoặc không hợp lệ.`);
    const host = (ip & ~ipNum(a.mask)) >>> 0, max = (~ipNum(a.mask)) >>> 0;
    if (max > 1 && (host === 0 || host === max)) out.push(`${a.name}: ${a.ip} là địa chỉ mạng hoặc broadcast.`);
  });
  nodes.filter(n => n.type !== 'Router' && !isL2(n) && ipOk(n.ip, n.mask)).forEach(h => linksOf(h.id).forEach(l => {
    const peers = segment(l.id, h.id);
    const gates = peers.filter(m => m.node.type === 'Router').map(m => m.node.ifaces[m.link]);
    const list = gates.length ? gates : peers.map(m => m.node);
    if (list.length && !list.some(x => ipOk(x.ip, x.mask) && sameNet(x.ip, h.ip, h.mask)))
      out.push(`${h.label}: khác subnet với ${gates.length ? 'cổng router' : 'các máy'} trong cùng mạng.`);
  }));
  return out;
}

function reach(fromId, linkIds, targetIp) { // đi trong một mạng LAN tới thiết bị giữ targetIp
  const queue = linkIds.map(id => ({ at: fromId, link: links.find(l => l.id === id), path: [fromId] })), seen = new Set([fromId]);
  while (queue.length) {
    const { at, link, path } = queue.shift(), n = other(link, at), next = [...path, n.id];
    if (n.status === 'DOWN') continue;
    if (n.type === 'Router') {
      const p = n.ifaces[link.id];
      if (p.up && ipNum(p.ip) === ipNum(targetIp)) return { node: n, path: next };
    } else if (!isL2(n)) {
      if (ipNum(n.ip) === ipNum(targetIp)) return { node: n, path: next };
    } else if (!seen.has(n.id)) {
      seen.add(n.id);
      linksOf(n.id).forEach(l => queue.push({ at: n.id, link: l, path: next }));
    }
  }
  return null;
}

function forward(src, dst) {
  let at = src, path = [src.id];
  for (let ttl = 0; ttl < 16; ttl++) {
    let target = dst.ip, out;
    if (at.type !== 'Router') {
      out = linksOf(at.id).map(l => l.id);
      if (!sameNet(at.ip, dst.ip, at.mask)) {
        if (ipNum(at.gw) === null || !sameNet(at.gw, at.ip, at.mask)) return { reason: `${at.label} cần Default Gateway cùng subnet với ${at.ip}.` };
        target = at.gw;
      }
    } else {
      const ports = Object.entries(at.ifaces).filter(([, p]) => p.up && ipOk(p.ip, p.mask));
      const direct = ip => ports.find(([, p]) => sameNet(p.ip, ip, p.mask));
      let port = direct(dst.ip);
      if (!port) {
        const route = parseRoutes(at).filter(r => r.ok && sameNet(r.net, dst.ip, r.mask)).sort((a, b) => ipNum(b.mask) - ipNum(a.mask))[0];
        if (!route) return { reason: `${at.label} không có đường tới ${dst.ip} (thiếu cổng cùng mạng hoặc route tĩnh).` };
        target = route.via;
        port = direct(route.via);
        if (!port) return { reason: `${at.label}: next hop ${route.via} không thuộc mạng của cổng nào đang bật.` };
      }
      out = [port[0]];
    }
    const hop = reach(at.id, out, target);
    if (!hop) return { reason: `${at.label} không liên lạc được với ${target} (kiểm tra cáp, IP cổng và thiết bị DOWN).` };
    path = path.concat(hop.path.slice(1));
    if (hop.node.id === dst.id) return { path };
    if (hop.node.type !== 'Router') return { reason: `${target} không phải router nên không chuyển tiếp được gói tin.` };
    at = hop.node;
  }
  return { reason: 'Gói tin bị lặp giữa các router (hết TTL). Kiểm tra route tĩnh.' };
}

function diagnose(srcId, dstId) {
  ensurePorts();
  const src = byId(srcId), dst = byId(dstId), fail = reason => ({ path: null, reason });
  if (!src || !dst) return fail('Chưa chọn đủ thiết bị nguồn và đích.');
  for (const n of [src, dst]) {
    if (n.status === 'DOWN') return fail(`${n.label} đang DOWN.`);
    if (!ipOk(n.ip, n.mask)) return fail(`${n.label} chưa có IP hoặc Subnet Mask hợp lệ.`);
    if (addresses().filter(a => ipNum(a.ip) === ipNum(n.ip)).length > 1) return fail(`${n.label} bị trùng IP.`);
  }
  const go = forward(src, dst);
  if (!go.path) return fail(go.reason);
  const back = forward(dst, src);
  if (!back.path) return fail('Chiều về: ' + back.reason);
  return { path: go.path, reason: '' };
}
findPathBFS = (a, b) => diagnose(a, b).path;

function frameMac(path, i) { // switch/hub giữ nguyên MAC; mỗi cổng router có MAC riêng
  let a = i, b = i + 1;
  while (a > 0 && isL2(byId(path[a]))) a--;
  while (b < path.length - 1 && isL2(byId(path[b]))) b++;
  const mac = (k, next) => {
    const n = byId(path[k]);
    const link = n.type === 'Router' && linksOf(n.id).find(l => other(l, n.id).id === path[next]);
    return link ? n.ifaces[link.id].mac : n.mac;
  };
  return `${mac(a, a + 1)} → ${mac(b, b - 1)}`;
}

const fillHosts = populateSimDropdowns; // chỉ ping giữa các máy
populateSimDropdowns = () => {
  fillHosts();
  const src = document.getElementById('sim-src'), dst = document.getElementById('sim-dst');
  if (!src || !dst) return;
  [src, dst].forEach(s => [...s.options].forEach(o => { if (byId(o.value)?.type === 'Router') o.remove(); }));
  if (src.options.length > 1) { src.selectedIndex = 0; dst.selectedIndex = dst.options.length - 1; }
};

const readJSON = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } };
const writeJSON = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} };
const signature = () => JSON.stringify([nodes.map(n => [n.id, n.type, n.ip, n.mask, n.gw || '', n.status, n.ifaces || 0, n.routes || '']), links.map(l => [l.from, l.to])]);
const setText = (id, text) => { const e = document.getElementById(id); if (e) e.textContent = text; };

const portBox = document.createElement('div');
document.getElementById('insp-status').parentElement.before(portBox);
const plainFields = ['insp-ip', 'insp-mask', 'insp-gw'].map(id => document.getElementById(id).parentElement);
let portKey = '';
function drawPorts() {
  ensurePorts();
  const r = byId(selectedNodeId), isRouter = r?.type === 'Router';
  plainFields.forEach(f => f.style.display = isRouter ? 'none' : '');
  portBox.style.display = isRouter ? '' : 'none';
  if (!isRouter) { portKey = ''; return; }
  const key = JSON.stringify([r.id, linksOf(r.id).map(l => [l.id, other(l, r.id).label]), r.ifaces, r.routes || '']);
  if (key === portKey || portBox.contains(document.activeElement)) return;
  portKey = key;
  const make = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
  const field = (tag, value, label, save) => {
    const e = make(tag, 'w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[12px] font-mono');
    e.value = value; e.placeholder = label; e.setAttribute('aria-label', label);
    e.onchange = () => { save(e.value.trim()); renderTopology(); };
    return e;
  };
  portBox.replaceChildren(make('div', 'text-[12px] font-bold', 'Các cổng của router'));
  const mine = linksOf(r.id);
  if (!mine.length) portBox.append(make('div', 'text-[12px] text-slate-500 mt-1', 'Nối cáp để có cổng cấu hình.'));
  mine.forEach(l => {
    const p = r.ifaces[l.id], card = make('div', 'mt-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700');
    const head = make('label', 'flex items-center justify-between gap-2 text-[12px] font-semibold');
    const up = make('input', ''); up.type = 'checkbox'; up.checked = p.up;
    up.onchange = () => { p.up = up.checked; up.blur(); renderTopology(); };
    const state = make('span', 'flex items-center gap-1', 'Bật'); state.prepend(up);
    head.append(make('span', '', `${p.name} → ${other(l, r.id).label}`), state);
    card.append(head, field('input', p.ip, `IP cổng ${p.name}`, v => p.ip = v), field('input', p.mask, `Mask cổng ${p.name}`, v => p.mask = v));
    portBox.append(card);
  });
  const routes = field('textarea', r.routes || '', 'Mạng  Mask  Next-hop', v => r.routes = v);
  routes.rows = 3;
  portBox.append(make('div', 'text-[12px] font-bold mt-3', 'Route tĩnh (mỗi dòng: mạng mask next-hop)'), routes);
}
const fillInspector = syncInspector;
syncInspector = () => { fillInspector(); drawPorts(); };
const checkBox = document.createElement('div');
checkBox.className = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-soft p-4 mt-5 text-[12.5px] text-slate-700 dark:text-slate-200 space-y-1.5';
document.getElementById('view-topology').insertBefore(checkBox, document.getElementById('view-topology').lastElementChild);
function updateLearning() {
  const issues = findIssues();
  const hosts = nodes.filter(n => !isL2(n) && n.type !== 'Router');
  const checks = [
    ['Có ít nhất 2 máy và 1 switch', hosts.length >= 2 && nodes.some(n => n.type === 'Switch')],
    ['Mọi thiết bị đều đã nối cáp', nodes.length > 1 && nodes.every(n => neighbours(n.id).length)],
    ['IP và Subnet Mask hợp lệ, không trùng', hosts.length > 0 && !issues.some(t => /IP|Subnet Mask|subnet|broadcast/.test(t))],
    ['Không có cổng DOWN', nodes.length > 0 && nodes.every(n => n.status !== 'DOWN')],
    ['Mô phỏng thành công với sơ đồ hiện tại', readJSON('netwiz_lab_ping', '') === signature()]
  ];
  const done = checks.filter(c => c[1]).length;
  setText('kpi-lab', `${done * 100 / checks.length}%`);
  setText('kpi-lab-note', `Đạt ${done}/${checks.length} tiêu chí`);
  setText('kpi-up', `${nodes.filter(n => n.status !== 'DOWN').length}/${nodes.length} đang UP`);
  setText('kpi-errors', issues.length);
  setText('kpi-error-badge', issues.length ? 'Xem cách sửa bên dưới' : 'Cấu hình hợp lệ');
  const line = (text, cls = '') => { const d = document.createElement('div'); d.textContent = text; d.className = cls; return d; };
  checkBox.replaceChildren(line('Kiểm tra bài lab', 'text-[14px] font-bold'),
    ...checks.map(([t, ok]) => line(`${ok ? '✓' : '✗'} ${t}`, ok ? 'text-emerald-600' : 'text-slate-500')),
    ...issues.map(t => line('• ' + t, 'text-red-600')));
}
const drawTopology = renderTopology;
renderTopology = () => { drawTopology(); updateLearning(); };
window.addEventListener('pageshow', () => setTimeout(updateLearning, 100));
;
  document.addEventListener('DOMContentLoaded', async () => {
    if (!window.NetWizAuth || !window.NetWizAPI) {
      const box = document.createElement('div');
      box.setAttribute('role', 'alert');
      box.style.cssText = 'position:sticky;top:0;z-index:70;padding:12px 16px;background:#FEE2E2;color:#991B1B;font-weight:600;text-align:center';
      box.textContent = 'Không nạp được file chung nên thiếu menu và thanh trên. Hãy mở trang từ thư mục CSE122_Chupachups (python -m http.server).';
      document.body.prepend(box);
      return;
    }
    const hero = document.getElementById('hero-student');
    if (!hero) return;
    const session = NetWizAuth.getSession() || {};
    hero.textContent = session.name || '';
    try {
      const user = (await NetWizAPI.list('users')).find(u => u.id === session.id);
      if (user) hero.textContent = user.code ? `${user.fullName} (${user.code})` : user.fullName;
    } catch (e) {
      NetWizData.status('error', 'Không tải được thông tin sinh viên.');
    }
  });
