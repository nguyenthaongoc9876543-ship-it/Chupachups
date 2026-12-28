// NetWiz - visitor-topic-feedback.js
const INITIAL_TOPICS = [
  { title: "Giao thức BGP", author: "Phạm Gia Bảo", time: "2 ngày trước", status: "review" },
  { title: "IPv6 và NDP", author: "Lê Thu Hà", time: "4 ngày trước", status: "added" },
  { title: "Giao thức QUIC", author: "Trần Quốc Huy", time: "1 tuần trước", status: "review" },
  { title: "VLAN và trunking 802.1Q", author: "Đỗ Khánh Linh", time: "2 tuần trước", status: "added" },
  { title: "NAT/PAT chi tiết", author: "Võ Anh Tuấn", time: "3 tuần trước", status: "added" }
];

let topics = [...INITIAL_TOPICS];
let currentState = "normal";

function renderTopics() {
  const listEl = document.getElementById("topicList");
  const countEl = document.getElementById("topicCount");
  if (!listEl || !countEl) return;

  countEl.textContent = `${topics.length} chủ đề`;

  listEl.innerHTML = topics
    .map((t) => {
      const badgeClass = t.status === "added" ? "status-added" : "status-review";
      const badgeText = t.status === "added" ? "Đã bổ sung" : "Đang xem xét";
      return `
        <li class="topic-item">
          <div class="topic-meta">
            <strong>${escapeHtml(t.title)}</strong>
            <span>${escapeHtml(t.author)} · ${escapeHtml(t.time)}</span>
          </div>
          <span class="status-badge ${badgeClass}">${badgeText}</span>
        </li>
      `;
    })
    .join("");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function setState(state) {
  currentState = state;
  const errorBanner = document.getElementById("errorBanner");
  const emptyState = document.getElementById("emptyState");
  const loadingState = document.getElementById("loadingState");
  const normalState = document.getElementById("normalState");

  document.querySelectorAll(".demo-bar button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.state === state);
  });

  errorBanner.hidden = state !== "error";
  emptyState.hidden = state !== "empty";
  loadingState.hidden = state !== "loading";
  normalState.hidden = state === "empty" || state === "loading";
}

document.addEventListener("DOMContentLoaded", () => {
  renderTopics();

  const form = document.getElementById("proposalForm");
  const feedback = document.getElementById("formFeedback");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("topicTitle").value.trim();
    const category = document.getElementById("topicCategory").value;
    const desc = document.getElementById("topicDesc").value.trim();

    if (!title || !category) {
      feedback.hidden = false;
      feedback.className = "form-feedback is-err";
      feedback.textContent = "Vui lòng nhập tên chủ đề và chọn phân loại.";
      return;
    }

    // Ở trạng thái lỗi, giữ nguyên nội dung đã nhập và báo lỗi
    if (currentState === "error") {
      feedback.hidden = false;
      feedback.className = "form-feedback is-err";
      feedback.textContent = "Không thể gửi lúc này. Nội dung bạn nhập vẫn được giữ lại.";
      return;
    }

    topics.unshift({
      title: category ? `${title} (${category})` : title,
      author: "Khách",
      time: "Vừa xong",
      status: "review"
    });
    renderTopics();

    form.reset();
    feedback.hidden = false;
    feedback.className = "form-feedback is-ok";
    feedback.textContent = desc
      ? "Đã gửi đề xuất! Chủ đề đang ở trạng thái Đang xem xét."
      : "Đã gửi đề xuất thành công.";
  });

  document.getElementById("firstProposalBtn").addEventListener("click", () => {
    setState("normal");
    setTimeout(() => document.getElementById("topicTitle").focus(), 50);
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
      renderTopics();
    }, 600);
  });
});
