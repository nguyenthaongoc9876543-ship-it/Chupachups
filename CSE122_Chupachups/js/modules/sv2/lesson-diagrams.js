/* NetWiz – lesson-diagrams.js: các sơ đồ SVG/DOM tương tác của bài học (đăng ký vào NetWizLessonBlocks.interactive)
   Gồm 3 loại (bố cục theo mockup):
   - internet-tiers : 4 hộp màu (1. Biên mạng → 2. Truy cập → 3. Lõi mạng → 4. Đích nhận), gói tin chạy, nút Tạm dừng
   - switch-compare : tab Packet/Circuit + thanh liên kết + slider p + 2 ô kết quả + hộp công thức
   - isp-hierarchy  : sơ đồ phân cấp ISP màu tím/xanh dương/xanh lá + 3 thẻ thông tin
   Màu của từng phần tử được điều khiển bằng class tone (--t-bg, --t-line, --t-ink) trong sv2-lesson.css. */
(function () {
  "use strict";
  var B = window.NetWizLessonBlocks;
  if (!B) return;
  var esc = B.esc;
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function mk(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  // Đưa chuỗi SVG vào stage (bọc trong khung .ls-int__stage)
  function mount(stage, html) {
    var box = mk("div", "ls-int__stage");
    box.innerHTML = html;
    stage.appendChild(box);
    return box;
  }

  // Gắn click + Enter/Space cho mọi node có thuộc tính data-<attr> và gọi onPick(id, node)
  function bindNodes(root, attr, items, onPick) {
    var byId = {};
    (items || []).forEach(function (it) { byId[it.id] = it; });
    Array.prototype.forEach.call(root.querySelectorAll("[" + attr + "]"), function (g) {
      var id = g.getAttribute(attr);
      function pick() { onPick(id, g); }
      g.addEventListener("click", pick);
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); }
      });
      g.setAttribute("role", "button");
      g.setAttribute("tabindex", "0");
      g.setAttribute("aria-label", (byId[id] && byId[id].name) || id);
    });
  }

  // Bảng giải thích bên dưới sơ đồ (cập nhật khi chọn node khác)
  function makePanel(stage) {
    var panel = mk("div", "ls-int__panel");
    panel.setAttribute("aria-live", "polite");
    stage.appendChild(panel);
    return function show(item) {
      panel.textContent = "";
      panel.appendChild(mk("h3", "", item.name || item.label || ""));
      if (item.desc) panel.appendChild(B.para(item.desc));
      if (item.points && item.points.length) panel.appendChild(B.listEl(item.points));
    };
  }

  /* =====================================================================
     1. SƠ ĐỒ 3 TẦNG INTERNET — 4 hộp màu (1. Biên mạng → 2. Truy cập → 3. Lõi mạng → 4. Đích nhận)
     ===================================================================== */
  var TIER_POS = { edge: { x: 15, tone: "edge" }, access: { x: 213, tone: "access" }, core: { x: 411, tone: "core" }, dest: { x: 609, tone: "dest" } };
  var TIER_W = 170, TIER_Y = 8, TIER_H = 158;

  // Hình minh họa đơn giản trong từng hộp (dùng currentColor = --t-ink)
  function tierIcon(id, cx, cy) {
    var ink = "var(--t-ink)";
    if (id === "edge") {
      return '<g stroke="' + ink + '" stroke-width="2" fill="none" stroke-linejoin="round">' +
        '<rect x="' + (cx - 40) + '" y="' + (cy - 18) + '" width="46" height="30" rx="4"/>' +
        '<path d="M' + (cx - 46) + ' ' + (cy + 16) + 'h58l-5 7h-48z" fill="' + ink + '" stroke="none" opacity=".85"/>' +
        '<rect x="' + (cx + 14) + '" y="' + (cy - 16) + '" width="22" height="38" rx="5"/><path d="M' + (cx + 22) + ' ' + (cy + 16) + 'h6"/></g>';
    }
    if (id === "access") {
      return '<g stroke="' + ink + '" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round">' +
        '<rect x="' + (cx - 30) + '" y="' + (cy - 6) + '" width="60" height="20" rx="5"/>' +
        '<path d="M' + (cx - 24) + ' ' + (cy + 18) + 'v8M' + (cx + 24) + ' ' + (cy + 18) + 'v8"/>' +
        '<path d="M' + (cx - 16) + ' ' + (cy - 18) + 'a18 18 0 0 1 32 0M' + (cx - 8) + ' ' + (cy - 24) + 'a26 26 0 0 1 16 0"/>' +
        '<circle cx="' + (cx - 14) + '" cy="' + (cy + 4) + '" r="2.2" fill="' + ink + '" stroke="none"/><circle cx="' + (cx - 4) + '" cy="' + (cy + 4) + '" r="2.2" fill="' + ink + '" stroke="none"/></g>';
    }
    if (id === "core") {
      // Router + mạng lưới router nhỏ quanh nó
      var pts = [[cx - 30, cy - 14], [cx, cy - 26], [cx + 30, cy - 10], [cx + 2, cy + 6]];
      var lines = pts.map(function (p) { return '<line x1="' + cx + '" y1="' + (cy + 18) + '" x2="' + p[0] + '" y2="' + p[1] + '"/>'; }).join("") +
        '<line x1="' + pts[0][0] + '" y1="' + pts[0][1] + '" x2="' + pts[1][0] + '" y2="' + pts[1][1] + '"/><line x1="' + pts[1][0] + '" y1="' + pts[1][1] + '" x2="' + pts[2][0] + '" y2="' + pts[2][1] + '"/><line x1="' + pts[2][0] + '" y1="' + pts[2][1] + '" x2="' + pts[3][0] + '" y2="' + pts[3][1] + '"/>';
      var dots = pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.4" fill="' + ink + '" stroke="none"/>'; }).join("");
      return '<g stroke="' + ink + '" stroke-width="1.6" fill="none" opacity=".9">' + lines + '</g>' + dots +
        '<circle cx="' + cx + '" cy="' + (cy + 18) + '" r="7" fill="' + ink + '"/>';
    }
    // dest: 2 tủ server
    return '<g stroke="' + ink + '" stroke-width="2" fill="none" stroke-linejoin="round">' +
      '<rect x="' + (cx - 34) + '" y="' + (cy - 24) + '" width="28" height="46" rx="4"/>' +
      '<rect x="' + (cx + 6) + '" y="' + (cy - 24) + '" width="28" height="46" rx="4"/>' +
      '<path d="M' + (cx - 28) + ' ' + (cy - 12) + 'h16M' + (cx - 28) + ' ' + (cy - 2) + 'h16M' + (cx + 12) + ' ' + (cy - 12) + 'h16M' + (cx + 12) + ' ' + (cy - 2) + 'h16" stroke-width="1.6"/>' +
      '<circle cx="' + (cx - 20) + '" cy="' + (cy + 12) + '" r="2.6" fill="' + ink + '" stroke="none"/><circle cx="' + (cx + 20) + '" cy="' + (cy + 12) + '" r="2.6" fill="' + ink + '" stroke="none"/></g>';
  }

  function buildInternetTiers(stage, block, aside) {
    var tiers = block.tiers || [];
    var svg = '<svg viewBox="0 0 790 232" role="img" aria-label="' + esc(block.title || "Sơ đồ 3 tầng Internet") + '">';
    // 4 hộp màu: tiêu đề (số + tên), tên tiếng Anh, icon, 2 dòng chú thích
    tiers.forEach(function (t) {
      var pos = TIER_POS[t.id] || { x: 15, tone: "edge" };
      var cx = pos.x + TIER_W / 2;
      var titleY = TIER_Y + 24;
      svg += '<g class="ls-node tier tier--' + esc(pos.tone) + '" data-tier="' + esc(t.id) + '">' +
        '<rect class="tier-box" x="' + pos.x + '" y="' + TIER_Y + '" width="' + TIER_W + '" height="' + TIER_H + '" rx="14"/>' +
        '<text class="tier-title" x="' + cx + '" y="' + titleY + '" text-anchor="middle">' + esc((t.no ? t.no + ". " : "") + (t.label || "")) + "</text>" +
        '<text class="tier-en" x="' + cx + '" y="' + (titleY + 15) + '" text-anchor="middle">' + esc(t.en || "") + "</text>" +
        tierIcon(t.id, cx, TIER_Y + 92) +
        '<text class="tier-cap tier-cap--b" x="' + cx + '" y="' + (TIER_Y + TIER_H - 26) + '" text-anchor="middle">' + esc((t.captions && t.captions[0]) || "") + "</text>" +
        '<text class="tier-cap" x="' + cx + '" y="' + (TIER_Y + TIER_H - 11) + '" text-anchor="middle">' + esc((t.captions && t.captions[1]) || "") + "</text>" +
        "</g>";
    });
    // Gói tin chạy bên dưới 4 hộp theo đường ngang
    svg += '<path id="ls-tier-path" d="M60 208H730" fill="none" stroke="none"/>' +
      '<path d="M60 208H730" class="s-link s-link--dash" stroke-width="1.5"/>' +
      '<g class="ls-pkt" id="ls-tier-pkt"><rect x="-24" y="-10" width="48" height="20" rx="10"/><text x="0" y="3.5" text-anchor="middle">GÓI TIN</text></g>' +
      "</svg>";
    var box = mount(stage, svg);
    var svgEl = box.querySelector("svg");
    var path = svgEl.querySelector("#ls-tier-path");
    var pkt = svgEl.querySelector("#ls-tier-pkt");
    var len = path.getTotalLength();

    // Nút Tạm dừng / Chạy gói tin nằm ở góc phải tiêu đề khối (mockup: pill cam)
    var btn = mk("button", "ls-play", "");
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    if (aside) aside.appendChild(btn); else box.appendChild(btn);

    function place(p) {
      var pt = path.getPointAtLength(len * p);
      pkt.setAttribute("transform", "translate(" + pt.x.toFixed(1) + "," + pt.y.toFixed(1) + ")");
    }
    var progress = 0, last = 0, raf = null, dur = 5600;
    function frame(ts) {
      if (last) progress = (progress + (ts - last) / dur) % 1;
      last = ts;
      place(progress);
      raf = requestAnimationFrame(frame);
    }
    function setPlaying(on) {
      if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = null; }
      btn.setAttribute("aria-pressed", String(on));
      btn.classList.toggle("is-playing", on);
      btn.innerHTML = on
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>Tạm dừng gói tin'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>Chạy gói tin';
    }
    btn.onclick = function () { setPlaying(!raf); };
    place(0);
    setPlaying(!reduceMotion);   // tôn trọng prefers-reduced-motion: mặc định dừng

    // Bấm từng tầng → tô đậm hộp đó + hiện giải thích ở panel dưới sơ đồ
    var show = makePanel(stage);
    var nodes = svgEl.querySelectorAll("[data-tier]");
    function select(id, g) {
      Array.prototype.forEach.call(nodes, function (n) { n.classList.toggle("is-active", n === g); });
      var t = tiers.filter(function (x) { return x.id === id; })[0];
      if (t) show({ name: t.name || t.label, desc: t.desc });
    }
    bindNodes(svgEl, "data-tier", tiers.map(function (t) { return { id: t.id, name: t.name || t.label }; }), select);
    if (nodes[0]) select(tiers[0] && tiers[0].id, nodes[0]);
  }

  /* =====================================================================
     2. CHUYỂN MẠCH GÓI vs CHUYỂN MẠCH KÊNH — tab + thanh liên kết + slider p + 2 ô kết quả + công thức
     ===================================================================== */
  // ln(n!) bằng cộng log — tránh tràn số khi N lớn
  function logFact(n) { var s = 0; for (var i = 2; i <= n; i++) s += Math.log(i); return s; }

  // P(X > k) với X ~ Binomial(N, p) = tổng C(N,i) p^i (1-p)^(N-i), i = k+1..N
  function binomTail(N, p, k) {
    if (p <= 0) return 0;
    if (p >= 1) return N > k ? 1 : 0;
    var s = 0;
    for (var i = k + 1; i <= N; i++) {
      s += Math.exp(logFact(N) - logFact(i) - logFact(N - i) + i * Math.log(p) + (N - i) * Math.log(1 - p));
    }
    return s;
  }

  // Số user tối đa N mà P(X > 10) < limit (ngưỡng nghẽn chấp nhận được) với xác suất hoạt động p
  function maxUsers(p, limit) {
    var best = 0;
    for (var k = 5; k <= 200; k++) { if (binomTail(k, p, 10) < limit) best = k; else break; }
    return best;
  }

  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
  function sup(n) { return String(n).split("").map(function (c) { return SUP[c] || c; }).join(""); }
  function fmtProb(v) {
    if (v <= 0) return "0";
    if (v < 0.001) { var e = v.toExponential(2).split("e"); return e[0].replace(".", ",") + " × 10" + sup(parseInt(e[1], 10)); }
    return v.toFixed(5).replace(".", ",").replace(/,?0+$/, "");
  }

  // Thanh minh họa "Liên kết chung 1 Mbps": chia thành các khối màu (mỗi khối = 1 user đang truyền)
  function linkBar(mode) {
    var bar = mk("div", "ls-bar");
    var head = mk("div", "ls-bar__head");
    head.appendChild(mk("span", "", mode.barLabel || ""));
    bar.appendChild(head);
    var track = mk("div", "ls-bar__track");
    // packet: 10 user dùng chung theo xác suất (khối rộng hẹp khác nhau) · circuit: 10 kênh cố định 100 kbps
    var widths = mode.id === "circuit" ? [10, 10, 10, 10, 10, 10, 10, 10, 10, 10] : [4, 9, 2, 12, 6, 3, 10, 5, 8, 4, 7, 3, 11, 6];
    widths.forEach(function (w, i) {
      var seg = mk("i", "ls-bar__seg" + (i % 2 ? " is-alt" : ""));
      seg.style.flexGrow = String(w);
      track.appendChild(seg);
    });
    bar.appendChild(track);
    if (mode.caption) bar.appendChild(mk("p", "ls-bar__cap", mode.caption));
    return bar;
  }

  function buildSwitchCompare(stage, block) {
    var modes = block.modes || [];
    var tabs = mk("div", "ls-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", block.title || "Chọn chế độ chuyển mạch");
    stage.appendChild(tabs);

    var descBox = mk("div", "ls-sw__desc");
    stage.appendChild(descBox);
    var barBox = mk("div", "ls-sw__bar");
    stage.appendChild(barBox);

    var btns = [];
    function select(idx) {
      var m = modes[idx];
      btns.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === idx)); b.tabIndex = j === idx ? 0 : -1; });
      descBox.textContent = "";
      descBox.appendChild(B.para(m.desc || ""));
      if (m.items && m.items.length) descBox.appendChild(B.listEl(m.items));
      barBox.textContent = "";
      barBox.appendChild(linkBar(m));
    }
    modes.forEach(function (m, i) {
      var b = mk("button", "ls-tabs__btn", m.label);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.onclick = function () { select(i); };
      b.onkeydown = function (e) {
        if (e.key === "ArrowRight") { select((i + 1) % modes.length); btns[(i + 1) % modes.length].focus(); e.preventDefault(); }
        else if (e.key === "ArrowLeft") { select((i - 1 + modes.length) % modes.length); btns[(i - 1 + modes.length) % modes.length].focus(); e.preventDefault(); }
      };
      tabs.appendChild(b);
      btns.push(b);
    });
    if (modes.length) select(0);

    // Slider nhị thức: p = xác suất 1 người hoạt động → số user tối đa của Packet vs Circuit
    var pr = block.prob;
    if (pr) {
      var pbox = mk("div", "ls-prob");
      pbox.innerHTML = "<h4>" + esc(pr.title) + "</h4>" +
        '<div class="ls-prob__hint"><span>' + esc(pr.hint || "Thử kéo slider") + "</span></div>" +
        '<div id="ls-prob-desc"></div>' +
        '<div class="ls-prob__formula">' + esc(pr.formula) + "</div>" +
        '<div class="ls-slider"><div class="ls-slider__row"><label for="ls-prob-p">' + esc(pr.sliderLabel || "Xác suất hoạt động p") + '</label><output id="ls-prob-p-out"></output></div>' +
        '<input type="range" id="ls-prob-p" min="0.01" max="0.5" step="0.01" value="0.1"></div>' +
        '<div class="ls-results">' +
        '<div class="ls-result ls-result--circuit"><h5 id="ls-res-circuit-title"></h5><b class="ls-result__big" id="ls-res-circuit-big"></b><p id="ls-res-circuit-desc"></p></div>' +
        '<div class="ls-result ls-result--packet"><h5 id="ls-res-packet-title"></h5><b class="ls-result__big" id="ls-res-packet-big"></b><p id="ls-res-packet-desc"></p></div>' +
        "</div>" +
        '<p class="ls-prob__note" id="ls-prob-note"></p>';
      stage.appendChild(pbox);
      B.appendRich(pbox.querySelector("#ls-prob-desc"), pr.desc);
      var pIn = pbox.querySelector("#ls-prob-p");
      var pOut = pbox.querySelector("#ls-prob-p-out");
      var limit = pr.limit || 0.0004;
      var c = pr.circuit || {}, pk = pr.packet || {};
      pbox.querySelector("#ls-res-circuit-title").textContent = c.title || "";
      pbox.querySelector("#ls-res-circuit-big").textContent = c.big || "";
      pbox.querySelector("#ls-res-circuit-desc").textContent = c.desc || "";
      pbox.querySelector("#ls-res-packet-title").textContent = pk.title || "";
      function update() {
        var p = parseFloat(pIn.value);
        var n = maxUsers(p, limit);
        pOut.textContent = Math.round(p * 100) + "%";
        pbox.querySelector("#ls-res-packet-big").textContent = n + " user";
        var times = (n / 10).toFixed(1).replace(".", ",");
        pbox.querySelector("#ls-res-packet-desc").textContent = String(pk.desc || "").replace(/\{\{x\}\}/g, times) + " (P(X > 10) ≈ " + fmtProb(binomTail(n, p, 10)) + " tại N = " + n + ")";
        pbox.querySelector("#ls-prob-note").textContent = pr.note || "";
      }
      pIn.addEventListener("input", update);
      update();
    }

    // Hộp công thức Store-and-Forward
    var f = block.formula;
    if (f) {
      var fbox = mk("div", "ls-formula");
      fbox.innerHTML = '<p class="ls-formula__title">' + esc(f.title) + "</p>" +
        '<span class="ls-formula__expr">d_trans = L / R</span>' +
        '<div id="ls-formula-desc"></div>';
      stage.appendChild(fbox);
      B.appendRich(fbox.querySelector("#ls-formula-desc"), f.desc);
    }
  }

  /* =====================================================================
     3. SƠ ĐỒ PHÂN CẤP ISP — tím (Tier-1/Peering) · xanh dương (Tier-2, IXP, Content) · xanh lá (Access, ĐH, DN, 4G/5G)
     ===================================================================== */
  // [x, y, w, h] + id node trong db + nhãn ngắn trong sơ đồ (tên đầy đủ & giải thích lấy từ db)
  var ISP_BOX = {
    tier1a: { x: 60, y: 10, w: 200, h: 42, id: "tier1", text: "Tier-1 ISP A", tone: "purple" },
    tier1b: { x: 500, y: 10, w: 200, h: 42, id: "tier1", text: "Tier-1 ISP B", tone: "purple" },
    peering: { x: 346, y: 19, w: 68, h: 24, id: "peering", text: "Peering", tone: "purple", pill: true },
    tier2: { x: 30, y: 96, w: 210, h: 42, id: "tier2", text: "Tier-2 / Regional ISP", tone: "blue" },
    ixp: { x: 275, y: 96, w: 210, h: 42, id: "ixp", text: "IXP (Internet Exchange Point)", tone: "blue" },
    content: { x: 520, y: 96, w: 210, h: 42, id: "content", text: "Content Provider (CDN)", tone: "blue" },
    access: { x: 25, y: 186, w: 170, h: 40, id: "access", text: "Access ISP (Nhà mạng)", tone: "green" },
    edu: { x: 210, y: 186, w: 128, h: 40, id: "edu", text: "Mạng Đại học", tone: "green" },
    corp: { x: 353, y: 186, w: 116, h: 40, id: "corp", text: "Doanh nghiệp", tone: "green" },
    mobile: { x: 484, y: 186, w: 150, h: 40, id: "mobile", text: "Trạm 4G/5G", tone: "green" }
  };
  // Đường nối: xuất phát/đến đúng tâm cạnh các hộp (tâm cột: tier1a 160,31 · tier1b 600,31 · tier2 135,117 · IXP 380,117 · Content 625,117)
  var ISP_EDGES = [
    ["M260 31H346", "peering"], ["M414 31H500", "peering"],
    ["M130 52C130 72 130 76 130 96", "tier1"],
    ["M210 52C245 76 320 76 360 96", "tier1"],
    ["M560 52C525 76 450 76 400 96", "tier1"],
    ["M630 52C630 72 625 76 625 96", "tier1"],
    ["M110 138C110 160 108 166 108 186", "tier2"],
    ["M160 138C190 160 250 166 274 186", "tier2"],
    ["M375 138C390 160 405 166 411 186", "ixp"],
    ["M615 138C610 160 580 166 560 186", "content"]
  ];
  // Thứ tự node trong db (để gắn aria-label theo id)
  var ISP_LABELS = { tier1: "Tier-1 ISP", peering: "Peering", tier2: "Tier-2 / Regional ISP", ixp: "IXP (Internet Exchange Point)", content: "Content Provider Network", access: "Access ISP", edu: "Mạng Đại học", corp: "Doanh nghiệp", mobile: "Trạm 4G/5G" };

  function buildIspHierarchy(stage, block) {
    var nodes = block.nodes || [];
    var svg = '<svg viewBox="0 0 760 238" role="img" aria-label="' + esc(block.title || "Sơ đồ phân cấp ISP") + '">';
    ISP_EDGES.forEach(function (e) {
      svg += '<path d="' + e[0] + '" class="s-link isp-edge" data-edge="' + e[1] + '"/>';
    });
    Object.keys(ISP_BOX).forEach(function (key) {
      var b = ISP_BOX[key];
      var cy = b.y + b.h / 2;
      svg += '<g class="ls-node isp-node tone--' + b.tone + '" data-node="' + b.id + '">' +
        '<rect class="isp-box" x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="' + (b.pill ? 12 : 10) + '"/>' +
        '<text class="isp-text' + (b.pill ? " isp-text--pill" : "") + '" x="' + (b.x + b.w / 2) + '" y="' + (cy + 4) + '" text-anchor="middle">' + esc(b.text) + "</text>" +
        "</g>";
    });
    svg += "</svg>";
    var box = mount(stage, svg);
    var svgEl = box.querySelector("svg");

    // 3 thẻ thông tin (node có "card": true trong db): Tier-1 ISP · IXP · Content Provider Network
    var cardNodes = nodes.filter(function (n) { return n.card; });
    if (cardNodes.length) {
      var cards = mk("div", "ls-isp-cards");
      cardNodes.forEach(function (n) {
        var c = mk("div", "ls-isp-card");
        c.appendChild(mk("h4", "", n.name));
        c.appendChild(B.para(n.desc || ""));
        cards.appendChild(c);
      });
      stage.appendChild(cards);
    }

    // Bấm vào khối → tô đậm khối + đường nối liên quan + hiện giải thích ở panel
    var show = makePanel(stage);
    var nodesEls = svgEl.querySelectorAll("[data-node]");
    var edges = svgEl.querySelectorAll("[data-edge]");
    function select(id) {
      Array.prototype.forEach.call(nodesEls, function (n) { n.classList.toggle("is-active", n.getAttribute("data-node") === id); });
      Array.prototype.forEach.call(edges, function (e) { e.classList.toggle("is-active", e.getAttribute("data-edge") === id); });
      var n = nodes.filter(function (x) { return x.id === id; })[0];
      if (n) show(n);
    }
    bindNodes(svgEl, "data-node", nodes.map(function (n) { return { id: n.id, name: n.name || ISP_LABELS[n.id] || n.id }; }), select);
    if (nodes[0]) select(nodes[0].id);
  }

  B.interactive["internet-tiers"] = buildInternetTiers;
  B.interactive["switch-compare"] = buildSwitchCompare;
  B.interactive["isp-hierarchy"] = buildIspHierarchy;
})();
