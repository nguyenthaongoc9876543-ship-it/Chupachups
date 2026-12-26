function calcSubnet(ip, prefix) {
  var parts = ip.trim().split(".");
  if (parts.length !== 4 || !parts.every(function (p) { return /^\d{1,3}$/.test(p) && +p <= 255; })) throw new Error("Địa chỉ IP gồm 4 số từ 0 đến 255, cách nhau bằng dấu chấm.");
  if (!/^\d{1,2}$/.test(prefix) || +prefix > 32) throw new Error("Tiền tố là số nguyên từ 0 đến 32.");
  var n = parts.reduce(function (t, p) { return t * 256 + +p; }, 0), size = Math.pow(2, 32 - prefix);
  var net = Math.floor(n / size) * size, last = net + size - 1;
  function dot(x) { return [24, 16, 8, 0].map(function (s) { return Math.floor(x / Math.pow(2, s)) % 256; }).join("."); }
  var p2p = +prefix >= 31;
  return [["Mặt nạ mạng con", dot(4294967296 - size)], ["Địa chỉ mạng", dot(net) + "/" + +prefix], ["Địa chỉ quảng bá", +prefix >= 31 ? "Không có" : dot(last)],
    ["Host đầu tiên", dot(p2p ? net : net + 1)], ["Host cuối cùng", dot(p2p ? last : last - 1)], ["Số host dùng được", String(p2p ? size : size - 2)]];
}
if (typeof document !== "undefined") {
  document.getElementById("form").addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("result"), err = document.getElementById("error");
    err.textContent = ""; out.innerHTML = "";
    try {
      calcSubnet(document.getElementById("ip").value, document.getElementById("prefix").value).forEach(function (row) {
        out.insertAdjacentHTML("beforeend", "<tr><th>" + row[0] + '</th><td class="table__cell--mono">' + row[1] + "</td></tr>");
      });
    } catch (x) { err.textContent = x.message; }
  });
}
