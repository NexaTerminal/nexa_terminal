/** „Како да работам?" — pure scoring: character ranks the eight paths, practical answers open or close them and set the timing. */
const Q = require('../../data/careerTests/workQuestions');
const T = require('../../data/careerTests/workTexts');

const LEFT = [2, 1, 0.4, 0, 0];
const RIGHT = [0, 0, 0.4, 1, 2];
const TRAITS = Object.keys(T.STRENGTHS);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const opt = (a, id) => Q.PRACTICAL.find((q) => q.id === id).options[a[id]]?.v ?? 0;
const factsOf = (a) => Object.fromEntries(Q.PRACTICAL.map((q) => [q.id, opt(a, q.id)]));

function raw(a) {
  const paths = Object.fromEntries(Q.PATHS.map((k) => [k, 0]));
  const traits = Object.fromEntries(TRAITS.map((k) => [k, 0]));
  for (const q of Q.PAIRS) {
    const v = a[q.id];
    if (!Number.isInteger(v)) continue;
    for (const [side, pts] of [[q.a, LEFT[v]], [q.b, RIGHT[v]]]) {
      for (const [k, w] of Object.entries(side.w)) paths[k] += w * pts;
      for (const [k, w] of Object.entries(side.tr)) traits[k] += w * pts;
    }
  }
  return { paths, traits };
}

// Average and spread over fixed made-up respondents, so no path wins just because it appears in more statements
const NORM = (() => {
  let seed = 31122026;
  const rnd = (n) => { seed = (seed * 1664525 + 1013904223) % 4294967296; return Math.floor((seed / 4294967296) * n); };
  const xs = Array.from({ length: 3000 }, () => raw(Object.fromEntries(Q.PAIRS.map((q) => [q.id, rnd(5)]))));
  const stat = (pick, keys) => Object.fromEntries(keys.map((k) => {
    const v = xs.map((x) => pick(x)[k]); const mean = v.reduce((s, x) => s + x, 0) / v.length;
    return [k, { mean, sd: Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / v.length) }];
  }));
  return { paths: stat((x) => x.paths, Q.PATHS), traits: stat((x) => x.traits, TRAITS) };
})();

const open = (k, f) => (k === 'licensed' ? f.qualified > 0 : k === 'family' ? f.family > 0 : true);

function rank(a) {
  const f = factsOf(a); const { paths, traits } = raw(a);
  const z = Object.fromEntries(Q.PATHS.map((k) => [k, (paths[k] - NORM.paths[k].mean) / NORM.paths[k].sd]));
  if (f.qualified === 2) z.licensed += 0.5; // the hard part is already behind them
  if (f.family === 3) z.family += 0.4;
  if (f.years >= 2) z.manager += 0.15;
  if (f.years === 0) { z.manager -= 0.5; z.employee += 0.2; }
  if (f.paid >= 2) z.solo += 0.3;
  const order = Q.PATHS.filter((k) => open(k, f)).sort((x, y) => z[y] - z[x]);
  const t = Object.fromEntries(TRAITS.map((k) => [k, (traits[k] - NORM.traits[k].mean) / NORM.traits[k].sd]));
  return { f, z, order, t };
}

/** Is now the time? Money buffer, dependants, proof that someone pays, and experience. */
function timingOf(path, f) {
  if (path === 'employee' || path === 'manager') return 'job';
  const ready = f.savings * 1.2 - f.depend * 1.1 + f.paid * 1.1 + f.years * 0.6 + (path === 'family' && f.family === 3 ? 1.5 : 0);
  if (path === 'licensed' && f.qualified < 2) return 'prepare';
  if (f.savings === 0 && f.depend >= 2) return f.paid >= 2 ? 'side' : 'prepare'; // never „quit now" without a buffer
  if (ready >= 4.5 && f.time === 2) return 'now';
  return ready >= 1.5 ? 'side' : 'prepare';
}

function evidenceFor(path, a) {
  return Q.PAIRS.map((q) => {
    const v = a[q.id];
    if (!Number.isInteger(v) || v === 2) return null;
    const side = v < 2 ? q.a : q.b;
    return { say: side.say, w: (side.w[path] || 0) * (v === 0 || v === 4 ? 1.5 : 1) };
  }).filter((x) => x && x.w >= 0.8).sort((x, y) => y.w - x.w).slice(0, 3).map((x) => x.say);
}

function score(a) {
  const { f, z, order, t } = rank(a);
  const fit = (k) => Math.round(clamp(62 + z[k] * 14, 15, 97));
  const card = (k) => { const { fit: text, ...rest } = T.PATHS[k]; return { key: k, ...rest, text, fit: fit(k), evidence: evidenceFor(k, a) }; };
  const timing = timingOf(order[0], f);
  const byTrait = TRAITS.slice().sort((x, y) => t[y] - t[x]);
  const ownPath = order.find((k) => !['employee', 'manager'].includes(k));
  return {
    main: card(order[0]), second: card(order[1]),
    timing: { key: timing, ...T.TIMING[timing] },
    // For someone whose answer is „a job": which own path would suit them, if they ever want one
    later: timing === 'job' && ownPath && ownPath !== order[1] ? { key: ownPath, label: T.PATHS[ownPath].label, short: T.PATHS[ownPath].short } : null,
    paths: Q.PATHS.map((k) => ({ key: k, label: T.PATHS[k].label, fit: fit(k), closed: !open(k, f) })).sort((x, y) => x.closed - y.closed || y.fit - x.fit),
    closed: { licensed: f.qualified === 0, family: f.family === 0 },
    strengths: byTrait.slice(0, 3).map((k) => ({ key: k, label: T.STRENGTHS[k][0], text: T.STRENGTHS[k][1] })),
    risks: byTrait.slice(-3).reverse().map((k) => ({ key: k, label: T.RISKS[k][0], text: T.RISKS[k][1] })),
  };
}

module.exports = { score, rank, timingOf, factsOf };
