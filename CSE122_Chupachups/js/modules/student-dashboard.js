/* NetWiz – student-dashboard.js (Bảng điều khiển sinh viên) */
(() => {
  const $ = id => document.getElementById(id);

  /* ---------- Sidebar toggle ---------- */
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  const toggleBtn = document.querySelector('[data-sidebar-toggle]');
  if (toggleBtn && sidebar) {
    toggleBtn.onclick = () => {
      if (window.innerWidth <= 768) {
        sidebar.classList.toggle('is-open');
        overlay?.classList.toggle('is-visible');
      } else {
        sidebar.classList.toggle('is-collapsed');
      }
    };
    overlay?.addEventListener('click', () => {
      sidebar.classList.remove('is-open');
      overlay.classList.remove('is-visible');
    });
  }

  /* ---------- Dữ liệu mẫu theo đúng bản thiết kế ---------- */
  const FALLBACK_DATA = {
    stats: [
      { label: 'Tiến độ học phần', value: '68%' },
      { label: 'Sơ đồ đã lưu', value: '12' },
      { label: 'Điểm tính toán TB', value: '8,2' },
      { label: 'Thẻ đã thuộc', value: '28/40' }
    ],
    progress: [
      { title: 'Bài tập chương 1 - Tổng quan', percent: 100 },
      { title: 'Bài tập chương 2 - Network Access', percent: 90 },
      { title: 'Bài tập chương 3 - Chia subnet', percent: 65 },
      { title: 'Lab 03 - Mạng văn phòng 2 VLAN', percent: 40 },
      { title: 'Lab 04 - Định tuyến OSPF', percent: 15 }
    ],
    activities: [
      { text: 'Chạy mô phỏng ICMP qua Router', time: '10 phút trước' },
      { text: 'Lưu sơ đồ Lab 03', time: 'Hôm qua' },
      { text: 'Ôn thẻ giao thức TCP', time: 'Hôm qua' },
      { text: 'Hoàn thành Bài 13', time: '2 ngày trước' }
    ],
    notices: [
      { text: 'Giảng viên đã chấm Lab 02: 9,0 điểm', badge: 'Mới', type: 'new' },
      { text: 'Hạn nộp Bài 15 còn 3 ngày', badge: 'Sắp hạn', type: 'due' },
      { text: 'Đã thêm thẻ giao thức QUIC', badge: 'Cập nhật', type: 'upd' }
    ]
  };

  let currentData = FALLBACK_DATA;

  function showView(view) {
    $('loadingView').hidden = view !== 'loading';
    $('emptyView').hidden = view !== 'empty';
    $('normalView').hidden = view !== 'normal';
  }

  function renderDashboard(data, filterText = '') {
    const q = filterText.trim().toLowerCase();

    // 1. Stats
    const statsGrid = $('statsGrid');
    statsGrid.replaceChildren();
    (data.stats || []).forEach(s => {
      const card = document.createElement('div');
      card.className = 'card stat-card';
      card.innerHTML = `<span class="stat-label">${s.label}</span><strong class="stat-value">${s.value}</strong>`;
      statsGrid.append(card);
    });

    // 2. Progress list
    const progressList = $('progressList');
    progressList.replaceChildren();
    const progItems = (data.progress || []).filter(p => !q || p.title.toLowerCase().includes(q));
    progItems.forEach(item => {
      const row = document.createElement('div');
      row.className = 'progress-item';
      row.innerHTML = `
        <div class="progress-meta">
          <span>${item.title}</span>
          <span>${item.percent}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${item.percent}%;"></div>
        </div>
      `;
      progressList.append(row);
    });

    // 3. Activities
    const activityList = $('activityList');
    activityList.replaceChildren();
    const actItems = (data.activities || []).filter(a => !q || a.text.toLowerCase().includes(q));
    actItems.forEach(item => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${item.text}</span><span class="activity-time">${item.time}</span>`;
      activityList.append(li);
    });

    // 4. Notices
    const noticeList = $('noticeList');
    noticeList.replaceChildren();
    const noticeItems = (data.notices || []).filter(n => !q || n.text.toLowerCase().includes(q));
    noticeItems.forEach(item => {
      const badgeClass = item.type === 'new' ? 'badge-new' : item.type === 'due' ? 'badge-due' : 'badge-upd';
      const li = document.createElement('li');
      li.innerHTML = `<span>${item.text}</span><span class="badge ${badgeClass}">${item.badge}</span>`;
      noticeList.append(li);
    });
  }

  async function loadDashboard() {
    showView('loading');
    $('loadError').hidden = true;
    try {
      if (window.api && typeof window.api.getStudentDashboard === 'function') {
        const res = await window.api.getStudentDashboard();
        currentData = res || FALLBACK_DATA;
      } else {
        currentData = FALLBACK_DATA;
      }

      const hasData = (currentData.progress?.length || 0) > 0 || (currentData.activities?.length || 0) > 0;
      if (!hasData) {
        showView('empty');
        return;
      }

      showView('normal');
      renderDashboard(currentData, $('searchInput')?.value || '');
    } catch (err) {
      console.error(err);
      $('loadError').hidden = false;
      currentData = FALLBACK_DATA;
      showView('normal');
      renderDashboard(currentData, $('searchInput')?.value || '');
    }
  }

  $('searchInput')?.addEventListener('input', e => {
    renderDashboard(currentData, e.target.value);
  });
  $('retryBtn')?.addEventListener('click', loadDashboard);

  loadDashboard();
})();
