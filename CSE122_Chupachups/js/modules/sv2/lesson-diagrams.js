/* NetWiz – lesson-diagrams.js: các sơ đồ SVG tương tác của bài học (đăng ký vào NetWizLessonBlocks.interactive)
   Gồm 3 loại:
   - internet-tiers : Biên mạng → Mạng truy cập → Lõi mạng → Đích nhận, có gói tin chuyển động, Play/Pause, bấm từng tầng
   - switch-compare : Chuyển mạch gói vs chuyển mạch kênh + công thức d_trans = L/R + slider nhị thức P(X > 10)
   - isp-hierarchy  : Tier-1 ISP / Peering → Tier-2 → IXP → Content Provider → Access ISP, bấm từng khối
   Cách vẽ: ghép chuỗi SVG (đã esc nhãn) → gắn vào stage, rồi gắn sự kiện cho từng node. */
(function () {
  "use strict";
  var B = window.NetWizLessonBlocks;
  if (!B) return;
  var esc = B.esc;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // Đưa chuỗi SVG vào stage rồi trả về phần tử svg đầu tiên
  function mount(stage, html) {
    var box = document.createElement("div");
    box.className = "ls-int__stage";
    box.innerHTML = html;
    stage.appendChild(box);
    return box.querySelector("svg");
  }

  // Bảng giải thích dưới sơ đồ: chọn node → hiện tên + mô tả + các ý chính
  function makePanel(stage) {
    var panel = document.createElement("div");
    panel.className = "ls-int__panel";
    panel.setAttribute("aria-live", "polite");
    stage.appendChild(panel);
    return function show(item) {
      panel.textContent = "";
      var h3 = document.createElement("h3");
      h3.textContent = item.name || item.label || "";
      panel.appendChild(h3);
      if (item.desc) panel.appendChild(B.para(item.desc));
      if (item.points && item.points.length) panel.appendChild(B.listEl(item.points));
    };
  }

  // Gắn click + Enter/Space cho mọi node có data-... và gọi onPick(id)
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

  /* =====================================================================
     1. SƠ ĐỒ 3 TẦNG INTERNET (Biên mạng → Mạng truy cập → Lõi mạng → Đích nhận)
     ===================================================================== */
  var TIER_GEOM = {
    edge: { x: 10, label: "Biên mạng" },
    access: { x: 200, label: "Mạng truy cập" },
    core: { x: 390, label: "Lõi mạng" },
    dest: { x: 580, label: "Đích nhận" }
  };

  function tierIcon(id, cx, cy) {
    // Các hình vẽ đơn giản trong khung mỗi tầng
    if (id === "edge") {
      return '<rect x="' + (cx - 36) + '" y="' + (cy - 22) + '" width="44" height="30" rx="4" class="s-node" stroke-width="1.5"/>' +
        '<path d="M' + (cx - 42) + ' ' + (cy + 10) + 'h56l-6 8h-44z" class="s-node"/>' +
        '<rect x="' + (cx + 16) + '" y="' + (cy - 14) + '" width="18" height="32" rx="4" class="s-node"/><circle cx="' + (cx + 25) + '" cy="' + (cy + 13) + '" r="1.6" fill="currentColor"/>';
    }
    if (id === "access") {
      return '<path d="M' + (cx - 26) + ' ' + (cy + 18) + 'a26 26 0 0 1 52 0" class="s-link"/><path d="M' + (cx - 15) + ' ' + (cy + 18) + 'a15 15 0 0 1 30 0" class="s-link"/>' +
        '<circle cx="' + cx + '" cy="' + (cy + 18) + '" r="4" class="s-node--soft" stroke-width="1.5"/>' +
        '<rect x="' + (cx - 34) + '" y="' + (cy + 30) + '" width="22" height="14" rx="3" class="s-node"/>' +
        '<path d="M' + (cx - 23) + ' ' + (cy + 30) + 'v-6" class="s-link"/><rect x="' + (cx - 27) + '" y="' + (cy + 20) + '" width="8" height="4" rx="1" class="s-node"/>';
    }
    if (id === "core") {
      var a = [cx - 26, cy - 6], b = [cx, cy - 18], c = [cx + 26, cy - 2], d = [cx - 2, cy + 14];
      return '<path d="M' + a[0] + ' ' + a[1] + 'L' + b[0] + ' ' + b[1] + 'L' + c[0] + ' ' + c[1] + 'L' + d[0] + ' ' + d[1] + 'Z" class="s-link" stroke-width="1.5"/>' +
        '<path d="M' + a[0] + ' ' + a[1] + 'L' + c[0] + ' ' + c[1] + 'M' + b[0] + ' ' + b[1] + 'L' + d[0] + ' ' + d[1] + '" class="s-link" stroke-width="1.5"/>' +
        [[a, 5], [b, 5], [c, 5], [d, 5]].map(function (p) {
          return '<circle cx="' + p[0][0] + '" cy="' + p[0][1] + '" r="' + p[1] + '" class="s-node--soft" stroke-width="1.5"/>';
        }).join("");
    }
    // dest: 2 tủ máy chủ
    return '<rect x="' + (cx - 34) + '" y="' + (cy - 28) + '" width="30" height="52" rx="4" class="s-node"/>' +
      '<rect x="' + (cx + 4) + '" y="' + (cy - 28) + '" width="30" height="52" rx="4" class="s-node"/>' +
      '<path d="M' + (cx - 29) + ' ' + (cy - 16) + 'h20M' + (cx - 29) + ' ' + (cy - 6) + 'h20M' + (cx + 9) + ' ' + (cy - 16) + 'h20M' + (cx + 9) + ' ' + (cy - 6) + 'h20" class="s-link" stroke-width="1.5"/>' +
      '<circle cx="' + (cx - 14) + '" cy="' + (cy + 12) + '" r="2.4" fill="#22c55e"/><circle cx="' + (cx + 19) + '" cy="' + (cy + 12) + '" r="2.4" fill="#22c55e"/>';
  }

  function buildInternetTiers(stage, block) {
    var tiers = block.tiers || [];
    var svg = '<svg viewBox="0 0 760 300" role="img" aria-label="' + esc(block.title || "Sơ đồ 3 tầng Internet") + '">';
    // 4 khung tầng (nhãn ngắn: bỏ phần trong ngoặc để không tràn khung 170px; tên đầy đủ ở panel giải thích)
    tiers.forEach(function (t) {
      var g = TIER_GEOM[t.id] || { x: 10, label: t.name || t.id };
      var shortName = String(t.name || g.label || "").replace(/\s*\(.*\)\s*$/, "");
      svg += '<g class="ls-node" data-tier="' + esc(t.id) + '">' +
        '<rect x="' + g.x + '" y="52" width="170" height="176" rx="16" class="s-node fill-box"/>' +
        '<text x="' + (g.x + 85) + '" y="76" class="s-tag" text-anchor="middle">' + esc(shortName) + "</text>" +
        tierIcon(t.id, g.x + 85, 130) +
        "</g>";
    });
    // Các đường nối giữa 4 khung (mũi tên →)
    [180, 370, 560].forEach(function (x) {
      svg += '<path d="M' + (x - 2) + ' 140H' + (x + 16) + '" class="s-link"/><path d="M' + (x + 11) + ' 135l6 5-6 5" class="s-link"/>';
    });
    // Đường đi của gói tin + gói tin (được JS đặt transform theo từng frame)
    svg += '<path id="ls-tier-path" d="M95 146H670" fill="none" stroke="none"/>' +
      '<g class="ls-pkt" id="ls-tier-pkt"><rect x="-26" y="-11" width="52" height="22" rx="6"/><text x="0" y="3.5" text-anchor="middle">GÓI TIN</text></g>';
    // Chú thích chiều dữ liệu
    svg += '<text x="380" y="262" class="s-label--sm" text-anchor="middle">Máy gửi ──► mạng truy cập ──► lõi mạng (router) ──► máy chủ đích</text>';
    svg += "</svg>";

    mount(stage, svg);
    var root = stage.querySelector(".ls-int__stage");
    var svgEl = root.querySelector("svg");
    var path = svgEl.querySelector("#ls-tier-path");
    var pkt = svgEl.querySelector("#ls-tier-pkt");
    var len = path.getTotalLength();

    // Thanh công cụ: nút Play/Pause + gợi ý
    var bar = document.createElement("div");
    bar.className = "ls-int__toolbar";
    bar.innerHTML = '<div class="ls-int__btns"><button type="button" class="ls-play" id="ls-tier-play" aria-pressed="false"></button></div>' +
      '<span class="ls-int__hint">Bấm vào từng tầng để xem giải thích</span>';
    root.appendChild(bar);
    var btn = bar.querySelector("#ls-tier-play");

    // Đặt gói tin theo tiến độ p ∈ [0, 1] trên đường đi
    function place(p) {
      var pt = path.getPointAtLength(len * p);
      pkt.setAttribute("transform", "translate(" + pt.x.toFixed(1) + "," + pt.y.toFixed(1) + ")");
    }

    var progress = 0, last = 0, raf = null, dur = 5200;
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
      btn.innerHTML = on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>Tạm dừng' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>Chạy gói tin';
    }
    btn.onclick = function () { setPlaying(!raf); };
    place(0);
    // Tôn trọng người dùng giảm chuyển động: mặc định dừng, họ tự bấm chạy
    setPlaying(!reduceMotion);

    // Chọn tầng → tô đậm tầng đó + hiện giải thích ở panel
    var show = makePanel(stage);
    var nodes = svgEl.querySelectorAll("[data-tier]");
    function select(id, g) {
      Array.prototype.forEach.call(nodes, function (n) { n.classList.toggle("is-active", n === g); });
      var t = tiers.filter(function (x) { return x.id === id; })[0];
      if (t) show(t);
    }
    bindNodes(svgEl, "data-tier", tiers, select);
    if (nodes[0]) select(tiers[0] && tiers[0].id, nodes[0]);
  }

  /* =====================================================================
     2. CHUYỂN MẠCH GÓI vs CHUYỂN MẠCH KÊNH + công thức + slider nhị thức
     ===================================================================== */
  function switchVisual(mode) {
    // Sơ đồ: Máy gửi — R1 — R2 — Máy nhận (trục ngang), gói tin chạy bằng animateMotion
    var nodes = [[26, 92, 96, 56, "Máy gửi"], [250, 84, 80, 72, "Router 1"], [430, 84, 80, 72, "Router 2"], [638, 92, 96, 56, "Máy nhận"]];
    var s = '<svg viewBox="0 0 760 205" role="img" aria-label="Sơ đồ ' + (mode === "packet" ? "chuyển mạch gói" : "chuyển mạch kênh") + '">';
    s += '<path d="M122 120H250M330 120H430M510 120H638" class="s-link' + (mode === "circuit" ? "" : "") + '"' + (mode === "circuit" ? ' style="stroke-width:8;opacity:.35"' : "") + "/>";
    if (mode === "circuit") {
      // Kênh riêng: đường đậm nét liền + nhãn "kênh dành riêng"
      s += '<path d="M122 120H638" stroke="#14b8a6" stroke-width="3" stroke-dasharray="10 6" fill="none"/>';
      s += '<text x="380" y="192" class="s-label--sm" text-anchor="middle">Kênh riêng được giữ suốt cuộc gọi (dù im lặng)</text>';
    } else {
      // 3 gói tin chạy nối tiếp trên cùng một đường (dùng animateMotion)
      var d = "M122 120H638";
      [0, 1.4, 2.8].forEach(function (begin, i) {
        s += '<g class="ls-pkt"><rect x="-18" y="-9" width="36" height="18" rx="4"/>' +
          '<animateMotion dur="4.2s" begin="-' + begin + 's" repeatCount="indefinite" path="' + d + '"/>' +
          '<text x="0" y="3.5" text-anchor="middle">G' + (i + 1) + "</text></g>";
      });
      s += '<text x="380" y="192" class="s-label--sm" text-anchor="middle">Các gói tin dùng chung liên kết, chờ nhau ở hàng đợi router</text>';
    }
    nodes.forEach(function (n) {
      s += '<rect x="' + n[0] + '" y="' + n[1] + '" width="' + n[2] + '" height="' + n[3] + '" rx="12" class="s-node"/>' +
        '<text x="' + (n[0] + n[2] / 2) + '" y="' + (n[1] + n[3] / 2 + 4) + '" class="s-label" text-anchor="middle">' + n[4] + "</text>";
    });
    s += "</svg>";
    return s;
  }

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

  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
  function sup(n) { return String(n).split("").map(function (c) { return SUP[c] || c; }).join(""); }
  function fmtProb(v) {
    if (v <= 0) return "0";
    if (v < 0.001) { var e = v.toExponential(2).split("e"); return e[0].replace(".", ",") + " × 10" + sup(parseInt(e[1], 10)); }
    return v.toFixed(5).replace(".", ",").replace(/,?0+$/, "");
  }

  function buildSwitchCompare(stage, block) {
    var modes = block.modes || [];
    var tabs = document.createElement("div");
    tabs.className = "ls-tabs";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", block.title || "Chọn chế độ chuyển mạch");
    stage.appendChild(tabs);

    var visual = document.createElement("div");
    visual.className = "ls-sw__visual";
    stage.appendChild(visual);

    var panel = document.createElement("div");
    panel.className = "ls-sw__panel";
    stage.appendChild(panel);

    var btns = [];
    function select(idx) {
      var m = modes[idx];
      btns.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === idx)); b.tabIndex = j === idx ? 0 : -1; });
      visual.innerHTML = switchVisual(m.id);
      panel.textContent = "";
      var h3 = document.createElement("h3");
      h3.textContent = m.heading || m.label;
      panel.appendChild(h3);
      panel.appendChild(B.para(m.desc));
      panel.appendChild(B.listEl(m.items));
    }
    modes.forEach(function (m, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ls-tabs__btn";
      b.setAttribute("role", "tab");
      b.textContent = m.label;
      b.onclick = function () { select(i); };
      b.onkeydown = function (e) {
        if (e.key === "ArrowRight") { select((i + 1) % modes.length); btns[(i + 1) % modes.length].focus(); e.preventDefault(); }
        else if (e.key === "ArrowLeft") { select((i - 1 + modes.length) % modes.length); btns[(i - 1 + modes.length) % modes.length].focus(); e.preventDefault(); }
      };
      tabs.appendChild(b);
      btns.push(b);
    });
    if (modes.length) select(0);

    // Công thức store-and-forward: d_trans = L / R, kèm 2 ô nhập L (bit) và R (Mbps)
    var f = block.formula;
    if (f) {
      var fbox = document.createElement("div");
      fbox.className = "ls-formula";
      fbox.innerHTML = '<p class="ls-formula__title">' + esc(f.title) + "</p>" +
        '<span class="ls-formula__expr">d_trans = L / R</span>' +
        '<div id="ls-formula-desc"></div>' +
        '<div class="ls-calc">' +
        '<label>L – kích thước gói (bit)<input type="number" id="ls-f-l" min="1" step="1" inputmode="numeric" value="' + (f.defaults && f.defaults.L || 1500) + '"></label>' +
        '<label>R – tốc độ liên kết (Mbps)<input type="number" id="ls-f-r" min="0.1" step="0.1" inputmode="decimal" value="' + (f.defaults && f.defaults.R || 10) + '"></label>' +
        '<span class="ls-calc__out" id="ls-f-out" aria-live="polite"></span>' +
        "</div>";
      stage.appendChild(fbox);
      B.appendRich(fbox.querySelector("#ls-formula-desc"), f.desc);
      var inL = fbox.querySelector("#ls-f-l"), inR = fbox.querySelector("#ls-f-r"), out = fbox.querySelector("#ls-f-out");
      function calc() {
        var L = parseFloat(inL.value), Rmbps = parseFloat(inR.value);
        if (!(L > 0) || !(Rmbps > 0)) { out.innerHTML = "Nhập L, R &gt; 0"; return; }
        var sec = L / (Rmbps * 1e6);
        var txt = sec < 0.001 ? (sec * 1e6).toFixed(0).replace(".", ",") + " µs" : (sec * 1000).toFixed(2).replace(".", ",") + " ms";
        out.innerHTML = "d_trans = " + txt + " <small>" + (f.unit || "") + "</small>";
      }
      inL.addEventListener("input", calc);
      inR.addEventListener("input", calc);
      calc();
    }

    // Slider nhị thức: p (xác suất user hoạt động) và N (số user) → P(X > 10), kèm N tối đa đạt ngưỡng
    var pr = block.prob;
    if (pr) {
      var pbox = document.createElement("div");
      pbox.className = "ls-prob";
      pbox.innerHTML = '<h4>' + esc(pr.title) + "</h4>" +
        '<div id="ls-prob-desc"></div>' +
        '<div class="ls-prob__formula">' + esc(pr.formula) + "</div>" +
        '<p>' + esc(pr.target) + "</p>" +
        '<div class="ls-sliders">' +
        '<div class="ls-slider"><div class="ls-slider__row"><label for="ls-prob-p">Xác suất hoạt động p</label><output id="ls-prob-p-out"></output></div>' +
        '<input type="range" id="ls-prob-p" min="0.01" max="0.5" step="0.01" value="0.1"></div>' +
        '<div class="ls-slider"><div class="ls-slider__row"><label for="ls-prob-n">Số user N</label><output id="ls-prob-n-out"></output></div>' +
        '<input type="range" id="ls-prob-n" min="5" max="60" step="1" value="35"></div>' +
        "</div>" +
        '<div class="ls-prob__result"><span>P(X &gt; 10) = <span class="ls-prob__num" id="ls-prob-val"></span></span><span class="ls-prob__verdict" id="ls-prob-verdict"></span></div>' +
        '<p class="ls-prob__note" id="ls-prob-note"></p>';
      stage.appendChild(pbox);
      B.appendRich(pbox.querySelector("#ls-prob-desc"), pr.desc);

      var pIn = pbox.querySelector("#ls-prob-p"), nIn = pbox.querySelector("#ls-prob-n");
      var pOut = pbox.querySelector("#ls-prob-p-out"), nOut = pbox.querySelector("#ls-prob-n-out");
      var val = pbox.querySelector("#ls-prob-val"), verdict = pbox.querySelector("#ls-prob-verdict"), note = pbox.querySelector("#ls-prob-note");
      var LIMIT = 0.0004;
      function update() {
        var p = parseFloat(pIn.value), N = parseInt(nIn.value, 10);
        var P = binomTail(N, p, 10);
        pOut.textContent = p.toFixed(2).replace(".", ",");
        nOut.textContent = N;
        val.textContent = fmtProb(P);
        var ok = P < LIMIT;
        verdict.className = "ls-prob__verdict " + (ok ? "is-ok" : "is-bad");
        verdict.textContent = ok ? "✓ Đạt ngưỡng" : "✗ Vượt ngưỡng";
        // N tối đa đạt ngưỡng P(X > 10) < 0,0004 với p hiện tại
        var best = 0;
        for (var k = 5; k <= 200; k++) { if (binomTail(k, p, 10) < LIMIT) best = k; else break; }
        note.textContent = "Với p = " + p.toFixed(2).replace(".", ",") + ", số user tối đa đạt P(X > 10) < 0,0004 là N = " + (best || "—") + ". " + (pr.note || "");
      }
      pIn.addEventListener("input", update);
      nIn.addEventListener("input", update);
      update();
    }
  }

  /* =====================================================================
     3. SƠ ĐỒ PHÂN CẤP ISP (Tier-1 + Peering → Tier-2 → IXP → Content → Access)
     ===================================================================== */
  // Tọa độ các khối [x, y, w, h] và nhãn ngắn trong sơ đồ (tên đầy đủ + giải thích lấy từ db)
  var ISP_BOX = {
    tier1a: { x: 90, y: 26, w: 200, h: 54, id: "tier1", text: "Tier-1 ISP A" },
    tier1b: { x: 470, y: 26, w: 200, h: 54, id: "tier1", text: "Tier-1 ISP B" },
    peering: { x: 344, y: 40, w: 72, h: 26, id: "peering", text: "Peering", pill: true },
    tier2: { x: 290, y: 132, w: 180, h: 54, id: "tier2", text: "Tier-2 ISP" },
    ixp: { x: 566, y: 132, w: 150, h: 54, id: "ixp", text: "IXP" },
    content: { x: 60, y: 236, w: 210, h: 54, id: "content", text: "Content Provider / CDN" },
    access: { x: 420, y: 236, w: 190, h: 54, id: "access", text: "Access ISP" }
  };
  // Các đường nối: xuất phát/đến đúng tâm cạnh của từng khối (tâm các khối: Tier-1 A 190,53 · B 570,53 · Tier-2 380,159 · IXP 641,159 · Content 165,263 · Access 515,263)
  var ISP_EDGES = [
    ["M290 53H344", "peering"], ["M416 53H470", "peering"],
    ["M190 80C190 108 300 108 344 132", "tier1"], ["M570 80C570 108 460 108 416 132", "tier1"],
    ["M470 159H566", "ixp"],
    ["M270 263C360 263 480 212 566 172", "content"],
    ["M515 236C515 214 610 212 641 186", "access"], ["M420 263C390 246 381 220 381 186", "access"],
    ["M515 290V308", "access"]
  ];

  function buildIspHierarchy(stage, block) {
    var nodes = block.nodes || [];
    var svg = '<svg viewBox="0 0 760 330" role="img" aria-label="' + esc(block.title || "Sơ đồ phân cấp ISP") + '">';
    // Đường nối
    ISP_EDGES.forEach(function (e) {
      svg += '<path d="' + e[0] + '" class="s-link" data-edge="' + e[1] + '"/>';
    });
    // Khối (mỗi khối trỏ tới id trong db; tier1 có 2 khối cùng data-node="tier1")
    Object.keys(ISP_BOX).forEach(function (key) {
      var b = ISP_BOX[key];
      var cls = b.pill ? "s-node--soft" : "s-node fill-box";
      svg += '<g class="ls-node" data-node="' + b.id + '">' +
        '<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="' + (b.pill ? 13 : 13) + '" class="' + cls + '"/>' +
        '<text x="' + (b.x + b.w / 2) + '" y="' + (b.y + b.h / 2 + (b.pill ? 3.5 : 4)) + '" class="' + (b.pill ? "s-label--sm" : "s-label") + '" text-anchor="middle">' + esc(b.text) + "</text>" +
        "</g>";
    });
    // Chú thích mũi tên quan hệ: nhà cung cấp / khách hàng (đặt giữa đường nối Tier-1 ↔ Tier-2)
    svg += '<text x="262" y="106" class="s-label--sm" text-anchor="middle">trả tiền cho</text>';
    svg += '<text x="498" y="106" class="s-label--sm" text-anchor="middle">trả tiền cho</text>';
    // Người dùng cuối (không bấm được)
    svg += '<text x="515" y="324" class="s-label" text-anchor="middle">Người dùng cuối</text>';
    svg += "</svg>";

    mount(stage, svg);
    var root = stage.querySelector(".ls-int__stage");
    var svgEl = root.querySelector("svg");
    var show = makePanel(stage);
    var nodesEls = svgEl.querySelectorAll("[data-node]");
    var edges = svgEl.querySelectorAll("[data-edge]");

    function select(id) {
      Array.prototype.forEach.call(nodesEls, function (n) { n.classList.toggle("is-active", n.getAttribute("data-node") === id); });
      Array.prototype.forEach.call(edges, function (e) {
        e.classList.toggle("is-active", e.getAttribute("data-edge") === id);
        e.style.strokeWidth = e.getAttribute("data-edge") === id ? "3" : "";
        e.style.stroke = e.getAttribute("data-edge") === id ? "var(--ls-svg-accent)" : "";
      });
      var n = nodes.filter(function (x) { return x.id === id; })[0];
      if (n) show(n);
    }
    bindNodes(svgEl, "data-node", nodes, select);
    if (nodes[0]) select(nodes[0].id);
  }

  B.interactive["internet-tiers"] = buildInternetTiers;
  B.interactive["switch-compare"] = buildSwitchCompare;
  B.interactive["isp-hierarchy"] = buildIspHierarchy;
})();
