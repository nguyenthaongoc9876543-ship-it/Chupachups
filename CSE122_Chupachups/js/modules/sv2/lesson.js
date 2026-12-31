/* NetWiz – lesson.js: trang Học bài (pages/student/lesson.html?id=l1) — nội dung lấy từ mock API (db.json) */
(function () {
  "use strict";
  var API = window.NetWizAPI;
  if (!API) return;
  API.config.dbUrl = "../../db.json";

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function me() { var id = ((window.NetWizAuth && window.NetWizAuth.getSession()) || {}).id; return /^u\d+$/.test(id) ? id : "u4"; }
  function doneKey() { return "netwiz_lesson_done_" + me(); }
  function getDone() { try { return JSON.parse(localStorage.getItem(doneKey())) || {}; } catch (e) { return {}; } }
  function setDone(map) { try { localStorage.setItem(doneKey(), JSON.stringify(map)); } catch (e) { /* bỏ qua */ } }

  var TYPE_LABEL = { theory: "Lý thuyết", practice: "Thực hành" };
  var STATUS = { pending: "Đang chờ", passed: "Đạt", failed: "Chưa đạt" };
  var MOD2PAGE = {
    protocol: ["protocol-flashcards.html", "Thẻ giao thức & trắc nghiệm"],
    packet: ["packet-sim.html", "Mô phỏng gói tin"],
    subnet: ["network-calculation.html", "Bài tập tính toán subnet"],
    topology: ["topology-editor.html", "Xây tô pô"]
  };
  var MOD2TYPE = { protocol: ["port"], packet: ["packet-flow"], subnet: ["subnet"], topology: ["packet-flow"] };

  var id = new URLSearchParams(location.search).get("id") || "l1";

  function show(msg, type) { $("state").hidden = false; $("state").className = "alert alert--" + type; $("state").textContent = msg; }

  function renderContent(text) {
    var box = $("ls-content");
    box.textContent = "";
    var ul = null;
    String(text || "Chưa có nội dung bài học.").split(/\r?\n/).forEach(function (line) {
      var t = line.trim();
      if (!t) return;
      if (t.charAt(0) === "•") {
        if (!ul) { ul = document.createElement("ul"); box.appendChild(ul); }
        var li = document.createElement("li");
        li.textContent = t.slice(1).trim();
        ul.appendChild(li);
      } else {
        ul = null;
        var p = document.createElement("p");
        p.textContent = t;
        box.appendChild(p);
      }
    });
  }

  function start() {
    $("retry").hidden = true;
    $("lesson").hidden = true;
    show("Đang tải bài học…", "info");
    Promise.all([API.list("lessons"), API.list("chapters"), API.list("exercises"), API.list("submissions")])
      .then(function (r) {
        var lessons = r[0], chapters = r[1], exercises = r[2], subs = r[3];
        var lesson = lessons.filter(function (l) { return l.id === id; })[0];
        if (!lesson) { show("Không tìm thấy bài học " + id + ".", "danger"); $("retry").hidden = false; return; }
        var ch = chapters.filter(function (c) { return c.id === lesson.chapterId; })[0] || {};
        var siblings = lessons.filter(function (l) { return l.chapterId === lesson.chapterId; })
          .sort(function (a, b) { return a.order - b.order; });
        var idx = siblings.map(function (l) { return l.id; }).indexOf(lesson.id);

        document.title = (lesson.title || "Bài học") + " | NetWiz";
        var chTitle = String(ch.title || "").replace(/^Chương\s*\d+\s*:\s*/i, "");
        $("ls-crumb").innerHTML = '<a href="student-dashboard.html#h-path">← Lộ trình học phần</a> · Chương ' + esc(ch.order || "") + ": " + esc(chTitle);
        $("ls-title").textContent = lesson.title || "Bài học";
        $("ls-meta").textContent = (TYPE_LABEL[lesson.type] || lesson.type || "") + " · " + (lesson.durationMin || 0) + " phút · Nguồn: " + (lesson.source || "D11740");
        renderContent(lesson.content);

        // Luyện tập: nút mở công cụ + danh sách bài tập cùng module
        var pb = $("ls-practice-body");
        pb.textContent = "";
        var mp = MOD2PAGE[lesson.module];
        if (mp) {
          var a = document.createElement("a");
          a.href = mp[0];
          a.className = "btn btn--primary";
          a.textContent = "Mở công cụ: " + mp[1] + " →";
          pb.appendChild(a);
        }
        var types = MOD2TYPE[lesson.module] || [];
        var exs = exercises.filter(function (e) { return types.indexOf(e.type) !== -1 && e.status === "active"; });
        if (exs.length) {
          var h = document.createElement("p");
          h.style.margin = "12px 0 6px";
          h.textContent = "Bài tập cùng module (" + exs.length + "):";
          pb.appendChild(h);
          var ul = document.createElement("ul");
          exs.forEach(function (e) {
            var li = document.createElement("li");
            var sub = subs.filter(function (s) { return s.exerciseId === e.id && s.studentId === me(); })[0];
            if (sub) {
              var pill = document.createElement("span");
              pill.className = "ls-pill ls-pill--" + sub.status;
              pill.textContent = STATUS[sub.status] || sub.status;
              li.appendChild(pill);
            }
            var link = document.createElement("a");
            link.href = mp ? mp[0] : "#";
            link.textContent = e.title || e.id;
            li.appendChild(link);
            ul.appendChild(li);
          });
          pb.appendChild(ul);
        }

        // Đánh dấu đã học xong
        function syncDone() {
          var d = getDone();
          var on = !!d[lesson.id];
          $("ls-done").textContent = on ? "✓ Đã học xong (bấm để bỏ đánh dấu)" : "Đánh dấu đã học xong";
          $("ls-done").setAttribute("aria-pressed", String(on));
        }
        $("ls-done").onclick = function () { var d = getDone(); if (d[lesson.id]) delete d[lesson.id]; else d[lesson.id] = true; setDone(d); syncDone(); };
        syncDone();

        // Trước / sau
        var prev = siblings[idx - 1], next = siblings[idx + 1];
        var pv = $("ls-prev"), nx = $("ls-next");
        if (prev) { pv.hidden = false; pv.href = "lesson.html?id=" + encodeURIComponent(prev.id); pv.innerHTML = "<small>← Bài trước</small>" + esc(prev.title); } else pv.hidden = true;
        if (next) { nx.hidden = false; nx.href = "lesson.html?id=" + encodeURIComponent(next.id); nx.innerHTML = "<small>Bài sau →</small>" + esc(next.title); nx.style.textAlign = "right"; } else nx.hidden = true;

        $("state").hidden = true;
        $("lesson").hidden = false;
      })
      .catch(function () { show("Không tải được bài học. Kiểm tra dữ liệu và thử lại.", "danger"); $("retry").hidden = false; });
  }

  $("retry").onclick = start;
  start();
})();
