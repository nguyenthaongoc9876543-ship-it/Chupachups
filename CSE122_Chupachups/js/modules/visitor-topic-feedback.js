// NetWiz - visitor-topic-feedback.js
const API = window.NetWizAPI;
API.config.dbUrl = "../../db.json";

let topics = []; // lấy từ bảng feedbacks qua api.js

// Dữ liệu mẫu đã lưu trong trình duyệt từ trước chưa có title
const SEED_TITLES = {"f1": "Thao tác kéo thả khi xây tô pô", "f2": "Bổ sung giao thức ICMP vào mô phỏng", "f3": "Ghi nhớ số cổng bằng thẻ giao thức", "f4": "Hoàn tác khi xóa nhầm thiết bị", "f5": "Giao diện dễ đọc trên điện thoại"};

function toTopic(f) {
  return {
    title: f.title || SEED_TITLES[f.id] || f.message,
    author: f.name,
    time: new Date(f.createdAt).toLocaleDateString("vi-VN"),
    status: f.status || "review"
  };
}

function loadTopics() {
  setState("loading");
  return API.list("feedbacks", { sortBy: "createdAt", order: "desc" })
    .then((rows) => {
      topics = rows.map(toTopic);
      renderTopics();
      const forced = new URLSearchParams(window.location.search).get("state");
      setState(forced || (rows.length ? "normal" : "empty"));
    })
    .catch((e) => { console.error(e); setState("error"); });
}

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

    API.create("feedbacks", {
      name: "Khách",
      email: "",
      topic: category,
      title: `${title} (${category})`,
      message: desc,
      status: "review"
    })
      .then((row) => {
        topics.unshift(toTopic(row));
        renderTopics();
        form.reset();
        feedback.hidden = false;
        feedback.className = "form-feedback is-ok";
        feedback.textContent = "Đã gửi đề xuất! Chủ đề đang ở trạng thái Đang xem xét.";
      })
      .catch((err) => {
        console.error(err);
        feedback.hidden = false;
        feedback.className = "form-feedback is-err";
        feedback.textContent = "Không thể gửi lúc này. Nội dung bạn nhập vẫn được giữ lại.";
      });
  });

  document.getElementById("firstProposalBtn").addEventListener("click", () => {
    setState("normal");
    setTimeout(() => document.getElementById("topicTitle").focus(), 50);
  });

  loadTopics();

  document.querySelectorAll(".demo-bar button").forEach((btn) => {
    btn.addEventListener("click", () => setState(btn.dataset.state));
  });

  document.getElementById("retryBtn").addEventListener("click", loadTopics);
});
