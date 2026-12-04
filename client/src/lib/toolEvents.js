/**
 * Anonymous funnel events for the public tools (tasks/public-tools-plan.md §7).
 *
 * Sends ONLY { tool, step, anonId, src, path } — never anything the visitor
 * typed. anonId is a random id kept in this browser; no IP is stored server-side.
 * After signup the terminal page calls claimToolEvents() to link that id to the
 * new account (signup / resumed steps).
 */
const API = `${process.env.REACT_APP_API_URL || 'http://localhost:5002/api'}/public/tool-events`;
const ANON_KEY = 'nexa.anonId';
const SRC_KEY = 'nexa.toolSrc';
const sentOnce = new Set();

function anonId() {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = (window.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).replace(/-/g, '').slice(0, 32);
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch { return null; }
}

/** First-touch source (?src= or utm_source), remembered for the session. */
function source() {
  try {
    const q = new URLSearchParams(window.location.search);
    const fresh = q.get('src') || q.get('utm_source');
    if (fresh) sessionStorage.setItem(SRC_KEY, fresh.slice(0, 60));
    return sessionStorage.getItem(SRC_KEY) || null;
  } catch { return null; }
}

/**
 * Record a funnel step. `once` (default for view/start/complete) sends a step
 * at most once per page load, so typing doesn't flood the endpoint.
 */
export function trackTool(tool, step, { once = step !== 'gate' } = {}) {
  const key = `${tool}:${step}`;
  if (once && sentOnce.has(key)) return;
  sentOnce.add(key);
  const id = anonId();
  if (!id) return;
  try {
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tool, step, anonId: id, src: source(), path: window.location.pathname }),
      keepalive: true,
    }).catch(() => {});
  } catch { /* tracking must never break a tool */ }
}

/** After signup/login with a pending draft: link the anonymous visitor to the account. */
export function claimToolEvents(tool, token) {
  const id = anonId();
  if (!id || !token) return;
  fetch(`${API}/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ tool, anonId: id }),
  }).catch(() => {});
}
