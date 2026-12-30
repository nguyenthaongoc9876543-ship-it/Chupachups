/* NetWiz – snow-bar.js: tuyết rơi nhẹ CHỈ trong thanh header của dashboard (.header)
 * - Không chặn thao tác (pointer-events: none), ẩn với trình đọc màn hình (aria-hidden)
 * - Tự tắt khi người dùng bật "giảm chuyển động" (prefers-reduced-motion)
 * - Chỉ chạy trên các trang có app shell (có phần tử .header); trang khách/login không có tuyết
 */
(function () {
  "use strict";

  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (window.__nwSnowBar) return;
  window.__nwSnowBar = true;

  function start() {
    var header = document.querySelector(".header");
    if (!header) return;
    if (header.querySelector(".snow-bar-canvas")) return;

    var canvas = document.createElement("canvas");
    canvas.className = "snow-bar-canvas";
    canvas.setAttribute("aria-hidden", "true");
    header.appendChild(canvas);

    var ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) { canvas.remove(); return; }

    var DPR = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0;
    var H = 0;
    var flakes = [];
    var running = true;
    var last = 0;
    var color = "120,150,205";

    function pickColor() {
      var bg = window.getComputedStyle(header).backgroundColor || "";
      var m = /rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(bg);
      var lum = m ? (+m[1] * 0.3 + +m[2] * 0.6 + +m[3] * 0.1) : 255;
      color = lum < 140 ? "255,255,255" : "120,150,205";
    }

    function makeFlake(anywhere) {
      var h = Math.max(1, header.clientHeight);
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * h : -4,
        r: 0.7 + Math.random() * 1.5,
        vy: 0.25 + Math.random() * 0.5,
        sway: 0.2 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.3 + Math.random() * 0.45
      };
    }

    function resize() {
      W = header.clientWidth || 1;
      H = header.clientHeight || 1;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var want = Math.max(8, Math.min(26, Math.round(W / 60)));
      while (flakes.length < want) flakes.push(makeFlake(true));
      if (flakes.length > want) flakes.length = want;
    }

    function frame(ts) {
      if (!running) return;
      var dt = last ? Math.min(40, ts - last) : 16;
      last = ts;
      var k = dt / 16.7;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgb(" + color + ")";
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * k;
        f.x += Math.sin(ts / 1200 + f.phase) * f.sway * 0.5 * k + 0.05 * k;
        if (f.y > H + 3) { f.y = -3; f.x = Math.random() * W; f.r = 0.7 + Math.random() * 1.5; }
        if (f.x > W + 4) f.x = -4;
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      window.requestAnimationFrame(frame);
    }

    resize();
    pickColor();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      running = !document.hidden;
      if (running) { last = 0; window.requestAnimationFrame(frame); }
    });
    window.requestAnimationFrame(frame);
  }

  function boot() {
    if (document.querySelector(".header")) { start(); return; }
    var tries = 0;
    var timer = window.setInterval(function () {
      if (document.querySelector(".header")) { window.clearInterval(timer); start(); }
      else if (++tries > 80) { window.clearInterval(timer); }
    }, 100);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
