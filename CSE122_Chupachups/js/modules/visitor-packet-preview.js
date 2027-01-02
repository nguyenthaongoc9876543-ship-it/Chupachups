// NetWiz - visitor-packet-preview.js
const API = window.NetWizAPI;
API.config.dbUrl = "../../db.json";

let SCENARIOS = {}; // dựng từ dữ liệu lấy qua api.js

function buildScenario(title, protocol, appPdu, appDesc, client, server) {
  const port = protocol.port;
  return {
    title,
    client: client.name,
    server: server.name,
    layers: [
      { layer: "Application", pduName: "Data", pdu: appPdu, desc: appDesc },
      { layer: "Transport", pduName: "Segment", pdu: `${protocol.transport} · cổng đích ${port}`,
        desc: `${protocol.transport} gắn cổng đích ${port} của ${protocol.name}.` },
      { layer: "Internet", pduName: "Packet", pdu: `IP ${client.ip} → ${server.ip}`,
        desc: `IP gắn địa chỉ nguồn (${client.name}) và đích (${server.name}).` },
      { layer: "Network Access", pduName: "Frame", pdu: `Ethernet ${client.name} → ${server.name}`,
        desc: "Ethernet đóng frame rồi đưa lên đường truyền." }
    ]
  };
}

function loadScenarios() {
  setState("loading");
  return Promise.all([API.list("protocols", { where: { status: "active" } }), API.list("topologies")])
    .then(([protocols, topologies]) => {
      const byName = (name) => protocols.find((p) => p.name === name);
      const http = byName("HTTP");
      const dns = byName("DNS");
      const hosts = topologies.map((t) => (t.nodes || []).filter((n) => n.ip)).find((n) => n.length >= 2);
      if (!http || !dns || !hosts) return setState("empty");
      const [client, server] = hosts;
      SCENARIOS = {
        http: buildScenario(`HTTP Request · ${http.fullName}`, http, "GET /index.html", http.description, client, server),
        tcp: buildScenario("TCP 3-Way Handshake · SYN / SYN-ACK / ACK", http, "Ứng dụng mở kết nối (SYN)",
          "Trước khi gửi HTTP, TCP bắt tay ba bước: SYN, SYN-ACK, ACK.", client, server),
        dns: buildScenario(`DNS Lookup · ${dns.fullName}`, dns, "DNS Query netwiz.edu.vn", dns.description, client, server)
      };
      renderSimulation();
      setState(new URLSearchParams(window.location.search).get("state") || "normal");
    })
    .catch((e) => { console.error(e); setState("error"); });
}

let currentScenario = "http";
let currentStep = 1; // 0-indexed: Bước 2/4
let playTimer = null;

function stopPlayback() {
  if (playTimer) {
    clearInterval(playTimer);
    playTimer = null;
  }
  const playBtn = document.getElementById("playBtn");
  if (playBtn) playBtn.textContent = "Phát";
}

function renderSimulation() {
  const data = SCENARIOS[currentScenario];
  if (!data) return;

  const total = data.layers.length;
  currentStep = Math.max(0, Math.min(currentStep, total - 1));

  document.getElementById("stageTitle").textContent = data.title;
  document.getElementById("stepBadge").textContent = `Bước ${currentStep + 1}/${total}`;
  document.getElementById("progressLabel").innerHTML = data.layers.map((l, i) => `<i class="${i < currentStep ? "done" : i === currentStep ? "cur" : ""}">${l.layer}</i>`).join("");
  document.getElementById("progressFill").style.width = `${((currentStep + 1) / total) * 100}%`;

  const stackEl = document.getElementById("layersStack");
  const names = [currentScenario === "dns" ? "DNS" : "HTTP", currentScenario === "dns" ? "UDP" : "TCP", "IP", "Ethernet"];
  const tone = (i) => (i > currentStep ? "ghost" : i === currentStep ? "cur" : "done");
  stackEl.innerHTML = data.layers.map((item, i) => `
    <div class="layer-row ${i === currentStep ? "active" : ""} ${tone(i)}" role="listitem" data-step="${i}">
      <div class="plate ${tone(i)}"><span>${names[i]}</span></div>
      <div class="layer-box"><div><strong>${item.layer}</strong><br><small>${item.pduName}</small></div>
        <div><code>${item.pdu}</code><br><small>${i < currentStep ? "Đã xong" : i === currentStep ? "Gói tin ở đây" : "Bước " + (i + 1)}</small></div></div>
      <div class="plate ghost"><span>${names[i]}</span></div>
    </div>`).join("") + `<div class="wire"><b class="pc">${data.client}</b><i>Đường truyền: ${currentStep === total - 1 ? "gói tin đang được gửi" : "gói tin chưa được gửi"}</i><b class="pc">${data.server}</b></div>`;
  const syn = currentScenario === "tcp"; // gói SYN chưa mang dữ liệu ứng dụng
  const parts = [syn ? "" : "Dữ liệu " + names[0], names[1] + (names[1] === "UDP" ? " 8 B" : " 20 B"), "IP 20 B", "Ethernet 14 B"];
  document.getElementById("growList").innerHTML = data.layers.map((l, i) =>
    `<div class="grow ${tone(i)}"><b>${l.pduName}</b>${(syn && i === 0 ? ["Dữ liệu: chưa có (SYN)"] : parts.slice(0, i + 1).filter(Boolean).reverse()).map((p) => `<span>${p}</span>`).join("")}${i === 3 ? "<span>FCS 4 B</span>" : ""}</div>`).join("");
  document.getElementById("headerTitle").textContent = `Header ${names[1]} (giá trị ví dụ)`;
  document.getElementById("headerBody").innerHTML = `<p>Cổng nguồn <b>49152</b></p><p>Cổng đích <b>${currentScenario === "dns" ? 53 : 80}</b></p>` + (names[1] === "TCP" ? `<p>Cờ <b>${currentScenario === "tcp" ? "SYN" : "PSH, ACK"}</b></p>` : "");
  const guideEl = document.getElementById("guideList");
  guideEl.innerHTML = data.layers
    .map((item, idx) => {
      const active = idx === currentStep;
      return `
        <li class="guide-item ${active ? "active" : ""}" data-step="${idx}">
          <span class="guide-num">${idx + 1}</span>
          <div class="guide-copy">
            <strong>${item.layer}</strong>
            <p>${item.desc}</p>
          </div>
        </li>
      `;
    })
    .join("");

  document.querySelectorAll(".layer-row, .guide-item").forEach((el) => {
    el.addEventListener("click", () => {
      stopPlayback();
      currentStep = Number(el.dataset.step);
      renderSimulation();
    });
  });
}

function setState(state) {
  const errorBanner = document.getElementById("errorBanner");
  const emptyState = document.getElementById("emptyState");
  const loadingState = document.getElementById("loadingState");
  const normalState = document.getElementById("normalState");

  document.querySelectorAll(".demo-bar button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.state === state);
  });

  document.body.classList.toggle("is-error", state === "error");
  errorBanner.hidden = state !== "error";
  emptyState.hidden = state !== "empty";
  loadingState.hidden = state !== "loading";
  normalState.hidden = state === "empty" || state === "loading";

  if (state === "error") {
    stopPlayback();
  }
}

document.addEventListener("DOMContentLoaded", () => {

  document.querySelectorAll("#scenarioTabs .tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      stopPlayback();
      document.querySelectorAll("#scenarioTabs .tab-btn").forEach((b) => {
        const isSel = b === btn;
        b.classList.toggle("active", isSel);
        b.setAttribute("aria-selected", String(isSel));
      });
      currentScenario = btn.dataset.scenario;
      currentStep = 0;
      renderSimulation();
    });
  });

  document.getElementById("nextBtn").addEventListener("click", () => {
    stopPlayback();
    if (!SCENARIOS[currentScenario]) return;
    const total = SCENARIOS[currentScenario].layers.length;
    currentStep = (currentStep + 1) % total;
    renderSimulation();
  });

  document.getElementById("playBtn").addEventListener("click", () => {
    const playBtn = document.getElementById("playBtn");
    if (playTimer) {
      stopPlayback();
      return;
    }
    playBtn.textContent = "Tạm dừng";
    playTimer = setInterval(() => {
      if (!SCENARIOS[currentScenario]) return;
    const total = SCENARIOS[currentScenario].layers.length;
      currentStep = (currentStep + 1) % total;
      renderSimulation();
    }, 1300);
  });

  loadScenarios();

  document.querySelectorAll(".demo-bar button").forEach((btn) => {
    btn.addEventListener("click", () => setState(btn.dataset.state));
  });

  document.getElementById("retryBtn").addEventListener("click", loadScenarios);
});
