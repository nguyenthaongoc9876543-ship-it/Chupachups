const head = pageHead('Chấm bài', 'Đối chiếu câu trả lời và chấm bài nộp của sinh viên trong học phần.');
let subs = [], tasks = [], filter = '', current = null;
const time = (iso) => `${iso.slice(11, 16)} · ${date(iso)}`;
const titleOf = (s) => tasks.find((t) => t.id == s.assignmentId)?.title || 'Bài tập';

load(head, () => Promise.all([api.get('submissions'), api.get('assignments')]), ([s, a]) => {
  tasks = a.filter((t) => t.mine); subs = s.filter((x) => tasks.some((t) => t.id == x.assignmentId)); const wanted = new URLSearchParams(location.search).get('id');
  current = subs.find((x) => x.id === wanted) || subs[0];
  $('#content').innerHTML = head + '<div class="grade"><section class="card" id="queue"></section><section class="card" id="detail"></section></div>';
  drawQueue();
  drawDetail();
}, 'Không tải được danh sách bài nộp');

function drawQueue() {
  const rows = subs.filter((s) => !filter || s.status === filter);
  const tabs = [['', 'Tất cả'], ['pending', 'Đang chờ'], ['pass', 'Đạt'], ['fail', 'Chưa đạt']];
  $('#queue').innerHTML = `<h2>Danh sách bài nộp</h2><small>${subs.length} bài nộp · ${subs.filter((s) => s.status === 'pending').length} đang chờ</small>
    <div class="tabs">${tabs.map(([k, t]) => `<button data-tab="${k}" class="${k === filter ? 'on' : ''}">${t}</button>`).join('')}</div>
    ${rows.map((s) => `<button class="sub ${s === current ? 'on' : ''}" data-id="${s.id}"><span><b>${esc(s.student)}</b><small>${esc(titleOf(s))}</small><small>${time(s.submittedAt)}</small></span>${badge(...STATUS[s.status])}</button>`).join('')
      || emptyBox('Chưa có bài nộp nào', 'Bài nộp của sinh viên sẽ xuất hiện ở đây.')}
    <p><small>Hiển thị ${rows.length} trên ${subs.length} bài nộp</small></p>`;
  $$('[data-tab]').forEach((b) => (b.onclick = () => { filter = b.dataset.tab; drawQueue(); }));
  $$('[data-id]').forEach((b) => (b.onclick = () => { current = subs.find((s) => s.id == b.dataset.id); drawQueue(); drawDetail(); }));
}

function drawDetail() {
  const s = current, box = $('#detail');
  const max = (s && tasks.find((t) => t.id == s.assignmentId)?.maxScore) || 10;
  if (!s) return (box.innerHTML = '<h2>Chi tiết bài nộp</h2>' + emptyBox('Không có bài nộp để chấm', 'Khi có bài nộp, hãy chọn một bài trong danh sách để xem chi tiết.'));
  box.innerHTML = `<div class="row between"><h2>Chi tiết bài nộp</h2>${badge(...STATUS[s.status])}</div>
    <h3>${esc(titleOf(s))}</h3><small>${esc(s.student)} · Nộp lúc ${time(s.submittedAt)}</small>
    <table class="compare"><thead><tr><th>Câu trả lời của sinh viên</th><th>Đáp án đúng</th></tr></thead><tbody>
    ${s.answers.map((a) => {
      const right = a.student === a.correct;
      return `<tr><td><small>${esc(a.label)}</small><span class="answer ${right ? 'right' : 'wrong'}">${right ? '✓' : '✕'} ${esc(a.student)}</span></td><td><small>&nbsp;</small><span class="answer">${esc(a.correct)}</span></td></tr>`;
    }).join('')}</tbody></table>
    <h3>Kết quả chấm</h3>
    <form id="form" novalidate>
      <div class="grid g2" style="margin:0;max-width:440px">
        <label>Điểm (0–${max})<input name="score" type="number" min="0" max="${max}" step="0.5"></label>
        <label>Kết quả<select name="status"><option value="">Chọn kết quả</option><option value="pass">Đạt</option><option value="fail">Chưa đạt</option></select></label>
      </div>
      <p><small>Gợi ý: điểm ≥ ${num(max / 2)} là Đạt</small></p>
      <label>Nhận xét<textarea name="comment" rows="3" placeholder="Nhập nhận xét cho sinh viên…"></textarea></label>
      <div class="actions"><button type="button" id="cancel">Hủy</button><button class="primary">Lưu kết quả</button></div>
    </form>`;
  const f = $('#form');
  f.score.value = s.score ?? '';
  f.status.value = s.status === 'pending' ? '' : s.status;
  f.comment.value = s.comment;
  f.score.oninput = () => { if (f.score.value !== '') f.status.value = Number(f.score.value) >= max / 2 ? 'pass' : 'fail'; };
  $('#cancel').onclick = drawDetail;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const score = Number(f.score.value);
    const badScore = f.score.value === '' || score < 0 || score > max;
    const noNote = f.status.value === 'fail' && !f.comment.value.trim();
    setError(f.score, badScore ? `Điểm phải từ 0 đến ${max}` : '');
    setError(f.status, f.status.value ? '' : 'Vui lòng chọn kết quả');
    setError(f.comment, noNote ? 'Vui lòng nhập nhận xét khi chọn Chưa đạt' : '');
    if (badScore || noNote || !f.status.value) return;
    try {
      Object.assign(s, await api.update('submissions/' + s.id, { score, status: f.status.value, comment: f.comment.value.trim() }));
      drawQueue();
      drawDetail();
      toast('Đã lưu kết quả');
    } catch { toast('Không lưu được, hãy thử lại.'); }
  };
}
