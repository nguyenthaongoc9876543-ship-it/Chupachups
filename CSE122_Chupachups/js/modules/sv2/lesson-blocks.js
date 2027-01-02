/* NetWiz – lesson-blocks.js: renderer cho schema "blocks" của bài học (db.json) — bố cục theo mockup
   Mỗi block: { id, type, eyebrow?, title, toc?, ... }
   Các kiểu dùng chung cho mọi bài học:
   - text       : đoạn văn + dòng gạch đầu dòng "•" (đọc từ trường text)
   - lead       : đoạn mở đầu nổi bật
   - tabs       : tab chuyển đổi + đoạn văn + lưới mini-card + hộp "Giao thức" 2 cột
   - table      : bảng so sánh; ô có thể là chuỗi hoặc { text, tone } → pill màu
   - glossary   : chip từ khóa + thẻ luyện tập (từ exercises của chương truyền vào ctx + block.practice)
   - interactive: sơ đồ tương tác — phần vẽ nằm ở lesson-diagrams.js (NetWizLessonBlocks.interactive[kind])
   Hàm chính: NetWizLessonBlocks.render(block, ctx) → section.ls-card.ls-block */
(function () {
  "use strict";

  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Chèn chữ có **đậm** và `code` vào một phần tử (esc trước rồi mới thay thẻ → an toàn XSS)
  function appendRich(el, text) {
    var parts = String(text == null ? "" : text).split(/(\*\*[^*]+\*\*|`[^`]+`|\^\{[^}]+\}|d_(?:nodal|proc|queue|trans|prop)\b)/g);
    parts.forEach(function (part) {
      if (!part) return;
      if (/^d_(?:nodal|proc|queue|trans|prop)$/.test(part)) {
        el.appendChild(document.createTextNode("d"));
        var sub = document.createElement("sub");
        sub.textContent = part.slice(2);
        el.appendChild(sub);
      } else if (/^\^\{[^}]+\}$/.test(part)) {
        var sup = document.createElement("sup");
        sup.textContent = part.slice(2, -1);
        el.appendChild(sup);
      } else if (/^\*\*[^*]+\*\*$/.test(part)) {
        var b = document.createElement("strong");
        b.textContent = part.slice(2, -2);
        el.appendChild(b);
      } else if (/^`[^`]+`$/.test(part)) {
        var c = document.createElement("code");
        c.textContent = part.slice(1, -1);
        el.appendChild(c);
      } else {
        el.appendChild(document.createTextNode(part));
      }
    });
    return el;
  }

  function para(text, cls) {
    var p = document.createElement("p");
    if (cls) p.className = cls;
    return appendRich(p, text);
  }

  function listEl(items, tag) {
    var ul = document.createElement(tag || "ul");
    (items || []).forEach(function (t) {
      var li = document.createElement("li");
      appendRich(li, t);
      ul.appendChild(li);
    });
    return ul;
  }

  // Các hàm đồng bộ cuộn ngang (bảng/sơ đồ) — chạy lại sau khi trang chuyển sang trạng thái "ready"
  var afterReady = [];
  function queueSync(fn) { afterReady.push(fn); }

  // Danh sách thẻ luyện tập (dùng chung cho glossary và tab.links)
  function buildPracticeCards(cards) {
    var list = document.createElement("ul");
    list.className = "ls-practice-cards";
    cards.forEach(function (c) {
      var li = document.createElement("li");
      li.className = "ls-practice-card";
      var info = document.createElement("div");
      info.className = "ls-practice-card__info";
      var b = document.createElement("b");
      b.textContent = c.title || "";
      info.appendChild(b);
      var subText = c.sub || c.hint || "";
      if (subText) {
        var sub = document.createElement("span");
        sub.textContent = subText;
        info.appendChild(sub);
      }
      li.appendChild(info);
      var a = document.createElement("a");
      a.className = "ls-practice-card__go";
      a.href = c.href || "#";
      a.textContent = (c.action || "Làm") + " →";
      li.appendChild(a);
      list.appendChild(li);
    });
    return list;
  }

  function section(block, extraCls) {
    var sec = document.createElement("section");
    sec.className = "ls-card ls-block" + (extraCls ? " " + extraCls : "");
    if (block.id) sec.id = block.id;
    return sec;
  }

  // Đầu khối: trái = eyebrow + tiêu đề, phải = chỗ gắn tab / nút (trả về phần tử aside)
  function head(block, tag) {
    var h = document.createElement("div");
    h.className = "ls-block__head";
    var titles = document.createElement("div");
    titles.className = "ls-block__titles";
    if (block.eyebrow) {
      var e = document.createElement("p");
      e.className = "ls-eyebrow";
      e.textContent = block.eyebrow;
      titles.appendChild(e);
    }
    if (block.title) {
      var t = document.createElement(tag || "h2");
      t.className = "ls-block__title";
      t.textContent = block.title;
      titles.appendChild(t);
    }
    h.appendChild(titles);
    var aside = document.createElement("div");
    aside.className = "ls-block__aside";
    h.appendChild(aside);
    return { el: h, aside: aside };
  }

  /* ---------- Kiểu text: đoạn văn + gạch đầu dòng "•" ---------- */
  function renderText(block) {
    var sec = section(block);
    var hd = head(block);
    if (hd.aside.childNodes.length === 0) hd.aside.remove();
    sec.appendChild(hd.el);
    var body = document.createElement("div");
    body.className = "ls-text";
    var ul = null;
    String(block.text || "Chưa có nội dung bài học.").split(/\r?\n/).forEach(function (line) {
      var t = line.trim();
      if (!t) { ul = null; return; }
      if (t.charAt(0) === "•") {
        if (!ul) { ul = document.createElement("ul"); body.appendChild(ul); }
        var li = document.createElement("li");
        appendRich(li, t.slice(1).trim());
        ul.appendChild(li);
      } else {
        ul = null;
        body.appendChild(para(t));
      }
    });
    sec.appendChild(body);
    return sec;
  }

  /* ---------- Kiểu lead: đoạn mở đầu ---------- */
  function renderLead(block) {
    var sec = section(block, "ls-lead");
    sec.appendChild(para(block.text));
    return sec;
  }

  // Dải đóng gói dữ liệu [MAC | IP | TCP | Data | FCS] — phân màu theo tầng (tab.chain)
  function renderChain(chain) {
    var box = document.createElement("div");
    box.className = "ls-encap";
    if (chain.title) {
      var tt = document.createElement("p");
      tt.className = "ls-encap__title";
      tt.textContent = chain.title;
      box.appendChild(tt);
    }
    var row = document.createElement("ul");
    row.className = "ls-encap__row";
    (chain.boxes || []).forEach(function (b) {
      var li = document.createElement("li");
      li.className = "ls-encap__box t-" + (b.tone || "blue");
      var el = document.createElement("b");
      el.textContent = b.label || "";
      li.appendChild(el);
      if (b.note) {
        var sm = document.createElement("small");
        sm.textContent = b.note;
        li.appendChild(sm);
      }
      row.appendChild(li);
    });
    box.appendChild(row);
    if (chain.note) {
      var nt = document.createElement("p");
      nt.className = "ls-encap__note";
      appendRich(nt, chain.note);
      box.appendChild(nt);
    }
    return box;
  }

  /* ---------- Kiểu tabs: chuyển đổi góc nhìn + mini-card + hộp giao thức ---------- */
  function renderTabs(block) {
    var sec = section(block);
    var hd = head(block);
    sec.appendChild(hd.el);

    var tabs = block.tabs || [];
    var bar = document.createElement("div");
    bar.className = "ls-tabs";
    bar.setAttribute("role", "tablist");
    bar.setAttribute("aria-label", block.title || "Chọn nội dung");
    hd.aside.appendChild(bar);

    var panels = document.createElement("div");
    panels.className = "ls-tabs__panels";

    var btns = [], pans = [];
    tabs.forEach(function (t, i) {
      var tabId = (block.id || "tabs") + "-tab-" + t.id;
      var panId = (block.id || "tabs") + "-panel-" + t.id;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ls-tabs__btn";
      btn.id = tabId;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-controls", panId);
      btn.textContent = t.label || ("Mục " + (i + 1));

      var pan = document.createElement("div");
      pan.className = "ls-tabpanel";
      pan.id = panId;
      pan.setAttribute("role", "tabpanel");
      pan.setAttribute("aria-labelledby", tabId);
      pan.hidden = i !== 0;

      if (t.paragraph) pan.appendChild(para(t.paragraph, "ls-tabpanel__lead"));
      if (t.chain) pan.appendChild(renderChain(t.chain));

      // Lưới mini-card 2 cột: số thứ tự + tên + mô tả
      if (t.cards && t.cards.length) {
        var grid = document.createElement("div");
        grid.className = "ls-minicards";
        t.cards.forEach(function (c) {
          var card = document.createElement("div");
          card.className = "ls-minicard";
          var h3 = document.createElement("h3");
          if (c.no) {
            var no = document.createElement("span");
            no.className = "ls-minicard__no";
            no.textContent = c.no + ".";
            h3.appendChild(no);
            h3.appendChild(document.createTextNode(" "));
          }
          h3.appendChild(document.createTextNode(c.title || ""));
          card.appendChild(h3);
          if (c.desc) card.appendChild(para(c.desc));
          grid.appendChild(card);
        });
        pan.appendChild(grid);
      }

      // Liên kết bài tập / công cụ ngay trong tab (tab.links) — cùng kiểu thẻ luyện tập
      // Bảng gọn trong tab (tab.table — vd. tab Phương thức / Mã trạng thái)
      if (t.table) pan.appendChild(buildTable(t.table, block.title));
      if (t.links && t.links.length) pan.appendChild(buildPracticeCards(t.links));

      // Hộp giải thích khái niệm (vd. Giao thức) — 2 cột so sánh
      if (t.note) {
        var note = document.createElement("div");
        note.className = "ls-proto";
        var nt = document.createElement("p");
        nt.className = "ls-proto__title";
        nt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 4-9 4-9-4 9-4zM3 12l9 4 9-4M3 17l9 4 9-4"/></svg>';
        nt.appendChild(document.createTextNode(t.note.title || "Ghi chú"));
        note.appendChild(nt);
        if (t.note.text) note.appendChild(para(t.note.text));
        if (t.note.columns && t.note.columns.length) {
          var cols = document.createElement("div");
          cols.className = "ls-proto__cols";
          t.note.columns.forEach(function (col) {
            var box = document.createElement("div");
            box.className = "ls-proto__col";
            var h4 = document.createElement("h4");
            h4.textContent = col.title || "";
            box.appendChild(h4);
            var ol = document.createElement("ol");
            (col.steps || []).forEach(function (s) {
              var li = document.createElement("li");
              appendRich(li, s);
              ol.appendChild(li);
            });
            box.appendChild(ol);
            cols.appendChild(box);
          });
          note.appendChild(cols);
        }
        pan.appendChild(note);
      }

      panels.appendChild(pan);
      bar.appendChild(btn);
      btns.push(btn); pans.push(pan);
    });

    // Chọn tab: aria-selected + ẩn/hiện panel; phím mũi tên trái/phải để chuyển
    function select(idx, focus) {
      btns.forEach(function (b, j) {
        b.setAttribute("aria-selected", String(j === idx));
        b.tabIndex = j === idx ? 0 : -1;
        pans[j].hidden = j !== idx;
      });
      if (focus) btns[idx].focus();
    }
    btns.forEach(function (b, i) {
      b.onclick = function () { select(i); };
      b.onkeydown = function (e) {
        if (e.key === "ArrowRight") { select((i + 1) % btns.length, true); e.preventDefault(); }
        else if (e.key === "ArrowLeft") { select((i - 1 + btns.length) % btns.length, true); e.preventDefault(); }
      };
    });
    select(0);

    sec.appendChild(panels);
    return sec;
  }

  /* ---------- Kiểu table: bảng so sánh; ô { text, tone } → pill màu ---------- */
  // Bảng so sánh (dùng chung cho block type "table" và bảng gọn trong tab: tab.table)
  function buildTable(tbl, label) {
    var frag = document.createDocumentFragment();
    var wrap = document.createElement("div");
    wrap.className = "ls-tablewrap";
    wrap.tabIndex = 0;
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-label", label || "Bảng so sánh");
    var html = '<table class="ls-table"><thead><tr>';
    (tbl.columns || []).forEach(function (c) { html += "<th scope=\"col\">" + esc(c) + "</th>"; });
    html += "</tr></thead><tbody>";
    (tbl.rows || []).forEach(function (row) {
      html += "<tr>";
      row.forEach(function (cell, i) {
        var isObj = cell && typeof cell === "object";
        var text = isObj ? cell.text : cell;
        var inner = isObj
          ? '<span class="ls-tag ls-tag--' + esc(cell.tone || "blue") + '">' + esc(text) + "</span>"
          : esc(text);
        html += i === 0 ? "<th scope=\"row\">" + inner + "</th>" : "<td>" + inner + "</td>";
      });
      html += "</tr>";
    });
    html += "</tbody></table>";
    wrap.innerHTML = html;
    frag.appendChild(wrap);
    if (tbl.caption) frag.appendChild(para(tbl.caption, "ls-table__cap"));
    // Mobile: gợi ý "← Vuốt ngang để xem thêm →" + bóng mờ mép phải khi bảng rộng hơn khung
    var hint = document.createElement("p");
    hint.className = "ls-tablewrap__hint";
    hint.textContent = "← Vuốt ngang để xem thêm →";
    hint.setAttribute("aria-hidden", "true");
    frag.appendChild(hint);
    function syncScroll() {
      var over = wrap.scrollWidth > wrap.clientWidth + 1;
      wrap.classList.toggle("is-scrollable", over);
      hint.classList.toggle("is-shown", over);
    }
    window.addEventListener("resize", syncScroll);
    queueSync(syncScroll);
    syncScroll();
    return frag;
  }

  function renderTable(block) {
    var sec = section(block);
    var hd = head(block);
    hd.aside.remove();
    sec.appendChild(hd.el);
    if (block.intro) sec.appendChild(para(block.intro, "ls-block__intro"));
    sec.appendChild(buildTable(block, block.title));
    return sec;
  }


  /* ---------- Kiểu glossary: chip từ khóa (bấm để xem định nghĩa) + thẻ luyện tập ---------- */
  function renderGlossary(block, ctx) {
    var sec = section(block);
    var hd = head(block);
    hd.aside.remove();
    sec.appendChild(hd.el);

    // Chip từ khóa: lấy từ block.chips (chỉ tên) hoặc từ block.items (term)
    var defs = {};
    (block.items || []).forEach(function (it) { defs[it.term] = it.def; });
    var chips = block.chips || (block.items || []).map(function (it) { return it.term; });
    if (chips.length) {
      var defId = (block.id || "glossary") + "-chip-def";
      var ul = document.createElement("ul");
      ul.className = "ls-chips";
      ul.setAttribute("aria-label", "Từ khóa cần nhớ");
      // Thẻ định nghĩa hiện ngay dưới danh sách chip khi bấm 1 chip (bấm lại để đóng)
      var defBox = document.createElement("div");
      defBox.className = "ls-chip-def";
      defBox.id = defId;
      defBox.hidden = true;
      defBox.setAttribute("aria-live", "polite");
      var openTerm = null, openBtn = null;
      function closeDef() {
        if (openBtn) openBtn.setAttribute("aria-expanded", "false");
        openTerm = null; openBtn = null;
        defBox.hidden = true; defBox.textContent = "";
      }
      function openDef(term, btn) {
        if (openTerm === term) { closeDef(); return; }       // bấm lại chip đang mở → đóng
        if (openBtn) openBtn.setAttribute("aria-expanded", "false");
        openTerm = term; openBtn = btn;
        btn.setAttribute("aria-expanded", "true");
        defBox.hidden = false; defBox.textContent = "";
        var t = document.createElement("b");
        t.textContent = term;
        defBox.appendChild(t);
        defBox.appendChild(document.createTextNode(": " + (defs[term] || "Chưa có định nghĩa cho từ khóa này.")));
      }
      chips.forEach(function (c) {
        var li = document.createElement("li");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ls-chip";
        appendRich(btn, c);
        btn.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-controls", defId);
        btn.onclick = function () { openDef(c, btn); };
        li.appendChild(btn);
        ul.appendChild(li);
      });
      sec.appendChild(ul);
      sec.appendChild(defBox);
    }

    // Thẻ luyện tập: bài tập của chương (ctx.exercises) + thẻ tĩnh trong block.practice
    var cards = (ctx && ctx.exercises ? ctx.exercises : []).concat(block.practice || []);
    if (cards.length) {
      var list = document.createElement("ul");
      list.className = "ls-practice-cards";
      cards.forEach(function (c) {
        var li = document.createElement("li");
        li.className = "ls-practice-card";
        var info = document.createElement("div");
        info.className = "ls-practice-card__info";
        var b = document.createElement("b");
        b.textContent = c.title || "";
        info.appendChild(b);
        // Phụ đề thân thiện (mô tả theo loại bài tập) — không hiện URL thô
        var subText = c.sub || c.hint || "";
        if (subText) {
          var sub = document.createElement("span");
          sub.textContent = subText;
          info.appendChild(sub);
        }
        li.appendChild(info);
        var a = document.createElement("a");
        a.className = "ls-practice-card__go";
        a.href = c.href || "#";
        a.textContent = (c.action || "Làm") + " →";
        li.appendChild(a);
        list.appendChild(li);
      });
      sec.appendChild(list);
    }
    return sec;
  }

  /* ---------- Kiểu interactive: nhờ lesson-diagrams.js vẽ theo kind ---------- */
  function renderInteractive(block) {
    var sec = section(block, "ls-int");
    var hd = head(block);
    sec.appendChild(hd.el);
    if (block.intro) sec.appendChild(para(block.intro, "ls-block__intro"));
    var stage = document.createElement("div");
    sec.appendChild(stage);
    var fn = (window.NetWizLessonBlocks && NetWizLessonBlocks.interactive) ? NetWizLessonBlocks.interactive[block.kind] : null;
    if (!fn) {
      sec.appendChild(para("Chưa hỗ trợ loại sơ đồ: " + (block.kind || "?")));
      return sec;
    }
    fn(stage, block, hd.aside);
    // Gợi ý "← Vuốt ngang để xem thêm →" + bóng mờ mép phải khi khung sơ đồ tràn ngang (mobile)
    var stEl = stage.querySelector(".ls-int__stage");
    if (stEl) {
      var hint = document.createElement("p");
      hint.className = "ls-tablewrap__hint";
      hint.setAttribute("aria-hidden", "true");
      hint.textContent = "← Vuốt ngang để xem thêm →";
      stage.appendChild(hint);
      var syncHint = function () {
        var over = stEl.scrollWidth > stEl.clientWidth + 1;
        stEl.classList.toggle("is-scrollable", over);
        hint.classList.toggle("is-shown", over);
      };
      window.addEventListener("resize", syncHint);
      queueSync(syncHint);
      setTimeout(syncHint, 0);
    }
    return sec;
  }

  /* ---------- Render 1 block theo type ---------- */
  var RENDER = {
    text: renderText,
    lead: renderLead,
    tabs: renderTabs,
    table: renderTable,
    glossary: renderGlossary,
    interactive: renderInteractive
  };

  function render(block, ctx) {
    var fn = RENDER[block && block.type];
    if (!fn) return renderText({ id: block && block.id, title: block && block.title, text: (block && block.content) || "" });
    return fn(block, ctx);
  }

  /* ---------- Quiz kiểm tra nhanh (cột phải): mỗi lần 1 câu, chấm ngay + giải thích ----------
     opts = { lessonId, storageKey } → lưu kết quả tốt nhất vào localStorage[storageKey][lessonId] */
  function renderQuiz(box, badge, quiz, opts) {
    box.textContent = "";
    var qs = quiz || [];
    opts = opts || {};
    var store = readStore(opts.storageKey);
    var qid = opts.lessonId || "default";
    if (!qs.length) {
      var none = document.createElement("p");
      none.className = "ls-quiz__none";
      none.textContent = "Bài này chưa có quiz nhanh. Bạn có thể làm bài luyện tập bên dưới để tự kiểm tra.";
      box.appendChild(none);
      if (badge) badge.hidden = true;
      return;
    }
    var st = { at: 0, correct: 0, answers: [] };

    function readStore(key) {
      if (!key) return {};
      try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; }
    }
    function saveBest() {
      if (!opts.storageKey) return;
      var map = readStore(opts.storageKey);
      var prev = map[qid];
      if (!prev || st.correct > prev.best) {
        map[qid] = { best: st.correct, total: qs.length, at: new Date().toISOString() };
        try { localStorage.setItem(opts.storageKey, JSON.stringify(map)); } catch (e) { /* bỏ qua */ }
        store = map;
      }
    }
    function bestLine() {
      var rec = store[qid];
      if (!rec) return null;
      var p = document.createElement("p");
      p.className = "ls-quiz__best";
      p.textContent = "Điểm cao nhất của bạn: " + rec.best + "/" + rec.total;
      return p;
    }
    // Thanh tiến độ câu hỏi (mini progress bar)
    function progressBar() {
      var wrap = document.createElement("div");
      wrap.className = "ls-quiz__progress";
      wrap.setAttribute("role", "progressbar");
      wrap.setAttribute("aria-label", "Tiến độ làm quiz");
      wrap.setAttribute("aria-valuemin", "0");
      wrap.setAttribute("aria-valuemax", String(qs.length));
      wrap.setAttribute("aria-valuenow", String(st.at));
      var fill = document.createElement("i");
      fill.style.width = Math.round((st.at / qs.length) * 100) + "%";
      wrap.appendChild(fill);
      return wrap;
    }

    function draw() {
      if (st.at >= qs.length) { result(); return; }
      var q = qs[st.at];
      box.textContent = "";
      if (badge) { badge.hidden = false; badge.textContent = "Câu " + (st.at + 1) + "/" + qs.length; }
      box.appendChild(progressBar());

      var qt = document.createElement("p");
      qt.className = "ls-quiz__q";
      appendRich(qt, q.q);
      box.appendChild(qt);

      var optsBox = document.createElement("div");
      optsBox.className = "ls-quiz__opts";
      var buttons = [];
      var explain = document.createElement("p");
      explain.className = "ls-quiz__explain";
      explain.setAttribute("aria-live", "polite");
      explain.hidden = true;

      var foot = document.createElement("div");
      foot.className = "ls-quiz__foot";
      var score = document.createElement("span");
      score.className = "ls-quiz__score";
      score.textContent = "Đúng: " + st.correct + "/" + qs.length;
      foot.appendChild(score);
      var next = document.createElement("button");
      next.type = "button";
      next.className = "ls-quiz__next";
      next.hidden = true;
      foot.appendChild(next);

      (q.options || []).forEach(function (opt, oi) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ls-quiz__opt";
        var mark = document.createElement("b");
        mark.textContent = String.fromCharCode(65 + oi);
        var span = document.createElement("span");
        appendRich(span, opt);
        b.appendChild(mark);
        b.appendChild(span);
        b.onclick = function () {
          var right = oi === q.answer;
          if (right) st.correct++;
          st.answers[st.at] = oi;
          buttons.forEach(function (x, xi) {
            x.disabled = true;
            if (xi === q.answer) x.classList.add("is-right");
            else if (xi === oi) x.classList.add("is-wrong");
          });
          explain.hidden = false;
          explain.textContent = "";
          var tag = document.createElement("b");
          tag.textContent = right ? "✓ Chính xác. " : "✗ Chưa đúng — đáp án: " + (q.options[q.answer] || "") + ". ";
          explain.appendChild(tag);
          appendRich(explain, q.explain || "");
          score.textContent = "Đúng: " + st.correct + "/" + qs.length;
          next.hidden = false;
          next.textContent = st.at + 1 < qs.length ? "Câu tiếp →" : "Xem kết quả →";
          // preventScroll: không để trình duyệt tự cuộn trang khi nút vừa hiện ra
          try { next.focus({ preventScroll: true }); } catch (e) { next.focus(); }
        };
        buttons.push(b);
        optsBox.appendChild(b);
      });

      next.onclick = function () { st.at++; draw(); };
      box.appendChild(optsBox);
      box.appendChild(explain);
      box.appendChild(foot);
    }

    function result() {
      saveBest();
      box.textContent = "";
      if (badge) { badge.hidden = false; badge.textContent = "Hoàn thành"; }
      var r = document.createElement("p");
      r.className = "ls-quiz__result";
      r.setAttribute("role", "status");
      r.appendChild(document.createTextNode("Kết quả: đúng "));
      var b = document.createElement("b");
      b.textContent = st.correct + "/" + qs.length;
      r.appendChild(b);
      r.appendChild(document.createTextNode(" câu"));
      box.appendChild(r);
      var msg = document.createElement("p");
      msg.className = "ls-quiz__msg";
      msg.textContent = st.correct === qs.length ? "Tuyệt vời — bạn đã nắm vững bài này!"
        : st.correct >= qs.length / 2 ? "Khá tốt — xem lại giải thích các câu sai nhé."
        : "Bạn nên đọc lại lý thuyết rồi làm lại quiz.";
      box.appendChild(msg);
      var best = bestLine();
      if (best) box.appendChild(best);

      // Xem lại các câu trả lời sai (kèm đáp án đúng + giải thích)
      var wrong = [];
      qs.forEach(function (q, i) { if (st.answers[i] !== q.answer) wrong.push(i); });
      if (wrong.length) {
        var rv = document.createElement("div");
        rv.className = "ls-quiz__review";
        rv.appendChild(mkRich("p", "ls-quiz__review-title", "Xem lại " + wrong.length + " câu trả lời sai:"));
        wrong.forEach(function (i) {
          var q = qs[i];
          var item = mkEl("div", "ls-quiz__review-item");
          item.appendChild(mkRich("p", "ls-quiz__review-q", "Câu " + (i + 1) + ": " + q.q));
          if (st.answers[i] != null) item.appendChild(mkRich("p", "ls-quiz__review-bad", "Bạn chọn: " + (q.options[st.answers[i]] || "")));
          item.appendChild(mkRich("p", "ls-quiz__review-ok", "Đáp án đúng: " + (q.options[q.answer] || "")));
          if (q.explain) item.appendChild(mkRich("p", "ls-quiz__review-ex", q.explain));
          rv.appendChild(item);
        });
        box.appendChild(rv);
      }

      var again = document.createElement("button");
      again.type = "button";
      again.className = "ls-quiz__reset";
      again.textContent = "Làm lại quiz";
      again.onclick = function () { st = { at: 0, correct: 0, answers: [] }; draw(); };
      box.appendChild(again);
    }
    function mkEl(tag, cls, text) {
      var el = document.createElement(tag);
      el.className = cls;
      el.textContent = text;
      return el;
    }
    function mkRich(tag, cls, text) {
      var el = document.createElement(tag);
      el.className = cls;
      return appendRich(el, text);
    }

    draw();
  }

  window.NetWizLessonBlocks = {
    render: render,
    renderQuiz: renderQuiz,
    esc: esc,
    appendRich: appendRich,
    para: para,
    listEl: listEl,
    refreshScroll: function () { afterReady.forEach(function (fn) { try { fn(); } catch (e) { /* bỏ qua */ } }); },
    interactive: {}   // lesson-diagrams.js đăng ký các hàm vẽ sơ đồ vào đây
  };
})();
