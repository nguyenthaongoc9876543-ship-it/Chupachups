function calcSubnet(ip, prefix) {
  var parts = ip.trim().split(".");
  if (parts.length !== 4 || !parts.every(function (p) { return /^\d{1,3}$/.test(p) && +p <= 255; })) throw new Error("Địa chỉ IP gồm 4 số từ 0 đến 255, cách nhau bằng dấu chấm.");
  if (!/^\d{1,2}$/.test(prefix) || +prefix > 32) throw new Error("Tiền tố là số nguyên từ 0 đến 32.");
  var n = parts.reduce(function (t, p) { return t * 256 + +p; }, 0), size = Math.pow(2, 32 - prefix);
  var net = Math.floor(n / size) * size, last = net + size - 1;
  function dot(x) { return [24, 16, 8, 0].map(function (s) { return Math.floor(x / Math.pow(2, s)) % 256; }).join("."); }
  var p2p = +prefix >= 31;
  return [["Mặt nạ mạng con", dot(4294967296 - size)], ["Địa chỉ mạng", dot(net) + "/" + +prefix], ["Địa chỉ broadcast", +prefix >= 31 ? "Không có" : dot(last)],
    ["Host đầu tiên", dot(p2p ? net : net + 1)], ["Host cuối cùng", dot(p2p ? last : last - 1)], ["Số host dùng được", String(p2p ? size : size - 2)]];
}
function parseMask(value) {
  var v = value.trim().replace(/^\//, "");
  if (/^\d{1,2}$/.test(v) && +v <= 32) return +v;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(v) && v.split(".").every(function (p) { return +p <= 255; })) {
    var bits = v.split(".").map(function (p) { return (+p).toString(2).padStart(8, "0"); }).join("");
    if (/^1*0*$/.test(bits)) return bits.replace(/0/g, "").length;
  }
  throw new Error("Mask phải là /0 đến /32 hoặc dạng 255.255.255.0 (các bit 1 liền nhau).");
}

if (typeof document !== "undefined") (function () {
  var FIELDS = ["network", "broadcast", "hosts", "firstHost", "lastHost"];
  var exercises = [], mine = [];
  function el(id) { return document.getElementById(id); }
  function error(id, msg) { el(id + "-err").textContent = msg; el(id).setAttribute("aria-invalid", msg ? "true" : "false"); }
  function node(tag, text, cls) { var n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; return n; }
  function isIp(v) { return /^(\d{1,3}\.){3}\d{1,3}$/.test(v) && v.split(".").every(function (p) { return +p <= 255; }); }
  function me() {
    var id = ((window.NetWizAuth && window.NetWizAuth.getSession()) || {}).id;
    return /^u\d+$/.test(id) ? id : "u4"; // phiên demo dùng sinh viên u4
  }

  el("form").addEventListener("submit", function (e) {
    e.preventDefault();
    error("ip", ""); error("mask", ""); el("out").hidden = true;
    var ip = el("ip").value.trim(), prefix, rows;
    if (!isIp(ip)) { error("ip", "Địa chỉ IP gồm 4 số từ 0 đến 255, cách nhau bằng dấu chấm."); el("ip").focus(); return; }
    try { prefix = parseMask(el("mask").value); } catch (x) { error("mask", x.message); el("mask").focus(); return; }
    rows = calcSubnet(ip, String(prefix));
    el("result").textContent = "";
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.append(node("th", r[0]), node("td", r[1], "table__cell--mono"));
      el("result").appendChild(tr);
    });
    el("legend").textContent = prefix + " bit mạng (nền xanh), " + (32 - prefix) + " bit host (nền vàng, gạch chân).";
    var i = 0;
    el("bits").textContent = "";
    ip.split(".").forEach(function (p) {
      var group = document.createElement("span");
      (+p).toString(2).padStart(8, "0").split("").forEach(function (bit) { group.appendChild(node("b", bit, i++ < prefix ? "net" : "host")); });
      el("bits").appendChild(group);
    });
    var special = prefix >= 31;
    el("steps").textContent = "";
    ["Mask /" + prefix + " nghĩa là " + prefix + " bit đầu là bit mạng, tương ứng " + rows[0][1] + ".",
     "Lấy IP AND mask (đặt mọi bit host về 0) được địa chỉ mạng " + rows[1][1] + ".",
     special ? "Mạng /31 và /32 không có địa chỉ broadcast riêng." : "Đặt mọi bit host thành 1 được địa chỉ broadcast " + rows[2][1] + ".",
     special ? "Số địa chỉ dùng được là 2^" + (32 - prefix) + " = " + rows[5][1] + "." : "Số host = 2^" + (32 - prefix) + " - 2 = " + rows[5][1] + " (trừ địa chỉ mạng và broadcast).",
     "Dải host hợp lệ từ " + rows[3][1] + " đến " + rows[4][1] + "."
    ].forEach(function (t) { el("steps").appendChild(node("li", t)); });
    el("out").hidden = false;
  });

  function show() {
    var ex = exercises.find(function (x) { return x.id === el("exercise").value; });
    var sub = mine.filter(function (s) { return s.exerciseId === ex.id; }).pop();
    el("question").textContent = ex.question;
    var text = !sub ? "Chưa nộp." : sub.status === "pending" ? "Đang chờ chấm." : (sub.status === "passed" ? "Đạt" : "Chưa đạt, bạn có thể nộp lại") + (sub.score != null ? " · " + sub.score + " điểm" : "") + (sub.feedback ? " · " + sub.feedback : "");
    el("status").textContent = "Trạng thái: " + text;
    el("answers").disabled = !!sub && sub.status !== "failed";
    FIELDS.forEach(function (k) { el(k).value = sub ? sub.answer[k] : ""; error(k, ""); });
  }

  function fail(msg) {
    el("state").hidden = false; el("state").className = "alert alert--danger"; el("state").textContent = msg;
    el("retry").hidden = false;
  }

  function load() {
    el("retry").hidden = true; el("state").hidden = false;
    el("state").className = "alert alert--info"; el("state").textContent = "Đang tải bài tập…";
    NetWizAPI.config.dbUrl = "../../db.json";
    NetWizAPI.init().then(function () {
      return Promise.all([NetWizAPI.list("exercises"), NetWizAPI.list("submissions")]);
    }).then(function (r) {
      exercises = r[0].filter(function (x) { return x.type === "subnet" && x.status === "active"; });
      mine = r[1].filter(function (s) { return s.studentId === me(); });
      if (!exercises.length) { el("state").textContent = "Chưa có bài tập subnet nào."; return; }
      el("exercise").textContent = "";
      exercises.forEach(function (x) { var o = node("option", x.title); o.value = x.id; el("exercise").appendChild(o); });
      // Link từ trang bài học dạng network-calculation.html?id=e2 → chọn sẵn bài tập đó
      var want = new URLSearchParams(location.search).get("id");
      if (want && exercises.some(function (x) { return x.id === want; })) el("exercise").value = want;
      el("state").hidden = true; el("submit-form").hidden = false; show();
    }).catch(function () { fail("Không tải được bài tập."); });
  }

  el("exercise").addEventListener("change", show);
  el("retry").addEventListener("click", load);
  el("submit-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var answer = {}, first = null;
    FIELDS.forEach(function (k) {
      var v = el(k).value.trim();
      var msg = !v ? "Vui lòng nhập." : k === "hosts" ? (/^\d+$/.test(v) ? "" : "Nhập số nguyên không âm.") : (isIp(v) ? "" : "Nhập địa chỉ IPv4 hợp lệ.");
      error(k, msg);
      if (msg && !first) first = k;
      answer[k] = k === "hosts" ? +v : v;
    });
    if (first) { el(first).focus(); return; }
    el("answers").disabled = true;
    NetWizAPI.create("submissions", { exerciseId: el("exercise").value, studentId: me(), answer: answer, status: "pending", score: null, feedback: "", submittedAt: new Date().toISOString() })
      .then(function (saved) { mine.push(saved); el("state").hidden = true; show(); })
      .catch(function () { el("answers").disabled = false; el("state").hidden = false; el("state").className = "alert alert--danger"; el("state").textContent = "Nộp bài chưa thành công, hãy thử lại."; });
  });
  load();
})();
