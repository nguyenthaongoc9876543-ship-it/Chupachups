// NetWiz - visitor-topic-feedback.js
const API = window.NetWizAPI;
API.config.dbUrl = "../../db.json";

let topics = []; // lấy từ bảng feedbacks qua api.js

// Dữ liệu mẫu đã lưu trong trình duyệt từ trước chưa có title
const SEED_TITLES = {"f1": "Thao tác kéo thả khi xây tô pô", "f2": "Bổ sung giao thức ICMP vào mô phỏng", "f3": "Ghi nhớ số cổng bằng thẻ giao thức", "f4": "Hoàn tác khi xóa nhầm thiết bị", "f5": "Giao diện dễ đọc trên điện thoại"};

function toTopic(f) {
  return {
    id: f.id,
    votes: f.votes || 0,
    cat: ({ other: "Giao diện", topology: "Tính năng", protocol: "Bài học", packet: "Giao thức" })[f.topic] || f.topic || "Tính năng",
    title: (f.title || SEED_TITLES[f.id] || f.message).replace(/ \((Giao diện|Tính năng|Bài học|Giao thức)\)$/, ""),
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

let filter = "";
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const VOTED_KEY = "netwiz_voted";
function votedIds() {
  try { return JSON.parse(localStorage.getItem(VOTED_KEY)) || []; } catch { return []; }
}
function renderTopics() {
  const listEl = document.getElementById("topicList");
  const countEl = document.getElementById("topicCount");
  if (!listEl || !countEl) return;

  countEl.textContent = "";
  document.querySelectorAll(".filters button").forEach((b) => {
    const n = topics.filter((t) => !b.dataset.f || t.status === b.dataset.f).length;
    b.textContent = `${b.textContent.replace(/ \d+$/, "")} ${n}`;
  });

  const q = plain(document.getElementById("topicSearch").value.trim());
  const voted = votedIds();
  listEl.innerHTML = topics
    .filter((t) => (!filter || t.status === filter) && plain(t.title).includes(q))
    .map((t) => {
      const badgeClass = t.status === "added" ? "status-added" : "status-review";
      const badgeText = t.status === "added" ? "Đã bổ sung" : "Đang xem xét";
      return `
        <li class="topic-item">
          <span class="avatar">${escapeHtml(t.author.split(" ").filter((w, i, a) => i === 0 ? a.length < 3 : i >= a.length - 2).map((w) => w[0]).join(""))}</span>
        <div class="topic-meta">
            <strong>${escapeHtml(t.title)}</strong>
            <span><em data-c="${escapeHtml(t.cat)}">${escapeHtml(t.cat)}</em> ${escapeHtml(t.author)} · ${escapeHtml(t.time)}</span>
          </div>
          <span class="status-badge ${badgeClass}">${badgeText}</span>
        <button type="button" class="vote" data-id="${escapeHtml(t.id)}" aria-pressed="${voted.includes(t.id)}">▲ ${t.votes}<br>Ủng hộ</button>
        </li>
      `;
    })
    .join("");
}

let voting = false; // chặn bấm đúp khi đang lưu
function toggleVote(id) {
  const topic = topics.find((t) => t.id === id);
  if (!topic || voting) return;
  voting = true;
  const voted = votedIds();
  const on = !voted.includes(id);
  const votes = Math.max(0, topic.votes + (on ? 1 : -1));
  API.update("feedbacks", id, { votes })
    .then(() => {
      topic.votes = votes;
      localStorage.setItem(VOTED_KEY, JSON.stringify(on ? [...voted, id] : voted.filter((x) => x !== id)));
      renderTopics();
    })
    .catch((e) => console.error(e))
    .finally(() => { voting = false; });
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
      title,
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

document.addEventListener("click", (e) => {
  const b = e.target.closest(".cats button, .filters button, .vote, #proposalForm [type=submit]");
  if (!b) return;
  if (b.matches(".vote")) toggleVote(b.dataset.id);
  if (b.parentElement.matches(".cats")) {
    document.getElementById("topicCategory").value = b.textContent;
    [...b.parentElement.children].forEach((x) => x.setAttribute("aria-pressed", x === b));
  }
  if (b.parentElement.matches(".filters")) {
    filter = b.dataset.f;
    [...b.parentElement.children].forEach((x) => x.classList.toggle("on", x === b));
    renderTopics();
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "topicSearch") renderTopics();
  if (e.target.id === "topicDesc") document.getElementById("descCount").textContent = `${e.target.value.length} / 500`;
});
document.addEventListener("reset", () => document.querySelectorAll(".cats button").forEach((x) => x.setAttribute("aria-pressed", "false")));
