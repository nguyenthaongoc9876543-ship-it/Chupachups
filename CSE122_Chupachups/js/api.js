/**
 * NetWiz mock API (CSE122)
 * ------------------------------------------------------------
 * "Backend giả": đọc data/db.json một lần, chép vào localStorage,
 * sau đó mọi thao tác thêm/sửa/xóa diễn ra trên localStorage.
 * Mọi hàm đều trả về Promise (giống gọi API thật).
 *
 * Cách dùng trong HTML (script thường, không cần module):
 *   <script src="js/api.js"></script>
 *   <script>
 *     NetWizAPI.list('exercises', { where: { status: 'active' } })
 *       .then(rows => console.log(rows));
 *   </script>
 *
 * Lưu ý: fetch() không chạy được khi mở file bằng file://.
 * Hãy chạy server tĩnh, ví dụ:  python -m http.server 5500
 */
(function (root) {
  'use strict';

  // ---------- Cấu hình ----------
  var config = {
    dbUrl: 'data/db.json',        // đường dẫn tới db.json, tính từ trang HTML
    storageKey: 'netwiz_db_v4',   // khóa localStorage chứa dữ liệu (tăng v3 khi db.json thêm blocks/quiz)
    sessionKey: 'netwiz_session', // khóa sessionStorage chứa userId đang đăng nhập
    latencyMs: 0                  // đặt 200-400 để giả lập mạng chậm khi demo trạng thái "Đang tải"
  };

  // Bảng nào có khóa ngoại nào (dùng cho tùy chọn expand)
  var RELATIONS = {
    courses:       { teacher: ['teacherId', 'users'] },
    chapters:      { course: ['courseId', 'courses'] },
    lessons:       { chapter: ['chapterId', 'chapters'] },
    topologies:    { owner: ['ownerId', 'users'] },
    exercises:     { creator: ['createdBy', 'users'] },
    submissions:   { exercise: ['exerciseId', 'exercises'], student: ['studentId', 'users'], grader: ['gradedBy', 'users'] },
    aiTutorLogs:   { user: ['userId', 'users'], exercise: ['exerciseId', 'exercises'] },
    notifications: { user: ['userId', 'users'] }
  };

  // Tiền tố id khi tạo mới: u1, c1, ch1, ...
  var ID_PREFIX = {
    users: 'u', courses: 'c', chapters: 'ch', lessons: 'l', topologies: 't',
    devices: 'd', protocols: 'p', exercises: 'e', submissions: 's',
    aiTutorLogs: 'a', feedbacks: 'f', notifications: 'nt', adminLogs: 'al'
  };

  // ---------- Kho lưu trữ (localStorage, tự lùi về bộ nhớ nếu không có) ----------
  var memory = { local: {}, session: {} };

  function store(kind) {
    var name = kind === 'session' ? 'sessionStorage' : 'localStorage';
    try {
      var s = root[name];
      if (s) { s.setItem('__t', '1'); s.removeItem('__t'); return s; }
    } catch (e) { /* bị chặn (chế độ riêng tư) -> dùng bộ nhớ */ }
    var m = memory[kind === 'session' ? 'session' : 'local'];
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
      setItem: function (k, v) { m[k] = String(v); },
      removeItem: function (k) { delete m[k]; }
    };
  }

  var cache = null; // bản sao dữ liệu trong RAM

  function clone(x) { return x === undefined ? x : JSON.parse(JSON.stringify(x)); }

  function delay(value) {
    return new Promise(function (resolve) {
      if (config.latencyMs > 0) setTimeout(function () { resolve(value); }, config.latencyMs);
      else resolve(value);
    });
  }

  function fail(code, message) {
    var err = new Error(message);
    err.code = code;
    return Promise.reject(err);
  }

  function persist() { store('local').setItem(config.storageKey, JSON.stringify(cache)); }

  function now() { return new Date().toISOString(); }

  function safe(table, row) {
    if (!row) return row;
    var out = clone(row);
    if (table === 'users') delete out.password; // không bao giờ trả mật khẩu ra ngoài
    return out;
  }

  // ---------- Khởi tạo ----------
  /** Nạp dữ liệu: ưu tiên localStorage, chưa có thì đọc db.json. */
  function init() {
    if (cache) return Promise.resolve(cache);
    var saved = store('local').getItem(config.storageKey);
    if (saved) {
      try { cache = JSON.parse(saved); return Promise.resolve(cache); }
      catch (e) { /* dữ liệu hỏng -> nạp lại */ }
    }
    return loadSeed().then(function (db) {
      cache = db;
      persist();
      return cache;
    });
  }

  function loadSeed() {
    if (typeof fetch !== 'function') return fail('NO_FETCH', 'Môi trường không hỗ trợ fetch.');
    return fetch(config.dbUrl).then(function (res) {
      if (!res.ok) throw new Error('Không đọc được ' + config.dbUrl + ' (HTTP ' + res.status + ')');
      return res.json();
    }).catch(function (e) {
      var err = new Error('Không nạp được db.json. Nếu mở bằng file:// hãy chạy server tĩnh (python -m http.server). ' + e.message);
      err.code = 'LOAD_FAILED';
      throw err;
    });
  }

  /** Xóa mọi thay đổi, nạp lại dữ liệu gốc từ db.json. */
  function reset() {
    cache = null;
    store('local').removeItem(config.storageKey);
    store('session').removeItem(config.sessionKey);
    return init().then(function () { return delay(true); });
  }

  /** Cho nhóm test: nạp thẳng một đối tượng dữ liệu (không cần fetch). */
  function seed(db) {
    cache = clone(db);
    persist();
    return Promise.resolve(true);
  }

  function table(name) {
    if (!cache || !Array.isArray(cache[name])) {
      var err = new Error('Không có bảng "' + name + '"');
      err.code = 'NO_TABLE';
      throw err;
    }
    return cache[name];
  }

  function withDb(fn) {
    return init().then(function () {
      try { return delay(fn()); }
      catch (e) { return Promise.reject(e); }
    });
  }

  function nextId(name) {
    var prefix = ID_PREFIX[name] || name.charAt(0);
    var max = 0;
    table(name).forEach(function (r) {
      var m = String(r.id).match(/(\d+)$/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return prefix + (max + 1);
  }

  // ---------- Truy vấn ----------
  function matchWhere(row, where) {
    return Object.keys(where).every(function (k) {
      var want = where[k], have = row[k];
      if (Array.isArray(want)) return want.indexOf(have) !== -1; // role: ['teacher','admin']
      if (typeof want === 'function') return !!want(have, row);
      return have === want;
    });
  }

  function removeAccents(s) {
    return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }

  function matchSearch(row, q, fields) {
    var needle = removeAccents(q.trim());
    if (!needle) return true;
    var keys = fields && fields.length ? fields : Object.keys(row);
    return keys.some(function (k) {
      var v = row[k];
      if (v === null || v === undefined || typeof v === 'object') return false;
      return removeAccents(v).indexOf(needle) !== -1;
    });
  }

  function expandRow(name, row, expand) {
    var rels = RELATIONS[name] || {};
    expand.forEach(function (key) {
      var rel = rels[key];
      if (!rel) return;
      var fk = row[rel[0]];
      var found = null;
      if (fk !== null && fk !== undefined) {
        found = table(rel[1]).filter(function (r) { return r.id === fk; })[0] || null;
      }
      row[key] = safe(rel[1], found);
    });
    return row;
  }

  /**
   * list(tableName, options)
   *   where:        { status: 'active', role: ['teacher','admin'] }
   *   search:       'subnet'  (không phân biệt hoa thường và dấu tiếng Việt)
   *   searchFields: ['title','question']   (bỏ trống = tìm mọi trường chữ)
   *   sortBy, order ('asc'|'desc')
   *   expand:       ['exercise','student']  (gắn bản ghi liên quan)
   *   page, limit:  phân trang. Khi có page hoặc limit, kết quả vẫn là mảng;
   *                 dùng listPage() nếu cần cả tổng số.
   */
  function list(name, options) {
    return withDb(function () { return runList(name, options).items; });
  }

  /** Như list nhưng trả { items, total, page, limit, totalPages }. */
  function listPage(name, options) {
    return withDb(function () { return runList(name, options); });
  }

  function runList(name, o) {
    o = o || {};
    var rows = table(name).filter(function (r) {
      return (!o.where || matchWhere(r, o.where)) && (!o.search || matchSearch(r, o.search, o.searchFields));
    });
    if (o.sortBy) {
      var dir = o.order === 'desc' ? -1 : 1;
      rows = rows.slice().sort(function (a, b) {
        var x = a[o.sortBy], y = b[o.sortBy];
        if (x === y) return 0;
        if (x === null || x === undefined) return 1;
        if (y === null || y === undefined) return -1;
        return (x > y ? 1 : -1) * dir;
      });
    }
    var total = rows.length;
    var limit = o.limit ? Math.max(1, o.limit) : total || 1;
    var page = o.page ? Math.max(1, o.page) : 1;
    if (o.page || o.limit) rows = rows.slice((page - 1) * limit, page * limit);
    var items = rows.map(function (r) {
      var copy = safe(name, r);
      return o.expand ? expandRow(name, copy, o.expand) : copy;
    });
    return { items: items, total: total, page: page, limit: limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  /** Lấy 1 bản ghi theo id. Không thấy -> reject NOT_FOUND. */
  function get(name, id, options) {
    return withDb(function () {
      var row = table(name).filter(function (r) { return r.id === id; })[0];
      if (!row) { var e = new Error('Không tìm thấy ' + name + '/' + id); e.code = 'NOT_FOUND'; throw e; }
      var copy = safe(name, row);
      return options && options.expand ? expandRow(name, copy, options.expand) : copy;
    });
  }

  // ---------- Ghi dữ liệu ----------
  function checkUniqueEmail(email, exceptId) {
    var dup = table('users').some(function (u) {
      return u.id !== exceptId && String(u.email).toLowerCase() === String(email).toLowerCase();
    });
    if (dup) { var e = new Error('Email đã được sử dụng'); e.code = 'DUPLICATE_EMAIL'; throw e; }
  }

  /** Thêm bản ghi. id và createdAt tự sinh nếu chưa có. */
  function create(name, data) {
    return withDb(function () {
      var row = clone(data) || {};
      if (name === 'users') {
        if (!row.email) { var e = new Error('Thiếu email'); e.code = 'VALIDATION'; throw e; }
        checkUniqueEmail(row.email);
        if (!row.role) row.role = 'student';
        if (!row.status) row.status = 'active';
        if (!row.settings) row.settings = { theme: 'light', notifyEmail: true, notifyInApp: true };
      }
      if (!row.id) row.id = nextId(name);
      else if (table(name).some(function (r) { return r.id === row.id; })) {
        var d = new Error('id đã tồn tại: ' + row.id); d.code = 'DUPLICATE_ID'; throw d;
      }
      if (!row.createdAt) row.createdAt = now();
      table(name).push(row);
      persist();
      return safe(name, row);
    });
  }

  /** Sửa bản ghi: chỉ ghi đè các trường truyền vào (gộp nông). */
  function update(name, id, changes) {
    return withDb(function () {
      var rows = table(name);
      var idx = -1;
      rows.forEach(function (r, i) { if (r.id === id) idx = i; });
      if (idx === -1) { var e = new Error('Không tìm thấy ' + name + '/' + id); e.code = 'NOT_FOUND'; throw e; }
      var patch = clone(changes) || {};
      delete patch.id;
      if (name === 'users' && patch.email) checkUniqueEmail(patch.email, id);
      if (name === 'users' && patch.settings) {
        patch.settings = Object.assign({}, rows[idx].settings, patch.settings); // gộp cài đặt
      }
      Object.assign(rows[idx], patch);
      if ('updatedAt' in rows[idx] || name === 'topologies') rows[idx].updatedAt = now();
      persist();
      return safe(name, rows[idx]);
    });
  }

  /** Xóa hẳn. Với dữ liệu quan trọng (users, exercises...) nên dùng disable(). */
  function remove(name, id) {
    return withDb(function () {
      var rows = table(name);
      var idx = -1;
      rows.forEach(function (r, i) { if (r.id === id) idx = i; });
      if (idx === -1) { var e = new Error('Không tìm thấy ' + name + '/' + id); e.code = 'NOT_FOUND'; throw e; }
      var removed = rows.splice(idx, 1)[0];
      persist();
      return safe(name, removed);
    });
  }

  /** Vô hiệu hóa thay cho xóa: status = 'disabled'. */
  function disable(name, id) { return update(name, id, { status: 'disabled' }); }

  /** Kích hoạt lại: status = 'active'. */
  function enable(name, id) { return update(name, id, { status: 'active' }); }

  /** Đếm bản ghi theo điều kiện. */
  function count(name, where) {
    return withDb(function () {
      return table(name).filter(function (r) { return !where || matchWhere(r, where); }).length;
    });
  }

  // ---------- Xác thực (mô phỏng) ----------
  var HOME_BY_ROLE = {
    student: 'student-dashboard.html',
    teacher: 'teacher-dashboard.html',
    admin: 'admin-dashboard.html'
  };

  /** Đăng nhập: trả { user, redirect }. Lỗi: INVALID_CREDENTIALS | ACCOUNT_DISABLED. */
  function login(email, password) {
    return withDb(function () {
      var u = table('users').filter(function (x) {
        return String(x.email).toLowerCase() === String(email || '').trim().toLowerCase();
      })[0];
      if (!u || u.password !== password) { var e = new Error('Email hoặc mật khẩu không đúng'); e.code = 'INVALID_CREDENTIALS'; throw e; }
      if (u.status === 'disabled') { var d = new Error('Tài khoản đã bị vô hiệu hóa'); d.code = 'ACCOUNT_DISABLED'; throw d; }
      store('session').setItem(config.sessionKey, u.id);
      u.lastLoginAt = now();
      persist();
      return { user: safe('users', u), redirect: HOME_BY_ROLE[u.role] || 'index.html' };
    });
  }

  /** Đăng ký: luôn tạo tài khoản sinh viên. */
  function register(data) {
    var payload = { fullName: data.fullName, email: data.email, password: data.password, role: 'student', status: 'active', code: data.code || '' };
    return create('users', payload);
  }

  /** Mô phỏng "Quên mật khẩu": không gửi gì, chỉ báo thành công nếu email tồn tại hoặc không (tránh lộ tài khoản). */
  function forgotPassword(email) {
    return withDb(function () { return { sent: true, email: email }; });
  }

  function logout() {
    store('session').removeItem(config.sessionKey);
    return Promise.resolve(true);
  }

  /** Người dùng đang đăng nhập (hoặc null). */
  function currentUser() {
    var id = store('session').getItem(config.sessionKey);
    if (!id) return Promise.resolve(null);
    return init().then(function () {
      var u = table('users').filter(function (x) { return x.id === id; })[0];
      return u ? safe('users', u) : null;
    });
  }

  /**
   * Bảo vệ trang theo vai trò.
   *   requireRole(['teacher'])  -> resolve user nếu hợp lệ
   *   chưa đăng nhập -> redirect login.html;  sai vai trò -> 403.html
   */
  function requireRole(roles) {
    return currentUser().then(function (u) {
      if (!u) { redirect('login.html'); return Promise.reject(Object.assign(new Error('Chưa đăng nhập'), { code: 'UNAUTHENTICATED' })); }
      if (roles && roles.length && roles.indexOf(u.role) === -1) {
        redirect('403.html');
        return Promise.reject(Object.assign(new Error('Không đủ quyền'), { code: 'FORBIDDEN' }));
      }
      return u;
    });
  }

  function redirect(url) { if (root.location) root.location.href = url; }

  /** Đổi mật khẩu: kiểm tra mật khẩu cũ. */
  function changePassword(userId, oldPassword, newPassword) {
    return withDb(function () {
      var u = table('users').filter(function (x) { return x.id === userId; })[0];
      if (!u) { var e = new Error('Không tìm thấy người dùng'); e.code = 'NOT_FOUND'; throw e; }
      if (u.password !== oldPassword) { var w = new Error('Mật khẩu hiện tại không đúng'); w.code = 'INVALID_CREDENTIALS'; throw w; }
      u.password = newPassword;
      persist();
      return true;
    });
  }

  // ---------- Hàm tiện ích theo nghiệp vụ ----------
  /** Nộp bài: tạo submission trạng thái pending + thông báo cho giảng viên. */
  function submitExercise(exerciseId, studentId, answer) {
    return get('exercises', exerciseId).then(function (ex) {
      if (ex.status === 'disabled') { var e = new Error('Bài tập đã bị vô hiệu hóa'); e.code = 'EXERCISE_DISABLED'; throw e; }
      return create('submissions', {
        exerciseId: exerciseId, studentId: studentId, answer: answer,
        status: 'pending', score: null, feedback: '', gradedBy: null,
        submittedAt: now(), gradedAt: null
      }).then(function (sub) {
        return create('notifications', {
          userId: ex.createdBy, title: 'Có bài nộp mới',
          message: 'Một sinh viên vừa nộp bài "' + ex.title + '".', read: false
        }).then(function () { return sub; });
      });
    });
  }

  /** Chấm bài: status 'passed' | 'failed', kèm điểm và nhận xét; báo cho sinh viên. */
  function gradeSubmission(submissionId, graderId, result) {
    if (['passed', 'failed', 'pending'].indexOf(result.status) === -1) {
      return fail('VALIDATION', 'status phải là passed, failed hoặc pending');
    }
    return get('submissions', submissionId, { expand: ['exercise'] }).then(function (sub) {
      var max = sub.exercise ? sub.exercise.maxScore : null;
      if (max !== null && (result.score < 0 || result.score > max)) {
        var e = new Error('Điểm phải nằm trong khoảng 0-' + max); e.code = 'VALIDATION'; throw e;
      }
      return update('submissions', submissionId, {
        status: result.status, score: result.score, feedback: result.feedback || '',
        gradedBy: graderId, gradedAt: now()
      }).then(function (updated) {
        return create('notifications', {
          userId: sub.studentId, title: 'Bài tập đã được chấm',
          message: 'Bài "' + (sub.exercise ? sub.exercise.title : '') + '" của bạn được ' + result.score + (max !== null ? '/' + max : '') + ' điểm.',
          read: false
        }).then(function () { return updated; });
      });
    });
  }

  /** Đánh dấu đã đọc (id, hoặc 'all' + userId). */
  function markNotificationRead(idOrAll, userId) {
    return withDb(function () {
      var changed = 0;
      table('notifications').forEach(function (n) {
        if ((idOrAll === 'all' && n.userId === userId) || n.id === idOrAll) { if (!n.read) changed++; n.read = true; }
      });
      persist();
      return changed;
    });
  }

  /** Tổng kết cho Dashboard sinh viên: tiến độ %, điểm TB, thống kê bài nộp theo trạng thái. */
  function studentSummary(studentId) {
    return withDb(function () {
      var activeEx = table('exercises').filter(function (e) { return e.status === 'active'; });
      var mine = table('submissions').filter(function (s) { return s.studentId === studentId; });
      var doneIds = {};
      mine.forEach(function (s) { doneIds[s.exerciseId] = true; });
      var graded = mine.filter(function (s) { return typeof s.score === 'number'; });
      var avg = graded.length ? graded.reduce(function (a, s) {
        var ex = table('exercises').filter(function (e) { return e.id === s.exerciseId; })[0];
        return a + (ex && ex.maxScore ? (s.score / ex.maxScore) * 10 : s.score);
      }, 0) / graded.length : 0;
      var byModule = {};
      ['subnet', 'port', 'packet-flow'].forEach(function (t) {
        var all = activeEx.filter(function (e) { return e.type === t; });
        var done = all.filter(function (e) { return doneIds[e.id]; });
        byModule[t] = { total: all.length, done: done.length, percent: all.length ? Math.round(done.length / all.length * 100) : 0 };
      });
      return {
        progressPercent: activeEx.length ? Math.round(activeEx.filter(function (e) { return doneIds[e.id]; }).length / activeEx.length * 100) : 0,
        averageScore: Math.round(avg * 10) / 10,
        submissions: { total: mine.length, pending: count0(mine, 'pending'), passed: count0(mine, 'passed'), failed: count0(mine, 'failed') },
        byExerciseType: byModule
      };
    });
  }

  function count0(rows, status) { return rows.filter(function (r) { return r.status === status; }).length; }

  /** Số liệu tổng quan cho Admin / Giảng viên. */
  function overview() {
    return withDb(function () {
      return {
        users: table('users').length,
        students: table('users').filter(function (u) { return u.role === 'student'; }).length,
        teachers: table('users').filter(function (u) { return u.role === 'teacher'; }).length,
        disabledUsers: table('users').filter(function (u) { return u.status === 'disabled'; }).length,
        courses: table('courses').length,
        exercises: table('exercises').filter(function (e) { return e.status === 'active'; }).length,
        submissions: table('submissions').length,
        pendingSubmissions: count0(table('submissions'), 'pending'),
        topologies: table('topologies').length
      };
    });
  }

  /** Xuất / nhập toàn bộ dữ liệu (để backup khi demo). */
  function exportDb() { return init().then(function () { return clone(cache); }); }

  // ---------- Xuất ra ngoài ----------
  var api = {
    config: config,
    init: init, reset: reset, seed: seed, exportDb: exportDb,
    list: list, listPage: listPage, get: get, create: create, update: update,
    remove: remove, disable: disable, enable: enable, count: count,
    login: login, register: register, forgotPassword: forgotPassword, logout: logout,
    currentUser: currentUser, requireRole: requireRole, changePassword: changePassword,
    submitExercise: submitExercise, gradeSubmission: gradeSubmission,
    markNotificationRead: markNotificationRead,
    studentSummary: studentSummary, overview: overview
  };

  root.NetWizAPI = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
