/**
 * „Keep what they typed" for the public tools (tasks/public-tools-plan.md §5).
 *
 * A visitor's inputs live ONLY in their own browser (localStorage) — nothing is
 * sent to Nexa before signup. When they click a gated action we keep the draft,
 * send them through signup with `redirect=<terminal tool>?resume=1`, and the
 * terminal page restores it. Same origin (nexa.mk), so it survives Google OAuth.
 */
import { trackTool } from './toolEvents';

const KEY = 'nexa.pendingTool';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

/**
 * `key` names the draft (a tool id, or `doc:<terminal route>` for a document).
 * `maxAge` (ms) — documents can hold an employee's name or ЕМБГ, so they keep a
 * draft for 24 hours only; calculators for 7 days.
 */
export function savePending(key, version, inputs, maxAge = MAX_AGE) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ tool: key, version, inputs, createdAt: Date.now(), maxAge }));
  } catch { /* storage full / private mode — the gate still works, only the restore won't */ }
}

/** Inputs for this draft key + version, if fresh; otherwise null. */
export function readPending(key, version) {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (!d || d.tool !== key || d.version !== version) return null;
    if (Date.now() - d.createdAt > Math.min(d.maxAge || MAX_AGE, MAX_AGE)) { clearPending(); return null; }
    return d.inputs;
  } catch { return null; }
}

export function clearPending() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

/** True when the URL asks a terminal tool page to restore a pending draft. */
export const wantsResume = (search) => new URLSearchParams(search).get('resume') === '1';

/** Drop stale drafts (e.g. a document draft past 24 h) — call on any public page load. */
export function sweepPending() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Date.now() - d.createdAt > Math.min(d.maxAge || MAX_AGE, MAX_AGE)) clearPending();
  } catch { clearPending(); }
}

/**
 * The gated action on a public tool page: keep the draft and continue in the
 * Terminal — through signup when logged out, directly when logged in.
 */
export function continueInTerminal({ tool, key = tool, version, inputs, maxAge, terminalPath, loggedIn, navigate }) {
  savePending(key, version, inputs, maxAge);
  trackTool(tool, 'gate');
  const target = `${terminalPath}?resume=1`;
  if (loggedIn) { navigate(target); return; }
  navigate(`/login?mode=register&tool=${encodeURIComponent(tool)}&redirect=${encodeURIComponent(target)}`);
}
