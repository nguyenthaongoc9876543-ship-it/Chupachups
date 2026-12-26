// NetWiz - index.js
const TOOLS_DATA = [
  {
    title: "Xây tô pô",
    desc: "Kéo thả PC, Switch, Router, Server; cấu hình IP, subnet mask và gateway cho từng thiết bị.",
    href: "../student/topology-editor.html",
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M12 7.5V12M12 12L7.5 17M12 12L16.5 17"/></svg>`
  },
  {
    title: "Mô phỏng gói tin",
    desc: "Quan sát gói tin đi qua từng tầng, xem header và bảng định tuyến theo thời gian thực.",
    href: "../student/packet-sim.html",
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/><line x1="19" y1="5" x2="19" y2="19"/></svg>`
  },
  {
    title: "Bài tập tính toán",
    desc: "Luyện chia mạng con, tính broadcast và dải host hợp lệ với phản hồi chấm điểm tức thì.",
    href: "../student/network-calculation.html",
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="12" y2="14"/></svg>`
  }
];

const TOPICS_DATA = [
  { title: "Mô hình OSI & TCP/IP", meta: "7 tầng · 4 tầng", level: "Cơ bản", badge: "badge-basic" },
  { title: "Địa chỉ IPv4 & Subnetting", meta: "192.168.10.0/24", level: "Trung cấp", badge: "badge-mid" },
  { title: "ARP, DHCP, DNS", meta: "Port 67/68 · 53", level: "Cơ bản", badge: "badge-basic" },
  { title: "Định tuyến tĩnh & OSPF", meta: "OSPF area 0", level: "Nâng cao", badge: "badge-adv" }
];

function renderTools() {
  const el = document.getElementById("toolsGrid");
  el.innerHTML = TOOLS_DATA.map(
    (t) => `
      <article class="card tool-card">
        <div class="tool-icon">${t.icon}</div>
        <h3>${t.title}</h3>
        <p>${t.desc}</p>
        <a href="${t.href}" class="tool-link">Tìm hiểu thêm <span aria-hidden="true">→</span></a>
      </article>
    `
  ).join("");
}

function renderTopics() {
  const el = document.getElementById("topicsGrid");
  el.innerHTML = TOPICS_DATA.map(
    (t) => `
      <article class="card topic-card">
        <h3>${t.title}</h3>
        <p>${t.meta}</p>
        <span class="badge ${t.badge}">${t.level}</span>
      </article>
    `
  ).join("");
}

function setState(state) {
  const errorBanner = document.getElementById("errorBanner");
  const mainSections = document.getElementById("mainSections");
  const errorSpacer = document.getElementById("errorSpacer");

  const toolsGrid = document.getElementById("toolsGrid");
  const toolsSkeleton = document.getElementById("toolsSkeleton");
  const topicsGrid = document.getElementById("topicsGrid");
  const topicsSkeleton = document.getElementById("topicsSkeleton");
  const topicsEmpty = document.getElementById("topicsEmpty");

  // Cập nhật nút demo
  document.querySelectorAll(".demo-bar button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.state === state);
  });

  // Reset
  errorBanner.hidden = true;
  mainSections.hidden = false;
  errorSpacer.hidden = true;
  toolsGrid.hidden = false;
  toolsSkeleton.hidden = true;
  topicsGrid.hidden = false;
  topicsSkeleton.hidden = true;
  topicsEmpty.hidden = true;

  if (state === "loading") {
    toolsGrid.hidden = true;
    toolsSkeleton.hidden = false;
    topicsGrid.hidden = true;
    topicsSkeleton.hidden = false;
  } else if (state === "empty") {
    topicsGrid.hidden = true;
    topicsEmpty.hidden = false;
  } else if (state === "error") {
    errorBanner.hidden = false;
    mainSections.hidden = true;
    errorSpacer.hidden = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderTools();
  renderTopics();

  // Hỗ trợ ?state=loading|empty|error trên URL
  const params = new URLSearchParams(window.location.search);
  const initialState = params.get("state") || "normal";
  setState(initialState);

  document.querySelectorAll(".demo-bar button").forEach((btn) => {
    btn.addEventListener("click", () => setState(btn.dataset.state));
  });

  const retryBtn = document.getElementById("retryBtn");
  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      setState("loading");
      setTimeout(() => setState("normal"), 600);
    });
  }
});
