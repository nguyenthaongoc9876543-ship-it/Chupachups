/* NetWiz – lesson-diagrams.js: các sơ đồ SVG/DOM tương tác của bài học (đăng ký vào NetWizLessonBlocks.interactive)
   Gồm 3 loại:
   - internet-tiers : 4 hộp màu (1. Biên mạng → 2. Truy cập → 3. Lõi mạng → 4. Đích nhận), mũi tên nối, gói tin chạy
                      và tự tô đậm hộp tương ứng khi đi qua từng tầng; nút Tạm dừng / Chạy gói tin
   - switch-compare : tab Packet/Circuit + thanh liên kết (có legend) + slider p + 2 ô kết quả + biểu đồ nhị thức
                      + máy tính Store-and-Forward
   - isp-hierarchy  : sơ đồ phân cấp ISP màu tím / xanh dương / xanh lá + 3 thẻ thông tin
   Mọi id trong DOM đều gắn tiền tố "ls-" + block.id để render nhiều block không trùng id. */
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
  // Tiền tố id theo block (vd. "so-do-ba-tang" → "ls-so-do-ba-tang-...")
  function prefix(block) { return "ls-" + (block && block.id ? block.id : "int") + "-"; }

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

  // Bảng giải thích bên dưới sơ đồ (cập nhật khi chọn node khác). Mặc định ẩn — sơ đồ nào không có
  // "chọn node" (vd. throughput) sẽ không để lại khung rỗng.
  function makePanel(stage) {
    var panel = mk("div", "ls-int__panel");
    panel.setAttribute("aria-live", "polite");
    panel.hidden = true;
    stage.appendChild(panel);
    return function show(item) {
      panel.hidden = false;
      panel.textContent = "";
      panel.appendChild(mk("h3", "", item.name || item.label || ""));
      if (item.desc) panel.appendChild(B.para(item.desc));
      if (item.points && item.points.length) panel.appendChild(B.listEl(item.points));
    };
  }

  /* =====================================================================
     1. SƠ ĐỒ 3 TẦNG INTERNET — 4 hộp màu + mũi tên 1 → 2 → 3 → 4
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
      var pts = [[cx - 30, cy - 14], [cx, cy - 26], [cx + 30, cy - 10], [cx + 2, cy + 6]];
      var lines = pts.map(function (p) { return '<line x1="' + cx + '" y1="' + (cy + 18) + '" x2="' + p[0] + '" y2="' + p[1] + '"/>'; }).join("") +
        '<line x1="' + pts[0][0] + '" y1="' + pts[0][1] + '" x2="' + pts[1][0] + '" y2="' + pts[1][1] + '"/><line x1="' + pts[1][0] + '" y1="' + pts[1][1] + '" x2="' + pts[2][0] + '" y2="' + pts[2][1] + '"/><line x1="' + pts[2][0] + '" y1="' + pts[2][1] + '" x2="' + pts[3][0] + '" y2="' + pts[3][1] + '"/>';
      var dots = pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.4" fill="' + ink + '" stroke="none"/>'; }).join("");
      return '<g stroke="' + ink + '" stroke-width="1.6" fill="none" opacity=".9">' + lines + '</g>' + dots +
        '<circle cx="' + cx + '" cy="' + (cy + 18) + '" r="7" fill="' + ink + '"/>';
    }
    return '<g stroke="' + ink + '" stroke-width="2" fill="none" stroke-linejoin="round">' +
      '<rect x="' + (cx - 34) + '" y="' + (cy - 24) + '" width="28" height="46" rx="4"/>' +
      '<rect x="' + (cx + 6) + '" y="' + (cy - 24) + '" width="28" height="46" rx="4"/>' +
      '<path d="M' + (cx - 28) + ' ' + (cy - 12) + 'h16M' + (cx - 28) + ' ' + (cy - 2) + 'h16M' + (cx + 12) + ' ' + (cy - 12) + 'h16M' + (cx + 12) + ' ' + (cy - 2) + 'h16" stroke-width="1.6"/>' +
      '<circle cx="' + (cx - 20) + '" cy="' + (cy + 12) + '" r="2.6" fill="' + ink + '" stroke="none"/><circle cx="' + (cx + 20) + '" cy="' + (cy + 12) + '" r="2.6" fill="' + ink + '" stroke="none"/></g>';
  }

  function buildInternetTiers(stage, block, aside) {
    var pfx = prefix(block);
    var tiers = block.tiers || [];
    var PATH_Y = 208, PATH_X1 = 60, PATH_X2 = 730;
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
    // Mũi tên nối giữa 4 hộp: 1 → 2 → 3 → 4 (đặt giữa các khe hở 28px)
    [187, 385, 583].forEach(function (ax, i) {
      svg += '<g class="tier-arrow" data-arrow="' + i + '">' +
        '<path d="M' + ax + ' 87H' + (ax + 17) + '" class="s-link"/>' +
        '<path d="M' + (ax + 12) + ' 82l5 5-5 5" class="s-link"/></g>';
    });
    // Gói tin chạy bên dưới 4 hộp theo đường ngang
    svg += '<path id="' + pfx + 'path" d="M' + PATH_X1 + ' ' + PATH_Y + 'H' + PATH_X2 + '" fill="none" stroke="none"/>' +
      '<path d="M' + PATH_X1 + ' ' + PATH_Y + 'H' + PATH_X2 + '" class="s-link s-link--dash" stroke-width="1.5"/>' +
      '<g class="ls-pkt" id="' + pfx + 'pkt"><rect x="-24" y="-10" width="48" height="20" rx="10"/><text x="0" y="3.5" text-anchor="middle">GÓI TIN</text></g>' +
      "</svg>";
    var box = mount(stage, svg);
    var svgEl = box.querySelector("svg");
    var path = svgEl.querySelector("#" + pfx + "path");
    var pkt = svgEl.querySelector("#" + pfx + "pkt");
    var len = path.getTotalLength();
    var nodes = svgEl.querySelectorAll("[data-tier]");
    var arrows = svgEl.querySelectorAll(".tier-arrow");
    var tierDefs = {};
    tiers.forEach(function (t) { tierDefs[t.id] = t; });
    var show = makePanel(stage);

    // Nút Tạm dừng / Chạy gói tin nằm ở góc phải tiêu đề khối (pill cam)
    var btn = mk("button", "ls-play", "");
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    if (aside) aside.appendChild(btn); else box.appendChild(btn);

    // Tô đậm 1 tầng + mũi tên liền trước nó (mũi tên 0: 1→2, 1: 2→3, 2: 3→4) + panel giải thích
    var order = ["edge", "access", "core", "dest"];
    function paint(id) {
      Array.prototype.forEach.call(nodes, function (n) { n.classList.toggle("is-active", n.getAttribute("data-tier") === id); });
      var idx = order.indexOf(id);
      Array.prototype.forEach.call(arrows, function (a) { a.classList.toggle("is-active", idx > 0 && +a.getAttribute("data-arrow") === idx - 1); });
      var t = tierDefs[id];
      if (t) show({ name: t.name || t.label, desc: t.desc });
    }
    // Gói tin đi qua hộp nào thì highlight hộp đó (chỉ khi đang "auto follow"; bấm tay thì giữ lựa chọn của người dùng)
    var auto = true, lastPicked = null;
    function follow(x) {
      var hit = null;
      Object.keys(TIER_POS).forEach(function (id) {
        var px = TIER_POS[id].x;
        if (x >= px - 12 && x <= px + TIER_W + 12) hit = id;
      });
      if (hit && hit !== lastPicked) { lastPicked = hit; paint(hit); }
    }
    function place(p) {
      var pt = path.getPointAtLength(len * p);
      pkt.setAttribute("transform", "translate(" + pt.x.toFixed(1) + "," + pt.y.toFixed(1) + ")");
      if (auto) follow(pt.x);
    }
    var progress = 0, last = 0, raf = null, dur = 5600;
    function frame(ts) {
      if (last) progress = (progress + (ts - last) / dur) % 1;
      last = ts;
      place(progress);
      raf = requestAnimationFrame(frame);
    }
    function setPlaying(on) {
      if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); auto = true; lastPicked = null; }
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

    // Bấm từng tầng → chọn tầng đó (dừng việc tự chạy theo gói tin để không bị ghi đè)
    function select(id, g) {
      auto = false;
      lastPicked = id;
      paint(id);
    }
    bindNodes(svgEl, "data-tier", tiers.map(function (t) { return { id: t.id, name: t.name || t.label }; }), select);
    if (reduceMotion) {
      // Mặc định (khi dừng): chọn tầng đầu tiên
      paint(tiers[0] && tiers[0].id);
    }
  }

  /* =====================================================================
     2. CHUYỂN MẠCH GÓI vs CHUYỂN MẠCH KÊNH — tab + thanh liên kết (legend) + slider p + kết quả
        + biểu đồ phân phối nhị thức P(X = k) + máy tính Store-and-Forward
     ===================================================================== */
  function logFact(n) { var s = 0; for (var i = 2; i <= n; i++) s += Math.log(i); return s; }
  // P(X = k) với X ~ Binomial(N, p)
  function binomPmf(N, p, k) {
    if (p <= 0) return k === 0 ? 1 : 0;
    if (p >= 1) return k === N ? 1 : 0;
    return Math.exp(logFact(N) - logFact(k) - logFact(N - k) + k * Math.log(p) + (N - k) * Math.log(1 - p));
  }
  // P(X > k) = tổng i = k+1..N của C(N,i) p^i (1-p)^(N-i)
  function binomTail(N, p, k) {
    if (p <= 0) return 0;
    if (p >= 1) return N > k ? 1 : 0;
    var s = 0;
    for (var i = k + 1; i <= N; i++) s += binomPmf(N, p, i);
    return s;
  }
  // Số user tối đa N mà P(X > 10) < limit với xác suất hoạt động p.
  // P(X > 10) tăng đơn điệu theo N → tìm nhị phân trong [5, 5000] (đủ rộng cho cả p = 0,01).
  function maxUsers(p, limit) {
    var lo = 5, hi = 5000;
    if (binomTail(lo, p, 10) >= limit) return 0;
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      if (binomTail(mid, p, 10) < limit) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
  function sup(n) { return String(n).split("").map(function (c) { return SUP[c] || c; }).join(""); }
  function fmtProb(v) {
    if (v <= 0) return "0";
    if (v < 0.001) { var e = v.toExponential(2).split("e"); return e[0].replace(".", ",") + " × 10" + sup(parseInt(e[1], 10)); }
    return v.toFixed(5).replace(".", ",").replace(/,?0+$/, "");
  }
  function fmtPct(p) { return Math.round(p * 100) + "%"; }

  // Thanh minh họa liên kết 1 Mbps + legend:
  //   packet : các user dùng chung liên kết, đoạn rộng hẹp khác nhau (không cố định)
  //   circuit: 10 kênh cố định 100 kbps; các khe không ai dùng vẫn bị giữ riêng → lãng phí
  var PACKET_WIDTHS = [4, 9, 2, 12, 6, 3, 10, 5, 8, 4, 7, 3, 11, 6];
  function linkBar(mode) {
    var bar = mk("div", "ls-bar");
    bar.appendChild(mk("div", "ls-bar__head", mode.barLabel || ""));
    var track = mk("div", "ls-bar__track");
    var legend = mk("div", "ls-bar__legend");
    function leg(cls, text) {
      var s = mk("span");
      var i = mk("i", "ls-bar__swatch " + cls);
      s.appendChild(i);
      s.appendChild(document.createTextNode(text));
      legend.appendChild(s);
    }
    if (mode.id === "circuit") {
      var idle = mode.idle || [2, 5, 8];
      for (var k = 0; k < 10; k++) {
        var isIdle = idle.indexOf(k) !== -1;
        var seg = mk("i", "ls-bar__seg" + (isIdle ? " is-idle" : ""));
        seg.style.flexGrow = "10";
        seg.title = isIdle ? "Khe trống — vẫn bị giữ riêng cho kết nối" : "Kênh 100 kbps đang truyền";
        track.appendChild(seg);
      }
      leg("is-on", "Kênh 100 kbps đang dùng");
      leg("is-idle", "Khe trống bị lãng phí (vẫn giữ riêng cho kết nối)");
    } else {
      PACKET_WIDTHS.forEach(function (w, i) {
        var seg = mk("i", "ls-bar__seg" + (i % 2 ? " is-alt" : ""));
        seg.style.flexGrow = String(w);
        seg.title = "User " + (i + 1) + " đang truyền";
        track.appendChild(seg);
      });
      leg("is-on", "User đang truyền");
      leg("is-alt", "User khác — dùng chung liên kết, nhường nhau theo nhu cầu");
    }
    bar.appendChild(track);
    bar.appendChild(legend);
    if (mode.caption) bar.appendChild(mk("p", "ls-bar__cap", mode.caption));
    return bar;
  }

  // Biểu đồ cột mini: phân phối xác suất P(X = k), vạch đánh dấu ngưỡng k = 10; cột k > 10 tô màu cảnh báo
  function drawHist(svg, N, p, limit) {
    var K = Math.max(14, Math.min(N, 30));
    var W = 320, H = 150, left = 8, right = 8, top = 18, bottom = 26;
    var plotW = W - left - right, plotH = H - top - bottom;
    var bw = plotW / (K + 1);
    var maxP = 0;
    for (var k = 0; k <= K; k++) maxP = Math.max(maxP, binomPmf(N, p, k));
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Phân phối xác suất P(X = k) với N = ' + N + ', p = ' + fmtPct(p) + '; cột k lớn hơn 10 tô màu cảnh báo nghẽn">';
    for (k = 0; k <= K; k++) {
      var h = maxP > 0 ? (binomPmf(N, p, k) / maxP) * plotH : 0;
      var x = left + k * bw;
      out += '<rect class="ls-hist__bar' + (k > 10 ? " is-warn" : "") + '" x="' + (x + 1).toFixed(1) + '" y="' + (top + plotH - h).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1.5"><title>P(X = ' + k + ') = ' + fmtProb(binomPmf(N, p, k)) + "</title></rect>";
    }
    // trục + nhãn k
    out += '<path class="ls-hist__axis" d="M' + left + ' ' + (top + plotH) + 'H' + (W - right) + '"/>';
    [0, 10, 20, 30].forEach(function (v) {
      if (v > K) return;
      var cx = left + v * bw + bw / 2;
      out += '<text class="ls-hist__text" x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + v + "</text>";
    });
    // vạch ngưỡng k = 10 (giữa cột 10 và cột 11)
    var tx = left + 11 * bw;
    if (K > 10) {
      out += '<path class="ls-hist__line" d="M' + tx.toFixed(1) + ' ' + (top - 4) + 'V' + (top + plotH) + '"/>';
      out += '<text class="ls-hist__label" x="' + tx.toFixed(1) + '" y="' + (top - 7) + '" text-anchor="middle">ngưỡng 10</text>';
    }
    out += '<text class="ls-hist__text" x="' + (W - right) + '" y="' + (H - 10) + '" text-anchor="end">P(X &gt; 10) = ' + esc(fmtProb(binomTail(N, p, 10))) + "</text>";
    out += "</svg>";
    svg.innerHTML = out;
  }

  function buildSwitchCompare(stage, block) {
    var pfx = prefix(block);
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

    // ---- Bài toán xác suất nhị thức ----
    var pr = block.prob;
    if (pr) {
      var pbox = mk("div", "ls-prob");
      pbox.innerHTML = "<h4>" + esc(pr.title) + "</h4>" +
        '<div class="ls-prob__hint"><span>' + esc(pr.hint || "Thử kéo slider") + "</span></div>" +
        '<div id="' + pfx + 'prob-desc"></div>' +
        '<div class="ls-prob__formula">' + esc(pr.formula) + "</div>" +
        '<div class="ls-slider"><div class="ls-slider__row"><label for="' + pfx + 'prob-p">' + esc(pr.sliderLabel || "Xác suất hoạt động p") + '</label><output id="' + pfx + 'prob-p-out"></output></div>' +
        '<input type="range" id="' + pfx + 'prob-p" min="0.01" max="0.5" step="0.01" value="0.1"></div>' +
        '<div class="ls-hist" id="' + pfx + 'hist"></div>' +
        '<div class="ls-results">' +
        '<div class="ls-result ls-result--circuit"><h5 id="' + pfx + 'res-circuit-title"></h5><b class="ls-result__big" id="' + pfx + 'res-circuit-big"></b><p id="' + pfx + 'res-circuit-desc"></p></div>' +
        '<div class="ls-result ls-result--packet"><h5 id="' + pfx + 'res-packet-title"></h5><b class="ls-result__big" id="' + pfx + 'res-packet-big"></b><p id="' + pfx + 'res-packet-desc"></p></div>' +
        "</div>" +
        '<p class="ls-prob__note" id="' + pfx + 'prob-note"></p>' +
        '<p class="ls-prob__note ls-prob__note--kurose" id="' + pfx + 'prob-kurose" hidden></p>';
      stage.appendChild(pbox);
      var $ = function (suffix) { return pbox.querySelector("#" + pfx + suffix); };
      var pIn = $("prob-p"), pOut = $("prob-p-out"), hist = $("hist");
      var limit = pr.limit || 0.0004;
      var c = pr.circuit || {}, pk = pr.packet || {};
      $("res-circuit-title").textContent = c.title || "";
      $("res-circuit-big").textContent = c.big || "";
      $("res-circuit-desc").textContent = c.desc || "";
      $("res-packet-title").textContent = pk.title || "";
      $("prob-note").textContent = pr.note || "";
      $("prob-kurose").textContent = pr.noteKurose || "";
      var descEl = $("prob-desc");

      function update() {
        var p = parseFloat(pIn.value);
        pOut.textContent = fmtPct(p);
        // Đoạn mô tả cập nhật động giá trị p (db dùng chỗ giữ {{p}})
        descEl.textContent = "";
        B.appendRich(descEl, String(pr.desc || "").replace(/\{\{p\}\}/g, fmtPct(p)));
        var n = maxUsers(p, limit);
        $("res-packet-big").textContent = n + " user";
        // Tỷ lệ n/10 ≤ 1 → câu tự nhiên thay vì "tăng gấp 1,0x"
        var ratio = n / 10;
        var tpl = ratio <= 1 ? (pk.descSame || "Tương đương Circuit Switching (10 user) — chưa vượt được giới hạn 10 user của chuyển mạch kênh.")
          : String(pk.desc || "").replace(/\{\{x\}\}/g, ratio.toFixed(1).replace(".", ","));
        $("res-packet-desc").textContent = tpl + " (P(X > 10) ≈ " + fmtProb(binomTail(n, p, 10)) + " tại N = " + n + ")";
        // p = 0,10: giải thích ngắn vì sao sách ghi 35 user còn ngưỡng chặt cho 34 user
        $("prob-kurose").hidden = !(pr.noteKurose && Math.abs(p - 0.1) < 0.001);
        drawHist(hist, n, p, limit);
      }
      pIn.addEventListener("input", update);
      update();
    }

    // ---- Máy tính Store-and-Forward: d_trans = L / R ----
    var f = block.formula;
    if (f) {
      var fbox = mk("div", "ls-formula");
      var d = f.defaults || {};
      var defL = d.L != null ? d.L : 1500;   // byte
      var defR = d.R != null ? d.R : 10;     // Mbps
      fbox.innerHTML = '<p class="ls-formula__title">' + esc(f.title) + "</p>" +
        '<span class="ls-formula__expr" id="' + pfx + 'formula-expr"></span>' +
        '<div id="' + pfx + 'formula-desc"></div>' +
        '<div class="ls-calc">' +
        '<label class="ls-calc__field">L – kích thước gói (byte)' +
        '<input type="number" id="' + pfx + 'f-l" min="1" max="65535" step="1" inputmode="numeric" value="' + esc(defL) + '">' +
        '<small id="' + pfx + 'f-lbit"></small></label>' +
        '<label class="ls-calc__field">R – tốc độ liên kết (Mbps)' +
        '<input type="number" id="' + pfx + 'f-r" min="0.1" max="100000" step="0.1" inputmode="decimal" value="' + esc(defR) + '"></label>' +
        '<span class="ls-calc__out" id="' + pfx + 'f-out" aria-live="polite"></span>' +
        "</div>";
      stage.appendChild(fbox);
      var $f = function (suffix) { return fbox.querySelector("#" + pfx + suffix); };
      // Công thức HTML đọc từ db (f.expr) — mặc định dùng thẻ <sub>
      $f("formula-expr").innerHTML = f.expr || "d<sub>trans</sub> = L / R";
      B.appendRich($f("formula-desc"), f.desc);
      var inL = $f("f-l"), inR = $f("f-r"), out = $f("f-out"), lbit = $f("f-lbit");
      function num(v) { return String(v).replace(".", ","); }
      // Nhóm hàng nghìn bằng dấu chấm cố định (không phụ thuộc locale trình duyệt)
      function group(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
      function calc() {
        var L = parseFloat(inL.value), R = parseFloat(inR.value);
        if (!(L > 0) || !(R > 0)) { lbit.textContent = ""; out.textContent = "Nhập L, R > 0"; return; }
        var bits = L * 8;
        lbit.textContent = "= " + group(bits) + " bit (1 byte = 8 bit)";
        var sec = bits / (R * 1e6);
        var ms = sec * 1000;
        var msTxt = ms >= 0.01 ? ms.toFixed(2) : ms.toPrecision(3);
        var sTxt = sec >= 0.001 ? sec.toFixed(4) : sec.toPrecision(3);
        out.innerHTML = "d<sub>trans</sub> = " + num(msTxt) + " ms = " + num(sTxt) + " s";
      }
      inL.addEventListener("input", calc);
      inR.addEventListener("input", calc);
      calc();
    }
  }

  /* =====================================================================
     3. SƠ ĐỒ PHÂN CẤP ISP — tím (Tier-1/Peering) · xanh dương (Tier-2, IXP, Content) · xanh lá (hàng dưới)
        Hàng dưới (4 hộp rộng 170+128+116+150 = 564, 3 khe 16px) được căn giữa trong viewBox 760px:
        lề trái = lề phải = (760 − 612) / 2 = 74px.
     ===================================================================== */
  var ISP_BOX = {
    tier1a: { x: 60, y: 10, w: 200, h: 42, id: "tier1", text: "Tier-1 ISP A", tone: "purple" },
    tier1b: { x: 500, y: 10, w: 200, h: 42, id: "tier1", text: "Tier-1 ISP B", tone: "purple" },
    peering: { x: 346, y: 19, w: 68, h: 24, id: "peering", text: "Peering", tone: "purple", pill: true },
    tier2: { x: 30, y: 96, w: 210, h: 42, id: "tier2", text: "Tier-2 / Regional ISP", tone: "blue" },
    ixp: { x: 275, y: 96, w: 210, h: 42, id: "ixp", text: "IXP (Internet Exchange Point)", tone: "blue" },
    content: { x: 520, y: 96, w: 210, h: 42, id: "content", text: "Content Provider (CDN)", tone: "blue" },
    access: { x: 74, y: 186, w: 170, h: 40, id: "access", text: "Access ISP (Nhà mạng)", tone: "green" },
    edu: { x: 260, y: 186, w: 128, h: 40, id: "edu", text: "Mạng Đại học", tone: "green" },
    corp: { x: 404, y: 186, w: 116, h: 40, id: "corp", text: "Doanh nghiệp", tone: "green" },
    mobile: { x: 536, y: 186, w: 150, h: 40, id: "mobile", text: "Trạm 4G/5G", tone: "green" }
  };
  // Đường nối tính theo tâm cạnh các hộp (hàng trên y=10..52, giữa y=96..138, dưới y=186..226)
  var ISP_EDGES = [
    ["M260 31H346", "peering"], ["M414 31H500", "peering"],
    ["M160 52C160 72 135 76 135 96", "tier1"],
    ["M210 52C250 76 320 76 355 96", "tier1"],
    ["M560 52C520 76 450 76 405 96", "tier1"],
    ["M630 52C630 72 625 76 625 96", "tier1"],
    ["M240 117H275", "tier2 ixp"],
    ["M135 138C135 160 146 166 159 186", "tier2"],
    ["M170 138C205 162 280 166 324 186", "tier2"],
    ["M380 138C400 160 440 166 462 186", "ixp"],
    ["M625 138C622 160 614 166 611 186", "content"]
  ];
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
      svg += '<g class="ls-node isp-node tone--' + b.tone + (b.pill ? " isp-pill" : "") + '" data-node="' + b.id + '">' +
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

    // Bấm vào khối → tô đậm khối + các đường nối liên quan + hiện giải thích ở panel
    var show = makePanel(stage);
    var nodesEls = svgEl.querySelectorAll("[data-node]");
    var edges = svgEl.querySelectorAll("[data-edge]");
    function select(id) {
      Array.prototype.forEach.call(nodesEls, function (n) { n.classList.toggle("is-active", n.getAttribute("data-node") === id); });
      Array.prototype.forEach.call(edges, function (e) {
        e.classList.toggle("is-active", e.getAttribute("data-edge").split(" ").indexOf(id) !== -1);
      });
      var n = nodes.filter(function (x) { return x.id === id; })[0];
      if (n) show(n);
    }
    bindNodes(svgEl, "data-node", nodes.map(function (n) { return { id: n.id, name: n.name || ISP_LABELS[n.id] || n.id }; }), select);
    if (nodes[0]) select(nodes[0].id);
  }

  B.interactive["internet-tiers"] = buildInternetTiers;
  B.interactive["switch-compare"] = buildSwitchCompare;
  B.interactive["isp-hierarchy"] = buildIspHierarchy;

  /* =====================================================================
     Khối minh họa cho 4 bài lý thuyết Chương 1 (l1 · l3 · l4 · l5)
     ===================================================================== */

  // LAN · MAN · WAN: 3 hộp màu, bấm từng phạm vi để xem giải thích
  function buildNetScope(stage, block) {
    var scopes = block.scopes || [];
    var pos = { lan: 55, man: 295, wan: 535 };
    var svg = '<svg viewBox="0 0 790 190" role="img" aria-label="' + esc(block.title || "Phân loại mạng theo phạm vi") + '">';
    scopes.forEach(function (s) {
      var x = pos[s.id] == null ? 55 : pos[s.id], cx = x + 100;
      var tone = s.id === "man" ? "access" : s.id === "wan" ? "core" : "edge";
      svg += '<g class="ls-node tier tier--' + tone + '" data-scope="' + esc(s.id) + '">' +
        '<rect class="tier-box" x="' + x + '" y="10" width="200" height="158" rx="14"/>' +
        '<text class="tier-title" x="' + cx + '" y="34" text-anchor="middle">' + esc((s.no || "") + ". " + (s.label || "")) + "</text>" +
        '<text class="tier-en" x="' + cx + '" y="49" text-anchor="middle">' + esc(s.en || "") + "</text>" +
        '<circle cx="' + cx + '" cy="92" r="30" fill="none" stroke="var(--t-ink)" stroke-width="2"/>' +
        '<path d="M' + (cx - 24) + ' 92h48M' + cx + ' 62v60" stroke="var(--t-ink)" stroke-width="1.5" opacity=".7"/>' +
        '<text class="tier-cap tier-cap--b" x="' + cx + '" y="152" text-anchor="middle">' + esc((s.captions || [""])[0]) + "</text>" +
        '<text class="tier-cap" x="' + cx + '" y="166" text-anchor="middle">' + esc((s.captions || ["", ""])[1]) + "</text></g>";
    });
    svg += "</svg>";
    var box = mount(stage, svg), svgEl = box.querySelector("svg"), nodes = svgEl.querySelectorAll("[data-scope]"), show = makePanel(stage);
    function pick(id, g) {
      Array.prototype.forEach.call(nodes, function (n) { n.classList.toggle("is-active", n === g); });
      var s = scopes.filter(function (x) { return x.id === id; })[0];
      if (s) show(s);
    }
    bindNodes(svgEl, "data-scope", scopes.map(function (s) { return { id: s.id, name: s.name || s.label }; }), pick);
    if (nodes[0]) pick(scopes[0].id, nodes[0]);
  }
  B.interactive["net-scope"] = buildNetScope;

  // Lab d_trans vs d_prop: tính trực tiếp, gợi ý đơn vị s, nút chọn nhanh s, legend kèm ms + %
  function buildDelayLab(stage, block) {
    var pfx = prefix(block), d = block.defaults || {};
    var def = { L: d.L || 1500, R: d.R || 10, dist: d.d || 2000, s: d.s || 200000000 };
    var SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
    function sup(n) { return String(n).split("").map(function (c) { return SUP[c] || c; }).join(""); }
    function grp(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
    function fmt(sec) { return sec < 0.001 ? (sec * 1e6).toFixed(1).replace(".", ",") + " µs" : sec < 1 ? (sec * 1000).toFixed(2).replace(".", ",") + " ms" : sec.toFixed(3).replace(".", ",") + " s"; }
    function fmtSpeed(s) { if (s >= 1e7) { var e = Math.floor(Math.log10(s)), m = Math.round(s / Math.pow(10, e) * 10) / 10; if (m >= 10) { m /= 10; e++; } return String(m).replace(".", ",") + " × 10" + sup(e) + " m/s"; } return grp(s) + " m/s"; }
    var box = mk("div", "ls-lab");
    box.innerHTML = '<div class="ls-lab__grid">' +
      '<label class="ls-calc__field">Gói tin L (byte)<input id="' + pfx + 'lab-L" type="number" min="1" step="1" value="' + def.L + '"><small id="' + pfx + 'lab-Lbit"></small></label>' +
      '<label class="ls-calc__field">Tốc độ liên kết R (Mbps)<input id="' + pfx + 'lab-R" type="number" min="0.01" step="0.1" value="' + def.R + '"></label>' +
      '<label class="ls-calc__field">Khoảng cách d (km)<input id="' + pfx + 'lab-d" type="number" min="0" step="1" value="' + def.dist + '"></label>' +
      '<label class="ls-calc__field">Tốc độ lan truyền s (m/s)<input id="' + pfx + 'lab-s" type="number" min="1000" step="1000000" value="' + def.s + '"><small id="' + pfx + 'lab-sunit"></small></label></div>' +
      '<div class="ls-lab__presets"><span>Chọn nhanh s:</span>' +
      '<button class="ls-lab__preset" type="button" data-s="200000000">Cáp quang 2×10⁸ m/s</button>' +
      '<button class="ls-lab__preset" type="button" data-s="300000000">Vô tuyến / chân không 3×10⁸ m/s</button></div>' +
      '<div class="ls-results">' +
      '<div class="ls-result ls-result--packet"><h5>Trễ truyền dẫn — d<sub>trans</sub> = (L × 8) / (R × 10⁶)</h5><b class="ls-result__big" id="' + pfx + 'lab-out-t"></b><p id="' + pfx + 'lab-note-t"></p></div>' +
      '<div class="ls-result ls-result--circuit"><h5>Trễ lan truyền — d<sub>prop</sub> = d / s</h5><b class="ls-result__big" id="' + pfx + 'lab-out-p"></b><p id="' + pfx + 'lab-note-p"></p></div></div>' +
      '<div class="ls-bar"><div class="ls-bar__head" id="' + pfx + 'lab-barhead"></div><div class="ls-bar__track"><i class="ls-bar__seg" id="' + pfx + 'lab-seg-t"></i><i class="ls-bar__seg is-alt" id="' + pfx + 'lab-seg-p"></i></div>' +
      '<div class="ls-bar__legend"><span id="' + pfx + 'lab-leg-t"></span><span id="' + pfx + 'lab-leg-p"></span></div></div>';
    stage.appendChild(box);
    var $ = function (s) { return box.querySelector("#" + pfx + s); };
    function calc() {
      var L = +$("lab-L").value, R = +$("lab-R").value, dist = +$("lab-d").value, s = +$("lab-s").value;
      var okL = L > 0 && R > 0, okP = dist >= 0 && s > 0;
      var t = okL ? L * 8 / (R * 1e6) : 0, p = okP ? dist * 1000 / s : 0, total = t + p;
      $("lab-Lbit").textContent = L > 0 ? "= " + grp(L * 8) + " bit (1 byte = 8 bit)" : "";
      $("lab-sunit").textContent = s > 0 ? "= " + fmtSpeed(s) : "";
      $("lab-out-t").textContent = okL ? fmt(t) : "Nhập L, R > 0";
      $("lab-out-p").textContent = okP ? fmt(p) : "Nhập d ≥ 0, s > 0";
      $("lab-note-t").textContent = okL ? grp(L * 8) + " bit / " + String(R).replace(".", ",") + " Mbps" : "";
      $("lab-note-p").textContent = okP ? grp(dist * 1000) + " m / " + grp(s) + " m/s" : "";
      if (total > 0) {
        $("lab-seg-t").style.flexGrow = String(Math.max(2, Math.round(t / total * 100)));
        $("lab-seg-p").style.flexGrow = String(Math.max(2, Math.round(p / total * 100)));
        $("lab-leg-t").innerHTML = '<i class="ls-bar__swatch"></i>Trễ truyền dẫn (d<sub>trans</sub>) — ' + fmt(t) + " (" + Math.round(t / total * 100) + "%)";
        $("lab-leg-p").innerHTML = '<i class="ls-bar__swatch is-alt"></i>Trễ lan truyền (d<sub>prop</sub>) — ' + fmt(p) + " (" + Math.round(p / total * 100) + "%)";
        $("lab-barhead").textContent = t >= p ? "Lần này d_trans lớn hơn d_prop (" + (t / p).toFixed(1).replace(".", ",") + " lần)" : "Lần này d_prop lớn hơn d_trans (" + (p / t).toFixed(1).replace(".", ",") + " lần)";
      }
    }
    ["lab-L", "lab-R", "lab-d", "lab-s"].forEach(function (id) { $(id).addEventListener("input", calc); });
    box.querySelectorAll(".ls-lab__preset").forEach(function (b) {
      b.onclick = function () { $("lab-s").value = b.getAttribute("data-s"); calc(); };
      b.addEventListener("click", function () {});
    });
    calc();
    // đánh dấu preset đang khớp giá trị s
    function syncPreset() { box.querySelectorAll(".ls-lab__preset").forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-s") === String(+$("lab-s").value)); }); }
    $("lab-s").addEventListener("input", syncPreset);
    syncPreset();
  }
  B.interactive["delay-lab"] = buildDelayLab;

  // Throughput/bottleneck: 4 node dùng biến theme (không còn khối đen), link cổ chai đỏ + viền 2 router liên quan, thanh tỷ lệ có nhãn
  function buildThroughput(stage, block) {
    var pfx = prefix(block), links = (block.links || []).slice();
    var names = ["Server", "Router 1", "Router 2", "Client"], nx = [10, 230, 450, 670], nw = 110, ny = 38, nh = 44;
    var svg = '<svg class="tp-svg" viewBox="0 0 790 132" role="img" aria-label="' + esc(block.title || "Sơ đồ thông lượng và liên kết cổ chai") + '">';
    for (var i = 0; i < 3; i++) {
      var x1 = nx[i] + nw, x2 = nx[i + 1];
      svg += '<g class="ls-node tp-link" data-link="' + links[i].id + '"><path class="tp-line" id="' + pfx + 'line-' + links[i].id + '" d="M' + x1 + ' ' + (ny + nh / 2) + 'H' + x2 + '"/><rect class="tp-hit" x="' + x1 + '" y="' + (ny - 8) + '" width="' + (x2 - x1) + '" height="' + (nh + 30) + '" fill="transparent"/><text class="tp-rate" id="' + pfx + 'rate-' + links[i].id + '" x="' + ((x1 + x2) / 2) + '" y="' + (ny - 10) + '" text-anchor="middle"></text></g>';
    }
    names.forEach(function (n, j) { svg += '<g class="tp-node" data-node="' + j + '"><rect class="tp-box" x="' + nx[j] + '" y="' + ny + '" width="' + nw + '" height="' + nh + '" rx="10"/><text class="tp-name" x="' + (nx[j] + nw / 2) + '" y="' + (ny + nh / 2 + 4) + '" text-anchor="middle">' + n + "</text></g>"; });
    svg += "</svg>";
    var box = mount(stage, svg), svgEl = box.querySelector("svg");
    var out = mk("div", "ls-lab");
    out.innerHTML = '<div class="ls-lab__grid ls-lab__grid--3">' + links.map(function (l) { return '<label class="ls-calc__field">' + esc(l.label) + ' (Mbps)<input id="' + pfx + 'tp-' + l.id + '" type="number" min="0.1" step="0.1" value="' + l.value + '"></label>'; }).join("") + "</div>" +
      '<div class="ls-results"><div class="ls-result ls-result--packet"><h5>Thông lượng của tuyến = min(R1, R2, R3)</h5><b class="ls-result__big" id="' + pfx + 'tp-out"></b><p id="' + pfx + 'tp-note"></p></div>' +
      '<div class="ls-result ls-result--circuit"><h5>Liên kết cổ chai (bottleneck)</h5><b class="ls-result__big" id="' + pfx + 'tp-bn"></b><p id="' + pfx + 'tp-time"></p></div></div>' +
      '<div class="ls-bar tp-bar"><div class="ls-bar__head">Tỷ lệ tốc độ 3 liên kết (đỏ = cổ chai)</div><div class="ls-bar__track"><i class="ls-bar__seg" id="' + pfx + 'tp-seg-0"></i><i class="ls-bar__seg is-alt" id="' + pfx + 'tp-seg-1"></i><i class="ls-bar__seg" id="' + pfx + 'tp-seg-2"></i></div><div class="ls-bar__legend" id="' + pfx + 'tp-legend"></div></div>';
    stage.appendChild(out);
    var $ = function (s) { return out.querySelector("#" + pfx + s); };
    var panelShow = makePanel(stage), bnId = "";
    function calc() {
      var vals = links.map(function (l) { return { id: l.id, label: l.label, v: +$("tp-" + l.id).value }; });
      var min = vals.reduce(function (a, b) { return b.v < a.v ? b : a; });
      bnId = min.id;
      vals.forEach(function (x, k) {
        var g = svgEl.querySelector('[data-link="' + x.id + '"]');
        g.classList.toggle("is-bottleneck", x.id === bnId);
        svgEl.querySelector("#" + pfx + "rate-" + x.id).textContent = "R = " + String(x.v).replace(".", ",") + " Mbps";
        $("tp-seg-" + k).style.flexGrow = String(Math.max(2, x.v));
        $("tp-seg-" + k).classList.toggle("is-bottleneck", x.id === bnId);
      });
      Array.prototype.forEach.call(svgEl.querySelectorAll(".tp-node"), function (n) { n.classList.remove("is-bn-router"); });
      var bi = vals.indexOf(min);
      [bi, bi + 1].forEach(function (idx) { if (idx >= 1 && idx <= 2) svgEl.querySelector('.tp-node[data-node="' + idx + '"]').classList.add("is-bn-router"); });
      $("tp-legend").innerHTML = vals.map(function (x) { return '<span class="' + (x.id === bnId ? "is-bottleneck" : "") + '"><i class="ls-bar__swatch' + (x.id === bnId ? " is-idle" : "") + '"></i>' + esc(String(x.label).split(":")[0]) + ": " + String(x.v).replace(".", ",") + " Mbps</span>"; }).join("");
      $("tp-out").textContent = "= " + String(min.v).replace(".", ",") + " Mbps";
      $("tp-note").textContent = vals.map(function (x) { return String(x.v).replace(".", ","); }).join(" / ") + " Mbps → chỉ đạt tối đa " + String(min.v).replace(".", ",") + " Mbps.";
      $("tp-bn").textContent = String(min.label).replace(/^.*: /, "");
      var MB = block.fileSizeMB || 10, sec = (MB * 8) / min.v;
      $("tp-time").textContent = "Truyền tệp " + MB + " MB (1 MB = 10⁶ byte) ≈ " + (sec / 60 >= 1 ? (sec / 60).toFixed(1).replace(".", ",") + " phút" : sec.toFixed(1).replace(".", ",") + " giây") + ".";
    }
    links.forEach(function (l) { $("tp-" + l.id).addEventListener("input", calc); });
    bindNodes(svgEl, "data-link", links.map(function (l) { return { id: l.id, name: l.label }; }), function (id) {
      var l = links.filter(function (x) { return x.id === id; })[0];
      if (!l) return;
      panelShow({ name: l.label, desc: "Tốc độ hiện tại: **" + String($("tp-" + id).value).replace(".", ",") + " Mbps**." + (id === bnId ? " Đây là **liên kết cổ chai** — quyết định thông lượng của cả tuyến." : " Thông lượng tuyến vẫn bị giới hạn bởi liên kết cổ chai (chậm nhất).") });
    });
    calc();
  }
  B.interactive["throughput"] = buildThroughput;

  // OSI 7 tầng / TCP-IP 4 tầng: dựng bằng HTML/CSS (flex/grid responsive — mobile 390px không cần cuộn ngang)
  function buildLayers(stage, block) {
    var isOsi = block.kind === "osi-7";
    var layers = block.layers || [];
    var TONE = { app: "purple", present: "purple", session: "purple", transport: "blue", network: "amber", link: "green", physical: "slate" };
    var wrap = mk("div", "ls-osi" + (isOsi ? "" : " ls-tcpip"));
    var list = mk("ol", "ls-layers");
    list.setAttribute("aria-label", block.title || "Các tầng giao thức");
    var btns = [];
    layers.forEach(function (l) {
      var li = mk("li");
      var b = mk("button", "ls-layer t-" + (TONE[l.id] || "blue"));
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.setAttribute("data-layer", String(l.no));
      b.appendChild(mk("span", "ls-layer__num", String(l.no)));
      if (isOsi) {
        var nm = mk("span", "ls-layer__name");
        nm.appendChild(document.createTextNode(l.name || ""));
        nm.appendChild(mk("small", "", l.vi || ""));
        b.appendChild(nm);
        b.appendChild(mk("span", "ls-layer__pdu", "PDU: " + (l.pdu || "—")));
      } else {
        var body = mk("span", "ls-layer__body");
        var nm2 = mk("span", "ls-layer__name");
        nm2.appendChild(document.createTextNode(l.name || ""));
        nm2.appendChild(mk("small", "", l.vi || ""));
        body.appendChild(nm2);
        var chips = mk("span", "ls-layer__chips");
        (l.protos || []).forEach(function (p) { chips.appendChild(mk("span", "ls-chip-sm", p)); });
        body.appendChild(chips);
        b.appendChild(body);
      }
      li.appendChild(b);
      list.appendChild(li);
      btns.push(b);
    });
    wrap.appendChild(list);
    stage.appendChild(wrap);
    var show = makePanel(stage);
    function select(i) {
      btns.forEach(function (x, j) { x.classList.toggle("is-active", j === i); x.setAttribute("aria-pressed", String(j === i)); });
      var l = layers[i];
      if (!l) return;
      var pts = isOsi ? ["**PDU:** " + (l.pdu || "—"), "**Giao thức / ví dụ:** " + (l.protos || []).join(", ")] : ["**Giao thức:** " + (l.protos || []).join(", ")];
      show({ name: "Tầng " + l.no + " – " + l.name + " (" + l.vi + ")", desc: l.desc, points: pts });
    }
    btns.forEach(function (b, i) { b.onclick = function () { select(i); }; });
    if (btns.length) select(0);
  }
  B.interactive["osi-7"] = buildLayers;
  B.interactive["tcpip-layers"] = buildLayers;

  // Dòng thời gian lịch sử Internet (accordion, có mũi tên ▾)
  function buildTimeline(stage, block) {
    var evs = block.events || [];
    var list = mk("ol", "ls-timeline");
    var open = -1;
    var items = evs.map(function (e, i) {
      var li = mk("li", "ls-tl");
      var btn = mk("button", "ls-tl__btn");
      btn.type = "button";
      btn.setAttribute("aria-expanded", "false");
      btn.appendChild(mk("span", "ls-tl__year", e.year));
      btn.appendChild(mk("span", "ls-tl__title", e.title));
      var caret = mk("span", "ls-tl__caret", "▾");
      caret.setAttribute("aria-hidden", "true");
      btn.appendChild(caret);
      var desc = mk("p", "ls-tl__desc", e.desc);
      desc.hidden = true;
      btn.onclick = function () { toggle(i); };
      li.appendChild(btn);
      li.appendChild(desc);
      list.appendChild(li);
      return { li: li, btn: btn, desc: desc };
    });
    stage.appendChild(list);
    function toggle(i) {
      open = open === i ? -1 : i;
      items.forEach(function (it, j) {
        var on = j === open;
        it.btn.setAttribute("aria-expanded", String(on));
        it.li.classList.toggle("is-open", on);
        it.desc.hidden = !on;
      });
    }
    if (items.length) toggle(0);
  }
  B.interactive["timeline"] = buildTimeline;

  /* =====================================================================
     Khối minh họa Chương 2 – Tầng ứng dụng (l6 · l7 · l8 · l9)
     Tất cả dựng bằng HTML/CSS flex/grid → mobile 390px tự co, không cuộn ngang.
     ===================================================================== */

  // Hộp ghi chú kiểu ".ls-proto" (vàng nhạt, 2 cột) dùng chung cho các khối Chương 2
  function protoBox(note, titleFallback) {
    var box = mk("div", "ls-proto");
    var t = mk("p", "ls-proto__title");
    t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>';
    t.appendChild(document.createTextNode((note && note.title) || titleFallback || "Ghi chú"));
    box.appendChild(t);
    if (note && note.text) box.appendChild(B.para(note.text));
    if (note && note.columns && note.columns.length) {
      var cols = mk("div", "ls-proto__cols");
      note.columns.forEach(function (col) {
        var c = mk("div", "ls-proto__col");
        c.appendChild(mk("h4", "", col.title || ""));
        c.appendChild(B.listEl(col.steps || [], "ol"));
        cols.appendChild(c);
      });
      box.appendChild(cols);
    }
    return box;
  }

  // Thanh điều hướng cho "luồng": ← Bước trước · Bước i/n · Bước tiếp →
  function flowNav(stage, pfx, onGo) {
    var bar = mk("div", "ls-flow__nav");
    var prev = mk("button", "ls-btn-soft", "← Bước trước"); prev.type = "button";
    var next = mk("button", "ls-btn-soft", "Bước tiếp →"); next.type = "button";
    var cnt = mk("span", "ls-flow__count"); cnt.id = pfx + "flow-count";
    prev.onclick = function () { onGo(-1); };
    next.onclick = function () { onGo(1); };
    bar.appendChild(prev); bar.appendChild(cnt); bar.appendChild(next);
    stage.appendChild(bar);
    return { prev: prev, next: next, count: cnt };
  }

  /* ---------- 2.1.2 client-socket-server: Process ↔ Socket ↔ TCP/UDP ↔ Internet ↔ Socket đích ↔ Process ---------- */
  function buildSocketFlow(stage, block) {
    var steps = block.steps || [];
    var wrap = mk("div", "ls-flow ls-flow--socket");
    var btns = [];
    steps.forEach(function (s, i) {
      if (i) wrap.appendChild(mk("span", "ls-flow__arrow", "↔"));
      var b = mk("button", "ls-flow__step");
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.appendChild(mk("span", "ls-flow__idx", String(i + 1)));
      b.appendChild(mk("span", "ls-flow__name", s.label || ""));
      if (s.sub) b.appendChild(mk("span", "ls-flow__sub", s.sub));
      wrap.appendChild(b);
      btns.push(b);
    });
    stage.appendChild(wrap);
    if (block.example) {
      var ex = mk("p", "ls-flow__example");
      B.appendRich(ex, block.example);
      stage.appendChild(ex);
    }
    var show = makePanel(stage);
    function select(i) {
      btns.forEach(function (b, j) { b.classList.toggle("is-active", j === i); b.setAttribute("aria-pressed", String(j === i)); });
      var s = steps[i];
      if (s) show({ name: s.label + (s.sub ? " — " + s.sub : ""), desc: s.desc });
    }
    btns.forEach(function (b, i) { b.onclick = function () { select(i); }; });
    if (btns.length) select(0);
  }
  B.interactive["client-socket-server"] = buildSocketFlow;

  /* ---------- 2.3.2 email-flow: User Agent → SMTP 25 → Mail Server → SMTP 25 → Mail Server → IMAP/POP3 → User Agent ---------- */
  function buildEmailFlow(stage, block) {
    var pfx = prefix(block), steps = block.steps || [], at = 0;
    var wrap = mk("div", "ls-flow ls-flow--email");
    var btns = steps.map(function (s, i) {
      var b = mk("button", "ls-flow__step");
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.appendChild(mk("span", "ls-flow__idx", String(i + 1)));
      b.appendChild(mk("span", "ls-flow__name", s.label || ""));
      if (s.sub) b.appendChild(mk("span", "ls-flow__sub", s.sub));
      b.onclick = function () { go(i); };
      wrap.appendChild(b);
      return b;
    });
    stage.appendChild(wrap);
    var show = makePanel(stage);
    var nav = flowNav(stage, pfx, function (d) { go(at + d); });
    function render() {
      btns.forEach(function (b, j) { b.classList.toggle("is-active", j === at); b.setAttribute("aria-pressed", String(j === at)); });
      nav.count.textContent = "Bước " + (at + 1) + "/" + steps.length;
      nav.prev.disabled = at === 0;
      nav.next.disabled = at === steps.length - 1;
      var s = steps[at];
      if (s) show({ name: s.label + (s.sub ? " — " + s.sub : ""), desc: s.desc });
    }
    function go(i) { at = Math.max(0, Math.min(steps.length - 1, i)); render(); }
    if (block.pushPull) stage.appendChild(protoBox(block.pushPull, "Push vs Pull"));
    if (block.popImap) stage.appendChild(protoBox(block.popImap, "POP3 vs IMAP"));
    if (steps.length) render();
  }
  B.interactive["email-flow"] = buildEmailFlow;

  /* ---------- 2.3.3 dns-lookup: Iterative / Recursive + Bước tiếp + TTL cache ---------- */
  function buildDnsLookup(stage, block) {
    var pfx = prefix(block), nodes = block.nodes || [], modes = block.modes || [];
    var modeAt = 0, at = 0;
    var tabs = mk("div", "ls-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", block.title || "Chế độ phân giải DNS");
    stage.appendChild(tabs);
    var descEl = mk("div", "ls-sw__desc");
    stage.appendChild(descEl);
    var wrap = mk("div", "ls-flow ls-flow--dns");
    var nodeBtns = nodes.map(function (n) {
      var b = mk("button", "ls-flow__step");
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.appendChild(mk("span", "ls-flow__name", n.label || ""));
      if (n.sub) b.appendChild(mk("span", "ls-flow__sub", n.sub));
      wrap.appendChild(b);
      return b;
    });
    nodeBtns.forEach(function (b, i) { if (i) wrap.insertBefore(mk("span", "ls-flow__arrow", "→"), b); });
    stage.appendChild(wrap);
    var show = makePanel(stage);
    var nav = flowNav(stage, pfx, function (d) { go(at + d); });
    var tabBtns = modes.map(function (m, i) {
      var b = mk("button", "ls-tabs__btn", m.label || ("Chế độ " + (i + 1)));
      b.type = "button";
      b.setAttribute("role", "tab");
      b.onclick = function () { setMode(i); };
      tabs.appendChild(b);
      return b;
    });
    function mode() { return modes[modeAt] || { steps: [] }; }
    function render() {
      var m = mode(), steps = m.steps || [];
      tabBtns.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === modeAt)); b.tabIndex = j === modeAt ? 0 : -1; });
      descEl.textContent = "";
      if (m.desc) descEl.appendChild(B.para(m.desc));
      var s = steps[at];
      nodeBtns.forEach(function (b, j) { var on = !!s && nodes[j] && nodes[j].id === s.node; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
      nav.count.textContent = "Bước " + (steps.length ? at + 1 : 0) + "/" + steps.length;
      nav.prev.disabled = at === 0;
      nav.next.disabled = at >= steps.length - 1;
      if (s) show({ name: s.title || "", desc: s.desc });
    }
    function go(i) { var steps = mode().steps || []; at = Math.max(0, Math.min(steps.length - 1, i)); render(); }
    function setMode(i) { modeAt = i; at = 0; render(); }
    if (block.note) stage.appendChild(protoBox(block.note, "DNS 53"));
    if (block.cache) stage.appendChild(protoBox(block.cache, "TTL cache"));
    if (modes.length) setMode(0);
  }
  B.interactive["dns-lookup"] = buildDnsLookup;

  /* ---------- 2.2.2 http-message: xem bản tin Request / Response, bấm từng dòng ---------- */
  function buildHttpMessage(stage, block) {
    var modes = block.modes || [], modeAt = 0, lineBtns = [];
    var tabs = mk("div", "ls-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", block.title || "Loại bản tin HTTP");
    stage.appendChild(tabs);
    var msg = mk("ol", "ls-hmsg");
    stage.appendChild(msg);
    var show = makePanel(stage);
    var tabBtns = modes.map(function (m, i) {
      var b = mk("button", "ls-tabs__btn", m.label || ("Bản tin " + (i + 1)));
      b.type = "button";
      b.setAttribute("role", "tab");
      b.onclick = function () { setMode(i); };
      tabs.appendChild(b);
      return b;
    });
    function select(i) {
      var line = (modes[modeAt].lines || [])[i];
      if (!line) return;
      lineBtns.forEach(function (b, j) { b.classList.toggle("is-active", j === i); b.setAttribute("aria-pressed", String(j === i)); });
      show({ name: (line.tag || "") + (line.blank ? "" : " — " + line.text), desc: line.desc || "" });
    }
    function render() {
      var m = modes[modeAt] || { lines: [] };
      tabBtns.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === modeAt)); b.tabIndex = j === modeAt ? 0 : -1; });
      msg.textContent = "";
      lineBtns = [];
      (m.lines || []).forEach(function (line, i) {
        var li = mk("li", "ls-hmsg__row");
        var b = mk("button", "ls-hmsg__line" + (line.blank ? " is-blank" : "") + (line.muted ? " is-muted" : ""));
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.appendChild(mk("code", "ls-hmsg__text", line.blank ? "(dòng trống)" : (line.text || "")));
        if (line.tag) b.appendChild(mk("span", "ls-hmsg__tag", line.tag));
        b.onclick = function () { select(i); };
        li.appendChild(b);
        msg.appendChild(li);
        lineBtns.push(b);
      });
      if (lineBtns.length) select(0);
    }
    function setMode(i) { modeAt = i; render(); }
    if (modes.length) setMode(0);
  }
  B.interactive["http-message"] = buildHttpMessage;

  /* ---------- 2.2.4 http-timing: Lab N đối tượng & RTT — Non-persistent (2+2N) vs Persistent (2+N) ---------- */
  function buildHttpTiming(stage, block) {
    var pfx = prefix(block), lab = block.lab || {}, d = lab.defaults || { N: 3, RTT: 100 };
    function grp(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
    var box = mk("div", "ls-lab");
    box.innerHTML = '<div class="ls-lab__grid">' +
      '<label class="ls-calc__field">Số đối tượng con N<input id="' + pfx + 'ht-n" type="number" min="1" max="50" step="1" value="' + (d.N || 3) + '"></label>' +
      '<label class="ls-calc__field">RTT (ms)<input id="' + pfx + 'ht-rtt" type="number" min="1" max="5000" step="10" value="' + (d.RTT || 100) + '"></label></div>' +
      '<div class="ls-prob__hint"><span>' + esc(lab.hint || "Thử đổi số đối tượng N và RTT") + "</span></div>" +
      '<div id="' + pfx + 'ht-desc"></div>' +
      '<div class="ls-prob__formula">' + esc(lab.formula || "Non-persistent: (2 + 2N) RTT  ·  Persistent: (2 + N) RTT") + "</div>" +
      '<div class="ls-results">' +
      '<div class="ls-result ls-result--circuit"><h5>Non-persistent — mỗi đối tượng 2 RTT</h5><b class="ls-result__big" id="' + pfx + 'ht-out-a"></b><p id="' + pfx + 'ht-note-a"></p></div>' +
      '<div class="ls-result ls-result--packet"><h5>Persistent — mỗi đối tượng 1 RTT</h5><b class="ls-result__big" id="' + pfx + 'ht-out-b"></b><p id="' + pfx + 'ht-note-b"></p></div></div>' +
      '<div class="ls-bar"><div class="ls-bar__head" id="' + pfx + 'ht-head"></div><div class="ls-bar__track"><i class="ls-bar__seg" id="' + pfx + 'ht-seg-a"></i><i class="ls-bar__seg is-alt" id="' + pfx + 'ht-seg-b"></i></div>' +
      '<div class="ls-bar__legend"><span id="' + pfx + 'ht-leg-a"></span><span id="' + pfx + 'ht-leg-b"></span></div></div>' +
      '<p class="ls-prob__note" id="' + pfx + 'ht-note"></p>';
    stage.appendChild(box);
    var $ = function (s) { return box.querySelector("#" + pfx + s); };
    function calc() {
      var N = Math.max(1, Math.min(50, Math.round(+$("ht-n").value || 1)));
      var RTT = Math.max(1, +$("ht-rtt").value || 100);
      var nonRtt = 2 + 2 * N, perRtt = 2 + N;
      var nonMs = nonRtt * RTT, perMs = perRtt * RTT;
      var desc = $("ht-desc"); desc.textContent = "";
      B.appendRich(desc, String(lab.desc || "").replace(/\{\{rtt\}\}/g, grp(RTT)).replace(/\{\{n\}\}/g, N));
      $("ht-out-a").textContent = grp(nonMs) + " ms";
      $("ht-out-b").textContent = grp(perMs) + " ms";
      $("ht-note-a").textContent = "(" + nonRtt + " RTT × " + grp(RTT) + " ms)";
      $("ht-note-b").textContent = "(" + perRtt + " RTT × " + grp(RTT) + " ms)";
      $("ht-seg-a").style.flexGrow = String(nonRtt);
      $("ht-seg-b").style.flexGrow = String(perRtt);
      $("ht-leg-a").innerHTML = '<i class="ls-bar__swatch"></i>Non-persistent: ' + grp(nonMs) + " ms (100%)";
      $("ht-leg-b").innerHTML = '<i class="ls-bar__swatch is-alt"></i>Persistent: ' + grp(perMs) + " ms (" + Math.round(perMs / nonMs * 100) + "%)";
      $("ht-head").textContent = "Persistent tiết kiệm " + (100 - Math.round(perMs / nonMs * 100)) + "% thời gian với N = " + N + " đối tượng";
      $("ht-note").textContent = lab.note || "";
    }
    $("ht-n").addEventListener("input", calc);
    $("ht-rtt").addEventListener("input", calc);
    calc();
    if (block.cookie) stage.appendChild(protoBox(block.cookie, "Cookie"));
    if (block.cache) stage.appendChild(protoBox(block.cache, "Web cache"));
  }
  B.interactive["http-timing"] = buildHttpTiming;

  /* ---------- 2.4.2 flashcards: bộ thẻ lật nhanh 8 giao thức tầng ứng dụng (l9) ---------- */
  function buildFlashcards(stage, block) {
    var pfx = prefix(block), all = (block.cards || []).slice();
    var sid = ((window.NetWizAuth && window.NetWizAuth.getSession()) || {}).id;
    var me = /^u\d+$/.test(sid) ? sid : "guest";
    var key = "netwiz_lesson_flash_" + me;
    var known = {};
    try { known = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { known = {}; }
    function saveKnown() { try { localStorage.setItem(key, JSON.stringify(known)); } catch (e) { /* bỏ qua */ } }

    var box = mk("div", "ls-fc");
    stage.appendChild(box);
    // bộ lọc
    var bar = mk("div", "ls-fc__bar");
    var tabs = mk("div", "ls-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Lọc thẻ theo giao vận");
    var filters = [["all", "Tất cả"], ["TCP", "TCP"], ["UDP", "UDP"]];
    var tabBtns = filters.map(function (f) {
      var b = mk("button", "ls-tabs__btn", f[1]);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.onclick = function () { filter = f[0]; at = 0; flipped = false; applyFilter(); render(); };
      tabs.appendChild(b);
      return b;
    });
    bar.appendChild(tabs);
    var knownCount = mk("span", "ls-fc__known");
    knownCount.id = pfx + "fc-known";
    bar.appendChild(knownCount);
    box.appendChild(bar);

    // thẻ
    var card = mk("button", "ls-fc__card");
    card.type = "button";
    card.id = pfx + "fc-card";
    box.appendChild(card);

    // điều khiển
    var nav = mk("div", "ls-fc__nav");
    var prev = mk("button", "ls-btn-soft", "← Trước"); prev.type = "button";
    var counter = mk("span", "ls-fc__count"); counter.id = pfx + "fc-count";
    var next = mk("button", "ls-btn-soft", "Sau →"); next.type = "button";
    var shuf = mk("button", "ls-btn-soft", "Xáo trộn"); shuf.type = "button";
    var knowBtn = mk("button", "ls-btn-soft ls-fc__know", "Đánh dấu đã nhớ"); knowBtn.type = "button";
    nav.appendChild(prev); nav.appendChild(counter); nav.appendChild(next); nav.appendChild(shuf); nav.appendChild(knowBtn);
    box.appendChild(nav);

    var filter = "all", list = all.slice(), at = 0, flipped = false;
    function applyFilter() { list = all.filter(function (c) { return filter === "all" || c.transport === filter; }); if (at >= list.length) at = 0; }
    function shuffle() {
      for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = list[i]; list[i] = list[j]; list[j] = t; }
      at = 0; flipped = false;
    }
    function render() {
      if (!list.length) {
        card.textContent = "";
        card.appendChild(mk("span", "ls-fc__hint", "Không có thẻ nào trong nhóm này."));
        counter.textContent = "0/0"; prev.disabled = true; next.disabled = true; knowBtn.disabled = true;
        return;
      }
      if (at >= list.length) at = 0;
      var c = list[at];
      tabBtns.forEach(function (b, j) { b.setAttribute("aria-selected", String(filters[j][0] === filter)); b.tabIndex = filters[j][0] === filter ? 0 : -1; });
      var nKnown = all.filter(function (x) { return known[x.id]; }).length;
      knownCount.textContent = "Đã nhớ: " + nKnown + "/" + all.length;
      card.textContent = "";
      card.classList.toggle("is-flipped", flipped);
      card.classList.toggle("is-known", !!known[c.id]);
      card.setAttribute("aria-pressed", String(flipped));
      card.setAttribute("aria-label", c.name + (flipped ? " — mặt sau: cổng " + c.port + ", " + c.transport + ". Bấm để lật lại" : " — bấm để lật thẻ"));
      if (!flipped) {
        var f = mk("span", "ls-fc__face ls-fc__front");
        f.appendChild(mk("span", "ls-fc__idx", "Thẻ " + (at + 1) + "/" + list.length + (known[c.id] ? " · ✓ đã nhớ" : "")));
        f.appendChild(mk("b", "ls-fc__name", c.name || ""));
        f.appendChild(mk("span", "ls-fc__full", c.fullName || ""));
        f.appendChild(mk("span", "ls-fc__hint", "↻ Bấm để lật thẻ"));
        card.appendChild(f);
      } else {
        var bk = mk("span", "ls-fc__face ls-fc__back");
        bk.appendChild(mk("span", "ls-fc__idx", "Thẻ " + (at + 1) + "/" + list.length + " · " + (c.name || "") + (known[c.id] ? " · ✓ đã nhớ" : "")));
        bk.appendChild(mk("span", "ls-fc__full", c.fullName || ""));
        var line = mk("span", "ls-fc__ports");
        line.appendChild(mk("b", "ls-fc__port", "Cổng: " + (c.port || "—")));
        line.appendChild(mk("span", "ls-tag ls-tag--" + (c.transport === "UDP" ? "amber" : "blue"), c.transport || "—"));
        bk.appendChild(line);
        bk.appendChild(mk("span", "ls-fc__desc", c.desc || ""));
        bk.appendChild(mk("span", "ls-fc__hint", "↻ Bấm để lật lại"));
        card.appendChild(bk);
      }
      counter.textContent = "Thẻ " + (at + 1) + "/" + list.length;
      prev.disabled = list.length < 2;
      next.disabled = list.length < 2;
      knowBtn.disabled = false;
      knowBtn.classList.toggle("is-on", !!known[c.id]);
      knowBtn.textContent = known[c.id] ? "✓ Đã nhớ (bấm để bỏ)" : "Đánh dấu đã nhớ";
      knowBtn.setAttribute("aria-pressed", String(!!known[c.id]));
    }
    card.onclick = function () { flipped = !flipped; render(); };
    prev.onclick = function () { at = (at - 1 + list.length) % list.length; flipped = false; render(); };
    next.onclick = function () { at = (at + 1) % list.length; flipped = false; render(); };
    shuf.onclick = function () { shuffle(); render(); };
    knowBtn.onclick = function () { var c = list[at]; if (!c) return; if (known[c.id]) delete known[c.id]; else known[c.id] = true; saveKnown(); render(); };
    applyFilter();
    render();
  }
  B.interactive["flashcards"] = buildFlashcards;
})();
