// Gọi dữ liệu từ JSON Server, dùng chung cho mọi trang
const api = {
  async request(path, method = 'GET', body) {
    const res = await fetch('http://localhost:3001/' + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  },
  get: (path) => api.request(path),
  create: (path, body) => api.request(path, 'POST', body),
  update: (path, body) => api.request(path, 'PATCH', body),
  remove: (path) => api.request(path, 'DELETE')
};
