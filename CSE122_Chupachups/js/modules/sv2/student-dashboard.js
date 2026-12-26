var STUDENT = "Nguyễn Minh Anh"; // tạm cố định, chờ màn đăng nhập
function esc(v) { var d = document.createElement("div"); d.textContent = v == null ? "" : v; return d.innerHTML; }
function stat(label, value) { return '<div class="stat-card"><span class="stat-card__label">' + label + '</span><p class="stat-card__value">' + value + '</p></div>'; }
var box = document.getElementById("status");
Promise.all([api.get("assignments"), api.get("submissions")]).then(function (r) {
  var mine = r[1].filter(function (s) { return s.student === STUDENT; });
  var done = mine.map(function (s) { return String(s.assignmentId); });
  var open = r[0].filter(function (a) { return a.active && done.indexOf(String(a.id)) < 0; });
  var scores = mine.filter(function (s) { return typeof s.score === "number"; });
  var avg = scores.length ? (scores.reduce(function (t, s) { return t + s.score; }, 0) / scores.length).toFixed(1).replace(".", ",") : "—";
  box.remove();
  document.getElementById("stats").innerHTML = stat("Bài cần làm", open.length) + stat("Bài đã nộp", mine.length) + stat("Điểm trung bình", avg);
  document.getElementById("tasks").innerHTML = open.length ? '<ul class="list">' + open.map(function (a) {
    return '<li class="list__item"><div class="list__main"><p class="list__title">' + esc(a.title) + '</p><p class="list__meta">' + esc(a.type) + " · Hạn " + esc(a.due.split("-").reverse().join("/")) + "</p></div></li>";
  }).join("") + "</ul>" : '<p class="muted">Bạn không còn bài nào cần làm.</p>';
}).catch(function () {
  box.className = "alert alert--danger";
  box.textContent = "Không tải được dữ liệu. Hãy chạy json-server ở cổng 3001 rồi tải lại trang.";
});
