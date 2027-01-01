/* NetWiz – lesson.js: trang Học bài (pages/student/lesson.html?id=l2) — render động theo ?id=
   Nội dung lấy từ mock API (db.json):
     lessons[].blocks      → các khối nội dung (render bởi lesson-blocks.js / lesson-diagrams.js)
     lessons[].quiz        → quiz kiểm tra nhanh ở cột phải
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
  function me() { var id = ((window.NetWizAuth && window.NetWizAuth.getSession()) || {}).id; return /^u\d+$/.test(id) ? id : "u4"; }

  // ---------- localStorage: "đã học xong" + ghi chú ----------
  function doneKey() { return "netwiz_lesson_done_" + me(); }
  function notesKey() { return "netwiz_lesson_notes_" + me(); }
  function readMap(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
  function writeMap(key, map) { try { localStorage.setItem(key, JSON.stringify(map)); } catch (e) { /* bỏ qua */ } }

  var TYPE_LABEL = { theory: "Lý thuyết", practice: "Thực hành" };
  var STATUS = { pending: "Đang chờ", passed: "Đạt", failed: "Chưa đạt" };
  var MOD2PAGE = {
    protocol: ["protocol-flashcards.html", "Thẻ giao thức & trắc nghiệm"],
    packet: ["packet-sim.html", "Mô phỏng gói tin"],
    subnet: ["network-calculation.html", "Bài tập tính toán subnet"],
    topology: ["topology-editor.html", "Xây tô pô"]
  };
  // Bài tập loại nào mở bằng công cụ nào
  var TYPE2PAGE = { subnet: "network-calculation.html", port: "protocol-flashcards.html", "packet-flow": "packet-sim.html" };
  var TYPE_LABEL_EX = { subnet: "Tính toán subnet", port: "Cổng dịch vụ", "packet-flow": "Luồng gói tin" };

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

  // ---------- Topbar: breadcrumb ngắn "Lộ trình / Chương X / Bài Y" (không lặp với H1) ----------
  function setTopbar(text) {
    document.body.setAttribute("data-topbar-title", text);
    var el = document.querySelector(".header__title");
    if (el) el.textContent = text;
    else document.addEventListener("DOMContentLoaded", function () {
      var e2 = document.querySelector(".header__title");
      if (e2) e2.textContent = text;
    }, { once: true });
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

  // ---------- Banner: pill chương/bài, badge, chấm stepper ----------
  function renderHero(lesson, ch, siblings, pos, doneMap) {
    var chTitle = String(ch.title || "").replace(/^Chương\s*\d+\s*:\s*/i, "");
    var chNo = ch.order != null ? ch.order : "?";
    $("ls-crumb").textContent = "← Lộ trình học phần · Chương " + chNo + ": " + chTitle;
    $("ls-chapter-pill").textContent = "CHƯƠNG " + chNo + " · BÀI " + pos + "/" + siblings.length;
    $("ls-type").textContent = TYPE_LABEL[lesson.type] || lesson.type || "Bài học";
    $("ls-dur").textContent = (lesson.durationMin || 0) + " phút";
    $("ls-level").textContent = "Mức độ: " + (lesson.level || "Cơ bản");
    // Tên giáo trình dễ đọc (không hiện mã nội bộ D11740)
    $("ls-sub").textContent = "Giáo trình: " + (lesson.textbook || "Mạng máy tính – CSE122");

    // Chấm stepper: bấm để nhảy sang bài khác cùng chương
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
      if (isCur) a.setAttribute("aria-current", "true");
      dots.appendChild(a);
    });
    $("ls-steps-label").textContent = "Bài " + pos + "/" + siblings.length + " · " + doneCount + "/" + siblings.length + " bài đã học xong";
  }

  // ---------- Mục lục + tự highlight theo scroll ----------
  function renderToc() {
    var toc = $("ls-toc");
    toc.textContent = "";
    var targets = [];
    function add(tid, label, el) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.className = "ls-toc__link";
      a.href = "#" + tid;
      a.textContent = label;
      li.appendChild(a);
      toc.appendChild(li);
      targets.push({ id: tid, link: a, el: el });
    }
    Array.prototype.forEach.call(document.querySelectorAll("#ls-blocks .ls-block"), function (sec) {
      var t = sec.querySelector(".ls-block__title");
      if (sec.id && t) add(sec.id, t.textContent, sec);
    });
    add("ls-practice", "Luyện tập", $("ls-practice"));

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
          t.link.classList.toggle("is-active", t === cur);
          if (t === cur) t.link.setAttribute("aria-current", "true");
          else t.link.removeAttribute("aria-current");
        });
      }
    }
    window.addEventListener("scroll", spy, { passive: true });
    window.addEventListener("resize", spy);
    spy();
  }

  // ---------- Quiz kiểm tra nhanh (cột phải) ----------
  function renderQuiz(quiz) {
    var box = $("ls-quiz");
    box.textContent = "";
    if (!quiz || !quiz.length) {
      var none = document.createElement("p");
      none.className = "ls-quiz__none";
      none.textContent = "Bài này chưa có quiz nhanh. Em có thể làm bài luyện tập bên dưới để tự kiểm tra.";
      box.appendChild(none);
      return;
    }
    var meta = document.createElement("p");
    meta.className = "ls-quiz__meta";
    meta.textContent = quiz.length + " câu hỏi · chọn đáp án để chấm điểm ngay";
    box.appendChild(meta);

    var answered = 0, correct = 0;
    quiz.forEach(function (q, qi) {
      var item = document.createElement("div");
      item.className = "ls-quiz__item";
      var qt = document.createElement("p");
      qt.className = "ls-quiz__q";
      qt.textContent = (qi + 1) + ". " + q.q;
      item.appendChild(qt);

      var opts = document.createElement("div");
      opts.className = "ls-quiz__opts";
      var explain = document.createElement("p");
      explain.className = "ls-quiz__explain";
      explain.hidden = true;
      var buttons = [];
      (q.options || []).forEach(function (opt, oi) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ls-quiz__opt";
        var mark = document.createElement("b");
        mark.textContent = String.fromCharCode(65 + oi);
        var span = document.createElement("span");
        span.textContent = opt;
        b.appendChild(mark);
        b.appendChild(span);
        b.onclick = function () {
          var right = oi === q.answer;
          answered++;
          if (right) correct++;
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
          explain.appendChild(document.createTextNode(q.explain || ""));
          if (answered === quiz.length) showScore();
        };
        buttons.push(b);
        opts.appendChild(b);
      });
      item.appendChild(opts);
      item.appendChild(explain);
      box.appendChild(item);
    });

    function showScore() {
      var score = document.createElement("p");
      score.className = "ls-quiz__score";
      score.setAttribute("role", "status");
      score.textContent = "Kết quả: đúng " + correct + "/" + quiz.length + " câu" +
        (correct === quiz.length ? " — tuyệt vời!" : correct >= quiz.length / 2 ? " — khá tốt, xem lại giải thích các câu sai nhé." : " — em nên đọc lại phần lý thuyết rồi làm lại.");
      box.appendChild(score);
      var reset = document.createElement("button");
      reset.type = "button";
      reset.className = "ls-quiz__reset";
      reset.textContent = "Làm lại quiz";
      reset.onclick = function () { renderQuiz(quiz); };
      box.appendChild(reset);
    }
  }

  // ---------- Ghi chú cá nhân (localStorage theo lessonId) ----------
  function initNotes(lessonId) {
    var input = $("ls-notes-input");
    var status = $("ls-notes-status");
    var clear = $("ls-notes-clear");
    var map = readMap(notesKey());
    input.value = map[lessonId] || "";
    var timer = null;

    function syncClear() { clear.hidden = !input.value; }
    function save(showTime) {
      map = readMap(notesKey());
      if (input.value.trim()) map[lessonId] = input.value;
      else delete map[lessonId];
      writeMap(notesKey(), map);
      syncClear();
      if (showTime) {
        status.textContent = "Đã tự lưu · " + new Date().toLocaleTimeString("vi-VN");
      }
    }
    input.addEventListener("input", function () {
      status.textContent = "Đang gõ…";
      clearTimeout(timer);
      timer = setTimeout(function () { save(true); }, 400);
    });
    input.addEventListener("blur", function () { clearTimeout(timer); save(false); });
    clear.onclick = function () {
      input.value = "";
      save(false);
      status.textContent = "Đã xóa ghi chú";
      input.focus();
    };
    syncClear();
    status.textContent = input.value ? "Đã khôi phục ghi chú đã lưu" : "";
  }

  // ---------- Luyện tập đúng chương (link kèm ?id= bài tập) ----------
  function renderPractice(lesson, exercises, subs) {
    var pb = $("ls-practice-body");
    pb.textContent = "";
    // Lọc theo chapterId của bài tập — không gắn nhầm bài HTTPS/DNS vào Chương 1
    var exs = exercises.filter(function (e) { return e.status === "active" && e.chapterId === lesson.chapterId; });

    if (exs.length) {
      var ul = document.createElement("ul");
      ul.className = "ls-exlist";
      exs.forEach(function (e) {
        var li = document.createElement("li");
        var sub = subs.filter(function (s) { return s.exerciseId === e.id && s.studentId === me(); })[0];
        if (sub) {
          var pill = document.createElement("span");
          pill.className = "ls-pill ls-pill--" + sub.status;
          pill.textContent = STATUS[sub.status] || sub.status;
          li.appendChild(pill);
        }
        var a = document.createElement("a");
        a.href = (TYPE2PAGE[e.type] || "#") + "?id=" + encodeURIComponent(e.id);
        a.textContent = e.title || e.id;
        li.appendChild(a);
        var tag = document.createElement("span");
        tag.className = "ls-exlist__tag";
        tag.textContent = (TYPE_LABEL_EX[e.type] || e.type) + " · " + (e.maxScore || 10) + " điểm";
        li.appendChild(tag);
        ul.appendChild(li);
      });
      pb.appendChild(ul);
    } else {
      var none = document.createElement("p");
      none.className = "ls-practice__none";
      none.textContent = "Chương này chưa có bài tập trên hệ thống. Em có thể ôn lại bằng công cụ bên dưới hoặc hỏi giảng viên.";
      pb.appendChild(none);
    }

    var mp = MOD2PAGE[lesson.module];
    if (mp) {
      var tools = document.createElement("div");
      tools.className = "ls-practice__tools";
      var tbtn = document.createElement("a");
      tbtn.className = "btn btn--primary";
      tbtn.href = mp[0] + "?id=" + encodeURIComponent(lesson.id);
      tbtn.textContent = "Mở công cụ: " + mp[1] + " →";
      tools.appendChild(tbtn);
      pb.appendChild(tools);
    }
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

  // ---------- Điều hướng bài trước / bài sau ----------
  function renderFootNav(siblings, idx) {
    var prev = siblings[idx - 1], next = siblings[idx + 1];
    var pv = $("ls-prev"), nx = $("ls-next");
    function fill(a, item) {
      if (!item) { a.hidden = true; return; }
      a.hidden = false;
      a.href = "lesson.html?id=" + encodeURIComponent(item.id);
      a.querySelector(".ls-foot__name").textContent = item.title || "";
    }
    fill(pv, prev);
    fill(nx, next);
  }

  // ---------- Render toàn bộ bài học ----------
  function render(lessons, chapters, exercises, subs) {
    var lesson = lessons.filter(function (l) { return l.id === id; })[0];
    if (!lesson) {
      showMsg("missing", "Không tìm thấy bài học", 'Bài học "' + id + '" không tồn tại hoặc đã bị gỡ khỏi lộ trình. Em hãy chọn bài khác trong lộ trình.', false);
      return;
    }
    var ch = chapters.filter(function (c) { return c.id === lesson.chapterId; })[0] || {};
    var siblings = lessons.filter(function (l) { return l.chapterId === lesson.chapterId; })
      .sort(function (a, b) { return a.order - b.order; });
    var idx = siblings.map(function (l) { return l.id; }).indexOf(lesson.id);
    var pos = idx + 1;

    document.title = (lesson.title || "Bài học") + " | NetWiz";
    setTopbar("Lộ trình / Chương " + (ch.order != null ? ch.order : "?") + " / Bài " + (lesson.order != null ? lesson.order : pos));

    // Tiêu đề bài học (H1) — topbar chỉ giữ breadcrumb ngắn ở trên nên không bị lặp
    $("ls-title").textContent = lesson.title || "Bài học";

    // 1) Banner
    renderHero(lesson, ch, siblings, pos, readMap(doneKey()));

    // 2) Khối nội dung: blocks[] (schema chuẩn); bài cũ chưa có blocks thì fallback từ content
    var blocksBox = $("ls-blocks");
    blocksBox.textContent = "";
    var blocks = (lesson.blocks && lesson.blocks.length) ? lesson.blocks : [{ id: "noi-dung", type: "text", title: "Nội dung bài học", text: lesson.content || "" }];
    if (B) {
      blocks.forEach(function (b) {
        var el = B.render(b);
        if (el) blocksBox.appendChild(el);
      });
    }

    // 3) Mục lục + scrollspy
    renderToc();

    // 4) Luyện tập, quiz, ghi chú, footer, nút đã học xong
    renderPractice(lesson, exercises, subs);
    renderQuiz(lesson.quiz);
    initNotes(lesson.id);
    renderFootNav(siblings, idx);
    initDone(lesson, ch, siblings, pos);

    setView("ready");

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
    Promise.all([API.list("lessons"), API.list("chapters"), API.list("exercises"), API.list("submissions")])
      .then(function (r) { render(r[0], r[1], r[2], r[3]); })
      .catch(function () {
        showMsg("error", "Không tải được dữ liệu bài học", "Không đọc được tệp dữ liệu db.json (có thể mất kết nối hoặc dữ liệu lỗi). Kiểm tra lại rồi bấm Thử lại.", true);
      });
  }

  $("retry").onclick = start;
  initReadbar();
  start();
})();
