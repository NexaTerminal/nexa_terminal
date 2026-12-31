const API = `${process.env.REACT_APP_API_URL || 'http://localhost:5002/api'}/public/career-tests`;

async function read(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.message || 'Нешто не успеа. Обидете се повторно.');
    err.missing = data.missing || null; // id of an unanswered question, if that was the problem
    throw err;
  }
  return data.data;
}
export const getJson = (path) => fetch(`${API}${path}`).then(read);
export const postJson = (path, body) => fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(read);
/** Anonymous click counters — never block or break the page. */
export const countEvent = (type, extra = {}) => {
  fetch(`${API}/event`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, ...extra }), keepalive: true }).catch(() => {});
};

export const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* private mode */ } },
  del: (k) => { try { localStorage.removeItem(k); } catch (_) { /* private mode */ } },
};
