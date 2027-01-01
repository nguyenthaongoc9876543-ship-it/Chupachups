/* NetWiz – lesson-blocks.js: bộ renderer cho schema "blocks" của bài học (db.json)
   Mỗi block có { id, type, title, ... }. Các kiểu block dùng chung cho mọi bài học:
   - text     : đoạn văn + dòng gạch đầu dòng "•" (đọc từ trường text)
   - lead     : đoạn mở đầu nổi bật
   - tabs     : tab chuyển đổi (vd. Nuts & Bolts / Services) + hộp ghi chú Protocol
   - table    : bảng so sánh (cuộn ngang trên mobile)
   - glossary : tổng kết từ khóa (dl)
   - interactive: sơ đồ tương tác — phần vẽ nằm ở lesson-diagrams.js (NetWizLessonBlocks.interactive[kind])
   Hàm chính: NetWizLessonBlocks.render(block) → phần tử DOM (section.ls-card.ls-block) */
(function () {
  "use strict";

  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Chèn chữ có **đậm** và `code` vào một phần tử mà vẫn an toàn (esc trước, rồi mới thay thẻ)
  function appendRich(el, text) {
    var parts = String(text == null ? "" : text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    parts.forEach(function (part) {
      if (!part) return;
      if (/^\*\*[^*]+\*\*$/.test(part)) {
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

  function section(block, extraCls) {
    var sec = document.createElement("section");
    sec.className = "ls-card ls-block" + (extraCls ? " " + extraCls : "");
    if (block.id) sec.id = block.id;
    return sec;
  }

  function head(block, tag) {
    var h = document.createElement("div");
    h.className = "ls-block__head";
    var t = document.createElement(tag || "h2");
    t.className = "ls-block__title";
    t.textContent = block.title || "";
    h.appendChild(t);
    return h;
  }

  /* ---------- Kiểu text: đoạn văn + gạch đầu dòng "•" ---------- */
  function renderText(block) {
    var sec = section(block);
    if (block.title) sec.appendChild(head(block));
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

  /* ---------- Kiểu tabs: chuyển đổi giữa các góc nhìn ---------- */
  function renderTabs(block) {
    var sec = section(block);
    if (block.title) sec.appendChild(head(block));
    if (block.intro) sec.appendChild(para(block.intro, "ls-block__intro"));

    var tabs = block.tabs || [];
    var bar = document.createElement("div");
    bar.className = "ls-tabs";
    bar.setAttribute("role", "tablist");
    bar.setAttribute("aria-label", block.title || "Chọn nội dung");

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
      if (t.heading) {
        var h3 = document.createElement("h3");
        h3.textContent = t.heading;
        pan.appendChild(h3);
      }
      pan.appendChild(listEl(t.items));
      panels.appendChild(pan);
      bar.appendChild(btn);
      btns.push(btn); pans.push(pan);
    });

    // Chọn tab: bật/tắt aria-selected + ẩn/hiện panel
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

    sec.appendChild(bar);
    sec.appendChild(panels);

    // Hộp giải thích khái niệm (vd. Protocol)
    if (block.note) {
      var note = document.createElement("div");
      note.className = "ls-note";
      var nt = document.createElement("p");
      nt.className = "ls-note__title";
      nt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>';
      nt.appendChild(document.createTextNode(block.note.title || "Ghi chú"));
      note.appendChild(nt);
      note.appendChild(para(block.note.text));
      if (block.note.example) note.appendChild(para(block.note.example, "ls-note__ex"));
      sec.appendChild(note);
    }
    return sec;
  }

  /* ---------- Kiểu table: bảng so sánh (bọc trong vùng cuộn ngang) ---------- */
  function renderTable(block) {
    var sec = section(block);
    if (block.title) sec.appendChild(head(block));
    if (block.intro) sec.appendChild(para(block.intro, "ls-block__intro"));

    var wrap = document.createElement("div");
    wrap.className = "ls-tablewrap";
    wrap.tabIndex = 0;
    wrap.setAttribute("role", "region");
    wrap.setAttribute("aria-label", block.title || "Bảng so sánh");
    var html = '<table class="ls-table"><thead><tr>';
    (block.columns || []).forEach(function (c) { html += "<th scope=\"col\">" + esc(c) + "</th>"; });
    html += "</tr></thead><tbody>";
    (block.rows || []).forEach(function (row) {
      html += "<tr>";
      row.forEach(function (cell, i) {
        html += i === 0 ? "<th scope=\"row\">" + esc(cell) + "</th>" : "<td>" + esc(cell) + "</td>";
      });
      html += "</tr>";
    });
    html += "</tbody></table>";
    wrap.innerHTML = html;
    sec.appendChild(wrap);
    if (block.caption) sec.appendChild(para(block.caption, "ls-table__cap"));
    return sec;
  }

  /* ---------- Kiểu glossary: tổng kết từ khóa ---------- */
  function renderGlossary(block) {
    var sec = section(block);
    if (block.title) sec.appendChild(head(block));
    var dl = document.createElement("dl");
    dl.className = "ls-gloss";
    (block.items || []).forEach(function (it) {
      var box = document.createElement("div");
      var dt = document.createElement("dt");
      dt.textContent = it.term;
      var dd = document.createElement("dd");
      appendRich(dd, it.def);
      box.appendChild(dt); box.appendChild(dd);
      dl.appendChild(box);
    });
    sec.appendChild(dl);
    return sec;
  }

  /* ---------- Kiểu interactive: nhờ lesson-diagrams.js vẽ theo kind ---------- */
  function renderInteractive(block) {
    var sec = section(block, "ls-int");
    if (block.title) sec.appendChild(head(block));
    if (block.intro) sec.appendChild(para(block.intro, "ls-block__intro"));
    var fn = (window.NetWizLessonBlocks && NetWizLessonBlocks.interactive) ? NetWizLessonBlocks.interactive[block.kind] : null;
    if (fn) {
      var stage = document.createElement("div");
      sec.appendChild(stage);
      fn(stage, block);
    } else {
      sec.appendChild(para("Chưa hỗ trợ loại sơ đồ: " + (block.kind || "?")));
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

  function render(block) {
    var fn = RENDER[block && block.type];
    if (!fn) return renderText({ id: block && block.id, title: block && block.title, text: (block && block.content) || "" });
    return fn(block);
  }

  window.NetWizLessonBlocks = {
    render: render,
    esc: esc,
    appendRich: appendRich,
    para: para,
    listEl: listEl,
    interactive: {}   // lesson-diagrams.js đăng ký các hàm vẽ sơ đồ vào đây
  };
})();
