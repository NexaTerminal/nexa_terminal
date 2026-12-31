/**
 * „Кој бизнис да го отворам?" — pure, deterministic scoring. No AI, no DB.
 *   1. possible(): budget, location, time and must-have skills rule businesses out
 *   2. score(): interests 45 % · way of working 35 % · scenes 20 %, + a little for what they own
 */
const Q = require('../../data/careerTests/matchQuestions');
const { BUSINESSES, DIRECTIONS } = require('../../data/careerTests/businesses');

const IK = Object.keys(Q.INTERESTS);
const AK = Object.keys(Q.AXES);
const LEFT = [2, 1, 0.4, 0, 0];
const RIGHT = [0, 0, 0.4, 1, 2];
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const W = { interests: 0.45, style: 0.35, scenes: 0.2 };
const practical = Object.fromEntries(Q.PRACTICAL.map((q) => [q.id, q]));
const SKILL = Object.fromEntries(practical.skills.options.filter((o) => o.v).map((o) => [o.v, o]));

function factsOf(a) {
  const one = (id) => practical[id].options[a[id]]?.v;
  const many = (id) => (Array.isArray(a[id]) ? a[id] : []).map((i) => practical[id].options[i]?.v).filter(Boolean);
  return { budget: Q.BUDGETS[a.budget] ?? 5000, place: one('place'), time: one('time'), company: one('company'), assets: many('assets'), skills: many('skills'), evenings: one('evenings') };
}

/** Interests 0..1 (share of the possible points; neutral ≈ 0.2) and way of working −1..1. */
function characterOf(a, facts) {
  const got = {}; const max = {}; const ax = {}; const axMax = {};
  for (const q of Q.PAIRS) {
    const v = a[q.id];
    if (!Number.isInteger(v)) continue;
    for (const [side, pts] of [[q.a, LEFT[v]], [q.b, RIGHT[v]]]) {
      for (const [k, w] of Object.entries(side.i || {})) { got[k] = (got[k] || 0) + w * pts; max[k] = (max[k] || 0) + w * 2; }
      for (const [k, w] of Object.entries(side.s || {})) { ax[k] = (ax[k] || 0) + w * pts; }
    }
    for (const k of AK) axMax[k] = (axMax[k] || 0) + Math.max(Math.abs(q.a.s?.[k] || 0), Math.abs(q.b.s?.[k] || 0)) * 2;
  }
  const interests = Object.fromEntries(IK.map((k) => [k, max[k] ? got[k] / max[k] : 0.2]));
  for (const s of facts.skills) { const k = SKILL[s].i; interests[k] = clamp(interests[k] + 0.25); }
  const style = Object.fromEntries(AK.map((k) => [k, axMax[k] ? clamp((ax[k] || 0) / axMax[k], -1, 1) : 0]));
  return { interests, style };
}

function possible(b, f) {
  if (b.cost > f.budget) return false;
  if (b.place === 'B' && f.place !== 'B') return false;
  if (b.place === 'S' && f.place !== 'S') return false;
  if (b.place === 'T' && f.place !== 'T') return false;
  if (b.full && f.time === 'side') return false;
  if (b.need && !f.skills.includes(b.need)) return false;
  return true;
}

/** Character match, before comparing it with how well this business matches people in general. */
function rawCharacter(b, c) {
  const avg = IK.reduce((s, k) => s + c.interests[k], 0) / IK.length;
  const own = b.interests.reduce((s, k, i) => s + c.interests[k] * (i ? 0.7 : 1), 0) / b.interests.reduce((s, _, i) => s + (i ? 0.7 : 1), 0);
  const interest = clamp(0.5 + (own - avg) * 0.9);
  const axes = Object.entries(b.style);
  const style = clamp(0.5 + axes.reduce((s, [k, sign]) => s + c.style[k] * sign, 0) / axes.length / 2);
  return (interest * W.interests + style * W.style) / (W.interests + W.style);
}

/**
 * Some businesses sit on traits many people report and would come first for almost everyone. Each is
 * therefore compared with its own average over a fixed set of made-up respondents (same every start).
 */
const NORM = (() => {
  let seed = 20270101;
  const rnd = (n) => { seed = (seed * 1664525 + 1013904223) % 4294967296; return Math.floor((seed / 4294967296) * n); };
  const people = Array.from({ length: 1500 }, () => characterOf(Object.fromEntries(Q.PAIRS.map((q) => [q.id, rnd(5)])), { skills: [] }));
  return Object.fromEntries(BUSINESSES.map((b) => {
    const xs = people.map((c) => rawCharacter(b, c));
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length);
    return [b.id, { mean, sd }];
  }));
})();

/** Match without the scenes; 0.5 = average for this business, +0.13 per standard deviation. */
function baseScore(b, c, f) {
  let x = 0.5 + ((rawCharacter(b, c) - NORM[b.id].mean) / NORM[b.id].sd) * 0.13;
  if (b.res.some((r) => f.assets.includes(r))) x += 0.03;
  if (b.need) x += 0.04; // they have the skill it rests on
  if (b.eve && f.evenings === 0) x -= 0.12; else if (b.eve && f.evenings === 2) x += 0.02;
  if (f.company === 'solo' && b.style.lead > 0) x -= 0.04;
  if (f.company === 'team' && b.style.lead > 0) x += 0.03;
  if (f.budget > 5000 && b.cost >= Math.min(f.budget, 40000) / 2) x += 0.05; // makes real use of the money they have
  return x;
}

const dirScores = (a) => {
  const f = factsOf(a); const c = characterOf(a, f);
  const best = {};
  for (const b of BUSINESSES) if (possible(b, f)) (best[b.dir] ||= []).push(baseScore(b, c, f));
  return Object.entries(best).map(([d, xs]) => [d, xs.sort((x, y) => y - x).slice(0, 2).reduce((s, x) => s + x, 0) / Math.min(2, xs.length)]).sort((x, y) => y[1] - x[1]);
};

/** Five scenes between the person's six leading directions; no scene text repeats. */
function scenesFor(a) {
  const top = dirScores(a).map(([d]) => d);
  const n = top.length;
  const plan = [[0, 1, 0, 0], [2, 3, 0, 0], [4, 5, 0, 0], [0, 2, 1, 1], [1, 3, 1, 1]];
  return plan.filter(([x, y]) => x < n && y < n).map(([x, y, i, j]) => sceneById(`S:${top[x]}:${top[y]}:${i}${j}`));
}
function sceneById(id) {
  const [, x, y, ij] = String(id).split(':');
  if (!DIRECTIONS[x] || !DIRECTIONS[y]) return null;
  return { id, kind: 'pair', section: 'scenes', a: { t: DIRECTIONS[x].scenes[+ij[0]], dir: x }, b: { t: DIRECTIONS[y].scenes[+ij[1]], dir: y } };
}

/** What the person told us, that speaks for this business — strongest first. */
function evidenceFor(b, a) {
  const out = [];
  for (const q of Q.PAIRS) {
    const v = a[q.id];
    if (!Number.isInteger(v) || v === 2) continue;
    const side = v < 2 ? q.a : q.b;
    let w = 0;
    b.interests.forEach((k, i) => { w += (side.i?.[k] || 0) * (i ? 0.8 : 1.2); });
    for (const [k, sign] of Object.entries(b.style)) w += (side.s?.[k] || 0) * sign * 0.8;
    if (w > 0.3) out.push({ say: side.say, w: w * (v === 0 || v === 4 ? 1.5 : 1), style: !!side.s });
  }
  out.sort((x, y) => y.w - x.w);
  const first = out[0];
  const second = out.slice(1).find((x) => x.style !== first?.style) || out[1]; // one interest + one habit reads best
  return [first, second].filter(Boolean).map((x) => x.say);
}

const COST_LABEL = { 5000: 'до 5.000 €', 10000: 'до 10.000 €', 20000: 'до 20.000 €', 50000: 'до 50.000 €', 100000: 'над 50.000 €' };

function portraitOf(c, f) {
  const likes = IK.slice().sort((x, y) => c.interests[y] - c.interests[x]).slice(0, 3);
  const axes = AK.slice().sort((x, y) => Math.abs(c.style[y]) - Math.abs(c.style[x])).slice(0, 3).filter((k) => Math.abs(c.style[k]) >= 0.15);
  const { TYPES } = require('../../data/careerTests/matchTexts');
  const type = TYPES.map((t) => ({ t, s: Object.entries(t.style).reduce((s, [k, v]) => s + c.style[k] * v, 0) / Math.sqrt(Object.keys(t.style).length) }))
    .sort((x, y) => y.s - x.s)[0].t;
  return {
    type: { key: type.key, label: type.label, text: type.text, watch: type.watch },
    likes: likes.map((k) => Q.INTERESTS[k]),
    style: axes.map((k) => Q.AXES[k][c.style[k] > 0 ? 0 : 1]),
    scales: AK.map((k) => ({ key: k, left: Q.AXES[k][1], right: Q.AXES[k][0], value: Math.round((c.style[k] + 1) * 50) })),
    time: f.time,
  };
}

function score(a) {
  const f = factsOf(a); const c = characterOf(a, f);
  const votes = {}; const vmax = {};
  for (const q of scenesFor(a)) {
    const v = a[q.id];
    if (!Number.isInteger(v)) continue;
    for (const [s, pts] of [[q.a, LEFT[v]], [q.b, RIGHT[v]]]) { votes[s.dir] = (votes[s.dir] || 0) + pts; vmax[s.dir] = (vmax[s.dir] || 0) + 2; }
  }
  const ranked = BUSINESSES.filter((b) => possible(b, f)).map((b) => {
    const base = baseScore(b, c, f);
    const scene = vmax[b.dir] ? votes[b.dir] / vmax[b.dir] : 0.3;
    return { b, s: base * (W.interests + W.style) + scene * W.scenes };
  }).sort((x, y) => y.s - x.s || x.b.id - y.b.id);

  const taken = new Set(); const dirs = new Set();
  const pick = (n, ok, list = ranked) => {
    const out = [];
    for (const r of list) {
      if (out.length >= n) break;
      if (taken.has(r.b.id) || dirs.has(r.b.dir) || !ok(r.b)) continue;
      out.push(r); taken.add(r.b.id); dirs.add(r.b.dir);
    }
    return out;
  };
  const main = pick(3, (b) => b.kind !== 'new');
  if (main.length < 3) main.push(...pick(3 - main.length, () => true));
  // Unexpected ideas: preferably another direction, but not at the price of a clearly weaker match
  const mainDirs = new Set(dirs); dirs.clear();
  const near = ranked.map((r) => ({ ...r, order: r.s - (mainDirs.has(r.b.dir) ? 0.06 : 0) })).sort((x, y) => y.order - x.order || x.b.id - y.b.id);
  const surprise = pick(2, (b) => b.kind === 'new', near);
  const more = ranked.filter((r) => !taken.has(r.b.id)).reduce((o, r) => { // at most two per direction
    if (o.length < 5 && o.filter((x) => x.b.dir === r.b.dir).length < 2) o.push(r);
    return o;
  }, []);

  const fit = (s) => Math.round(clamp(0.5 + (s - 0.4) * 0.95, 0.5, 0.97) * 100);
  const full = ({ b, s }) => ({
    id: b.id, title: b.title, direction: DIRECTIONS[b.dir].label, kind: b.kind, fit: fit(s), cost: COST_LABEL[b.cost],
    evidence: evidenceFor(b, a), what: b.what, why: b.fit, day: b.day, first: b.first, watch: b.watch, permit: b.permit || null, blog: !!b.blog,
  });
  return {
    portrait: portraitOf(c, f),
    main: main.map(full), surprise: surprise.map(full),
    more: more.map(({ b, s }) => ({ id: b.id, title: b.title, fit: fit(s), cost: COST_LABEL[b.cost], what: b.what })),
    considered: ranked.length, budget: practical.budget.options[a.budget]?.t,
  };
}

module.exports = { score, scenesFor, sceneById, possible, factsOf, characterOf };
