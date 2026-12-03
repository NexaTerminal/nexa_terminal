/**
 * Indicative business valuation engine (/procenka-biznis). Pure + deterministic: answers in → range out.
 * Methodology: tasks/business-valuation-plan.md
 *   1. Normalised earnings (SDE / EBITDA after a market salary for the owner's role)
 *   2. Market multiples (industry range × 0.7 for Macedonia, position set by the indices)
 *   3. DCF — 5 years + terminal value; discount rate = risk-free + mature ERP + country risk + specific risk
 *   4. Net assets (floor) + real estate as a non-operating asset
 *   5. Weighted blend → range X–Y (width from data precision and disagreement between methods)
 * Indices (0–100): revenue quality (rq), margin durability (md), operations/transferability (ops).
 */
const D = require('../data/valuationData');

const IND = Object.fromEntries(D.INDUSTRIES.map((x) => [x.key, x]));
const byId = Object.fromEntries(D.QUESTIONS.map((q) => [q.id, q]));
const MK_FACTOR = 0.7;                 // small market, few buyers, more expensive financing (our assumption)
const TAX = 0.10;                      // profit tax in North Macedonia
const RF = 0.03, ERP = 0.042, CRP = 0.047; // risk-free EUR, mature-market ERP (Damodaran 2026), country risk MK (Ba3, Jan 2026)
const G_TERMINAL = 0.02;
const MANAGER_SALARY = [12000, 15000, 20000, 30000, 45000]; // yearly cost of a manager replacing the owner, by size
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// Key value drivers act directly on the going-concern value (by answer index), on top of the indices.
// Buyers pay much less for a business that stops without the owner or lives off one customer.
const KEY_FACTORS = {
  O01: [1.1, 1.0, 0.9, 0.8],          // can it run a month without the owner
  C05: [1.05, 1.0, 0.9, 0.8],         // do customers stay with a new owner
  C02: [1.0, 1.0, 0.97, 0.9, 0.8],    // share of the largest customer
  C08: [0.98, 1.0, 1.07, 1.15],       // recurring revenue
  O03: [1.05, 1.0, 0.95],             // documented processes
  O04: [1.05, 1.0, 0.95],             // management besides the owner
  M02: [1.05, 1.0, 0.95, 0.88],       // margin trend
  R03: [1.0, 0.97, 0.9],              // revenue outside the books
};

const applies = (q, ans) => !q.showIf || Object.entries(q.showIf).every(([id, ok]) => {
  const a = ans[id];
  return Array.isArray(a) ? a.some((v) => ok.includes(v)) : ok.includes(a);
});
const visibleQuestions = (ans) => D.QUESTIONS.filter((q) => applies(q, ans));

/** Value of a number answer: exact → 1.0 precision, bracket → 0.6, unknown → 0 (default estimate). */
function readNumber(q, a, fallback) {
  if (a && Number.isFinite(a.x)) return { v: a.x, p: 1 };
  if (a && Number.isInteger(a.b) && q.brackets[a.b]) return { v: q.brackets[a.b].v, p: 0.6 };
  return { v: fallback, p: 0 };
}

function accumulate(answers) {
  const facts = {};
  const flags = new Set();
  const sums = { rq: 0, md: 0, ops: 0 };
  const maxs = { rq: 0, md: 0, ops: 0 };
  for (const q of visibleQuestions(answers)) {
    if (q.kind !== 'choice') continue;
    const a = answers[q.id];
    if (a === undefined) continue;
    for (const k of ['rq', 'md', 'ops']) {
      const vals = q.options.map((o) => Math.abs(o[k] || 0)).sort((x, y) => y - x);
      maxs[k] += q.multi ? vals.slice(0, Math.min(2, q.max || 2)).reduce((s, v) => s + v, 0) : vals[0] || 0;
    }
    for (const i of (Array.isArray(a) ? a : [a])) {
      const opt = q.options[i];
      if (!opt) continue;
      for (const k of ['rq', 'md', 'ops']) sums[k] += opt[k] || 0;
      Object.assign(facts, opt.set || {});
      for (const fl of opt.f || []) flags.add(fl);
    }
  }
  const idx = (k) => Math.round(clamp(50 + (maxs[k] ? (50 * sums[k]) / maxs[k] : 0), 0, 100));
  return { facts, flags, scores: { rq: idx('rq'), md: idx('md'), ops: idx('ops') } };
}

const round = (v) => {
  const a = Math.abs(v);
  const step = a >= 1e6 ? 50000 : a >= 2e5 ? 10000 : a >= 5e4 ? 5000 : 1000;
  return Math.round(v / step) * step;
};

/** Core calculation. `lite` skips levers (used when simulating improvements). */
function compute(answers, lite = false) {
  const { facts, flags, scores } = accumulate(answers);
  const ind = IND[facts.industry] || IND.retail;
  const emp = facts.emp ?? 1;
  const age = facts.age ?? 2;

  // ── numbers (with defaults where the owner answered „не знам") ──
  const num = {};
  const precisions = [];
  const take = (id, fallback, weight = 1) => {
    const q = byId[id];
    if (!applies(q, answers)) return null;
    const r = readNumber(q, answers[id], fallback);
    for (let i = 0; i < weight; i++) precisions.push(r.p);
    num[q.field] = r.v;
    return r.v;
  };
  const rev = Math.max(1000, take('V07', 50000, 3));
  const rev2Raw = take('V08', rev / 1.05);
  const pbt = take('V09', rev * ((ind.margin[0] + ind.margin[1]) / 2), 3);
  const ownerPay = take('V10', [5000, 10000, 15000, 15000][facts.ownerHours ?? 1]);
  const depInt = take('V11', rev * 0.04);
  const oneoff = take('V12', 0);
  const debt = take('V13', rev * 0.1);
  const cash = take('V14', rev * 0.05);
  const inv = take('V15', rev * ind.invPct);
  const capex = take('V16', rev * (ind.heavy ? 0.05 : 0.03));
  const equip = take('A01', rev * (ind.heavy ? 0.25 : 0.06));
  const realEstate = take('A03', 150000) || 0;
  const precision = precisions.length ? precisions.reduce((s, p) => s + p, 0) / precisions.length : 0.5;

  const histG = rev2Raw && rev2Raw > 0 ? clamp(Math.sqrt(rev / rev2Raw) - 1, -0.3, 0.6) : null;
  const recDays = facts.recDays ?? 30;
  const payDays = facts.payDays ?? 20;
  const invDays = rev > 0 ? (inv / rev) * 365 : 0;

  // ── 1. normalised earnings ──
  const sde = pbt + ownerPay + depInt + oneoff;
  const managerCost = MANAGER_SALARY[clamp(emp, 0, 4)] * ((facts.ownerHours ?? 1) === 0 ? 0.5 : 1);
  const ebitda = sde - managerCost;
  const useSde = rev < 500000 || emp <= 2;
  const basis = useSde ? sde : ebitda;
  const outlook = ind.outlook * 0.7 + (facts.ownerOutlook ?? 0) * 0.3;

  // ── 2. market multiples ──
  const p = clamp(0.5 + ((scores.rq - 50) / 100) * 0.5 + ((scores.ops - 50) / 100) * 0.35 + ((scores.md - 50) / 100) * 0.25 + outlook * 0.04, 0, 1);
  const range = (useSde ? ind.sde : ind.ebitda).map((m) => m * MK_FACTOR);
  const multiple = range[0] + p * (range[1] - range[0]);
  let evMult;
  let multBasisLabel;
  if (basis > 0) {
    evMult = basis * multiple;
    multBasisLabel = `${useSde ? 'SDE' : 'EBITDA'} × ${multiple.toFixed(1)}`;
  } else {
    const rm = (ind.rev[0] + p * (ind.rev[1] - ind.rev[0])) * MK_FACTOR;
    evMult = rev * rm * Math.max(0.3, 1 + pbt / rev);
    multBasisLabel = `промет × ${rm.toFixed(2)} (бизнисот е во загуба)`;
  }

  // Key drivers (owner independence, customers, concentration, recurring revenue, team, margin trend)
  let keyAdj = 1;
  for (const [id, f] of Object.entries(KEY_FACTORS)) {
    const a = answers[id];
    if (Number.isInteger(a) && f[a] !== undefined && applies(byId[id], answers)) keyAdj *= f[a];
  }
  keyAdj = clamp(keyAdj, 0.6, 1.25); // conservative on the upside
  evMult *= keyAdj;

  // ── 3. DCF ──
  const specific = clamp(0.09 - ((scores.rq - 50) / 50) * 0.03 - ((scores.ops - 50) / 50) * 0.025 - ((scores.md - 50) / 50) * 0.015
    + (emp <= 1 ? 0.02 : 0) + (age <= 1 ? 0.02 : 0), 0.04, 0.14);
  const r = RF + ERP + CRP + specific;
  let evDcf = null;
  let tvShare = 0;
  let g1 = 0;
  if (ebitda > 0) {
    const exp = facts.expGrowth ?? 0.03;
    g1 = clamp(exp * 0.5 + (histG ?? exp) * 0.3 + outlook * 0.02 + ((facts.backlog ?? 0) >= 3 ? 0.02 : 0), -0.15, 0.35);
    const erosion = scores.md < 50 ? 1 - ((50 - scores.md) / 50) * 0.04 : scores.md > 70 ? 1.01 : 1;
    const wcRatio = (recDays + invDays - payDays) / 365;
    let e = ebitda; let rv = rev; let pv = 0; let fcf = 0;
    for (let t = 1; t <= 5; t++) {
      const g = g1 + ((G_TERMINAL - g1) * (t - 1)) / 4;
      const rvNext = rv * (1 + g);
      e = e * (1 + g) * erosion;
      fcf = e * (1 - TAX) - capex * (rvNext / rev) - (rvNext - rv) * wcRatio;
      pv += fcf / (1 + r) ** t;
      rv = rvNext;
    }
    const tv = (fcf * (1 + G_TERMINAL)) / (r - G_TERMINAL);
    const tvPv = tv / (1 + r) ** 5;
    evDcf = Math.max(0, pv + tvPv) * keyAdj;
    tvShare = evDcf > 0 ? tvPv / evDcf : 0;
    // A small private business rarely sells far above what comparable deals pay: cap DCF at 1.6× the multiples value.
    if (basis > 0) evDcf = Math.min(evDcf, evMult * 1.6);
  }

  // ── 4. assets ──
  const rec = (rev * recDays) / 365;
  const nav = equip + inv * 0.7 + rec * 0.8 + cash - debt;
  const liquidation = equip * 0.6 + inv * 0.5 + rec * 0.7 + cash - debt;
  const nonOp = facts.premises === 'company' ? realEstate * 0.9 : 0;

  // ── 5. blend ──
  const young = ebitda <= 0 || age <= 1;
  let w = young ? { mult: 0.5, dcf: 0, assets: 0.5 } : ind.heavy ? { mult: 0.35, dcf: 0.35, assets: 0.3 } : { mult: 0.45, dcf: 0.4, assets: 0.15 };
  if (evDcf === null) w = { mult: w.mult + w.dcf, dcf: 0, assets: w.assets };
  const eq = { mult: evMult - debt + cash, dcf: evDcf === null ? null : evDcf - debt + cash, assets: nav };
  let mid = w.mult * eq.mult + (eq.dcf === null ? 0 : w.dcf * eq.dcf) + w.assets * eq.assets;
  // Floor: a profitable, asset-heavy business is worth at least ~85% of its net assets; others at least liquidation value.
  const floor = Math.max(0, pbt > 0 ? Math.max(liquidation, ind.heavy ? nav * 0.85 : 0) : liquidation * 0.8);
  mid = Math.max(mid, floor) + nonOp;

  const vals = [eq.mult, eq.dcf, eq.assets].filter((v) => v !== null);
  const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length);
  const dispersion = mean > 0 ? clamp((sd / mean) * 0.5, 0, 0.15) : 0.15;
  const width = clamp(0.15 + (1 - precision) * 0.1 + dispersion + (flags.has('offBooksHigh') ? 0.05 : 0) + (tvShare > 0.75 ? 0.03 : 0), 0.15, 0.45);
  const low = Math.max(floor + nonOp, mid * (1 - width), 0);
  const high = Math.max(low, mid * (1 + width));
  const confidence = (() => {
    let c = precision >= 0.75 ? 2 : precision >= 0.45 ? 1 : 0;
    if (flags.has('offBooksHigh') || tvShare > 0.75) c = Math.min(c, 1);
    return ['Ниска', 'Средна', 'Висока'][c];
  })();

  const base = {
    raw: mid, // unrounded midpoint (for measuring the effect of improvements)
    low: round(low), mid: round(mid), high: round(high), width,
    ev: round(mid - nonOp + debt - cash), nonOp: round(nonOp),
    scores, confidence, precision,
    approaches: [
      { key: 'mult', label: 'Пазарни мултипликатори', value: round(eq.mult), weight: w.mult, note: multBasisLabel },
      { key: 'dcf', label: 'Идни парични текови (DCF)', value: eq.dcf === null ? null : round(eq.dcf), weight: w.dcf, note: evDcf === null ? 'не се применува — бизнисот нема позитивна оперативна добивка' : w.dcf === 0 ? 'само за информација — не се користи за млад бизнис (помалку од 3 години), затоа што идните текови се премалку сигурни' : `дисконтна стапка ${(r * 100).toFixed(1)}%, почетен раст ${(g1 * 100).toFixed(0)}%` },
      { key: 'assets', label: 'Нето средства', value: round(eq.assets), weight: w.assets, note: 'опрема, залиха, побарувања и пари минус долгови' },
    ],
    numbers: { rev, pbt, sde: round(sde), ebitda: round(ebitda), debt, cash, multiple: Number(multiple.toFixed(2)), useSde, discount: Number((r * 100).toFixed(1)), growth: Number((g1 * 100).toFixed(0)), histGrowth: histG === null ? null : Math.round(histG * 100) },
    industry: { key: ind.key, label: ind.label, outlook: ind.outlook, outlookText: ind.outlookText },
    facts, flags: [...flags],
  };
  if (lite) return base;

  // ── value levers: simulate an improved answer, measure the change ──
  const pts = (o) => (o.rq || 0) + (o.md || 0) + (o.ops || 0);
  const levers = [];
  for (const L of D.LEVERS) {
    const q = byId[L.id];
    const curA = answers[L.id];
    if (!q || !applies(q, answers) || curA === undefined || Array.isArray(curA)) continue;
    if (pts(q.options[L.best]) <= pts(q.options[curA])) continue;
    const sim = compute({ ...answers, [L.id]: L.best }, true);
    const delta = sim.raw - base.raw;
    if (delta > 0) levers.push({ id: L.id, text: L.text, from: round(delta * 0.75), to: round(delta * 1.25), delta });
  }
  levers.sort((a, b) => b.delta - a.delta);
  base.levers = levers.filter((l) => l.to >= 1000).slice(0, 5).map(({ delta, ...x }) => x);
  delete base.raw;

  // ── risks (by severity order of RISKS) ──
  base.risks = Object.keys(D.RISKS).filter((k) => flags.has(k)).filter((k) => !(k === 'topHigh' && flags.has('topVeryHigh'))).slice(0, 5).map((k) => ({ key: k, text: D.RISKS[k] }));

  // ── sanity notes ──
  const notes = [];
  if (pbt > rev) notes.push('Добивката е поголема од прометот — проверете ги внесените бројки.');
  else if (pbt / rev > ind.margin[1] * 2.5) notes.push('Маржата е многу над вообичаената за дејноста — проверете ги бројките.');
  if (flags.has('offBooks')) notes.push('Пресметката ја зема предвид само евидентираната добивка — неевидентираниот промет не се признава при продажба.');
  base.notes = notes;
  base.narrative = narrative(base, ind);
  base.legal = D.LEGAL;
  base.mkd = { low: Math.round((base.low * D.EUR_MKD) / 1000) * 1000, high: Math.round((base.high * D.EUR_MKD) / 1000) * 1000 };
  return base;
}

const eur = (v) => `€${Math.round(v).toLocaleString('de-DE')}`;
const level = (s) => (s >= 70 ? 'висок' : s >= 45 ? 'среден' : 'низок');

function narrative(b, ind) {
  const parts = [];
  parts.push(`Индикативната вредност на бизнисот е помеѓу ${eur(b.low)} и ${eur(b.high)}, со средна вредност околу ${eur(b.mid)}. Проценката е направена за дејноста „${ind.label}", чиишто изгледи до 2031 се оценети како: ${ind.outlookText}.`);
  const main = [...b.approaches].filter((a) => a.value !== null).sort((x, y) => y.weight - x.weight)[0];
  parts.push(`Најголема тежина има методот „${main.label}" (${main.note}).`);
  parts.push(`Квалитетот на приходот е ${level(b.scores.rq)} (${b.scores.rq}/100), отпорноста на маржите е ${level(b.scores.md)} (${b.scores.md}/100), а преносливоста на бизнисот — колку може да работи без Вас — е ${level(b.scores.ops)} (${b.scores.ops}/100).`);
  if (b.levers?.length) parts.push(`Најголемо зголемување на вредноста би донело: ${b.levers[0].text.charAt(0).toLowerCase()}${b.levers[0].text.slice(1)} (околу +${eur(b.levers[0].from)} до +${eur(b.levers[0].to)}).`);
  if (b.risks?.length) parts.push(`Главен ризик: ${b.risks[0].text.charAt(0).toLowerCase()}${b.risks[0].text.slice(1)}`);
  parts.push(`Точноста на податоците е оценета како ${b.confidence.toLowerCase()} — колку попрецизни бројки внесете, толку потесен е опсегот.`);
  return parts;
}

module.exports = { compute, applies, visibleQuestions, byId };
