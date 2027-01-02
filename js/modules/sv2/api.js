// Lớp chuyển đổi: các trang SV2 đọc/ghi dữ liệu chung của nhóm qua js/api.js
const api = (function () {
  const me = () => { const id = ((window.NetWizAuth && window.NetWizAuth.getSession()) || {}).id; return /^u\d+$/.test(id) ? id : 'u3'; }; // phiên demo dùng giảng viên u3
  const TYPE = { subnet: 'Chia subnet', port: 'Số cổng (Port)', 'packet-flow': 'Mô phỏng gói tin', binary: 'Đổi IP–Binary' };
  const DEV = { pc: 'PC', switch: 'Switch', router: 'Router', hub: 'Hub', server: 'Server' };
  const GRADE = { passed: 'pass', failed: 'fail', pending: 'pending' };
  const LABEL = { network: 'Địa chỉ mạng', broadcast: 'Địa chỉ broadcast', hosts: 'Số host', firstHost: 'Host đầu tiên', lastHost: 'Host cuối cùng' };
  const flip = (o, v) => Object.keys(o).find((k) => o[k] === v) || v;
  const text = (v) => (Array.isArray(v) ? v.join(', ') : v && typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${LABEL[k] || k}: ${text(x)}`).join('; ') : String(v ?? ''));
  const pick = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  const now = () => new Date().toISOString();

  // Dùng api.js chung của nhóm
  NetWizAPI.config.dbUrl = '../../db.json';
  async function http(path, method = 'GET', body) {
    const [table, id] = path.split('/');
    await NetWizAPI.init();
    if (method === 'POST') return NetWizAPI.create(table, body);
    if (method === 'PATCH') return NetWizAPI.update(table, id, body);
    return id ? NetWizAPI.get(table, id) : NetWizAPI.list(table);
  }

  const topologies = {
    table: 'topologies',
    keep: (t) => t.type === 'template' && t.ownerId === me(), // chỉ sơ đồ mẫu của mình
    from: (t) => ({
      id: t.id, name: t.title, description: t.description, status: t.status, date: (t.updatedAt || t.createdAt || '').slice(0, 10),
      devices: (t.nodes || []).map((n) => ({ ...n, type: DEV[n.type] || n.type, x: n.x / 6, y: n.y / 4 })),
      links: (t.links || []).filter((l) => [l.from, l.to].every((id) => (t.nodes || []).some((n) => n.id === id))).map((l) => [l.from, l.to])
    }),
    to: (b) => pick({
      title: b.name, description: b.description, status: b.status, updatedAt: now(),
      nodes: b.devices && b.devices.map((d) => ({ ...d, type: flip(DEV, d.type), x: Math.round(d.x * 6), y: Math.round(d.y * 4) })),
      links: b.links && b.links.map(([from, to], i) => ({ id: 'k' + (i + 1), from, to }))
    }),
    defaults: () => ({ type: 'template', ownerId: me(), createdAt: now() })
  };

  const assignments = {
    table: 'exercises',
    from: (e, ctx) => ({
      id: e.id, mine: e.createdBy === me(), title: e.title, type: TYPE[e.type] || e.type, due: (e.dueDate || '').slice(0, 10), active: e.status === 'active',
      content: e.question, answer: text(e.answer), solution: e.solution, maxScore: e.maxScore,
      topology: (ctx.topologies.find((t) => t.id === e.topologyId) || {}).title || ''
    }),
    to: (b, ctx, old) => pick({
      title: b.title, type: b.type && flip(TYPE, b.type), question: b.content, solution: b.solution, maxScore: b.maxScore,
      // đáp án có cấu trúc chỉ bị thay khi giảng viên thực sự sửa ô đáp án
      answer: b.answer === undefined || (old && text(old.answer) === b.answer) ? undefined : b.answer,
      dueDate: b.due && b.due + 'T23:59:00Z',
      status: b.active === undefined ? undefined : b.active ? 'active' : 'disabled',
      topologyId: b.topology === undefined ? undefined : (ctx.topologies.find((t) => t.title === b.topology) || {}).id || null
    }),
    defaults: () => ({ createdBy: me(), createdAt: now() })
  };

  const submissions = {
    table: 'submissions',
    from: (s, ctx) => {
      const right = (ctx.exercises.find((e) => e.id === s.exerciseId) || {}).answer;
      const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
      const keys = isObj(right) && isObj(s.answer) ? Object.keys(right) : null;
      return {
        id: s.id, student: (ctx.users.find((u) => u.id === s.studentId) || {}).fullName || s.studentId,
        assignmentId: s.exerciseId, submittedAt: s.submittedAt, status: GRADE[s.status], score: s.score, comment: s.feedback || '',
        answers: keys ? keys.map((k) => ({ label: LABEL[k] || k, student: text(s.answer[k]), correct: text(right[k]) }))
          : [{ label: 'Câu trả lời', student: text(s.answer), correct: text(right) }]
      };
    },
    to: (b) => ({ score: b.score, status: flip(GRADE, b.status), feedback: b.comment, gradedBy: me(), gradedAt: now() })
  };

  const protocols = { table: 'protocols', from: (p) => ({ ...p, desc: p.description }) };
  const MAP = { topologies, assignments, submissions, protocols };

  async function context() {
    const [users, exercises, topo] = await Promise.all([http('users'), http('exercises'), http('topologies')]);
    return { users, exercises, topologies: topo };
  }

  // Hồ sơ và Cài đặt nằm trong bản ghi users
  async function account(name, body) {
    let u = await http('users/' + me());
    const s = u.settings || {};
    if (body) {
      const change = name === 'profile' ? pick({ fullName: body.name, email: body.email, code: body.code })
        : { settings: { ...s, ...pick({ notifyEmail: body.email, notifyInApp: body.app, remind: body.remind, twoFactor: body.twoFactor, lang: body.lang, theme: body.theme }) } };
      u = await http('users/' + me(), 'PATCH', change);
    }
    const c = u.settings || {};
    return name === 'profile' ? { name: u.fullName, email: u.email, code: u.code, role: window.NetWizAuth ? window.NetWizAuth.roleLabel(u.role) : u.role }
      : { email: c.notifyEmail, app: c.notifyInApp, remind: !!c.remind, theme: c.theme || 'light', lang: c.lang || 'vi', twoFactor: !!c.twoFactor };
  }

  return {
    async courses() {
      await NetWizAPI.init();
      return (await NetWizAPI.list('courses')).filter((c) => c.teacherId === me()).map((c) => c.code).join(', ');
    },
    async password(old, next) { await NetWizAPI.init(); return NetWizAPI.changePassword(me(), old, next); },
    async get(name) {
      if (name === 'profile' || name === 'settings') return account(name);
      const m = MAP[name];
      const [rows, ctx] = await Promise.all([http(m.table), context()]);
      return rows.filter((r) => !m.keep || m.keep(r, ctx)).map((r) => m.from(r, ctx));
    },
    async create(name, body) {
      const m = MAP[name], ctx = await context();
      const saved = await http(m.table, 'POST', { id: m.table[0] + Date.now(), ...m.defaults(), ...m.to(body, ctx) });
      return m.from(saved, ctx);
    },
    async update(path, body) {
      const [name, id] = path.split('/');
      if (!id) return account(name, body);
      const m = MAP[name], ctx = await context();
      const old = await http(m.table + '/' + id);
      const saved = await http(m.table + '/' + id, 'PATCH', m.to(body, ctx, old));
      return m.from(saved, ctx);
    }
  };
})();
