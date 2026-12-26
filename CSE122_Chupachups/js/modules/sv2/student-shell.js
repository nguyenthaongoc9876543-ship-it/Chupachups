// Khung menu cho 3 màn sinh viên, dùng class của css/style.css. Nạp TRƯỚC ui.js.
(function () {
  var page = document.body.dataset.page, title = document.body.dataset.title;
  var links = [["student-dashboard", "Tổng quan"], ["topology-editor", "Tô pô mạng"], ["packet-sim", "Mô phỏng gói tin"], ["network-calculation", "Tính subnet"], ["protocol-flashcards", "Thẻ giao thức"]];
  var nav = links.map(function (l) {
    return '<a class="nav-link' + (l[0] === page ? ' is-active" aria-current="page' : '') + '" href="' + l[0] + '.html"><span class="nav-link__label">' + l[1] + '</span></a>';
  }).join("");
  var main = document.querySelector("main");
  document.body.insertAdjacentHTML("afterbegin", '<div class="app"><aside class="sidebar"><div class="sidebar__brand"><span class="sidebar__brand-logo">NW</span><span class="sidebar__brand-name">NetWiz</span></div><nav class="sidebar__nav">' + nav + '</nav></aside><div class="sidebar-overlay"></div><div class="app__main"><header class="header"><button class="btn btn--ghost btn--sm" data-sidebar-toggle aria-label="Ẩn hiện menu">☰</button><p class="header__title">' + title + '</p></header></div></div>');
  document.querySelector(".app__main").appendChild(main);
})();
