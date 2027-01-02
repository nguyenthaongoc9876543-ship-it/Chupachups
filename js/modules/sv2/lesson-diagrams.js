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

  /* =====================================================================
     Khối minh họa Chương 3 – Tầng giao vận (l10 · l11 · l12 · l13 · l14)
     Tất cả dựng bằng HTML/CSS flex/grid → mobile 390px tự co, không cuộn ngang.
     ===================================================================== */

  /* ---------- header-grid: lưới trường header 16/32-bit (UDP 8 byte, TCP 20 byte) ---------- */
  function buildHeaderGrid(stage, block) {
    var g = block.grid || {}, cols = g.cols || 8;
    var wrap = mk("div", "ls-hdr");
    // .ls-hdr là khung cuộn ngang (mobile), bên trong là .ls-hdr__inner (desktop co bình thường, ≤600px min-width 560px)
    var inner = mk("div", "ls-hdr__inner");
    wrap.appendChild(inner);
    if (g.topLabels && g.topLabels.length) {
      var top = mk("div", "ls-hdr__top");
      top.style.gridTemplateColumns = "repeat(" + g.topLabels.length + ", minmax(0, 1fr))";
      g.topLabels.forEach(function (t) { top.appendChild(mk("span", "", t)); });
      inner.appendChild(top);
    }
    var grid = mk("div", "ls-hdr__grid");
    grid.style.gridTemplateColumns = "repeat(" + cols + ", minmax(0, 1fr))";
    inner.appendChild(grid);
    var cells = [], tones = ["blue", "purple", "amber", "green"];
    (g.rows || []).forEach(function (row) {
      row.forEach(function (f) {
        var b = mk("button", "ls-hdr__cell hdr-t-" + tones[cells.length % tones.length]);
        b.type = "button";
        b.style.gridColumn = "span " + (f.span || 1);
        b.setAttribute("aria-pressed", "false");
        b.appendChild(mk("b", "", f.name || ""));
        if (f.sub) b.appendChild(mk("span", "", f.sub));
        grid.appendChild(b);
        cells.push({ b: b, f: f });
      });
    });
    stage.appendChild(wrap);
    var hdrHint = mk("p", "ls-hdr__hint", "← Vuốt ngang để xem thêm →");
    hdrHint.setAttribute("aria-hidden", "true");
    stage.appendChild(hdrHint);
    if (block.footnote) {
      var fn = mk("p", "ls-hdr__foot");
      B.appendRich(fn, block.footnote);
      stage.appendChild(fn);
    }
    var show = makePanel(stage);
    function select(i) {
      cells.forEach(function (c, j) { c.b.classList.toggle("is-active", j === i); c.b.setAttribute("aria-pressed", String(j === i)); });
      var f = cells[i].f;
      show({ name: (f.name || "") + (f.sub ? " (" + f.sub + ")" : ""), desc: (f.desc || "") + (f.example ? "\n• **Ví dụ:** " + f.example : "") });
    }
    cells.forEach(function (c, i) { c.b.onclick = function () { select(i); }; });
    if (cells.length) select(0);
  }
  B.interactive["header-grid"] = buildHeaderGrid;

  /* ---------- 3.1.2 mux-demux: UDP (IP đích + Port đích) vs TCP (bộ 4) ---------- */
  function buildMuxDemux(stage, block) {
    var modes = block.modes || [], modeAt = 0, segBtns = [], sockEls = [];
    var tabs = mk("div", "ls-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", block.title || "Chọn giao thức đa phân");
    stage.appendChild(tabs);
    var descEl = mk("div", "ls-sw__desc");
    stage.appendChild(descEl);
    stage.appendChild(mk("p", "ls-mux__label", "Segment đến máy nhận:"));
    var segBox = mk("div", "ls-mux__segs");
    stage.appendChild(segBox);
    stage.appendChild(mk("p", "ls-mux__label", "Socket của các tiến trình:"));
    var sockBox = mk("div", "ls-mux__socks");
    stage.appendChild(sockBox);
    var show = makePanel(stage);
    var tabBtns = modes.map(function (m, i) {
      var b = mk("button", "ls-tabs__btn", m.label || ("Chế độ " + (i + 1)));
      b.type = "button";
      b.setAttribute("role", "tab");
      b.onclick = function () { modeAt = i; render(); };
      tabs.appendChild(b);
      return b;
    });
    function select(i) {
      var m = modes[modeAt], seg = (m.segments || [])[i];
      if (!seg) return;
      segBtns.forEach(function (b, j) { b.classList.toggle("is-active", j === i); b.setAttribute("aria-pressed", String(j === i)); });
      sockEls.forEach(function (s) { s.classList.toggle("is-target", s.getAttribute("data-sock") === seg.socket); });
      var sock = (m.sockets || []).filter(function (s) { return s.id === seg.socket; })[0] || {};
      show({ name: "Tới: " + (sock.label || seg.socket), desc: "**Từ:** " + seg.from + " → **Đến:** " + seg.to + "\n" + (seg.note || "") });
    }
    function render() {
      var m = modes[modeAt] || {};
      tabBtns.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === modeAt)); b.tabIndex = j === modeAt ? 0 : -1; });
      descEl.textContent = "";
      if (m.rule) descEl.appendChild(B.para(m.rule));
      segBox.textContent = ""; sockBox.textContent = "";
      segBtns = []; sockEls = [];
      (m.sockets || []).forEach(function (sock) {
        var d = mk("div", "ls-mux__sock");
        d.setAttribute("data-sock", sock.id);
        d.appendChild(mk("b", "", sock.label || ""));
        if (sock.sub) d.appendChild(mk("span", "", sock.sub));
        sockBox.appendChild(d);
        sockEls.push(d);
      });
      (m.segments || []).forEach(function (seg, i) {
        var b = mk("button", "ls-mux__seg");
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.appendChild(mk("span", "ls-mux__from", seg.from));
        b.appendChild(mk("span", "ls-mux__arrow", "→"));
        b.appendChild(mk("span", "ls-mux__to", seg.to));
        b.onclick = function () { select(i); };
        segBox.appendChild(b);
        segBtns.push(b);
      });
      select(0);
    }
    if (modes.length) render();
  }
  B.interactive["mux-demux"] = buildMuxDemux;

  /* ---------- 3.2.3 udp-checksum: lab cộng gập carry + bù 1 ---------- */
  function buildUdpChecksum(stage, block) {
    var pfx = prefix(block), defs = block.defaults || ["4500", "003C", "1C46"], presets = block.presets || [];
    function hex4(n) { return "0x" + n.toString(16).toUpperCase().padStart(4, "0"); }
    var box = mk("div", "ls-lab");
    box.innerHTML = (presets.length ? '<div class="ls-lab__presets"><span>Chọn ví dụ:</span>' + presets.map(function (p, i) { return '<button type="button" class="ls-lab__preset" data-preset="' + i + '">' + esc(p.label) + "</button>"; }).join("") + "</div>" : "") +
      '<div class="ls-lab__grid ls-lab__grid--3">' + defs.map(function (w, i) {
        return '<label class="ls-calc__field">Từ 16-bit #' + (i + 1) + ' (hex)<input id="' + pfx + 'cs-w' + i + '" type="text" maxlength="4" value="' + esc(w) + '" spellcheck="false" autocomplete="off" aria-describedby="' + pfx + 'cs-note"></label>';
      }).join("") + "</div>" +
      '<div class="ls-prob__formula">Checksum = ~( tổng gập carry của các từ 16-bit )   ·   bên nhận cộng cả checksum phải ra 0xFFFF</div>' +
      '<ol class="ls-sum" id="' + pfx + 'cs-steps"></ol>' +
      '<div class="ls-results">' +
      '<div class="ls-result ls-result--packet"><h5>Checksum UDP (bù 1)</h5><b class="ls-result__big" id="' + pfx + 'cs-out"></b><p id="' + pfx + 'cs-verify"></p></div>' +
      '<div class="ls-result ls-result--circuit"><h5>Bên nhận cộng tất cả (kể cả checksum)</h5><b class="ls-result__big" id="' + pfx + 'cs-check"></b><p>Ra 0xFFFF → dữ liệu không lỗi; khác → bỏ datagram.</p></div></div>' +
      '<p class="ls-prob__note" id="' + pfx + 'cs-note"></p>';
    stage.appendChild(box);
    var $ = function (s) { return box.querySelector("#" + pfx + s); };
    function calc() {
      var words = defs.map(function (_, i) { return String($("cs-w" + i).value || "").trim().replace(/^0x/i, ""); });
      var nums = [], bad = false;
      words.forEach(function (w) { if (/^[0-9a-fA-F]{1,4}$/.test(w)) nums.push(parseInt(w, 16)); else bad = true; });
      var ol = $("cs-steps"); ol.textContent = "";
      function li(text) { var el = mk("li"); B.appendRich(el, text); ol.appendChild(el); }
      if (bad) {
        ol.appendChild(mk("li", "", "Mỗi ô nhập một số hex 1–4 chữ số (0000–FFFF)."));
        $("cs-out").textContent = "—"; $("cs-verify").textContent = ""; $("cs-check").textContent = "—";
        return;
      }
      var raw = nums.reduce(function (t, n) { return t + n; }, 0);
      var acc = raw, folds = [];
      while (acc > 0xFFFF) { var low = acc & 0xFFFF, hi = acc >>> 16; folds.push({ low: low, hi: hi, res: low + hi }); acc = low + hi; }
      var ck = (~acc) & 0xFFFF;
      var ver = acc + ck, vacc = ver, vfolds = [];
      while (vacc > 0xFFFF) { var l2 = vacc & 0xFFFF, h2 = vacc >>> 16; vfolds.push({ low: l2, hi: h2, res: l2 + h2 }); vacc = l2 + h2; }
      li("**Bước 1 —** Đổi các trường thành số 16-bit: " + nums.map(hex4).join(" + ") + ".");
      li("**Bước 2 —** Cộng tất cả: " + nums.map(hex4).join(" + ") + " = " + hex4(raw & 0xFFFF) + (raw > 0xFFFF ? " (kèm carry " + hex4(raw >>> 16) + ")" : " (không có carry)") + ".");
      if (folds.length) { li("**Bước 3 —** Cộng gập carry: một số 16-bit chỉ chứa " + hex4(0xFFFF) + ", nên lấy phần thấp cộng phần carry: " + folds.map(function (f) { return hex4(f.low) + " + " + hex4(f.hi) + " = " + hex4(f.res & 0xFFFF); }).join(" → ") + "."); }
      else li("**Bước 3 —** Tổng ≤ 0xFFFF nên không cần gập carry: kết quả là " + hex4(acc) + ".");
      li("**Bước 4 —** Lấy bù 1 (đảo từng bit): ~" + hex4(acc) + " = **" + hex4(ck) + "** — đây là checksum UDP.");
      li("**Kiểm tra —** Bên nhận cộng " + hex4(acc) + " + " + hex4(ck) + " = " + hex4(ver & 0xFFFF) + (ver > 0xFFFF ? " (có carry → gập: " + vfolds.map(function (f) { return hex4(f.low) + " + " + hex4(f.hi) + " = " + hex4(f.res & 0xFFFF); }).join(" → ") + ")" : "") + " → **" + hex4(vacc) + "** ✓.");
      $("cs-out").textContent = hex4(ck);
      $("cs-verify").textContent = "= ~(" + hex4(acc) + ")";
      $("cs-check").textContent = hex4(vacc);
      $("cs-check").parentNode.classList.toggle("is-ok", vacc === 0xFFFF);
      // đánh dấu preset khớp giá trị hiện tại
      box.querySelectorAll(".ls-lab__preset").forEach(function (b) {
        var p = presets[+b.getAttribute("data-preset")];
        b.classList.toggle("is-on", p && p.words.join(",").toUpperCase() === words.map(function (w) { return w.toUpperCase(); }).join(","));
      });
    }
    defs.forEach(function (_, i) { $("cs-w" + i).addEventListener("input", calc); });
    box.querySelectorAll(".ls-lab__preset").forEach(function (b) {
      b.onclick = function () {
        var p = presets[+b.getAttribute("data-preset")];
        if (!p) return;
        p.words.forEach(function (w, i) { if ($("cs-w" + i)) $("cs-w" + i).value = w; });
        calc();
      };
    });
    $("cs-note").textContent = block.note || "";
    calc();
  }
  B.interactive["udp-checksum"] = buildUdpChecksum;

  /* ---------- 3.3.2 tcp-handshake: 3 bước mở kết nối + 4 bước đóng, trạng thái Client/Server ---------- */
  function buildTcpHandshake(stage, block) {
    var pfx = prefix(block), modes = block.modes || [], modeAt = 0, at = 0;
    var tabs = mk("div", "ls-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", block.title || "Chế độ mô phỏng TCP");
    stage.appendChild(tabs);
    var descEl = mk("div", "ls-sw__desc");
    stage.appendChild(descEl);
    var states = mk("div", "ls-hs__states");
    var cliBox = mk("div", "ls-hs__peer ls-hs__peer--c");
    var srvBox = mk("div", "ls-hs__peer ls-hs__peer--s");
    states.appendChild(cliBox); states.appendChild(srvBox);
    stage.appendChild(states);
    var msgBox = mk("div", "ls-hs__msg");
    stage.appendChild(msgBox);
    var show = makePanel(stage);
    var nav = flowNav(stage, pfx, function (d) { go(at + d); });
    var reset = mk("button", "ls-btn-soft", "↺ Chơi lại");
    reset.type = "button";
    reset.onclick = function () { go(0); };
    nav.prev.parentNode.appendChild(reset);
    var tabBtns = modes.map(function (m, i) {
      var b = mk("button", "ls-tabs__btn", m.label || ("Chế độ " + (i + 1)));
      b.type = "button";
      b.setAttribute("role", "tab");
      b.onclick = function () { modeAt = i; at = 0; render(); };
      tabs.appendChild(b);
      return b;
    });
    function render() {
      var m = modes[modeAt] || { steps: [] }, steps = m.steps || [], s = steps[at] || {};
      tabBtns.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === modeAt)); b.tabIndex = j === modeAt ? 0 : -1; });
      descEl.textContent = "";
      if (m.desc) descEl.appendChild(B.para(m.desc));
      nav.count.textContent = "Bước " + (steps.length ? at + 1 : 0) + "/" + steps.length;
      nav.prev.disabled = at === 0;
      nav.next.disabled = at >= steps.length - 1;
      msgBox.className = "ls-hs__msg " + (s.dir === "s2c" ? "is-s2c" : "is-c2s");
      msgBox.textContent = "";
      msgBox.appendChild(mk("small", "", s.dir === "s2c" ? "Server → Client" : "Client → Server"));
      msgBox.appendChild(mk("b", "", s.label || ""));
      cliBox.textContent = ""; cliBox.appendChild(mk("small", "", "Trạng thái Client")); cliBox.appendChild(mk("b", "", s.client || "—"));
      srvBox.textContent = ""; srvBox.appendChild(mk("small", "", "Trạng thái Server")); srvBox.appendChild(mk("b", "", s.server || "—"));
      show({ name: s.label || "", desc: s.desc || "" });
    }
    function go(i) { var steps = ((modes[modeAt] || {}).steps) || []; at = Math.max(0, Math.min(steps.length - 1, i)); render(); }
    if (modes.length) render();
    if (block.note) stage.appendChild(protoBox({ title: "Ghi chú", text: block.note }, "Ghi chú"));
  }
  B.interactive["tcp-handshake"] = buildTcpHandshake;

  /* ---------- 3.4.2 cwnd-lab: mô phỏng cwnd TCP Reno (Slow Start, AIMD, Fast Recovery, Timeout) ---------- */
  function buildCwndLab(stage, block) {
    var pfx = prefix(block), init = block.initial || {};
    var DEF = { cwnd: init.cwnd || 1, ssthresh: init.ssthresh || 8 };
    var mss = init.mssBytes || 1460;
    var PHASE = { slow: "Slow Start — tăng gấp đôi mỗi RTT", avoid: "Congestion Avoidance — AIMD (+1 MSS/RTT)", fast: "Fast Recovery — vừa giảm nửa sau 3 Dup ACK" };
    var box = mk("div", "ls-lab");
    box.innerHTML = '<div class="ls-flow__nav ls-cwnd__ctrl">' +
      '<button type="button" class="ls-btn-soft" id="' + pfx + 'cwnd-step">Bước RTT tiếp →</button>' +
      '<button type="button" class="ls-btn-soft" id="' + pfx + 'cwnd-dupack">Giả lập 3 Dup ACK</button>' +
      '<button type="button" class="ls-btn-soft" id="' + pfx + 'cwnd-timeout">Giả lập Timeout</button>' +
      '<button type="button" class="ls-btn-soft" id="' + pfx + 'cwnd-reset">Đặt lại</button>' +
      '<span class="ls-flow__count" id="' + pfx + 'cwnd-count"></span></div>' +
      '<div class="ls-cwnd"><div class="ls-cwnd__chart" id="' + pfx + 'cwnd-chart"></div></div>' +
      '<div class="ls-results">' +
      '<div class="ls-result ls-result--packet"><h5>cwnd hiện tại</h5><b class="ls-result__big" id="' + pfx + 'cwnd-out"></b><p id="' + pfx + 'cwnd-out-b"></p></div>' +
      '<div class="ls-result ls-result--circuit"><h5>ssthresh &amp; trạng thái</h5><b class="ls-result__big" id="' + pfx + 'cwnd-ssth"></b><p id="' + pfx + 'cwnd-phase"></p></div></div>' +
      '<p class="ls-prob__note" id="' + pfx + 'cwnd-note"></p>';
    stage.appendChild(box);
    var $ = function (s) { return box.querySelector("#" + pfx + s); };
    var st;
    function reset() { st = { cwnd: DEF.cwnd, ssthresh: DEF.ssthresh, phase: "slow", pts: [{ cwnd: DEF.cwnd, tag: "start" }] }; render(); }
    function add(cwnd, tag) { st.cwnd = cwnd; st.pts.push({ cwnd: cwnd, tag: tag }); }
    function stepRtt() {
      if (st.phase === "slow") { var n = st.cwnd * 2; add(n, "rtt"); if (n >= st.ssthresh) st.phase = "avoid"; }
      else { add(st.cwnd + 1, "rtt"); st.phase = "avoid"; }
      render();
    }
    function dupAck() { st.ssthresh = Math.max(2, Math.floor(st.cwnd / 2)); add(st.ssthresh, "dupack"); st.phase = "fast"; render(); }
    function timeout() { st.ssthresh = Math.max(2, Math.floor(st.cwnd / 2)); add(1, "timeout"); st.phase = "slow"; render(); }
    function render() {
      var n = st.pts.length, top = Math.max.apply(null, st.pts.map(function (p) { return p.cwnd; }).concat([st.ssthresh, DEF.ssthresh, 4])) * 1.15;
      var W = 340, H = 190, L = 40, R = 12, T = 18, B = 28, pw = W - L - R, ph = H - T - B;
      function X(i) { return L + (n <= 1 ? 0 : i * (pw / (n - 1))); }
      function Y(v) { return T + ph - (v / top) * ph; }
      var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Biểu đồ cwnd theo bước: ' + st.pts.map(function (p) { return p.cwnd + " MSS"; }).join(", ") + '">';
      [0, Math.round(top / 2), Math.round(top)].forEach(function (t) {
        s += '<line class="ls-cwnd__grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '"/><text class="ls-cwnd__ax" x="' + (L - 5) + '" y="' + (Y(t) + 3).toFixed(1) + '" text-anchor="end">' + t + "</text>";
      });
      s += '<line class="ls-cwnd__axis" x1="' + L + '" x2="' + (W - R) + '" y1="' + (T + ph) + '" y2="' + (T + ph) + '"/>';
      s += '<line class="ls-cwnd__ssth" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(st.ssthresh).toFixed(1) + '" y2="' + Y(st.ssthresh).toFixed(1) + '"/><text class="ls-cwnd__ssth-t" x="' + (W - R) + '" y="' + (Y(st.ssthresh) - 4).toFixed(1) + '" text-anchor="end">ssthresh = ' + st.ssthresh + "</text>";
      if (n > 1) s += '<polyline class="ls-cwnd__line" points="' + st.pts.map(function (p, i) { return X(i).toFixed(1) + "," + Y(p.cwnd).toFixed(1); }).join(" ") + '"/>';
      st.pts.forEach(function (p, i) {
        s += '<circle class="ls-cwnd__dot is-' + p.tag + '" cx="' + X(i).toFixed(1) + '" cy="' + Y(p.cwnd).toFixed(1) + '" r="4"><title>Bước ' + i + ": cwnd = " + p.cwnd + " MSS</title></circle>";
      });
      s += '<text class="ls-cwnd__ax" x="' + L + '" y="' + (H - 8) + '">Bắt đầu</text><text class="ls-cwnd__ax" x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end">Bước ' + (n - 1) + "</text></svg>";
      var chart = $("cwnd-chart");
      chart.innerHTML = s;
      $("cwnd-out").textContent = st.cwnd + " MSS";
      $("cwnd-out-b").textContent = "= " + (st.cwnd * mss) + " byte (1 MSS = " + mss + " byte)";
      $("cwnd-ssth").textContent = st.ssthresh + " MSS";
      $("cwnd-phase").textContent = PHASE[st.phase] || "";
      $("cwnd-count").textContent = "Bước " + (n - 1);
      $("cwnd-note").textContent = block.legend || "";
    }
    $("cwnd-step").onclick = stepRtt;
    $("cwnd-dupack").onclick = dupAck;
    $("cwnd-timeout").onclick = timeout;
    $("cwnd-reset").onclick = reset;
    reset();
  }
  B.interactive["cwnd-lab"] = buildCwndLab;

  /* ---------- 3.4.4 rwnd-calc: rwnd = RcvBuffer − (LastByteRcvd − LastByteRead) + tốc độ ≈ rwnd/RTT ---------- */
  function buildRwndCalc(stage, block) {
    var pfx = prefix(block), d = block.defaults || {}, f = block.formulas || {};
    var fields = [
      ["rb", "RcvBuffer (byte)", d.RcvBuffer || 4096, 1],
      ["rcv", "LastByteRcvd (byte)", d.LastByteRcvd || 3000, 0],
      ["read", "LastByteRead (byte)", d.LastByteRead || 1000, 0],
      ["rtt", "RTT (ms)", d.RTT || 100, 1],
      ["mss", "MSS (byte)", d.MSS || 1460, 1]
    ];
    var box = mk("div", "ls-lab");
    box.innerHTML = '<div class="ls-lab__grid ls-lab__grid--3">' + fields.map(function (x) {
      return '<label class="ls-calc__field">' + esc(x[1]) + '<input id="' + pfx + 'rw-' + x[0] + '" type="number" min="' + x[3] + '" step="1" value="' + x[2] + '"></label>';
    }).join("") + "</div>" +
      '<div class="ls-prob__formula">' + esc(f.rwnd || "rwnd = RcvBuffer − (LastByteRcvd − LastByteRead)") + "</div>" +
      '<div class="ls-results">' +
      '<div class="ls-result ls-result--packet"><h5>Cửa sổ nhận rwnd</h5><b class="ls-result__big" id="' + pfx + 'rw-out"></b><p id="' + pfx + 'rw-note"></p></div>' +
      '<div class="ls-result ls-result--circuit"><h5>Tốc độ tối đa ≈ rwnd / RTT</h5><b class="ls-result__big" id="' + pfx + 'rw-rate"></b><p id="' + pfx + 'rw-rate-b"></p></div></div>' +
      '<p class="ls-prob__note" id="' + pfx + 'rw-foot"></p>';
    stage.appendChild(box);
    var $ = function (s) { return box.querySelector("#" + pfx + s); };
    function grp(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
    function dec(v, n) { return String(v).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
    function num2(v) { return (Math.round(v * 100) / 100).toFixed(2).replace(".", ","); }
    function calc() {
      var RB = +$("rw-rb").value, RCVD = +$("rw-rcv").value, READ = +$("rw-read").value, RTT = +$("rw-rtt").value, MSS = +$("rw-mss").value;
      var valid = RB > 0 && READ >= 0 && RCVD >= READ && RTT > 0 && MSS > 0;
      if (!valid) { $("rw-out").textContent = "—"; $("rw-note").textContent = "Cần RcvBuffer > 0, LastByteRcvd ≥ LastByteRead, RTT > 0, MSS > 0."; $("rw-rate").textContent = "—"; $("rw-rate-b").textContent = ""; return; }
      var used = RCVD - READ;
      var rwnd = Math.max(0, RB - used);
      $("rw-out").textContent = grp(rwnd) + " byte";
      $("rw-note").textContent = "= " + grp(RB) + " − (" + grp(RCVD) + " − " + grp(READ) + ") = " + grp(RB) + " − " + grp(used) + " · còn chỗ ≈ " + num2(rwnd / MSS) + " MSS" + (rwnd === 0 ? " → bộ đệm đầy: bên gửi phải dừng (zero window)" : "");
      var bps = rwnd / (RTT / 1000);   // byte/giây
      var rateTxt, rsub;
      if (rwnd === 0) { rateTxt = "0 byte/s"; rsub = "rwnd = 0 → chưa được gửi thêm byte nào."; }
      else {
        rateTxt = (bps >= 1e6 ? num2(bps / 1e6) + " MB/s" : num2(bps / 1e3) + " KB/s");
        rsub = "≈ " + dec(bps, 0) + " byte/s = " + (bps * 8 >= 1e6 ? num2(bps * 8 / 1e6) + " Mbps" : num2(bps * 8 / 1e3) + " kbps") + "  (rwnd " + grp(rwnd) + " byte / " + String(RTT / 1000).replace(".", ",") + " s)";
      }
      $("rw-rate").textContent = rateTxt;
      $("rw-rate-b").textContent = rsub;
      $("rw-foot").textContent = block.note || "";
    }
    fields.forEach(function (x) { $("rw-" + x[0]).addEventListener("input", calc); });
    calc();
  }
  B.interactive["rwnd-calc"] = buildRwndCalc;

  /* ---------- 3.5.2 encap-sim: đóng gói (↓) / giải gói (↑) với dải khối [MAC | IP | TCP/UDP | Data | FCS] ---------- */
  function buildEncapSim(stage, block) {
    var pfx = prefix(block), defs = block.blocks || [], dirs = block.directions || [], dirAt = 0, at = 0;
    var tabs = mk("div", "ls-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", block.title || "Chọn chiều mô phỏng");
    stage.appendChild(tabs);
    var descEl = mk("div", "ls-sw__desc");
    stage.appendChild(descEl);
    var strip = mk("div", "ls-encap ls-encap--sim");
    var row = mk("ul", "ls-encap__row");
    var boxEls = {};
    defs.forEach(function (b) {
      var li = mk("li", "ls-encap__box t-" + (b.tone || "blue"));
      li.appendChild(mk("b", "", b.label || ""));
      if (b.note) li.appendChild(mk("small", "", b.note));
      row.appendChild(li);
      boxEls[b.id] = li;
    });
    strip.appendChild(row);
    var pduEl = mk("p", "ls-encap__note ls-encap__pdu");
    strip.appendChild(pduEl);
    stage.appendChild(strip);
    var show = makePanel(stage);
    var nav = flowNav(stage, pfx, function (d) { go(at + d); });
    var reset = mk("button", "ls-btn-soft", "↺ Chơi lại");
    reset.type = "button";
    reset.onclick = function () { go(0); };
    nav.prev.parentNode.appendChild(reset);
    var tabBtns = dirs.map(function (d, i) {
      var b = mk("button", "ls-tabs__btn", d.label || ("Chiều " + (i + 1)));
      b.type = "button";
      b.setAttribute("role", "tab");
      b.onclick = function () { dirAt = i; at = 0; render(); };
      tabs.appendChild(b);
      return b;
    });
    function render() {
      var dir = dirs[dirAt] || { steps: [] }, steps = dir.steps || [], s = steps[at] || {};
      tabBtns.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === dirAt)); b.tabIndex = j === dirAt ? 0 : -1; });
      descEl.textContent = "";
      if (dir.desc) descEl.appendChild(B.para(dir.desc));
      nav.count.textContent = "Bước " + (steps.length ? at + 1 : 0) + "/" + steps.length;
      nav.prev.disabled = at === 0;
      nav.next.disabled = at >= steps.length - 1;
      // Xác định khối nào đang hiện / mới thêm / đã bị bóc
      var addedMode = steps.some(function (x) { return x.added !== undefined; }) && steps[0].added !== undefined;
      var present = {}, just = {}, gone = {};
      if (addedMode) {
        present.data = true;
        for (var k = 0; k <= at; k++) (steps[k].added || []).forEach(function (id) { present[id] = true; });
        (s.added || []).forEach(function (id) { just[id] = true; });
      } else {
        defs.forEach(function (b) { present[b.id] = true; });
        for (var m = 0; m <= at; m++) (steps[m].removed || []).forEach(function (id) { delete present[id]; gone[id] = true; });
        (s.removed || []).forEach(function (id) { just[id] = true; });
      }
      defs.forEach(function (b) {
        var el = boxEls[b.id];
        el.classList.toggle("is-hidden", !present[b.id]);
        el.classList.toggle("is-gone", !!gone[b.id]);
        el.classList.toggle("is-new", !!just[b.id]);
      });
      pduEl.textContent = "PDU hiện tại: " + (s.pdu || "—") + "  ·  " + (s.layer || "") + (s.title ? " — " + s.title : "");
      show({ name: (s.layer || "") + " — " + (s.title || ""), desc: s.desc || "" });
    }
    function go(i) { var steps = ((dirs[dirAt] || {}).steps) || []; at = Math.max(0, Math.min(steps.length - 1, i)); render(); }
    if (dirs.length) render();
  }
  B.interactive["encap-sim"] = buildEncapSim;

  /* ---------- 4.1.2 IPv4/CIDR analyzer ---------- */
  function buildIpCidrLab(stage, block) {
    var pfx = prefix(block), defaults = block.defaults || { ip: "192.168.1.10", prefix: 24 }, presets = block.presets || [];
    var box = mk("div", "ls-lab ls-iplab");
    box.innerHTML = '<div class="ls-lab__presets"><span>Ví dụ nhanh:</span>' + presets.map(function (p, i) { return '<button type="button" class="ls-lab__preset" data-preset="' + i + '">' + esc(p.label) + '</button>'; }).join("") + '</div>' +
      '<div class="ls-lab__grid ls-lab__grid--3"><label class="ls-calc__field">Địa chỉ IPv4<input id="' + pfx + 'ip" type="text" value="' + esc(defaults.ip) + '" inputmode="decimal" autocomplete="off" spellcheck="false"></label><label class="ls-calc__field">Prefix CIDR<input id="' + pfx + 'prefix" type="number" min="0" max="32" value="' + defaults.prefix + '"></label><button type="button" class="ls-btn-soft ls-iplab__apply" id="' + pfx + 'apply">Phân tích địa chỉ</button></div>' +
      '<div class="ls-iplab__status" id="' + pfx + 'status" aria-live="polite"></div><div class="ls-iplab__bits" id="' + pfx + 'bits"></div>' +
      '<div class="ls-results"><div class="ls-result ls-result--packet"><h5>Subnet Mask thập phân</h5><b class="ls-result__big" id="' + pfx + 'mask"></b><p id="' + pfx + 'mask-b"></p></div><div class="ls-result ls-result--circuit"><h5>Phân loại địa chỉ</h5><b class="ls-result__big" id="' + pfx + 'class"></b><p id="' + pfx + 'private"></p></div></div>';
    stage.appendChild(box);
    var $ = function (s) { return box.querySelector("#" + pfx + s); };
    function parseIp(v) { var a = String(v || "").trim().split("."); if (a.length !== 4 || a.some(function (x) { return !/^\d+$/.test(x) || +x < 0 || +x > 255; })) return null; return a.map(Number); }
    function bits(n, len) { var s = Number(n).toString(2); return "0".repeat(len - s.length) + s; }
    function maskFor(n) { return [0, 1, 2, 3].map(function (i) { var r = n - i * 8; return r >= 8 ? 255 : r <= 0 ? 0 : 256 - Math.pow(2, 8 - r); }); }
    function renderBits(ip, mask, n) {
      var wrap = $("bits"); wrap.textContent = "";
      var legend = mk("div", "ls-iplab__legend"); legend.innerHTML = '<span class="is-net">Phần mạng (' + n + ' bit)</span><span class="is-host">Phần host (' + (32 - n) + ' bit)</span>'; wrap.appendChild(legend);
      [["IPv4", ip], ["Mask", mask]].forEach(function (row) {
        var line = mk("div", "ls-iplab__bitrow"); line.appendChild(mk("b", "", row[0]));
        row[1].forEach(function (oct, oi) { var group = mk("span", "ls-iplab__octet"); bits(oct, 8).split("").forEach(function (bit, bi) { var at = oi * 8 + bi; var s = mk("i", at < n ? "is-net" : "is-host", bit); group.appendChild(s); }); line.appendChild(group); if (oi < 3) line.appendChild(mk("em", "", ".")); });
        wrap.appendChild(line);
      });
      var net = ip.map(function (v, i) { return v & mask[i]; });
      var line = mk("div", "ls-iplab__bitrow is-network"); line.appendChild(mk("b", "", "AND")).appendChild(document.createTextNode(" ")); net.forEach(function (oct, oi) { var group = mk("span", "ls-iplab__octet"); bits(oct, 8).split("").forEach(function (bit, bi) { group.appendChild(mk("i", oi * 8 + bi < n ? "is-net" : "is-host", bit)); }); line.appendChild(group); if (oi < 3) line.appendChild(mk("em", "", ".")); }); wrap.appendChild(line);
    }
    function analyze() {
      var ip = parseIp($("ip").value), n = +$("prefix").value;
      if (!ip || !Number.isInteger(n) || n < 0 || n > 32) { $("status").textContent = "Hãy nhập IPv4 gồm 4 octet (0–255) và prefix từ /0 đến /32."; $("bits").textContent = ""; $("mask").textContent = "—"; $("mask-b").textContent = ""; $("class").textContent = "—"; $("private").textContent = ""; return; }
      var mask = maskFor(n), first = ip[0], cls = first < 128 ? "Lớp A" : first < 192 ? "Lớp B" : first < 224 ? "Lớp C" : first < 240 ? "Lớp D (multicast)" : "Lớp E";
      var privateName = ip[0] === 10 ? "Private RFC 1918 · 10.0.0.0/8" : ip[0] === 172 && ip[1] >= 16 && ip[1] <= 31 ? "Private RFC 1918 · 172.16.0.0/12" : ip[0] === 192 && ip[1] === 168 ? "Private RFC 1918 · 192.168.0.0/16" : ip[0] === 127 ? "Loopback · 127.0.0.0/8 (không phải RFC 1918)" : "Địa chỉ công cộng hoặc phạm vi đặc biệt";
      $("status").textContent = "Phân tích " + ip.join(".") + "/" + n + " — " + n + " bit mạng, " + (32 - n) + " bit host.";
      renderBits(ip, mask, n); $("mask").textContent = mask.join("."); $("mask-b").textContent = mask.map(function (x) { return bits(x, 8); }).join("."); $("class").textContent = cls; $("private").textContent = privateName;
    }
    $("apply").onclick = analyze; [$("ip"), $("prefix")].forEach(function (el) { el.addEventListener("keydown", function (e) { if (e.key === "Enter") analyze(); }); });
    box.querySelectorAll(".ls-lab__preset").forEach(function (b) { b.onclick = function () { var p = presets[+b.dataset.preset]; if (p) { $("ip").value = p.ip; $("prefix").value = p.prefix; analyze(); } }; }); analyze();
  }
  B.interactive["ip-cidr-lab"] = buildIpCidrLab;

  /* ---------- 4.2.2 subnet calculator ---------- */
  function buildSubnetCalc(stage, block) {
    var pfx = prefix(block), defaults = block.defaults || { ip: "192.168.1.10", prefix: 24 }, presets = block.presets || [];
    var box = mk("div", "ls-lab ls-subnet");
    box.innerHTML = '<div class="ls-lab__presets"><span>Đề mẫu:</span>' + presets.map(function (p, i) { return '<button type="button" class="ls-lab__preset" data-preset="' + i + '">' + esc(p.label) + '</button>'; }).join("") + '</div>' +
      '<div class="ls-lab__grid ls-lab__grid--3"><label class="ls-calc__field">Địa chỉ IPv4<input id="' + pfx + 'ip" type="text" value="' + esc(defaults.ip) + '" inputmode="decimal" autocomplete="off"></label><label class="ls-calc__field">Prefix CIDR<input id="' + pfx + 'prefix" type="number" min="0" max="32" value="' + defaults.prefix + '"></label><button type="button" class="ls-btn-soft ls-subnet__apply" id="' + pfx + 'apply">Tính subnet</button></div>' +
      '<p class="ls-prob__note" id="' + pfx + 'status" aria-live="polite"></p><div class="ls-subnet__and" id="' + pfx + 'and"></div><ul class="ls-subnet__outs" id="' + pfx + 'outs"></ul><button type="button" class="ls-btn-soft" id="' + pfx + 'toggle" aria-expanded="false">Hiện lời giải từng bước</button><ol class="ls-sum" id="' + pfx + 'steps" hidden></ol>';
    stage.appendChild(box);
    var $ = function (s) { return box.querySelector("#" + pfx + s); };
    function parseIp(v) { var a = String(v || "").trim().split("."); if (a.length !== 4 || a.some(function (x) { return !/^\d+$/.test(x) || +x < 0 || +x > 255; })) return null; return a.map(Number); }
    function maskFor(n) { return [0, 1, 2, 3].map(function (i) { var r = n - i * 8; return r >= 8 ? 255 : r <= 0 ? 0 : 256 - Math.pow(2, 8 - r); }); }
    function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
    function addr(n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join("."); }
    function uint(a) { return (((a[0] << 24) >>> 0) + (a[1] << 16) + (a[2] << 8) + a[3]) >>> 0; }
    function bits(n) { var s = n.toString(2); return "0".repeat(8 - s.length) + s; }
    function calc() {
      var ip = parseIp($("ip").value), n = +$("prefix").value;
      if (!ip || !Number.isInteger(n) || n < 0 || n > 32) { $("status").textContent = "Hãy nhập IPv4 hợp lệ và prefix từ /0 đến /32."; $("and").textContent = ""; $("outs").textContent = ""; $("steps").textContent = ""; return; }
      var mask = maskFor(n), ipN = uint(ip), maskN = uint(mask), netN = (ipN & maskN) >>> 0, total = Math.pow(2, 32 - n), bcN = (netN + total - 1) >>> 0, hosts = n === 31 ? 2 : n === 32 ? 1 : Math.max(0, total - 2), firstN = n >= 31 ? netN : (netN + 1) >>> 0, lastN = n >= 31 ? bcN : (bcN - 1) >>> 0;
      var idx = mask.findIndex(function (x) { return x !== 255; }); if (idx < 0) idx = 3; var step = 256 - mask[idx];
      $("status").textContent = "Đã tính " + ip.join(".") + "/" + n + "." + (n === 31 ? " /31 dùng 2 địa chỉ theo RFC 3021." : n === 32 ? " /32 đại diện một host duy nhất." : "");
      var and = $("and"); and.textContent = ""; [["IP", ip], ["Mask", mask], ["AND", [netN >>> 24, (netN >>> 16) & 255, (netN >>> 8) & 255, netN & 255]]].forEach(function (row) { var line = mk("div", "ls-subnet__and-row"); line.appendChild(mk("b", "", row[0])); row[1].forEach(function (o, i) { line.appendChild(mk("span", "", bits(o))); if (i < 3) line.appendChild(mk("em", "", ".")); }); and.appendChild(line); });
      var outs = [["Network", addr(netN)], ["First Host", addr(firstN)], ["Last Host", addr(lastN)], ["Broadcast", addr(bcN)], ["Tổng IP", fmt(total)], ["Host khả dụng", fmt(hosts)], ["Bước nhảy (block size)", fmt(step) + " tại octet " + (idx + 1)]]; $("outs").textContent = ""; outs.forEach(function (r) { var li = mk("li", ""); li.appendChild(mk("small", "", r[0])); li.appendChild(mk("b", "", r[1])); $("outs").appendChild(li); });
      var steps = ["**Bước 1:** /" + n + " → subnet mask " + mask.join(".") + ".", "**Bước 2:** Octet quyết định là octet " + (idx + 1) + "; bước nhảy = 256 − " + mask[idx] + " = **" + step + "**.", "**Bước 3:** IP rơi vào khối " + addr(netN) + " → " + addr(bcN) + "; Network giữ bit mạng, Broadcast đặt toàn bộ bit host = 1.", "**Bước 4:** Tổng IP = 2^{" + (32 - n) + "} = " + fmt(total) + "; Host khả dụng = " + (n === 31 ? "2 theo RFC 3021" : n === 32 ? "1" : fmt(total) + " − 2 = " + fmt(hosts)) + "."]; $("steps").textContent = ""; steps.forEach(function (x) { var li = mk("li"); B.appendRich(li, x); $("steps").appendChild(li); });
    }
    $("apply").onclick = calc; [$("ip"), $("prefix")].forEach(function (el) { el.addEventListener("keydown", function (e) { if (e.key === "Enter") calc(); }); });
    $("toggle").onclick = function () { var on = $("steps").hidden; $("steps").hidden = !on; $("toggle").setAttribute("aria-expanded", String(on)); $("toggle").textContent = on ? "Ẩn lời giải từng bước" : "Hiện lời giải từng bước"; };
    box.querySelectorAll(".ls-lab__preset").forEach(function (b) { b.onclick = function () { var p = presets[+b.dataset.preset]; if (p) { $("ip").value = p.ip; $("prefix").value = p.prefix; calc(); } }; }); calc();
  }
  B.interactive["subnet-calc"] = buildSubnetCalc;

  /* ---------- 4.3.2 NAT/PAT simulator ---------- */
  function buildNatSim(stage, block) {
    var pfx = prefix(block), hosts = block.hosts || [], server = block.server || { ip: "203.0.113.80", port: 80, label: "Web server" }, wan = block.wanIp || "203.0.113.5", nextPort = block.portStart || 40001, entries = [], active = null;
    var box = mk("div", "ls-nat");
    box.innerHTML = '<div class="ls-nat__scene"><div class="ls-nat__lan"><strong>LAN riêng</strong><div class="ls-nat__hosts"></div></div><div class="ls-nat__router"><b>NAT/PAT Router</b><span>' + esc(wan) + '</span><small>Bảng dịch theo cổng</small></div><div class="ls-nat__server"><strong>Internet</strong><span>' + esc(server.ip + ":" + server.port) + '</span><small>' + esc(server.label) + '</small></div></div><div class="ls-nat__view" id="' + pfx + 'view" aria-live="polite"></div><div class="ls-nat__tablewrap"><table class="ls-table ls-nat__table"><thead><tr><th>Máy nội bộ</th><th>IP:Port sau NAT</th><th>Đích</th><th>Phản hồi</th></tr></thead><tbody id="' + pfx + 'rows"></tbody></table></div><button type="button" class="ls-btn-soft" id="' + pfx + 'reset">↺ Đặt lại mô phỏng</button><div id="' + pfx + 'panel"></div>';
    stage.appendChild(box);
    var $ = function (s) { return box.querySelector("#" + pfx + s); }, panel = $("panel");
    function showText(title, text) { panel.textContent = ""; var h = mk("h3", "", title); panel.appendChild(h); panel.appendChild(B.para(text)); }
    function render() {
      var hostBox = box.querySelector(".ls-nat__hosts"); hostBox.textContent = ""; hosts.forEach(function (h) { var b = mk("button", "ls-nat__host" + (active === h.id ? " is-active" : "")); b.type = "button"; b.dataset.host = h.id; b.appendChild(mk("b", "", h.label)); b.appendChild(mk("span", "", "Gửi gói →")); b.onclick = function () { send(h.id); }; hostBox.appendChild(b); });
      var rows = $("rows"); rows.textContent = ""; if (!entries.length) { var empty = document.createElement("tr"); empty.innerHTML = '<td colspan="4">Chưa có dòng NAT — bấm một máy LAN để gửi gói ra Internet.</td>'; rows.appendChild(empty); } else entries.forEach(function (e) { var tr = document.createElement("tr"); if (active === e.host.id) tr.className = "is-active"; tr.innerHTML = '<th>' + esc(e.host.label) + '</th><td><code>' + esc(wan + ":" + e.wanPort) + '</code></td><td><code>' + esc(server.ip + ":" + server.port) + '</code></td><td></td>'; var b = mk("button", "ls-btn-soft", "Web trả lời →"); b.type = "button"; b.onclick = function () { reply(e); }; tr.lastElementChild.appendChild(b); rows.appendChild(tr); });
      var v = $("view"); if (!active) v.textContent = "Bấm từng máy LAN để quan sát NAT đổi IP nguồn và cổng nguồn."; else { var e = entries.filter(function (x) { return x.host.id === active; })[0], h = e.host; v.textContent = e.replied ? "Internet: " + server.ip + ":" + server.port + " → " + wan + ":" + e.wanPort + "  ⇒  LAN: " + h.label : "LAN: " + h.label + " → " + server.ip + ":" + server.port + "  ⇒  Internet: " + wan + ":" + e.wanPort + " → " + server.ip + ":" + server.port; }
    }
    function send(id) { var h = hosts.filter(function (x) { return x.id === id; })[0]; if (!h) return; var e = entries.filter(function (x) { return x.host.id === id; })[0]; if (!e) { e = { host: h, wanPort: nextPort++, replied: false }; entries.push(e); } e.replied = false; active = id; render(); showText("Gói đi qua NAT/PAT", "Router đổi Src " + h.label + " thành " + wan + ":" + e.wanPort + ". Dòng này được lưu để khi phản hồi quay về, router biết chuyển đúng cho máy nội bộ."); }
    function reply(e) { e.replied = true; active = e.host.id; render(); showText("Gói phản hồi được dịch ngược", "Web server gửi tới " + wan + ":" + e.wanPort + ". Router tra bảng PAT: cổng " + e.wanPort + " thuộc " + e.host.label + ", rồi đổi đích về đúng máy LAN."); }
    $("reset").onclick = function () { entries = []; nextPort = block.portStart || 40001; active = null; render(); panel.textContent = ""; }; render();
  }
  B.interactive["nat-sim"] = buildNatSim;

  /* ---------- 4.4.3 RIP vs OSPF route simulator ---------- */
  function buildRouteSim(stage, block) {
    var nodes = block.nodes || [], edges = block.edges || [], source = block.source || "r1", target = block.target || "r5", modes = [{ id: "rip", label: "RIP (ít hop nhất)" }, { id: "ospf", label: "OSPF (tổng cost nhỏ nhất)" }], at = 0;
    var tabs = mk("div", "ls-tabs"); tabs.setAttribute("role", "tablist"); stage.appendChild(tabs); var desc = mk("div", "ls-sw__desc"); stage.appendChild(desc); var svgBox = mk("div", "ls-rt__graph"); stage.appendChild(svgBox); var facts = mk("div", "ls-rt__facts"); stage.appendChild(facts); var show = makePanel(stage);
    function adj(id) { return edges.filter(function (e) { return e.a === id || e.b === id; }).map(function (e) { return { id: e.a === id ? e.b : e.a, edge: e }; }); }
    function findPath(weighted) { var dist = {}, prev = {}, q = nodes.map(function (n) { dist[n.id] = n.id === source ? 0 : Infinity; return n.id; }); while (q.length) { q.sort(function (a, b) { return dist[a] - dist[b]; }); var u = q.shift(); if (u === target) break; adj(u).forEach(function (x) { if (q.indexOf(x.id) < 0) return; var w = weighted ? x.edge.cost : 1, nd = dist[u] + w; if (nd < dist[x.id]) { dist[x.id] = nd; prev[x.id] = u; } }); } var path = [], cur = target; while (cur) { path.unshift(cur); if (cur === source) break; cur = prev[cur]; } return { path: path, metric: dist[target] }; }
    var rip = findPath(false), ospf = findPath(true);
    function edgeKey(a, b) { return [a, b].sort().join("-"); }
    function pathEdges(path) { var o = {}; for (var i = 1; i < path.length; i++) o[edgeKey(path[i - 1], path[i])] = true; return o; }
    var tabBtns = modes.map(function (m, i) { var b = mk("button", "ls-tabs__btn", m.label); b.type = "button"; b.setAttribute("role", "tab"); b.onclick = function () { at = i; render(); }; tabs.appendChild(b); return b; });
    function labelOf(id) { var nn = nodes.filter(function (x) { return x.id === id; })[0]; return nn ? nn.label : id; }
    function render() { var cur = at === 0 ? rip : ospf, pe = pathEdges(cur.path); tabBtns.forEach(function (b, i) { b.setAttribute("aria-selected", String(i === at)); b.tabIndex = i === at ? 0 : -1; }); desc.textContent = ""; desc.appendChild(B.para(at === 0 ? "RIP chọn đường có ít hop nhất: " + cur.path.map(labelOf).join(" → ") + " (" + cur.metric + " hop)." : "OSPF chạy Dijkstra và chọn tổng cost nhỏ nhất: " + cur.path.map(labelOf).join(" → ") + " (cost " + cur.metric + ").")); var w = 420, h = 220, s = '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Mô phỏng chọn đường RIP và OSPF">'; edges.forEach(function (e) { var a = nodes.filter(function (n) { return n.id === e.a; })[0], b = nodes.filter(function (n) { return n.id === e.b; })[0], on = pe[edgeKey(e.a, e.b)]; s += '<line class="ls-rt__edge' + (on ? ' is-path' : '') + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/><text class="ls-rt__cost' + (on ? ' is-path' : '') + '" x="' + ((a.x + b.x) / 2) + '" y="' + ((a.y + b.y) / 2 - 6) + '">' + e.cost + '</text>'; }); nodes.forEach(function (n) { var on = cur.path.indexOf(n.id) >= 0; s += '<g class="ls-rt__node' + (on ? ' is-path' : '') + (n.id === source ? ' is-source' : '') + (n.id === target ? ' is-target' : '') + '"><circle cx="' + n.x + '" cy="' + n.y + '" r="18"/><text class="ls-rt__label" x="' + n.x + '" y="' + (n.y + 4) + '" text-anchor="middle">' + esc(n.label) + '</text><text class="ls-rt__sub" x="' + n.x + '" y="' + (n.y + 31) + '" text-anchor="middle">' + esc(n.sub || '') + '</text></g>'; }); s += '</svg>'; svgBox.innerHTML = s; facts.innerHTML = '<b>So sánh nhanh:</b> RIP = ' + rip.path.map(labelOf).join(' → ') + ' · ' + rip.metric + ' hop · cost 8 &nbsp; | &nbsp; OSPF = ' + ospf.path.map(labelOf).join(' → ') + ' · cost ' + ospf.metric + ' (' + (ospf.path.length - 1) + ' hop).'; show({ name: at === 0 ? "RIP: ít hop nhất" : "OSPF: tổng cost nhỏ nhất", desc: at === 0 ? "RIP không biết chất lượng từng liên kết; nó coi mỗi liên kết là 1 hop nên chọn R1 → R2 → R5 dù tổng cost là 8." : "OSPF biết cost của các liên kết và dùng Dijkstra; đường R1 → R3 → R4 → R5 có 3 hop nhưng cost chỉ 3, nhanh hơn đường 2 hop có cost 8." }); }
    render();
  }
  B.interactive["route-sim"] = buildRouteSim;

  /* ---------- 4.5.2 subnet practice checker ---------- */
  function buildSubnetQuiz(stage, block) {
    var pfx = prefix(block), problems = block.problems || [], at = 0, tabs = mk("div", "ls-tabs"); tabs.setAttribute("role", "tablist"); stage.appendChild(tabs); var body = mk("div", "ls-qz"); stage.appendChild(body); var tabBtns = problems.map(function (p, i) { var b = mk("button", "ls-tabs__btn", p.label || p.id); b.type = "button"; b.setAttribute("role", "tab"); b.onclick = function () { at = i; render(); }; tabs.appendChild(b); return b; });
    function render() { var p = problems[at] || {}, key = pfx + "qz-"; tabBtns.forEach(function (b, i) { b.setAttribute("aria-selected", String(i === at)); b.tabIndex = i === at ? 0 : -1; }); body.innerHTML = '<p class="ls-qz__question">' + esc(p.question || (p.ip + "/" + p.prefix)) + '</p><div class="ls-qz__fields"><label class="ls-calc__field">Network<input id="' + key + 'net" placeholder="a.b.c.d" autocomplete="off"></label><label class="ls-calc__field">Broadcast<input id="' + key + 'bc" placeholder="a.b.c.d" autocomplete="off"></label><label class="ls-calc__field">Host khả dụng<input id="' + key + 'hosts" type="number" placeholder="Số host"></label></div><div class="ls-qz__actions"><button type="button" class="ls-btn-soft" id="' + key + 'check">Kiểm tra</button><button type="button" class="ls-btn-soft" id="' + key + 'clear">Xóa câu trả lời</button></div><div class="ls-qz__feedback" id="' + key + 'feedback" aria-live="polite"></div><ol class="ls-sum" id="' + key + 'steps" hidden></ol>'; var net = body.querySelector("#" + key + "net"), bc = body.querySelector("#" + key + "bc"), hs = body.querySelector("#" + key + "hosts"), feedback = body.querySelector("#" + key + "feedback"), steps = body.querySelector("#" + key + "steps"); body.querySelector("#" + key + "clear").onclick = function () { net.value = ""; bc.value = ""; hs.value = ""; feedback.textContent = ""; steps.hidden = true; steps.textContent = ""; }; body.querySelector("#" + key + "check").onclick = function () { var a = [String(net.value).trim(), String(bc.value).trim(), +hs.value], ok = [a[0] === p.network, a[1] === p.broadcast, a[2] === p.hosts]; feedback.textContent = ""; ["Network", "Broadcast", "Host khả dụng"].forEach(function (name, i) { var span = mk("span", ok[i] ? "is-right" : "is-wrong", (ok[i] ? "✓ " : "✗ ") + name); feedback.appendChild(span); }); feedback.appendChild(mk("b", "", ok.every(Boolean) ? "  Đúng cả 3 — rất tốt!" : "  Xem lại lời giải từng bước bên dưới.")); steps.hidden = false; steps.textContent = ""; (p.steps || []).forEach(function (x) { var li = mk("li"); B.appendRich(li, x); steps.appendChild(li); }); }; }
    render();
  }
  B.interactive["subnet-quiz"] = buildSubnetQuiz;


  /* ---------- 5.1.1 Ethernet II frame strip ---------- */
  function buildEthFrame(stage, block) {
    var pfx = prefix(block), fields = block.fields || [];
    var wrap = mk("div", "ls-eth");
    var row = mk("div", "ls-eth__row");
    wrap.appendChild(row);
    stage.appendChild(wrap);
    var cells = [], tones = ["purple", "blue", "blue", "amber", "green", "amber"];
    fields.forEach(function (f, i) {
      var b = mk("button", "ls-eth__cell eth-t-" + (f.tone || tones[i % tones.length]));
      b.type = "button";
      b.style.flex = (f.flex || 4) + " 1 0";
      b.setAttribute("aria-pressed", "false");
      b.appendChild(mk("b", "", f.name || ""));
      if (f.sub) b.appendChild(mk("span", "", f.sub));
      b.onclick = function () { select(i); };
      row.appendChild(b); cells.push(b);
    });
    if (block.footnote) { var fn = mk("p", "ls-eth__foot"); B.appendRich(fn, block.footnote); stage.appendChild(fn); }
    var show = makePanel(stage);
    function select(i) { cells.forEach(function (c, j) { c.classList.toggle("is-active", j === i); c.setAttribute("aria-pressed", String(j === i)); }); var f = fields[i] || {}; show({ name: (f.name || "") + (f.size ? " — " + f.size : ""), desc: (f.desc || "") + (f.example ? "\n• **Ví dụ:** " + f.example : "") }); }
    if (cells.length) select(0);
  }
  B.interactive["eth-frame"] = buildEthFrame;

  /* ---------- 5.1.3 CSMA/CD step simulation ---------- */
  function buildCsmaCd(stage, block) {
    var pfx = prefix(block), steps = block.steps || [], at = 0;
    var scene = mk("div", "ls-csma");
    scene.innerHTML = '<div class="ls-csma__stations"><div class="ls-csma__st is-a"><b>PC A</b><span>muốn gửi</span></div><div class="ls-csma__st is-b"><b>PC B</b><span>cũng muốn gửi</span></div></div><div class="ls-csma__bus"><i class="ls-csma__pkt"></i><i class="ls-csma__jam"></i></div><div class="ls-csma__msg" aria-live="polite"></div>';
    stage.appendChild(scene);
    var msg = scene.querySelector(".ls-csma__msg");
    var nav = flowNav(stage, pfx, function (d) { go(at + d); });
    var reset = mk("button", "ls-btn-soft", "↺ Chơi lại"); reset.type = "button";
    reset.onclick = function () { go(0); }; nav.prev.parentNode.appendChild(reset);
    var show = makePanel(stage);
    function render() {
      var s = steps[at] || {};
      nav.count.textContent = "Bước " + (steps.length ? at + 1 : 0) + "/" + steps.length;
      nav.prev.disabled = at === 0; nav.next.disabled = at >= steps.length - 1;
      scene.className = "ls-csma is-" + (s.state || "idle");
      msg.textContent = "";
      msg.appendChild(mk("b", "", s.title || "")); if (s.line) msg.appendChild(document.createTextNode(s.line));
      show({ name: s.title || "", desc: s.desc || "" });
    }
    function go(i) { at = Math.max(0, Math.min(steps.length - 1, i)); render(); }
    if (steps.length) render();
    if (block.note) stage.appendChild(protoBox(block.note, "Ghi chú"));
  }
  B.interactive["csma-cd"] = buildCsmaCd;

  /* ---------- 5.2.1 ARP resolution simulation ---------- */
  function buildArpSim(stage, block) {
    var pfx = prefix(block), hosts = block.hosts || [], steps = block.steps || [], at = 0;
    var scene = mk("div", "ls-arp");
    var hsBox = mk("div", "ls-arp__hosts"); scene.appendChild(hsBox);
    var msgBox = mk("div", "ls-arp__msg"); msgBox.setAttribute("aria-live", "polite"); scene.appendChild(msgBox);
    var cacheWrap = mk("div", "ls-arp__cachewrap");
    cacheWrap.innerHTML = '<b>ARP Cache của PC A</b><table class="ls-table ls-arp__cache"><thead><tr><th scope="col">IP</th><th scope="col">MAC</th><th scope="col">TTL</th></tr></thead><tbody></tbody></table>';
    scene.appendChild(cacheWrap);
    stage.appendChild(scene);
    var show = makePanel(stage);
    var nav = flowNav(stage, pfx, function (d) { go(at + d); });
    var reset = mk("button", "ls-btn-soft", "↺ Chơi lại"); reset.type = "button"; reset.onclick = function () { go(0); }; nav.prev.parentNode.appendChild(reset);
    function render() {
      var s = steps[at] || {};
      nav.count.textContent = "Bước " + (steps.length ? at + 1 : 0) + "/" + steps.length;
      nav.prev.disabled = at === 0; nav.next.disabled = at >= steps.length - 1;
      hsBox.textContent = "";
      hosts.forEach(function (h) {
        var d = mk("div", "ls-arp__host" + (s.from === h.id ? " is-sender" : "") + ((s.to === h.id || s.to === "all") && s.from !== h.id ? " is-target" : ""));
        d.appendChild(mk("b", "", h.name || h.id)); d.appendChild(mk("span", "", h.ip || "")); d.appendChild(mk("small", "", h.mac || ""));
        hsBox.appendChild(d);
      });
      msgBox.textContent = ""; msgBox.className = "ls-arp__msg" + (s.kind ? " is-" + s.kind : "");
      msgBox.appendChild(mk("small", "", s.label || "")); msgBox.appendChild(mk("b", "", s.msg || s.title || ""));
      var tb = cacheWrap.querySelector("tbody"); tb.textContent = "";
      if (s.kind === "cache") { var tr = document.createElement("tr"); tr.innerHTML = '<td>' + esc(s.cacheIp || "") + '</td><td>' + esc(s.cacheMac || "") + '</td><td>~ vài phút</td>'; tb.appendChild(tr); }
      else { var tr2 = document.createElement("tr"); tr2.innerHTML = '<td colspan="3">Chưa có mục nào cho ' + esc(block.targetIp || "") + '.</td>'; tb.appendChild(tr2); }
      show({ name: s.title || "", desc: s.desc || "" });
    }
    function go(i) { at = Math.max(0, Math.min(steps.length - 1, i)); render(); }
    if (steps.length) render();
    if (block.note) stage.appendChild(protoBox(block.note, "Ghi chú"));
  }
  B.interactive["arp-sim"] = buildArpSim;

  /* ---------- 5.2.2 Switch MAC learning vs Hub ---------- */
  function buildSwitchLearn(stage, block) {
    var pfx = prefix(block), hosts = block.hosts || [], macTable = {}, mode = 0, last = null;
    var tabs = mk("div", "ls-tabs"); tabs.setAttribute("role", "tablist"); stage.appendChild(tabs);
    var desc = mk("div", "ls-sw__desc"); stage.appendChild(desc);
    var scene = mk("div", "ls-swl"); scene.innerHTML = '<div class="ls-swl__btnrow"></div><div class="ls-swl__switch"></div><div class="ls-swl__msg" aria-live="polite"></div><div class="ls-swl__tablewrap"><table class="ls-table ls-swl__table"><thead><tr><th scope="col">MAC đã học</th><th scope="col">Cổng</th></tr></thead><tbody></tbody></table></div>';
    stage.appendChild(scene);
    var btnRow = scene.querySelector(".ls-swl__btnrow"), swBox = scene.querySelector(".ls-swl__switch"), msg = scene.querySelector(".ls-swl__msg");
    var modes = [{ id: "switch", label: "Switch — tự học bảng MAC" }, { id: "hub", label: "Hub — broadcast mọi cổng" }];
    var tabBtns = modes.map(function (m, i) { var b = mk("button", "ls-tabs__btn", m.label); b.type = "button"; b.setAttribute("role", "tab"); b.onclick = function () { mode = i; last = null; render(); }; tabs.appendChild(b); return b; });
    function clearAll() { macTable = {}; last = null; render(); }
    function send(fromId, toId) { var from = hosts.filter(function (h) { return h.id === fromId; })[0], to = hosts.filter(function (h) { return h.id === toId; })[0]; if (!from || !to) return; macTable[from.mac] = from.port; var known = macTable[to.mac]; last = { from: from, to: to, known: !!known, learned: from.mac, learnedPort: from.port }; render(); }
    function render() {
      tabBtns.forEach(function (b, i) { b.setAttribute("aria-selected", String(i === mode)); b.tabIndex = i === mode ? 0 : -1; });
      desc.textContent = ""; desc.appendChild(B.para(mode === 0 ? "Switch học địa chỉ MAC nguồn mỗi khi nhận khung. Chưa biết MAC đích thì **flood** ra mọi cổng (trừ cổng nhận); biết rồi thì **forward** đúng một cổng." : "Hub chỉ lặp lại tín hiệu ra **mọi cổng còn lại** — không có bảng MAC, mọi máy nhận chung một miền đụng độ."));
      btnRow.textContent = ""; msg.textContent = ""; msg.className = "ls-swl__msg";
      if (mode === 0) {
        [["pc1", "pc3", "Bước 1 — PC1 gửi khung tới PC3"], ["pc3", "pc1", "Bước 2 — PC3 trả lời PC1"], ["pc1", "pc3", "Bước 3 — PC1 gửi lại PC3"]].forEach(function (a) { var b = mk("button", "ls-btn-soft", a[2]); b.type = "button"; b.onclick = function () { send(a[0], a[1]); }; btnRow.appendChild(b); });
        var target = {}, flooded = false;
        if (last) { if (last.known) target[last.to.port] = true; else { flooded = true; hosts.forEach(function (h) { if (h.port !== last.from.port) target[h.port] = true; }); } }
        swBox.textContent = "";
        hosts.forEach(function (h) { var d = mk("div", "ls-swl__port" + (target[h.port] ? " is-recv" : "") + (last && last.from.port === h.port ? " is-src" : "") + (last && last.learnedPort === h.port ? " is-learned" : "")); d.setAttribute("data-port", String(h.port)); d.appendChild(mk("b", "", h.name)); d.appendChild(mk("span", "", "Port " + h.port + " · " + h.mac)); swBox.appendChild(d); });
        if (last) { msg.textContent = last.known ? "Forward: MAC " + last.to.mac + " đã có trong bảng (Port " + last.to.port + ") → switch chỉ gửi khung ra Port " + last.to.port + "." : "Flood: MAC đích " + last.to.mac + " chưa có trong bảng → switch gửi khung ra mọi cổng trừ Port " + last.from.port + ". Đồng thời học MAC nguồn " + last.learned + " ↔ Port " + last.learnedPort + "."; msg.className = "ls-swl__msg " + (flooded ? "is-flood" : "is-forward"); }
      } else {
        var b = mk("button", "ls-btn-soft", "PC1 gửi khung tới PC3 (qua Hub)"); b.type = "button"; b.onclick = function () { last = { from: hosts[0], to: hosts[2], hub: true }; render(); }; btnRow.appendChild(b);
        swBox.textContent = "";
        hosts.forEach(function (h) { var d = mk("div", "ls-swl__port" + (h.port !== 1 && last ? " is-recv" : "") + (h.port === 1 && last ? " is-src" : "")); d.setAttribute("data-port", String(h.port)); d.appendChild(mk("b", "", h.name)); d.appendChild(mk("span", "", "Port " + h.port + " · " + h.mac)); swBox.appendChild(d); });
        if (last) { msg.textContent = "Hub phát lại khung ra mọi cổng còn lại → PC2 cũng nhận dù khung không dành cho nó. Mọi máy dùng chung miền đụng độ."; msg.className = "ls-swl__msg is-flood"; }
      }
      var tb = scene.querySelector(".ls-swl__table tbody"); tb.textContent = "";
      if (mode === 0 && Object.keys(macTable).length) Object.keys(macTable).forEach(function (mac) { var tr = document.createElement("tr"); tr.innerHTML = "<td>" + esc(mac) + "</td><td>Port " + macTable[mac] + "</td>"; tb.appendChild(tr); });
      else { var tr2 = document.createElement("tr"); tr2.innerHTML = '<td colspan="2">' + (mode === 0 ? "Bảng MAC trống — bấm một bước gửi khung để switch học." : "Hub không có bảng MAC — luôn phát lại ra mọi cổng.") + "</td>"; tb.appendChild(tr2); }
    }
    var reset = mk("button", "ls-btn-soft", "↺ Đặt lại"); reset.type = "button"; reset.onclick = clearAll; stage.appendChild(reset);
    render();
  }
  B.interactive["switch-learn"] = buildSwitchLearn;

  /* ---------- 5.2.3 VLAN diagram (VLAN 10 / VLAN 20 / Access vs Trunk) ---------- */
  function buildVlanDiagram(stage, block) {
    var vlans = block.vlans || [], at = 0, tabs = mk("div", "ls-tabs"); tabs.setAttribute("role", "tablist"); stage.appendChild(tabs);
    var tabsDef = vlans.map(function (v) { return { id: "v" + v.id, label: v.label }; }).concat([{ id: "trunk", label: "Access vs Trunk (802.1Q)" }]);
    var body = mk("div", "ls-vlan"); stage.appendChild(body);
    var tabBtns = tabsDef.map(function (t, i) { var b = mk("button", "ls-tabs__btn", t.label); b.type = "button"; b.setAttribute("role", "tab"); b.onclick = function () { at = i; render(); }; tabs.appendChild(b); return b; });
    function hostBox(h, cls) { var d = mk("div", "ls-vlan__host " + (cls || "")); d.appendChild(mk("b", "", h.name)); if (h.ip) d.appendChild(mk("span", "", h.ip)); return d; }
    function render() {
      tabBtns.forEach(function (b, i) { b.setAttribute("aria-selected", String(i === at)); b.tabIndex = i === at ? 0 : -1; });
      body.textContent = "";
      if (at < vlans.length) {
        var v = vlans[at];
        body.appendChild(B.para("**" + v.label + "** — " + v.desc));
        var sw = mk("div", "ls-vlan__switch");
        vlans.forEach(function (o) { var lane = mk("div", "ls-vlan__lane" + (o.id === v.id ? " is-on" : "")); var hs = mk("div", "ls-vlan__hosts"); (o.hosts || []).forEach(function (h) { hs.appendChild(hostBox(h, o.id === v.id ? "t-" + (o.tone || "blue") : "is-dim")); }); var ports = mk("div", "ls-vlan__ports"); (o.ports || []).forEach(function (p, pi) { ports.appendChild(mk("span", "ls-vlan__port t-" + (o.tone || "blue") + (o.id === v.id ? " is-on" : " is-dim"), "Port " + (pi + 1))); }); var info = mk("span", "ls-vlan__id", "VLAN " + o.id); lane.appendChild(hs); lane.appendChild(ports); lane.appendChild(info); sw.appendChild(lane); });
        body.appendChild(sw);
        body.appendChild(B.para("Các cổng thuộc **VLAN " + v.id + "** chỉ chuyển khung trong VLAN đó — PC VLAN khác tại cùng switch **không thấy** nhau (khác miền broadcast) dù cắm chung một thiết bị."));
      } else {
        body.appendChild(B.para("**Access Port** nhận/đẩy khung **không gắn thẻ** cho một VLAN duy nhất. **Trunk Port** mang nhiều VLAN đi giữa 2 switch: mỗi khung cắm thêm **thẻ 802.1Q 4 byte** để biết khung thuộc VLAN nào."));
        var t = block.tag || [];
        var tagEl = mk("div", "ls-vlan__tag"); t.forEach(function (f) { var c = mk("div", "ls-vlan__tagf"); c.appendChild(mk("b", "", f.field)); c.appendChild(mk("span", "", f.bits)); c.appendChild(mk("small", "", f.note || "")); tagEl.appendChild(c); }); body.appendChild(tagEl);
        var tr = mk("div", "ls-vlan__links"); vlans.forEach(function (o) { var a = mk("div", "ls-vlan__linkrow t-" + (o.tone || "blue")); a.appendChild(mk("b", "", o.label)); a.appendChild(mk("span", "", "Access Port → Trunk gắn tag VLAN ID " + o.id)); tr.appendChild(a); }); body.appendChild(tr);
        if (block.note) body.appendChild(para2(block.note));
      }
    }
    function para2(note) { return protoBox(note, "Ghi chú"); }
    render();
  }
  B.interactive["vlan-diagram"] = buildVlanDiagram;

  /* ---------- 5.3.2 Wi-Fi: CSMA/CD vs CSMA/CA + hidden terminal & RTS/CTS ---------- */
  function buildWifiCsma(stage, block) {
    var pfx = prefix(block), modes = block.modes || [], modeAt = 0, at = 0;
    var tabs = mk("div", "ls-tabs"); tabs.setAttribute("role", "tablist"); stage.appendChild(tabs);
    var descEl = mk("div", "ls-sw__desc"); stage.appendChild(descEl);
    var pts = mk("div", "ls-wf__points"); stage.appendChild(pts);
    var msgBox = mk("div", "ls-wf__msg"); msgBox.setAttribute("aria-live", "polite"); stage.appendChild(msgBox);
    var nav = flowNav(stage, pfx, function (d) { go(at + d); });
    var reset = mk("button", "ls-btn-soft", "↺ Chơi lại"); reset.type = "button"; reset.onclick = function () { go(0); }; nav.prev.parentNode.appendChild(reset);
    var tabBtns = modes.map(function (m, i) { var b = mk("button", "ls-tabs__btn", m.label || ("Chế độ " + (i + 1))); b.type = "button"; b.setAttribute("role", "tab"); b.onclick = function () { modeAt = i; at = 0; render(); }; tabs.appendChild(b); return b; });
    function render() {
      var m = modes[modeAt] || {}; tabBtns.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === modeAt)); b.tabIndex = j === modeAt ? 0 : -1; });
      descEl.textContent = ""; if (m.desc) descEl.appendChild(B.para(m.desc));
      pts.textContent = "";
      if (m.points && m.points.length) { var ul = mk("ul", "ls-wf__list"); m.points.forEach(function (p) { var li = mk("li"); B.appendRich(li, p); ul.appendChild(li); }); pts.appendChild(ul); }
      var hasSteps = !!(m.steps && m.steps.length);
      msgBox.hidden = !hasSteps; nav.count.parentNode.hidden = !hasSteps;
      if (hasSteps) { var s = m.steps[at] || {}; nav.count.textContent = "Bước " + (at + 1) + "/" + m.steps.length; nav.prev.disabled = at === 0; nav.next.disabled = at >= m.steps.length - 1; msgBox.className = "ls-wf__msg " + (s.cls || ""); msgBox.textContent = ""; msgBox.appendChild(mk("small", "", s.dir || "")); msgBox.appendChild(mk("b", "", s.title || "")); if (s.line) msgBox.appendChild(document.createTextNode(s.line)); }
    }
    function go(i) { var st = (modes[modeAt] || {}).steps || []; at = Math.max(0, Math.min(st.length - 1, i)); render(); }
    render();
  }
  B.interactive["wifi-csma"] = buildWifiCsma;

  /* ---------- 5.4.2 Topology gallery (t1, t2, t3) ---------- */
  function buildTopologyGallery(stage, block) {
    var tops = block.topologies || [], at = 0;
    var tabs = mk("div", "ls-tabs"); tabs.setAttribute("role", "tablist"); stage.appendChild(tabs);
    var body = mk("div", "ls-topo"); stage.appendChild(body);
    var tabBtns = tops.map(function (t, i) { var b = mk("button", "ls-tabs__btn", t.label || t.id); b.type = "button"; b.setAttribute("role", "tab"); b.onclick = function () { at = i; render(); }; tabs.appendChild(b); return b; });
    function render() {
      var t = tops[at] || {}; tabBtns.forEach(function (b, i) { b.setAttribute("aria-selected", String(i === at)); b.tabIndex = i === at ? 0 : -1; });
      body.textContent = "";
      var desc = mk("div", "ls-sw__desc"); desc.appendChild(B.para("**" + (t.title || "") + "** — " + (t.desc || ""))); body.appendChild(desc);
      var nodes = t.nodes || [], links = t.links || [];
      if (nodes.length) {
        var minX = Math.min.apply(null, nodes.map(function (n) { return n.x; })), maxX = Math.max.apply(null, nodes.map(function (n) { return n.x; }));
        var minY = Math.min.apply(null, nodes.map(function (n) { return n.y; })), maxY = Math.max.apply(null, nodes.map(function (n) { return n.y; }));
        var W = 420, H = 220, padX = 42, padTop = 30, padBot = 40;
        function sx(x) { return maxX === minX ? W / 2 : padX + (x - minX) / (maxX - minX) * (W - padX * 2); }
        function sy(y) { return maxY === minY ? (H - 40) / 2 : padTop + (y - minY) / (maxY - minY) * (H - padTop - padBot); }
        var pos = {}; nodes.forEach(function (n) { pos[n.id] = { x: sx(n.x), y: sy(n.y) }; });
        var tones = { pc: "blue", switch: "purple", router: "amber", hub: "green", server: "purple" };
        var s = '<div class="ls-topo__graph"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Sơ đồ tô pô ' + esc(t.label || t.id) + '">';
        links.forEach(function (k) { var a = pos[k.from], b = pos[k.to]; if (a && b) s += '<line class="ls-topo__link" x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '"/>'; });
        nodes.forEach(function (n) { var p = pos[n.id], w = 66, h = 28; s += '<g class="ls-topo__node tp-t-' + (tones[n.type] || "blue") + '"><rect x="' + (p.x - w / 2).toFixed(1) + '" y="' + (p.y - h / 2).toFixed(1) + '" width="' + w + '" height="' + h + '" rx="8"/><text x="' + p.x.toFixed(1) + '" y="' + (p.y + 4).toFixed(1) + '" text-anchor="middle">' + esc(n.name || n.id) + '</text></g>'; });
        s += "</svg></div>"; body.insertAdjacentHTML("beforeend", s);
      }
      if (t.rows && t.rows.length) {
        var tw = mk("div", "ls-tablewrap"); tw.tabIndex = 0; var html = '<table class="ls-table ls-topo__table"><thead><tr>' + (t.columns || []).map(function (c) { return '<th scope="col">' + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>";
        t.rows.forEach(function (r) { html += "<tr>" + r.map(function (c, ci) { return ci === 0 ? '<th scope="row">' + esc(c) + "</th>" : "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; });
        html += "</tbody></table>"; tw.innerHTML = html; body.appendChild(tw);
      }
      if (t.note) { var nt = mk("p", "ls-prob__note"); B.appendRich(nt, t.note); body.appendChild(nt); }
    }
    render();
  }
  B.interactive["topology-gallery"] = buildTopologyGallery;

  /* ---------- 5.4.4 Interactive LAN checklist (localStorage theo lessonId) ---------- */
  function buildLanChecklist(stage, block) {
    var pfx = prefix(block), items = block.items || [], lessonId = (window.__lsLesson && window.__lsLesson.id) || "lesson";
    var key = "netwiz_lesson_checklist_" + lessonId + "_" + (block.id || "checklist");
    function read() { try { var a = JSON.parse(localStorage.getItem(key)); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function write(a) { try { localStorage.setItem(key, JSON.stringify(a)); } catch (e) { /* bỏ qua */ } }
    var box = mk("div", "ls-chk");
    var ul = mk("ul", "ls-chk__list"); box.appendChild(ul);
    var bar = mk("div", "ls-chk__bar"); var prog = mk("span", "ls-flow__count"); prog.id = pfx + "progress"; prog.setAttribute("aria-live", "polite"); bar.appendChild(prog); box.appendChild(bar);
    if (block.editorHref) { var a = mk("a", "ls-btn-soft ls-chk__open"); a.href = block.editorHref; a.textContent = (block.editorLabel || "Mở trình dựng tô pô") + " →"; box.appendChild(a); }
    stage.appendChild(box);
    var saved = read();
    function sync() { var n = 0; Array.prototype.forEach.call(ul.querySelectorAll("input[type=checkbox]"), function (cb) { if (cb.checked) n++; }); prog.textContent = "Đã kiểm tra " + n + "/" + items.length + " mục"; }
    items.forEach(function (it, i) {
      var id = it.id || ("m" + (i + 1));
      var li = mk("li", "ls-chk__item"); var lab = mk("label"); lab.setAttribute("for", pfx + "chk-" + id);
      var cb = document.createElement("input"); cb.type = "checkbox"; cb.id = pfx + "chk-" + id; cb.checked = saved.indexOf(id) !== -1;
      cb.onchange = function () { var cur = read(), idx = cur.indexOf(id); if (idx === -1) cur.push(id); else cur.splice(idx, 1); write(cur); sync(); li.classList.toggle("is-done", cb.checked); };
      li.classList.toggle("is-done", cb.checked);
      var txt = mk("span"); B.appendRich(txt, it.text || "");
      lab.appendChild(cb); lab.appendChild(txt); li.appendChild(lab); ul.appendChild(li);
    });
    sync();
  }
  B.interactive["lan-checklist"] = buildLanChecklist;

  /* ---------- 5.5.1 Device gallery (d1–d6) ---------- */
  function buildDeviceGallery(stage, block) {
    var devs = block.devices || [], at = 0;
    var tabs = mk("div", "ls-tabs ls-tabs--wrap"); tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", block.title || "Chọn thiết bị"); stage.appendChild(tabs);
    var body = mk("div", "ls-dg"); stage.appendChild(body);
    var tabBtns = devs.map(function (d, i) { var b = mk("button", "ls-tabs__btn", d.name || d.id); b.type = "button"; b.setAttribute("role", "tab"); b.onclick = function () { at = i; render(); }; tabs.appendChild(b); return b; });
    function render() {
      var d = devs[at] || {}; tabBtns.forEach(function (b, i) { b.setAttribute("aria-selected", String(i === at)); b.tabIndex = i === at ? 0 : -1; });
      body.textContent = "";
      var head = mk("div", "ls-dg__head"); head.appendChild(mk("b", "", d.name || "")); head.appendChild(mk("span", "", (d.code || "") + " · " + (d.typeLabel || ""))); body.appendChild(head);
      body.appendChild(B.para(d.description || ""));
      var grid = mk("div", "ls-minicards ls-dg__cards");
      [{ t: "Vai trò", v: d.role || "" }, { t: "Tầng OSI", v: d.osi || "" }, { t: "Số cổng", v: d.portsLabel || "" }, { t: "Địa chỉ IP", v: d.needsIp ? "Cần cấu hình IP" : "Không cần IP để chuyển tiếp" }].forEach(function (x, i) { var c = mk("div", "ls-minicard"); var h = mk("h3"); h.appendChild(mk("span", "ls-minicard__no", (i + 1) + ".")); h.appendChild(document.createTextNode(" " + x.t)); c.appendChild(h); c.appendChild(B.para(x.v)); grid.appendChild(c); });
      body.appendChild(grid);
      if (d.interfaces && d.interfaces.length) {
        var tw = mk("div", "ls-tablewrap ls-dg__tablewrap"); tw.tabIndex = 0; var html = '<table class="ls-table ls-dg__table"><thead><tr><th scope="col">Cổng / Interface</th><th scope="col">IP</th><th scope="col">VLAN</th><th scope="col">Trạng thái</th></tr></thead><tbody>';
        d.interfaces.forEach(function (f) { html += "<tr><th scope=\"row\">" + esc(f.name) + "</th><td>" + esc(f.ip || "—") + "</td><td>" + (f.vlan == null ? "—" : "VLAN " + f.vlan) + "</td><td>" + (f.status === "on" ? "Bật" : "Tắt") + "</td></tr>"; });
        html += "</tbody></table>"; tw.innerHTML = html; body.appendChild(tw);
      }
      if (d.configNote) body.appendChild(protoBox({ title: "Cấu hình cơ bản", text: d.configNote }, "Cấu hình cơ bản"));
    }
    render();
  }
  B.interactive["device-gallery"] = buildDeviceGallery;

})();
