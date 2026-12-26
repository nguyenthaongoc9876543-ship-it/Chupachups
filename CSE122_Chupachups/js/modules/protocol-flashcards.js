/* NetWiz – protocol-flashcards.js (Đã sửa đường dẫn & tích hợp đóng/mở sidebar) */
(() => {
  const $ = id => document.getElementById(id);

  /* ---------- Sidebar toggle (dự phòng khi không có ui.js) ---------- */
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

  let allCards = [];
  let filteredCards = [];
  let quizQuestions = [];
  let masteredIds = new Set();

  let mode = 'flashcard'; // 'flashcard' | 'quiz'
  let activeLayer = 'Application';
  let fcIndex = 0;
  let isFlipped = false;

  let quizIndex = 0;
  let quizScore = 0;
  let quizAnswered = false;

  // Dữ liệu dự phòng khi mở trực tiếp file HTML độc lập
  const FALLBACK_CARDS = [
    { id: 'https', layer: 'Application', name: 'HTTPS', port: '443', question: 'Cổng mặc định của HTTPS?', explain: 'HTTPS dùng cổng 443 trên TCP. Dữ liệu HTTP được mã hóa bằng TLS trước khi truyền.' },
    { id: 'http', layer: 'Application', name: 'HTTP', port: '80', question: 'Cổng mặc định của HTTP?', explain: 'HTTP dùng cổng 80 trên TCP để truyền dữ liệu web không mã hóa.' },
    { id: 'ssh', layer: 'Application', name: 'SSH', port: '22', question: 'Cổng mặc định của SSH?', explain: 'SSH dùng cổng 22 trên TCP để điều khiển thiết bị từ xa an toàn.' },
    { id: 'dns', layer: 'Application', name: 'DNS', port: '53', question: 'Cổng mặc định của DNS?', explain: 'DNS dùng cổng 53 (UDP cho truy vấn thường, TCP cho zone transfer).' },
    { id: 'ftp', layer: 'Application', name: 'FTP', port: '21', question: 'Cổng điều khiển mặc định của FTP?', explain: 'FTP dùng cổng 21 cho kênh điều khiển và cổng 20 cho kênh dữ liệu.' },
    { id: 'tcp', layer: 'Transport', name: 'TCP', port: 'Proto 6', question: 'Giao thức hướng kết nối ở tầng Transport?', explain: 'TCP đảm bảo tin cậy, đánh số thứ tự, xác nhận ACK và kiểm soát luồng.' },
    { id: 'udp', layer: 'Transport', name: 'UDP', port: 'Proto 17', question: 'Giao thức không hướng kết nối ở tầng Transport?', explain: 'UDP nhẹ, độ trễ thấp, phù hợp cho DNS, VoIP và streaming.' },
    { id: 'ip', layer: 'Internet', name: 'IPv4', port: 'EtherType 0x0800', question: 'Chức năng chính của IPv4?', explain: 'Định địa chỉ logic 32-bit và định tuyến gói tin liên mạng.' },
    { id: 'icmp', layer: 'Internet', name: 'ICMP', port: 'Proto 1', question: 'Giao thức dùng bởi lệnh ping và traceroute?', explain: 'ICMP báo cáo lỗi và kiểm tra kết nối giữa các host.' },
    { id: 'eth', layer: 'Network Access', name: 'Ethernet', port: 'IEEE 802.3', question: 'Giao thức phổ biến ở mạng LAN có dây?', explain: 'Ethernet đóng khung Frame với địa chỉ MAC 48-bit và kiểm tra lỗi FCS.' }
  ];

  function showView(view) {
    $('loadingView').hidden = view !== 'loading';
    $('emptyView').hidden = view !== 'empty';
    $('flashcardView').hidden = view !== 'flashcard';
    $('quizView').hidden = view !== 'quiz';
  }

  function applyFilter() {
    const q = $('searchInput').value.trim().toLowerCase();
    filteredCards = allCards.filter(c => {
      const matchLayer = activeLayer === 'all' || c.layer === activeLayer;
      const matchSearch = !q || c.name.toLowerCase().includes(q) || c.port.toLowerCase().includes(q);
      return matchLayer && matchSearch;
    });
    fcIndex = 0;
    isFlipped = false;

    if (!filteredCards.length) {
      showView('empty');
      return;
    }
    if (mode === 'flashcard') {
      showView('flashcard');
      renderFlashcard();
    } else {
      buildQuiz();
      showView('quiz');
      renderQuiz();
    }
  }

  function renderFlashcard() {
    const card = filteredCards[fcIndex];
    if (!card) return;
    $('fcLayer').textContent = card.layer;
    $('fcProto').textContent = card.name;
    $('fcQuestion').textContent = card.question;
    $('fcPort').textContent = card.port.startsWith('Port') || card.port.includes(' ') ? card.port : `Port ${card.port}`;
    $('fcExplain').textContent = card.explain;

    $('fcFront').hidden = isFlipped;
    $('fcBack').hidden = !isFlipped;
    $('flashcard').setAttribute('aria-pressed', String(isFlipped));

    const total = allCards.length || 1;
    const done = masteredIds.size;
    $('fcProgressText').textContent = `${done} / ${total} thẻ`;
    $('fcProgressBar').style.width = `${Math.round((done / total) * 100)}%`;

    $('fcMasterBtn').textContent = masteredIds.has(card.id) ? 'Đã thuộc ✓' : 'Đánh dấu đã thuộc';
    $('fcPrevBtn').disabled = fcIndex === 0;
    $('fcNextBtn').disabled = fcIndex >= filteredCards.length - 1;
  }

  function buildQuiz() {
    quizIndex = 0;
    quizScore = 0;
    quizQuestions = filteredCards.map(card => {
      const pool = ['80', '443', '21', '22', '53', '8080', '25', '110'].filter(p => p !== card.port);
      const distractors = pool.sort(() => 0.5 - Math.random()).slice(0, 3);
      const options = [card.port, ...distractors].sort(() => 0.5 - Math.random());
      return { card, options, answer: card.port };
    });
  }

  function renderQuiz() {
    const total = quizQuestions.length;
    const item = quizQuestions[quizIndex];
    if (!item) return;

    quizAnswered = false;
    $('quizStepText').textContent = `Câu ${quizIndex + 1} / ${total}`;
    $('quizScoreText').textContent = `Điểm: ${quizScore} / ${quizIndex}`;
    $('quizProgressBar').style.width = `${Math.round(((quizIndex + 1) / total) * 100)}%`;

    $('quizLayer').textContent = item.card.layer;
    $('quizQuestion').textContent = `${item.card.name} mặc định dùng cổng nào?`;
    $('quizFeedback').hidden = true;
    $('quizNextBtn').disabled = true;
    $('quizNextBtn').textContent = quizIndex === total - 1 ? 'Làm lại bộ câu hỏi' : 'Câu tiếp theo';

    const box = $('quizOptions');
    box.replaceChildren();
    const letters = ['A', 'B', 'C', 'D'];
    item.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt';
      btn.innerHTML = `<span class="opt-letter">${letters[i]}</span><span>${opt}</span>`;
      btn.onclick = () => selectOption(btn, opt, item);
      box.append(btn);
    });
  }

  function selectOption(clickedBtn, selected, item) {
    if (quizAnswered) return;
    quizAnswered = true;
    const isCorrect = selected === item.answer;
    if (isCorrect) quizScore++;

    Array.from($('quizOptions').children).forEach(btn => {
      btn.disabled = true;
      const val = btn.querySelector('span:nth-child(2)').textContent;
      if (val === item.answer) {
        btn.classList.add('is-correct');
        const tag = document.createElement('span');
        tag.className = 'opt-tag';
        tag.textContent = '✓ Đáp án đúng';
        btn.append(tag);
      } else if (btn === clickedBtn && !isCorrect) {
        btn.classList.add('is-wrong');
        const tag = document.createElement('span');
        tag.className = 'opt-tag';
        tag.textContent = '✗ Bạn chọn';
        btn.append(tag);
      }
    });

    $('quizScoreText').textContent = `Điểm: ${quizScore} / ${quizIndex + 1}`;
    const fb = $('quizFeedback');
    fb.hidden = false;
    fb.className = 'quiz-feedback ' + (isCorrect ? 'ok' : 'wrong');
    $('quizFeedbackTitle').textContent = isCorrect ? 'Chính xác!' : 'Chưa đúng';
    $('quizFeedbackDesc').textContent = item.card.explain;
    $('quizNextBtn').disabled = false;
  }

  async function loadCards() {
    showView('loading');
    $('loadError').hidden = true;
    try {
      if (window.api && typeof window.api.getProtocolCards === 'function') {
        const res = await window.api.getProtocolCards();
        allCards = Array.isArray(res) ? res : (res.cards || []);
      } else {
        allCards = FALLBACK_CARDS;
      }
      if (!allCards.length) {
        showView('empty');
        return;
      }
      applyFilter();
    } catch (err) {
      console.error(err);
      $('loadError').hidden = false;
      allCards = FALLBACK_CARDS;
      applyFilter();
    }
  }

  // Events
  $('flashcard').onclick = () => { isFlipped = !isFlipped; renderFlashcard(); };
  $('flashcard').onkeydown = e => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); isFlipped = !isFlipped; renderFlashcard(); }
  };
  $('fcPrevBtn').onclick = () => { if (fcIndex > 0) { fcIndex--; isFlipped = false; renderFlashcard(); } };
  $('fcNextBtn').onclick = () => { if (fcIndex < filteredCards.length - 1) { fcIndex++; isFlipped = false; renderFlashcard(); } };
  $('fcMasterBtn').onclick = () => {
    const card = filteredCards[fcIndex];
    if (!card) return;
    if (masteredIds.has(card.id)) masteredIds.delete(card.id);
    else masteredIds.add(card.id);
    renderFlashcard();
  };

  $('tabFlashcard').onclick = () => {
    mode = 'flashcard';
    $('tabFlashcard').classList.add('active'); $('tabFlashcard').setAttribute('aria-selected', 'true');
    $('tabQuiz').classList.remove('active'); $('tabQuiz').setAttribute('aria-selected', 'false');
    applyFilter();
  };
  $('tabQuiz').onclick = () => {
    mode = 'quiz';
    $('tabQuiz').classList.add('active'); $('tabQuiz').setAttribute('aria-selected', 'true');
    $('tabFlashcard').classList.remove('active'); $('tabFlashcard').setAttribute('aria-selected', 'false');
    applyFilter();
  };

  $('layerFilters').onclick = e => {
    const btn = e.target.closest('button[data-layer]');
    if (!btn) return;
    activeLayer = btn.dataset.layer;
    Array.from($('layerFilters').children).forEach(b => {
      const act = b === btn;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', String(act));
    });
    applyFilter();
  };

  $('clearFilterBtn').onclick = () => {
    activeLayer = 'all';
    $('searchInput').value = '';
    Array.from($('layerFilters').children).forEach(b => {
      const act = b.dataset.layer === 'all';
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', String(act));
    });
    applyFilter();
  };

  $('quizNextBtn').onclick = () => {
    if (quizIndex < quizQuestions.length - 1) {
      quizIndex++;
      renderQuiz();
    } else {
      buildQuiz();
      renderQuiz();
    }
  };

  $('searchInput').oninput = applyFilter;
  $('retryBtn').onclick = loadCards;

  loadCards();
})();
