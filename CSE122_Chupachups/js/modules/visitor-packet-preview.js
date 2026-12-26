// NetWiz - visitor-packet-preview.js
const SCENARIOS = {
  http: {
    title: "HTTP Request · GET /index.html",
    layers: [
      {
        layer: "Application",
        pduName: "Data",
        pdu: "GET /index.html HTTP/1.1",
        desc: "Trình duyệt tạo yêu cầu HTTP GET gửi tới web server."
      },
      {
        layer: "Transport",
        pduName: "Segment",
        pdu: "TCP 49152 → 80 · PSH, ACK",
        desc: "TCP chia dữ liệu thành segment, gắn cổng nguồn 49152 và cổng đích 80."
      },
      {
        layer: "Internet",
        pduName: "Packet",
        pdu: "IP 192.168.10.10 → 93.184.216.34",
        desc: "IP gắn địa chỉ nguồn, đích và chọn đường đi qua các router."
      },
      {
        layer: "Network Access",
        pduName: "Frame",
        pdu: "Eth 00:1A:2B:3C:4D:5E → 00:1A:2B:AA:BB:01",
        desc: "Ethernet đóng frame với địa chỉ MAC rồi đưa lên đường truyền."
      }
    ]
  },
  tcp: {
    title: "TCP 3-Way Handshake · SYN / SYN-ACK / ACK",
    layers: [
      {
        layer: "Application",
        pduName: "Data",
        pdu: "Socket connect() → 93.184.216.34:80",
        desc: "Ứng dụng khởi tạo phiên kết nối trước khi gửi dữ liệu HTTP."
      },
      {
        layer: "Transport",
        pduName: "Segment",
        pdu: "TCP 51204 → 80 · SYN (Seq=100)",
        desc: "Client gửi gói SYN để đề xuất số thứ tự khởi tạo."
      },
      {
        layer: "Internet",
        pduName: "Packet",
        pdu: "IP 192.168.10.10 → 93.184.216.34 · TTL=64",
        desc: "Gói tin điều khiển được định tuyến tới máy chủ đích."
      },
      {
        layer: "Network Access",
        pduName: "Frame",
        pdu: "Eth 00:1A:2B:3C:4D:5E → 00:1A:2B:AA:BB:01",
        desc: "Frame được truyền qua cổng mạng nội bộ tới default gateway."
      }
    ]
  },
  dns: {
    title: "DNS Lookup · A Query netwiz.edu.vn",
    layers: [
      {
        layer: "Application",
        pduName: "Data",
        pdu: "DNS Query IN A netwiz.edu.vn",
        desc: "Trình duyệt hỏi máy chủ DNS để phân giải tên miền thành IPv4."
      },
      {
        layer: "Transport",
        pduName: "Segment",
        pdu: "UDP 53011 → 53 · Datagram",
        desc: "Truy vấn DNS ngắn gọn nên dùng UDP cổng 53 để giảm độ trễ."
      },
      {
        layer: "Internet",
        pduName: "Packet",
        pdu: "IP 192.168.10.10 → 8.8.8.8 · TTL=64",
        desc: "Gói tin được chuyển tới resolver DNS qua gateway."
      },
      {
        layer: "Network Access",
        pduName: "Frame",
        pdu: "Eth 00:1A:2B:3C:4D:5E → 00:1A:2B:AA:BB:01",
        desc: "Đóng gói frame Ethernet cho chặng đầu tiên trong mạng LAN."
      }
    ]
  }
};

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
  document.getElementById("progressLabel").textContent = `${currentStep + 1}/${total}`;
  document.getElementById("progressFill").style.width = `${((currentStep + 1) / total) * 100}%`;

  const stackEl = document.getElementById("layersStack");
  stackEl.innerHTML = data.layers
    .map((item, idx) => {
      const active = idx === currentStep;
      return `
        <div class="layer-row ${active ? "active" : ""}" role="listitem" data-step="${idx}">
          <div class="layer-meta">
            <strong>${item.layer}</strong>
            <span>${item.pduName}</span>
          </div>
          <div class="layer-pdu">${item.pdu}</div>
          ${active ? '<span class="here-badge">Gói tin ở đây</span>' : "<span></span>"}
        </div>
      `;
    })
    .join("");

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
  renderSimulation();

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
      const total = SCENARIOS[currentScenario].layers.length;
      currentStep = (currentStep + 1) % total;
      renderSimulation();
    }, 1300);
  });

  const params = new URLSearchParams(window.location.search);
  setState(params.get("state") || "normal");

  document.querySelectorAll(".demo-bar button").forEach((btn) => {
    btn.addEventListener("click", () => setState(btn.dataset.state));
  });

  document.getElementById("retryBtn").addEventListener("click", () => {
    setState("loading");
    setTimeout(() => {
      setState("normal");
      renderSimulation();
    }, 600);
  });
});
