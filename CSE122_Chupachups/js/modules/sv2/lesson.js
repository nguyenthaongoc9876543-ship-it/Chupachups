/* NetWiz – lesson.js: trang Học bài (pages/student/lesson.html?id=l2) — render động theo ?id=
   Nội dung lấy từ mock API (db.json):
     lessons[].blocks      → các khối nội dung (render bởi lesson-blocks.js / lesson-diagrams.js)
     lessons[].quiz        → quiz kiểm tra nhanh ở cột phải (1 câu mỗi lần)
     exercises[].chapterId → bài luyện tập đúng chương
   Trạng thái: loading (skeleton) / error (có nút Thử lại) / missing (không có ?id= hoặc id sai) / ready
   Lưu trạng thái: localStorage netwiz_lesson_done_<me>  (đã học xong — dashboard đọc cùng khóa)
                   netwiz_lesson_notes_<me> (ghi chú theo lessonId) */
(function () {
  "use strict";
  var API = window.NetWizAPI;
  if (!API) return;
  API.config.dbUrl = "../../db.json";
  var B = window.NetWizLessonBlocks;

  function $(id) { return document.getElementById(id); }
  function me() { var id = ((window.NetWizAuth && window.NetWizAuth.getSession()) || {}).id; return /^u\d+$/.test(id) ? id : "guest"; }

  // ---------- localStorage: "đã học xong" + ghi chú ----------
  function doneKey() { return "netwiz_lesson_done_" + me(); }
  function notesKey() { return "netwiz_lesson_notes_" + me(); }
  function readMap(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function writeMap(key, map) { try { localStorage.setItem(key, JSON.stringify(map)); } catch (e) { /* bỏ qua */ } }

  var TYPE_LABEL = { theory: "Lý thuyết", practice: "Thực hành" };
  // Bài tập loại nào mở bằng công cụ nào
  var TYPE2PAGE = { subnet: "network-calculation.html", port: "protocol-flashcards.html", "packet-flow": "packet-sim.html" };
  // Phụ đề thân thiện cho thẻ luyện tập (không hiện URL thô như packet-sim.html?id=e7)
  var PRACTICE_SUB = {
    "packet-flow": "Mô phỏng luồng gói tin qua các tầng mạng",
    subnet: "Tính toán subnet: địa chỉ mạng, broadcast, số host",
    port: "Ôn giao thức và cổng dịch vụ theo tầng"
  };

  var ICONS = {
    error: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    missing: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35M8.5 11h5"/></svg>'
  };

  var id = new URLSearchParams(location.search).get("id") || "";
  var readbarUpdate = null;

  // ---------- Chuyển giữa 4 trạng thái ----------
  function setView(view) {
    $("ls-skel").hidden = view !== "loading";
    $("ls-msg").hidden = !(view === "error" || view === "missing");
    $("lesson").hidden = view !== "ready";
    if (view !== "ready" && $("ls-readbar-fill")) $("ls-readbar-fill").style.width = "0%";
    if (readbarUpdate) readbarUpdate();
  }
  function showMsg(kind, title, text, canRetry) {
    $("ls-msg-icon").innerHTML = ICONS[kind] || "";
    $("ls-msg-title").textContent = title;
    $("ls-msg-text").textContent = text;
    $("retry").hidden = !canRetry;
    document.title = title + " | NetWiz";
    setTopbar(title);
    setView(kind);
  }

  // ---------- Topbar: breadcrumb ngắn "Lộ trình học phần / Chương X / Bài Y" ----------
  function setTopbar(text) {
    document.body.setAttribute("data-topbar-title", text);
    var el = document.querySelector(".header__title");
    if (el) el.textContent = text;
    else document.addEventListener("DOMContentLoaded", function () {
      var e2 = document.querySelector(".header__title");
      if (e2) e2.textContent = text;
    }, { once: true });
  }
  // Số bài lấy từ tiêu đề ("1.2–1.3 Internet là gì?…" → "1.2–1.3"); không có thì dùng thứ tự trong chương
  function lessonNo(lesson, pos) {
    var m = String(lesson.title || "").match(/^(\d+(?:\.\d+)?(?:\s*[–-]\s*\d+(?:\.\d+)?)?)/);
    return m ? m[1].replace(/\s+/g, "") : String(lesson.order != null ? lesson.order : pos);
  }

  // ---------- Reading progress bar ----------
  function initReadbar() {
    var fill = $("ls-readbar-fill");
    if (!fill) return;
    function update() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var top = window.scrollY || h.scrollTop || 0;
      fill.style.width = (max > 0 ? Math.min(100, Math.max(0, (top / max) * 100)) : 0) + "%";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    readbarUpdate = update;
    update();
  }

  // ---------- Banner đầu bài ----------
  function renderHero(lesson, ch, siblings, pos, doneMap) {
    var chNo = ch.order != null ? ch.order : "?";
    var chTitle = String(ch.title || "").replace(/^Chương\s*\d+\s*:\s*/i, "");
    $("ls-chapter-pill").textContent = "CHƯƠNG " + chNo + " · BÀI " + pos + "/" + siblings.length;
    $("ls-title").textContent = lesson.title || "Bài học";
    $("ls-sub").textContent = lesson.heroSub || (lesson.textbook ? "Giáo trình: " + lesson.textbook : "Bài học thuộc Chương " + chNo + ": " + chTitle + ".");
    $("ls-type").textContent = lesson.typeLabel || TYPE_LABEL[lesson.type] || "Bài học";
    var sections = (lesson.blocks || []).filter(function (b) { return b.eyebrow; }).length || (lesson.blocks || []).length || 1;
    $("ls-dur").textContent = (lesson.durationMin || 0) + " phút đọc · " + sections + " phần";
    var lv = lesson.level || "Cơ bản";
    $("ls-level").textContent = "Mức độ: " + lv;
    $("ls-level").className = "ls-badge ls-badge--level" + (lv === "Cơ bản" ? " is-basic" : lv === "Nâng cao" ? " is-high" : lv === "Thực hành" ? " is-prac" : " is-mid");
    $("ls-book").textContent = lesson.bookLabel || "Giáo trình Mạng máy tính – CSE122";

    // Chấm stepper: bấm để nhảy sang bài khác cùng chương (xanh = đã học, xanh dài = bài hiện tại)
    var dots = $("ls-steps");
    dots.textContent = "";
    var doneCount = 0;
    siblings.forEach(function (s, i) {
      var a = document.createElement("a");
      var isCur = s.id === lesson.id;
      var isDone = !!doneMap[s.id];
      if (isDone) doneCount++;
      a.className = "ls-step" + (isCur ? " is-cur" : "") + (isDone ? " is-done" : "");
      a.href = "lesson.html?id=" + encodeURIComponent(s.id);
      a.setAttribute("role", "listitem");
      a.setAttribute("aria-label", "Bài " + (i + 1) + "/" + siblings.length + ": " + (s.title || "") + (isDone ? " (đã học xong)" : "") + (isCur ? " — bài hiện tại" : ""));
      a.title = (s.title || "") + (isDone ? " ✓" : "");
      if (isCur) a.setAttribute("aria-current", "true");
      dots.appendChild(a);
    });
    dots.setAttribute("aria-label", "Các bài trong chương — " + doneCount + "/" + siblings.length + " bài đã học xong");
    $("ls-steps-label").textContent = "Bài " + pos + "/" + siblings.length + " · " + doneCount + "/" + siblings.length + " bài đã học xong";
  }

  // ---------- Mục lục + tự highlight theo scroll (cột phải desktop + thanh thu gọn mobile) ----------
  function renderToc(sections) {
    var toc = $("ls-toc");
    var tocM = $("ls-toc-mobile-list");
    toc.textContent = "";
    if (tocM) tocM.textContent = "";
    var targets = [];
    sections.forEach(function (s) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.className = "ls-toc__link";
      a.href = "#" + s.id;
      a.textContent = s.label;
      li.appendChild(a);
      toc.appendChild(li);
      var links = [a];
      // Bản thu gọn (<details>) chỉ hiện ở màn hình ≤1100px
      if (tocM) {
        var li2 = document.createElement("li");
        var a2 = document.createElement("a");
        a2.className = "ls-toc__link";
        a2.href = "#" + s.id;
        a2.textContent = s.label;
        // Bấm 1 mục → tự đóng thanh mục lục
        a2.addEventListener("click", function () {
          var det = $("ls-toc-mobile");
          if (det) det.open = false;
        });
        li2.appendChild(a2);
        tocM.appendChild(li2);
        links.push(a2);
      }
      targets.push({ id: s.id, links: links, el: s.el });
    });

    var activeId = "";
    function spy() {
      if (!targets.length) return;
      var header = document.querySelector(".header");
      var offset = (header ? header.offsetHeight : 64) + 90;
      var cur = targets[0];
      targets.forEach(function (t) { if (t.el.getBoundingClientRect().top <= offset) cur = t; });
      if (window.innerHeight + (window.scrollY || 0) >= document.documentElement.scrollHeight - 4) cur = targets[targets.length - 1];
      if (cur.id !== activeId) {
        activeId = cur.id;
        targets.forEach(function (t) {
          t.links.forEach(function (l) {
            l.classList.toggle("is-active", t === cur);
            if (t === cur) l.setAttribute("aria-current", "true");
            else l.removeAttribute("aria-current");
          });
        });
      }
    }
    window.addEventListener("scroll", spy, { passive: true });
    window.addEventListener("resize", spy);
    spy();
  }

  // ---------- Ghi chú cá nhân (localStorage theo lessonId, tự động lưu, Sao chép / Tải .txt) ----------
  function initNotes(lessonId) {
    var input = $("ls-notes-input");
    var status = $("ls-notes-status");
    var clear = $("ls-notes-clear");
    var copy = $("ls-notes-copy");
    var download = $("ls-notes-download");
    var count = $("ls-notes-count");
    var map = readMap(notesKey());
    input.value = map[lessonId] || "";
    var timer = null;

    function syncTools() {
      var has = !!input.value.trim();
      clear.hidden = !input.value;
      copy.hidden = !has;
      download.hidden = !has;
      count.textContent = input.value.length.toLocaleString("vi-VN") + " ký tự";
    }
    function save(showTime) {
      map = readMap(notesKey());
      if (input.value.trim()) map[lessonId] = input.value;
      else delete map[lessonId];
      writeMap(notesKey(), map);
      syncTools();
      if (showTime) status.textContent = "Đã lưu · " + new Date().toLocaleTimeString("vi-VN");
    }
    input.addEventListener("input", function () {
      status.textContent = "Đang gõ…";
      syncTools();
      clearTimeout(timer);
      timer = setTimeout(function () { save(true); }, 400);
    });
    input.addEventListener("blur", function () { clearTimeout(timer); save(true); });
    clear.onclick = function () {
      input.value = "";
      save(false);
      status.textContent = "Tự động lưu";
      input.focus();
    };
    // Sao chép ghi chú vào clipboard (ưu tiên Clipboard API, fallback chọn văn bản + execCommand)
    copy.onclick = function () {
      var text = input.value;
      if (!text) return;
      function done(ok) {
        status.textContent = ok ? "Đã sao chép" : "Không sao chép được — hãy chọn và nhấn Ctrl+C";
        if (ok) setTimeout(function () { status.textContent = "Đã lưu · " + new Date().toLocaleTimeString("vi-VN"); }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        input.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        done(ok);
      }
    };
    // Tải ghi chú thành tệp .txt (UTF-8)
    download.onclick = function () {
      if (!input.value.trim()) return;
      var lesson = window.__lsLesson || {};
      var head = "NETWIZ – Ghi chú bài học\n" + (lesson.title || lessonId) + "\n\n";
      var blob = new Blob([head + input.value + "\n"], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "netwiz-ghi-chu-" + lessonId + ".txt";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    };
    syncTools();
    status.textContent = "Tự động lưu";
  }

  // ---------- Thẻ luyện tập (bài tập đúng chương — link kèm ?id=) ----------
  function practiceCards(lesson, exercises) {
    return exercises.filter(function (e) {
      if (e.status !== "active" || e.chapterId !== lesson.chapterId) return false;
      return !lesson.practiceIds || lesson.practiceIds.indexOf(e.id) !== -1;
    })
      .map(function (e) {
        return { title: e.title || e.id, sub: PRACTICE_SUB[e.type] || "Bài tập thực hành", href: (TYPE2PAGE[e.type] || "#") + "?id=" + encodeURIComponent(e.id), action: "Làm" };
      });
  }
  // Bài không có khối "glossary" (tổng kết) thì thêm thẻ Luyện tập ở cuối cột chính
  function practiceSection(cards) {
    var sec = document.createElement("section");
    sec.className = "ls-card ls-block";
    sec.id = "ls-practice";
    var hd = document.createElement("div");
    hd.className = "ls-block__head";
    var tt = document.createElement("div");
    tt.className = "ls-block__titles";
    var e = document.createElement("p");
    e.className = "ls-eyebrow";
    e.textContent = "LUYỆN TẬP";
    var h2 = document.createElement("h2");
    h2.className = "ls-block__title";
    h2.textContent = "Bài luyện tập đúng chủ đề chương";
    tt.appendChild(e); tt.appendChild(h2);
    hd.appendChild(tt);
    sec.appendChild(hd);
    var ul = document.createElement("ul");
    ul.className = "ls-practice-cards";
    cards.forEach(function (c) {
      var li = document.createElement("li");
      li.className = "ls-practice-card";
      var info = document.createElement("div");
      info.className = "ls-practice-card__info";
      var b = document.createElement("b");
      b.textContent = c.title;
      info.appendChild(b);
      var sub = document.createElement("span");
      sub.textContent = c.sub || c.hint || "Bài tập thực hành";
      info.appendChild(sub);
      li.appendChild(info);
      var a = document.createElement("a");
      a.className = "ls-practice-card__go";
      a.href = c.href;
      a.textContent = (c.action || "Làm") + " →";
      li.appendChild(a);
      ul.appendChild(li);
    });
    sec.appendChild(ul);
    return sec;
  }

  // ---------- Nút "Đánh dấu đã học xong" (toggle, đồng bộ về dashboard) ----------
  function initDone(lesson, ch, siblings, pos) {
    var btn = $("ls-done");
    function sync() {
      var d = readMap(doneKey());
      var on = !!d[lesson.id];
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", String(on));
      btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>' +
        (on ? "Đã học xong · bấm để bỏ đánh dấu" : "Đánh dấu đã học xong");
    }
    btn.onclick = function () {
      var d = readMap(doneKey());
      if (d[lesson.id]) delete d[lesson.id]; else d[lesson.id] = true;
      writeMap(doneKey(), d);
      sync();
      renderHero(lesson, ch, siblings, pos, d);   // cập nhật chấm stepper + nhãn tiến độ
      if (window.NetWizUI && NetWizUI.showToast) {
        if (d[lesson.id]) NetWizUI.showToast("success", "Đã đánh dấu học xong", "Tiến độ bài học đã được đồng bộ về Bảng điều khiển sinh viên.");
        else NetWizUI.showToast("info", "Đã bỏ đánh dấu học xong", "Trạng thái bài học đã được cập nhật lại.");
      }
    };
    sync();
  }

  // Bài cuối cùng của chương trước (cùng khóa học) — dùng cho nút "← Chương X: …" ở đầu chương
  function previousChapterLesson(chapters, lessons, chapterId) {
    var cur = chapters.filter(function (c) { return c.id === chapterId; })[0];
    if (!cur) return null;
    var before = chapters.filter(function (c) { return c.courseId === cur.courseId && c.order < cur.order; })
      .sort(function (a, b) { return b.order - a.order; });
    for (var i = 0; i < before.length; i++) {
      var ls = lessons.filter(function (l) { return l.chapterId === before[i].id; }).sort(function (a, b) { return a.order - b.order; });
      if (ls.length) return { ch: before[i], lesson: ls[ls.length - 1] };
    }
    return null;
  }

  // Bài đầu tiên của chương kế tiếp (cùng khóa học) — dùng cho nút "Sang Chương X: … →" ở cuối chương
  function nextChapterLesson(chapters, lessons, chapterId) {
    var cur = chapters.filter(function (c) { return c.id === chapterId; })[0];
    if (!cur) return null;
    var after = chapters.filter(function (c) { return c.courseId === cur.courseId && c.order > cur.order; })
      .sort(function (a, b) { return a.order - b.order; });
    for (var i = 0; i < after.length; i++) {
      var ls = lessons.filter(function (l) { return l.chapterId === after[i].id; }).sort(function (a, b) { return a.order - b.order; });
      if (ls.length) return { ch: after[i], lesson: ls[0] };
    }
    return null;
  }

  // ---------- Điều hướng bài trước / bài sau ----------
  function renderFootNav(siblings, idx, chapters, lessons, lesson) {
    var prev = siblings[idx - 1], next = siblings[idx + 1];
    var pv = $("ls-prev"), nx = $("ls-next");
    function fill(a, item, dir) {
      if (!item) { a.hidden = true; return; }
      a.hidden = false;
      a.href = "lesson.html?id=" + encodeURIComponent(item.id);
      a.querySelector(".ls-foot__name").textContent = dir < 0 ? "← " + (item.title || "") : (item.title || "") + " →";
      a.setAttribute("aria-label", dir < 0 ? "Bài trước: " + item.title : "Bài sau: " + item.title);
    }
    fill(pv, prev, -1);
    fill(nx, next, 1);
    // Đầu chương → nút về bài cuối chương trước (vd. l10: "← Chương 2: Tầng ứng dụng")
    if (!prev && chapters && lessons) {
      var pvCh = previousChapterLesson(chapters, lessons, lesson.chapterId);
      if (pvCh) {
        var pTitle = String(pvCh.ch.title || "").replace(/^Chương\s*\d+\s*:\s*/i, "");
        var pLabel = "← Chương " + pvCh.ch.order + ": " + pTitle;
        pv.hidden = false;
        pv.href = "lesson.html?id=" + encodeURIComponent(pvCh.lesson.id);
        pv.querySelector(".ls-foot__name").textContent = pLabel;
        pv.setAttribute("aria-label", pLabel);
      }
    }
    // Hết bài trong chương → nút sang chương kế tiếp (vd. l5: "Sang Chương 2: Tầng ứng dụng →")
    if (!next && chapters && lessons) {
      var nxCh = nextChapterLesson(chapters, lessons, lesson.chapterId);
      if (nxCh) {
        var chTitle = String(nxCh.ch.title || "").replace(/^Chương\s*\d+\s*:\s*/i, "");
        var label = "Sang Chương " + nxCh.ch.order + ": " + chTitle;
        nx.hidden = false;
        nx.href = "lesson.html?id=" + encodeURIComponent(nxCh.lesson.id);
        nx.querySelector(".ls-foot__name").textContent = label + " →";
        nx.setAttribute("aria-label", label);
      } else {
        // Bài cuối khóa học (không còn chương kế tiếp cùng khóa) → về lộ trình học phần
        var backLabel = "Về lộ trình học phần";
        nx.hidden = false;
        nx.href = "student-dashboard.html#h-path";
        nx.querySelector(".ls-foot__name").textContent = backLabel + " →";
        nx.setAttribute("aria-label", backLabel);
      }
    }
  }

  // ---------- Render toàn bộ bài học ----------
  function render(lessons, chapters, exercises) {
    var lesson = lessons.filter(function (l) { return l.id === id; })[0];
    if (!lesson) {
      showMsg("missing", "Không tìm thấy bài học", 'Bài học "' + id + '" không tồn tại hoặc đã bị gỡ khỏi lộ trình. Bạn hãy chọn bài khác trong lộ trình.', false);
      return;
    }
    var ch = chapters.filter(function (c) { return c.id === lesson.chapterId; })[0] || {};
    var siblings = lessons.filter(function (l) { return l.chapterId === lesson.chapterId; })
      .sort(function (a, b) { return a.order - b.order; });
    var idx = siblings.map(function (l) { return l.id; }).indexOf(lesson.id);
    var pos = idx + 1;

    window.__lsLesson = lesson;   // tên bài dùng cho tệp ghi chú .txt (tải về)
    document.title = (lesson.title || "Bài học") + " | NetWiz";
    setTopbar("Lộ trình học phần / Chương " + (ch.order != null ? ch.order : "?") + " / Bài " + lessonNo(lesson, pos));

    // 1) Banner
    renderHero(lesson, ch, siblings, pos, readMap(doneKey()));

    // 2) Khối nội dung: blocks[] (schema chuẩn); bài cũ chưa có blocks thì fallback từ content
    var blocksBox = $("ls-blocks");
    blocksBox.textContent = "";
    var blocks = (lesson.blocks && lesson.blocks.length) ? lesson.blocks : [{ id: "noi-dung", type: "text", title: "Nội dung bài học", text: lesson.content || "" }];
    var cards = practiceCards(lesson, exercises);
    var sections = [];
    var hasPracticeBlock = blocks.some(function (b) { return b.type === "glossary"; });
    if (B) {
      blocks.forEach(function (b) {
        var el = B.render(b, { exercises: cards });
        if (!el) return;
        blocksBox.appendChild(el);
        if (el.id) {
          var titleEl = el.querySelector(".ls-block__title");
          sections.push({ id: el.id, el: el, label: b.toc || (titleEl ? titleEl.textContent : (b.title || b.id)) });
        }
      });
    }
    if (!hasPracticeBlock && cards.length) {
      var ps = practiceSection(cards);
      blocksBox.appendChild(ps);
      sections.push({ id: ps.id, el: ps, label: "Luyện tập" });
    }

    // 3) Mục lục + scrollspy
    renderToc(sections);

    // 4) Quiz, ghi chú, footer, nút đã học xong
    if (B && B.renderQuiz) B.renderQuiz($("ls-quiz"), $("ls-quiz-badge"), lesson.quiz, { lessonId: lesson.id, storageKey: "netwiz_lesson_quiz_" + me() });
    initNotes(lesson.id);
    renderFootNav(siblings, idx, chapters, lessons, lesson);
    initDone(lesson, ch, siblings, pos);

    setView("ready");
    // Đồng bộ lại gợi ý "← Vuốt ngang để xem thêm →" + bóng mờ ngay khi nội dung vừa hiện (trước đó lesson còn hidden)
    if (B && B.refreshScroll) { B.refreshScroll(); setTimeout(B.refreshScroll, 60); }

    // Mở link kèm #muc-luc thì cuộn tới đúng mục
    if (location.hash) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () { target.scrollIntoView({ block: "start" }); }, 30);
    }
  }

  // ---------- Vòng đời trang ----------
  function start() {
    setView("loading");
    if (!id) {
      showMsg("missing", "Chưa chọn bài học nào", "Đường dẫn thiếu tham số ?id= bài học. Hãy quay lại lộ trình và chọn một bài để bắt đầu.", false);
      return;
    }
    Promise.all([API.list("lessons"), API.list("chapters"), API.list("exercises")])
      .then(function (r) { render(r[0], r[1], r[2]); })
      .catch(function () {
        showMsg("error", "Không tải được dữ liệu bài học", "Không đọc được tệp dữ liệu db.json (có thể mất kết nối hoặc dữ liệu lỗi). Kiểm tra lại rồi bấm Thử lại.", true);
      });
  }

  $("retry").onclick = start;
  initReadbar();
  start();
})();
