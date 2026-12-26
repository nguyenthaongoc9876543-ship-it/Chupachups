var cards = [], i = 0;
function el(id) { return document.getElementById(id); }
function show() {
  var c = cards[i];
  el("count").textContent = "Thẻ " + (i + 1) + " / " + cards.length;
  el("name").textContent = c.name;
  el("back").hidden = true;
  el("back").innerHTML = "";
  [c.desc, "Tầng: " + c.layer, "Cổng: " + c.port, "Giao vận: " + c.transport].forEach(function (t) {
    var p = document.createElement("p"); p.textContent = t; el("back").appendChild(p);
  });
}
function move(step) { if (cards.length) { i = (i + step + cards.length) % cards.length; show(); } }
el("prev").onclick = function () { move(-1); };
el("next").onclick = function () { move(1); };
el("flip").onclick = function () { if (cards.length) el("back").hidden = !el("back").hidden; };
api.get("protocols").then(function (data) {
  cards = data;
  if (!cards.length) { el("status").textContent = "Chưa có thẻ nào trong db.json."; return; }
  el("status").remove(); show();
}).catch(function () {
  el("status").className = "alert alert--danger";
  el("status").textContent = "Không tải được thẻ. Hãy chạy json-server ở cổng 3001 rồi tải lại trang.";
});
