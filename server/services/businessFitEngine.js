/**
 * Scoring engine for „Каков бизнис ми одговара?" (/test-biznis).
 * Pure + deterministic: answers in → profile out. No AI, no DB.
 *
 * answers: { [questionId]: value }
 *   fact / choice → option index (F4 multi: array of indexes)
 *   pair          → 0..4 (0 = left statement strongly, 2 = neutral, 4 = right statement strongly)
 *   duel (D:a:b:i) → 0..4, an adaptive pair between two leading business types
 *   focus (Y:model) → option index: which concrete business within one of the two leading types
 *
 * Questions with `showIf` apply only when earlier answers match (profession follow-ups).
 */
const T = require('../data/businessFitTest');
const { buildNarrative } = require('./businessFitNarrative');

const TALENT_KEYS = Object.keys(T.TALENTS);
const MODEL_KEYS = Object.keys(T.MODELS);
const DOMAIN_KEYS = Object.keys(T.DOMAINS);
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const pct = (x) => Math.round(clamp(x) * 100);

// Points per side for a pair answer 0..4 (neutral gives each side a little).
const LEFT_PTS = [2, 1, 0.5, 0, 0];
const RIGHT_PTS = [0, 0, 0.5, 1, 2];

const byId = Object.fromEntries(T.CORE.map((q) => [q.id, q]));

/** Does this question apply, given the answers so far? (`showIf`: { qid: [allowed option indexes] }) */
const applies = (q, answers) => !q.showIf || Object.entries(q.showIf).every(([id, ok]) => {
  const a = answers[id] !== undefined ? answers[id] : answers[`${id}b`]; // either version of that question
  return Array.isArray(a) ? a.some((v) => ok.includes(v)) : ok.includes(a); // multi-select: any selected option
});

/** Focus question within one business type: which concrete business attracts you most. */
function focusQuestion(id) {
  const [, model, prof = 'none'] = id.split(':'); // „Y:time:law" — ideas of the person's profession first
  if (!T.MODELS[model] || !T.PROFESSIONS[prof]) return null;
  const ideas = T.IDEAS.filter((x) => x.model === model && !x.needs)
    .map((x, i) => ({ x, rank: (x.prof[prof] ? 0 : 1) * 100 + i }))
    .sort((p1, p2) => p1.rank - p2.rank).slice(0, 7).map(({ x }) => x);
  const label = T.MODELS[model].label.replace(/\s*\(.*\)\s*/, '');
  return {
    id, kind: 'fact', section: 'duel', text: `Ако изберете „${label}", што најмногу Ве привлекува?`,
    options: [
      ...ideas.map((x) => ({ t: x.title, set: { [`focus_${model}`]: x.key }, m: { [model]: 1 } })),
      { t: 'Нешто друго / сè уште не знам', set: { [`focus_${model}`]: null } },
    ],
  };
}

/**
 * Adaptive duel between two directions, as „a day in the life" scenes (the business is never named):
 * id „D:fastfood:home_trades:01" — the last part says which scene each side shows.
 */
function duelQuestion(id) {
  const [, a, b, idx = '00'] = id.split(':');
  const S = T.GROUP_SCENES;
  if (!S[a] || !S[b] || a === b || !/^[0-1]{2}$/.test(idx)) return null;
  return { id, kind: 'pair', section: 'duel', a: { t: S[a][Number(idx[0])], w: {}, g: a }, b: { t: S[b][Number(idx[1])], w: {}, g: b } };
}
const questionById = (id) => byId[id] || (id.startsWith('D:') ? duelQuestion(id) : id.startsWith('Y:') ? focusQuestion(id) : null);

// AI questions weigh less than the fixed ones: they refine, they do not decide.
const AI_TALENT_WEIGHT = 0.5;
const AI_MODEL_WEIGHT = 0.5;

/** Turn verified AI tags ({id, a:{talents, ideas}, b:{…}}) into scorable pair questions. */
const aiQuestion = (d) => {
  const side = (x) => ({
    w: Object.fromEntries((x.talents || []).map((k) => [k, AI_TALENT_WEIGHT])),
    m: Object.fromEntries((x.ideas || []).map((k) => [T.IDEAS.find((i) => i.key === k)?.model, AI_MODEL_WEIGHT]).filter(([m]) => m)),
    ideas: x.ideas || [],
  });
  return { id: d.id, kind: 'pair', section: 'ai', a: side(d.a), b: side(d.b) };
};

/** Raw accumulation over whatever has been answered (+ verified AI questions, if any). */
function accumulate(answers, aiDefs = []) {
  const aiById = Object.fromEntries(aiDefs.map((d) => [d.id, aiQuestion(d)]));
  const prefRaw = {}; // what the person enjoys (inferred from everyday behaviour)
  const groupVotes = {}; const groupMax = {}; // „day in the life" duels
  const ideaVotes = {};
  const ideaMax = {};
  const talentRaw = Object.fromEntries(TALENT_KEYS.map((k) => [k, 0]));
  const talentMax = Object.fromEntries(TALENT_KEYS.map((k) => [k, 0]));
  const modelRaw = Object.fromEntries(MODEL_KEYS.map((k) => [k, 0]));
  const facts = { roles: new Set() };
  const flags = new Set();

  const take = (o, mult = 1) => {
    for (const [k, v] of Object.entries(o.w || {})) talentRaw[k] += v * mult;
    for (const [k, v] of Object.entries(o.m || {})) modelRaw[k] += v * mult;
    for (const [k, v] of Object.entries(o.p || {})) prefRaw[k] = (prefRaw[k] || 0) + v * mult;
  };

  for (const [id, a] of Object.entries(answers || {})) {
    const q = aiById[id] || questionById(id);
    if (!q || !applies(q, answers)) continue;
    if (q.kind === 'pair') {
      if (!Number.isInteger(a) || a < 0 || a > 4) continue;
      for (const k of TALENT_KEYS) talentMax[k] += Math.max((q.a.w || {})[k] || 0, (q.b.w || {})[k] || 0) * 2;
      const [pa, pb] = [LEFT_PTS[a], RIGHT_PTS[a]];
      take(q.a, pa); take(q.b, pb);
      for (const [sd, p] of [[q.a, pa], [q.b, pb]]) {
        for (const k of sd.ideas || []) { ideaVotes[k] = (ideaVotes[k] || 0) + p; ideaMax[k] = (ideaMax[k] || 0) + 2; }
        if (sd.g) { groupVotes[sd.g] = (groupVotes[sd.g] || 0) + p; groupMax[sd.g] = (groupMax[sd.g] || 0) + 2; }
      }
      for (const [s, p] of [[q.a, pa], [q.b, pb]]) {
        if (p >= 1) for (const fl of s.f || []) flags.add(fl);
        if (p >= 2) for (const fl of s.fStrong || []) flags.add(fl);
      }
      for (const [k, values] of Object.entries(q.set5 || {})) facts[k] = values[a];
      continue;
    }
    // fact / choice: options (multi-select: every selected option counts)
    const idx = Array.isArray(a) ? a : [a];
    const picks = Math.min(idx.length, q.multi ? (q.max || q.options.length) : 1);
    for (const k of TALENT_KEYS) talentMax[k] += Math.max(0, ...q.options.map((o) => (o.w && o.w[k]) || 0)) * picks;
    for (const o of idx.map((i) => q.options[i]).filter(Boolean)) {
      take(o);
      for (const fl of o.f || []) flags.add(fl);
      for (const [k, v] of Object.entries(o.set || {})) {
        if (k === 'role') { if (v !== 'none') facts.roles.add(v); continue; }
        if (q.multi) {
          const list = (facts[`${k}s`] ||= []);
          if (v !== null && v !== undefined && !list.includes(v)) list.push(v);
          if (facts[k] === undefined) facts[k] = v; // the first selected = primary
        } else facts[k] = v;
      }
    }
  }
  const aiIdea = Object.fromEntries(Object.keys(ideaMax).map((k) => [k, ideaVotes[k] / ideaMax[k]]));
  const prefMax = Math.max(0, ...Object.values(prefRaw));
  const prefs = Object.fromEntries(Object.entries(prefRaw).map(([k, v]) => [k, prefMax ? Math.max(0, v) / prefMax : 0]));
  // The business-type preference is inferred from interests — never asked directly.
  for (const [k, v] of Object.entries(prefs)) for (const [m, w] of Object.entries(T.PREF_MODELS[k] || {})) modelRaw[m] += v * w * 2;
  const groupVote = Object.fromEntries(Object.keys(groupMax).map((g) => [g, groupVotes[g] / groupMax[g]]));
  return { talentRaw, talentMax, modelRaw, facts, flags, aiIdea, prefs, groupVote };
}

/**
 * Talent 0–100. Earned share of the possible points, rescaled so that answering „neutral" or at
 * random lands near 50 (that averages ≈35 % of the maximum) and leaning strongly every time = 100.
 */
function talentScores({ talentRaw, talentMax }) {
  const out = {};
  for (const k of TALENT_KEYS) out[k] = talentMax[k] ? pct(talentRaw[k] / talentMax[k] / 0.7) : 50;
  return out;
}

function domainScores(t) {
  return Object.fromEntries(DOMAIN_KEYS.map((d) => {
    const ks = TALENT_KEYS.filter((k) => T.TALENTS[k].domain === d);
    return [d, Math.round(ks.reduce((a, k) => a + t[k], 0) / ks.length)];
  }));
}

/** Plans, executes, or both? */
function execAxisOf(t) {
  const plan = Math.round((t.order + t.analysis) / 2);
  const exec = Math.round((t.action + t.grit) / 2);
  let key;
  if (plan >= 55 && exec >= 55) key = 'both';
  else if (plan < 40 && exec < 40) key = 'emerging';
  else if (plan - exec >= 12) key = 'planner';
  else if (exec - plan >= 12) key = 'executor';
  else key = 'balanced';
  return { key, plan, exec, ...T.EXEC_AXIS[key] };
}

function capitalProfile(facts) {
  const breadth = clamp(facts.roles.size / 5 + ((facts.roleLevel ?? 0) >= 3 ? 0.2 : 0));
  const depth = clamp(((facts.depthSkill ?? 0) / 4) * 0.55 + ((facts.years ?? 0) / 4) * 0.25 + ((facts.depthEdu ?? 0) / 2) * 0.2);
  const axis = breadth - depth; // >0 generalist, <0 specialist
  const spec = axis >= 0.2 ? 'generalist' : axis <= -0.2 ? 'specialist' : 'balanced';
  return { breadth, depth, axis, spec, position: pct((axis + 1) / 2) }; // 0 = specialist … 100 = generalist
}

function archetypeOf(t, cap) {
  const s = {
    rainmaker: (t.sell + t.network + t.drive + t.risk) / 4,
    conductor: (t.lead + t.order + t.money + t.resp) / 4,
    expert: (cap.depth * 100 + t.learning + t.auto + t.analysis * 0.5) / 3.5,
  };
  const order = Object.entries(s).sort((a, b) => b[1] - a[1]);
  return { key: order[0][0], second: order[1][0], scores: Object.fromEntries(order.map(([k, v]) => [k, Math.round(v)])) };
}

// Max points per readiness component (sum = 100)
const READINESS_WEIGHTS = { runway: 20, evidence: 16, depth: 12, breadth: 11, life: 10, support: 4, motive: 7, talent: 15, leadExp: 5 };

function readinessOf(t, cap, facts, flags) {
  const n = (v, max) => clamp((v ?? 0) / max);
  const M = { pull: 1, money: 0.7, freedom: 0.6, escape: 0.3, necessity: 0.4 };
  const motives = (facts.motives || [facts.motive]).filter((x) => M[x] !== undefined);
  const motive = motives.length ? motives.reduce((a, x) => a + M[x], 0) / motives.length : 0.5;
  const share = {
    runway: n(facts.runway, 4),
    evidence: n(facts.evidence, 4),
    depth: cap.depth,
    breadth: cap.breadth,
    life: 1 - n(facts.burden, 3),
    support: n(facts.support, 3),
    motive,
    talent: (t.grit + t.risk + t.sell + t.money + t.calm + t.action) / 600,
    leadExp: n(facts.leadExp, 3),
  };
  const parts = Object.fromEntries(Object.entries(READINESS_WEIGHTS).map(([k, w]) => [k, share[k] * w]));
  let score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0));
  const caps = [];
  // Hard gates: being the main earner with no buffer can never be "ready".
  if (flags.has('mainEarner') && (facts.runway ?? 0) <= 1) { score = Math.min(score, 54); caps.push('mainEarnerNoBuffer'); }
  if ((facts.runway ?? 0) === 0 && (facts.evidence ?? 0) <= 2) { score = Math.min(score, 54); caps.push('noBuffer'); }
  if ((facts.evidence ?? 0) === 0 && cap.depth < 0.35) { score = Math.min(score, 50); caps.push('nothingToSell'); }
  const band = score >= T.BANDS.ready.min ? 'ready' : score >= T.BANDS.almost.min ? 'almost' : score >= T.BANDS.parallel.min ? 'parallel' : 'notnow';
  return { score, band, parts, share, caps };
}

/**
 * Risk profile: willingness (tolerance) vs ability (capacity), both 0–100.
 * Tolerance = what the person wants to risk; capacity = what their finances can absorb.
 */
function riskProfileOf(t, facts) {
  const n = (v, max) => clamp((v ?? 0) / max);
  const tolerance = pct(
    (t.risk / 100) * 0.3 + ((100 - t.security) / 100) * 0.1 + n(facts.lossTol, 4) * 0.2 + n(facts.riskChoice, 3) * 0.2 + n(facts.debtOk, 2) * 0.2,
  );
  const capacity = pct(
    n(facts.runway, 4) * 0.25 + n(facts.capital, 4) * 0.15 + n(facts.otherIncome, 3) * 0.2
    + (1 - n(facts.burden, 3)) * 0.15 + n(facts.lossShare, 4) * 0.15 + n(facts.contingency, 3) * 0.1,
  );
  let key;
  if (tolerance >= 60) key = capacity >= 50 ? 'boldCovered' : 'boldExposed';
  else if (tolerance < 40) key = capacity >= 50 ? 'carefulCovered' : 'carefulExposed';
  else key = 'balanced';
  const p = T.RISK_PROFILES[key];
  // How much business risk fits: never more than the finances allow.
  const level = Math.min(p.level, capacity >= 55 ? 3 : capacity >= 35 ? 2 : 1);
  return { key, tolerance, capacity, level, label: p.label, text: p.text, levelLabel: T.RISK_LEVEL_LABEL[level] };
}

/** Business-model fit = half stated preference, half talent/capital fit, minus risk above the profile. */
function modelScores(acc, t, cap, facts, riskLevel = 3) {
  const prefMax = Math.max(1, ...Object.values(acc.modelRaw));
  const tn = Object.fromEntries(TALENT_KEYS.map((k) => [k, t[k] / 100]));
  const capital = facts.capital ?? 0;
  const foreign = clamp((facts.foreign ?? 0) / 3);
  const space = clamp((facts.space ?? 0) / 2);
  const fit = {
    time: cap.depth * 0.4 + tn.learning * 0.2 + tn.sell * 0.2 + tn.auto * 0.2,
    service: tn.lead * 0.3 + tn.empathy * 0.2 + tn.sell * 0.2 + tn.order * 0.15 + tn.grit * 0.15,
    trade: tn.money * 0.3 + tn.sell * 0.25 + tn.network * 0.2 + tn.action * 0.15 + tn.risk * 0.1,
    production: tn.order * 0.2 + tn.money * 0.2 + tn.grit * 0.2 + tn.lead * 0.2 + tn.ideas * 0.2,
    hospitality: tn.empathy * 0.25 + tn.grit * 0.25 + tn.lead * 0.25 + tn.network * 0.25,
    export: (cap.depth * 0.35 + tn.auto * 0.15 + tn.learning * 0.1 + foreign * 0.4) * (foreign >= 0.6 ? 1 : 0.55), // needs good English
    takeover: tn.money * 0.3 + tn.lead * 0.25 + tn.analysis * 0.2 + tn.sell * 0.25,
    agro: tn.grit * 0.35 + tn.money * 0.2 + tn.network * 0.15 + tn.resp * 0.15 + space * 0.15,
    realestate: tn.sell * 0.3 + tn.network * 0.3 + tn.money * 0.25 + tn.analysis * 0.15,
  };
  const capitalNeed = { time: 0, export: 0, service: 1, trade: 2, agro: 2, production: 2, hospitality: 2, takeover: 3, realestate: 1 };
  const out = {};
  for (const k of MODEL_KEYS) {
    const pref = clamp(Math.max(0, acc.modelRaw[k]) / prefMax);
    const gap = Math.max(0, capitalNeed[k] - capital);
    const riskGap = Math.max(0, T.MODEL_RISK[k] - riskLevel);
    out[k] = pct(pref * 0.5 + clamp(fit[k]) * 0.5 - gap * 0.08 - riskGap * 0.07);
  }
  return out;
}

function risksOf(t, cap, facts, flags, topModels, rp, ax) {
  const r = [];
  const add = (key, weight) => { if (!r.find((x) => x.key === key)) r.push({ key, weight }); };
  const peopleHeavy = topModels.slice(0, 2).some((m) => ['service', 'hospitality', 'production'].includes(m));
  const capitalHeavy = ['production', 'hospitality', 'takeover', 'trade'].includes(topModels[0]);

  if ((facts.runway ?? 0) <= 1) add('runway', flags.has('mainEarner') ? 10 : 8);
  if (t.sell < 40 || flags.has('fearClients')) add('clients', 9 - t.sell / 25);
  if (t.money < 35) add('pricing', 7);
  if (t.money < 40 && topModels.some((m) => ['time', 'trade', 'production'].includes(m))) add('collection', 6);
  if (peopleHeavy && t.lead < 45) add('people', 7.5);
  if (flags.has('soloHero') && t.lead < 55) add('solo', 6.5);
  if (flags.has('incomeAnxiety') || (flags.has('safety') && t.risk < 40)) add('volatility', 7);
  if (ax.key === 'planner' || (t.action < 35 && t.analysis >= 55)) add('startLate', 7);
  if (flags.has('fearFailure') || flags.has('familyDoubt')) add('fear', 6.5);
  if (flags.has('fearAdmin')) add('admin', 5);
  if (cap.spec === 'specialist' && cap.breadth < 0.4) add('narrow', 6);
  if (cap.spec === 'generalist' && cap.depth < 0.35) add('noEdge', 6);
  if (t.grit < 35) add('grit', 6);
  if (capitalHeavy && (facts.capital ?? 0) <= 1) add('capital', 7);
  if (flags.has('perfection')) add('focus', 4.5);
  if (t.calm < 30) add('stress', 5.5);
  if (t.order < 30 || flags.has('messy')) add('disorder', flags.has('messy') ? 6 : 5);
  if (flags.has('externalLocus')) add('locus', 6);
  if (rp.key === 'boldExposed') add('overreach', 8.5);
  if ((facts.debtOk ?? 0) === 2 && rp.capacity < 45) add('debt', 7.5);
  if ((flags.has('lossAverse') || rp.tolerance < 35) && T.MODEL_RISK[topModels[0]] >= 2) add('lossAverse', 6);
  if (flags.has('noPlan')) add('noPlan', 6);
  if (flags.has('spender')) add('spending', 5.5);
  if (flags.has('fearMoney')) add('runway', 6);
  if (flags.has('fearPeople')) add('people', 5);

  // Always show three: fill from the weakest relevant talents.
  const fallback = [['sell', 'clients'], ['money', 'pricing'], ['grit', 'grit'], ['risk', 'volatility'], ['lead', peopleHeavy ? 'people' : 'solo'], ['calm', 'stress'], ['order', 'disorder'], ['action', 'startLate']]
    .sort((a, b) => t[a[0]] - t[b[0]]);
  for (const [, key] of fallback) if (r.length < 3) add(key, 1);
  return r.sort((a, b) => b.weight - a.weight).slice(0, 3).map(({ key }) => ({ key, ...T.RISKS[key] }));
}

function nextSteps(band, topModel, flags) {
  const s = [];
  if (band === 'notnow') {
    s.push({ key: 'build', text: 'Изградете резерва и една вештина што се продава. Пробајте една мала платена работа (хонорарно) во наредните 3 месеци — тоа е најдобриот тест.' });
  } else if (band === 'parallel') {
    s.push({ key: 'side', text: 'Почнете покрај работата: една понуда, три потенцијални клиенти, првата наплата. Во меѓувреме проверете ги условите во договорот за работа (забрана за конкуренција).' });
  } else {
    s.push({ key: 'offer', text: 'Опишете ја својата понуда во една реченица и пратете ја на 10 вистински луѓе оваа недела. Целта е првата наплата, а не совршен план.' });
  }
  if (flags.has('unemployed')) s.push({ key: 'avrm', text: 'Како невработено лице, проверете го тековниот повик за самовработување на Агенцијата за вработување (АВРМ) — неповратни средства за отворање бизнис.' });
  s.push({ key: 'form', text: ['time', 'export'].includes(topModel)
    ? 'Правна форма: за продавање време често е доволен трговец поединец (ТП) или ДООЕЛ. Разговарајте со сметководител за даноците пред првата фактура.'
    : 'Правна форма: за бизнис со стока, простор или вработени најчесто се отвора ДООЕЛ. Подгответе ги документите за основање и разговарајте со сметководител пред првата набавка.' });
  if (band !== 'notnow') s.push({ key: 'nexa', text: 'Направете бесплатна страница за Вашиот бизнис и праќајте понуди со линк — така клиентите Ве наоѓаат и одговараат побрзо.' });
  return s.slice(0, 4);
}

/**
 * Own business or a job? One 0–100 scale (entrepreneur %); the verdict always agrees with it:
 * ≥ 50 → a business verdict (with a team or alone), < 50 → a job verdict (leading role or employee).
 * Entrepreneurial talents push up; need for security and team preference pull down.
 */
function verdictOf(t, readiness, arch, flags, rp) {
  const ent = (t.risk + t.auto + t.action + t.drive + t.sell + t.ideas) / 6;
  const emp = (t.security + t.team) / 2;
  let raw = readiness.score * 0.45 + ent * 0.3 + rp.tolerance * 0.1 + rp.capacity * 0.1 + (50 - emp) * 0.25;
  if (flags.has('founderPref')) raw += 6;
  if (flags.has('employeePref')) raw -= 8;
  if (flags.has('intraPref')) raw -= 6;
  if (flags.has('incomeAnxiety')) raw -= 4;
  const scale = Math.round(clamp(8 + raw * 0.9, 5, 95));
  let key;
  if (scale >= 50) {
    key = flags.has('soloPref') || (arch.key === 'expert' && t.lead < 50) ? 'selfEmployed' : 'founder';
  } else {
    key = (scale >= 25 && (flags.has('intraPref') || t.lead >= 55)) || (scale >= 38 && arch.key !== 'expert') ? 'intrapreneur' : 'employee';
  }
  return { key, scale, ...T.VERDICTS[key] };
}

/**
 * Concrete businesses for this person, with reasons. Score = business type fit, profession and area
 * match, talents, the person's own pick, profile (founder / solo / …), minus capital and risk gaps.
 */
const RES_LABEL = { space: 'простор', land: 'земја или двор', vehicle: 'возило', tools: 'алат и опрема', property: 'стан или куќа за издавање', computer: 'компјутер', familyBiz: 'семеен бизнис' };

function suggestIdeas({ t, facts, models, verdict, rp, aiIdea = {}, prefs = {}, groupVote = {} }, { limit = 5, perModel = 2 } = {}) {
  const hasPrefs = Object.keys(prefs).length > 0;
  const resources = facts.resources || [];
  const profs = facts.profs?.length ? facts.profs : [facts.prof || 'none'];
  const areas = facts.profAreas || (facts.profArea ? [facts.profArea] : []);
  const intents = facts.intents || [];
  const intentIdeas = facts.intentIdeas || [];
  const capital = facts.capital ?? 0;
  const scored = T.IDEAS.filter((x) => !x.needs || facts[x.needs]).map((x) => {
    // Best match over all the person's professions (education + experience)
    let profMatch = 0; let prof = profs[0]; let matchedArea = null;
    for (const p of profs) {
      const v = x.prof[p];
      if (!v) continue;
      // A profession the person no longer (or never) works in is background, not a ready path —
      // especially for businesses that need a licence.
      const wh = facts[`where_${p}s`];
      const st = facts[`status_${p}`];
      const inactive = st === 'past' || st === 'edu' || (Array.isArray(wh) && wh.length && wh.every((k) => k === 'left' || k === 'none'));
      const area = v === '*' ? null : v.find((a) => areas.includes(a));
      let m = v === '*' ? 0.75 : area ? 1 : 0.45;
      if (inactive && x.license) continue; // a licence business needs active practice in the field
      if (inactive) m *= 0.6;
      if (m > profMatch) { profMatch = m; prof = p; matchedArea = area || null; }
    }
    const pm = profMatch > 0;
    const P = T.PROFESSIONS[prof] || T.PROFESSIONS.none;
    // The direction the person named themselves — the strongest signal, even outside the profession
    const intent = intentIdeas.includes(x.key) ? 1 : intents.some((k) => T.INTENTS[k].ideas.includes(x.key)) ? 0.5 : 0;
    const talent = x.talents.length ? x.talents.reduce((a, k) => a + (t[k] || 0), 0) / (x.talents.length * 100) : 0.5;
    const picked = facts[`focus_${x.model}`];
    const pick = picked === x.key ? 1 : picked ? -0.3 : 0;
    const path = x.paths.includes(verdict.key) ? 1 : (verdict.key === 'intrapreneur' && x.paths.includes('founder')) ? 0.5 : 0.2;
    const capGap = Math.max(0, x.capital - capital);
    const riskGap = Math.max(0, x.risk - rp.level);
    let lic = 0;
    if (x.license && pm) lic = facts.profLicense === 2 ? 0.08 : facts.profLicense === undefined || facts.profLicense === 0 ? -0.06 : 0;
    // A business that rests on a profession (or a licence) is a poor fit for someone outside it —
    // unless the person chose that direction themselves (then only a licence still matters).
    const outsider = Object.keys(x.prof).length && !pm ? (x.license ? 0.25 : intent ? 0 : 0.18) : 0;
    const ai = aiIdea[x.key]; // 0..1 from the AI-adapted pairs, if this idea was in them
    // Character: how much the person enjoys what this business is about
    const prefFit = !hasPrefs || !(x.prefs || []).length ? 0.4 : x.prefs.reduce((a, k) => a + (prefs[k] || 0), 0) / x.prefs.length;
    const hasRes = (x.res || []).filter((k) => resources.includes(k));
    const score = (models[x.model] / 100) * 0.2 + profMatch * 0.2 + talent * 0.1 + path * 0.08 + prefFit * 0.4 + pick * 0.18
      + (hasRes.length ? 0.06 : 0) + lic - outsider - capGap * 0.05 - riskGap * 0.04
      + (ai === undefined ? 0 : (ai - 0.5) * 0.24) + (intent === 1 ? 0.6 : intent ? 0.15 : 0)
      + (groupVote[x.group] === undefined ? 0 : (groupVote[x.group] - 0.5) * 0.3); // the „day in the life" duels

    // Reasons, strongest first
    const reasons = [];
    if (intent === 1) reasons.push('ова е бизнисот што самите го посочивте');
    else if (intent) reasons.push(`е во насоката што самите ја посочивте („${intents.map((k) => T.INTENTS[k].short).find((sh, i) => T.INTENTS[intents[i]].ideas.includes(x.key))}")`);
    if (pick > 0) reasons.push('самите го избравте овој правец');
    const liked = (x.prefs || []).filter((k) => (prefs[k] || 0) >= 0.6).map((k) => T.PREFS[k]);
    if (liked.length) reasons.push(`одговара на она што Ве радува (${liked.join(', ')})`);
    if (hasRes.length) reasons.push(`веќе имате ${hasRes.map((k) => RES_LABEL[k]).join(' и ')}`);
    if ((groupVote[x.group] ?? 0) >= 0.7) reasons.push('го избиравте токму ваков работен ден во описите на крајот');
    if (ai !== undefined && ai >= 0.7) reasons.push('го потврдија и Вашите одговори на личните прашања на крајот');
    const areaLabel = matchedArea && T.AREA_LABELS[matchedArea];
    if ((facts.roleLevel ?? 0) >= 3 && ['service', 'hospitality', 'production', 'trade', 'takeover'].includes(x.model)) {
      reasons.push('искуството од раководна позиција е голема предност за ваков бизнис');
    }
    if (prof === 'none' && profMatch > 0) {
      reasons.push(`одговара на тоа што најмногу сакате да работите${areaLabel ? ` („${areaLabel}")` : ''}`);
    } else if (profMatch >= 0.75) {
      reasons.push(`директно се надоврзува на Вашата струка („${P.label}"${areaLabel ? `, ${areaLabel.toLowerCase()}` : ''})`);
    } else if (profMatch > 0) reasons.push(`се надоврзува на Вашата струка („${P.label}")`);
    if (x.license && pm && facts.profLicense === 2) reasons.push('ја имате потребната лиценца или испит');
    const strong = x.talents.filter((k) => t[k] >= 60).map((k) => T.TALENTS[k].label.toLowerCase());
    if (strong.length > 1) reasons.push(`клучни се талентите ${strong.slice(0, -1).join(', ')} и ${strong[strong.length - 1]}, кои кај Вас се силни`);
    else if (strong.length) reasons.push(`клучен е талентот ${strong[0]}, кој кај Вас е силен`);
    if (models[x.model] >= 65) reasons.push(`типот бизнис („${T.MODELS[x.model].label.replace(/\s*\(.*\)\s*/, '')}") Ви одговара ${models[x.model]}%`);
    if (x.paths.includes(verdict.key) && ['selfEmployed', 'founder'].includes(verdict.key)) reasons.push(`одговара на Вашиот профил „${verdict.label}"`);
    if (!capGap) reasons.push('почетното вложување е во рамки на Вашите можности');

    const watch = [];
    if (capGap) watch.push('бара повеќе почетен капитал отколку што моментално можете да вложите — почнете со помала верзија или партнер');
    if (riskGap) watch.push('ризикот е над Вашиот моментален профил');
    if (x.license && (!pm || facts.profLicense !== 2)) watch.push('потребна е лиценца, дозвола или стручен испит');
    return { key: x.key, title: x.title, group: x.group, capitalLevel: x.capital, model: x.model, modelLabel: T.MODELS[x.model].label.replace(/\s*\(.*\)\s*/, ''), score,
      fit: pct(score / 0.85), why: x.why, first: x.first, reasons: reasons.slice(0, 3), watch,
      capital: ['многу мало', 'мало', 'средно', 'поголемо', 'големо'][x.capital], risk: T.RISK_LEVEL_LABEL[x.risk], profMatch: profMatch + intent };
  }).sort((a, b) => b.score - a.score);

  // Top 5, at most two of the same business type, at least one from the person's profession if any exists.
  const out = []; const per = {};
  for (const x of scored) {
    if (out.length === limit) break;
    if ((per[x.model] || 0) >= perModel) continue;
    out.push(x); per[x.model] = (per[x.model] || 0) + 1;
  }
  if ((profs[0] !== 'none' || intents.length) && !out.some((x) => x.profMatch > 0)) {
    const best = scored.find((x) => x.profMatch > 0);
    if (best) out[out.length - 1] = best;
  }
  return out.map(({ score, profMatch, ...x }) => x);
}

/** Short form of an idea title for examples („Бурекчилница или пекара за доручек" → „бурекчилница"). */
function shortTitle(title) {
  let t = title.split(' — ')[0].split(' (')[0].split(' или ')[0].trim();
  if (t.length > 40) { // shorten, but never to a single generic word („агенција")
    for (const sep of [' и ', ' за ']) { const head = t.split(sep)[0]; if (head !== t && head.split(' ').length >= 2) { t = head; break; } }
  }
  return /^[А-ЯЃЅЈЉЊЌЏA-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
}

/**
 * Directions: ideas grouped („Брза храна и пекара — на пр. бурекчилница, пицерија, скара").
 * Group fit = its best idea for this person; examples = its best ideas for this person.
 */
function suggestGroups(ranked, limit = 6) {
  const byGroup = {};
  for (const x of ranked) (byGroup[x.group] ||= []).push(x);
  return Object.entries(byGroup)
    .map(([g, list]) => ({ g, list }))
    .sort((a, b) => b.list[0].fit - a.list[0].fit)
    .slice(0, limit)
    .map(({ g, list }) => {
      const best = list[0];
      const G = T.GROUPS[g];
      return {
        key: g, title: G.title, why: G.why, first: best.first, fit: best.fit,
        examples: list.slice(0, 4).map((x) => shortTitle(x.title)),
        ideas: list.slice(0, 5).map((x) => ({ key: x.key, title: x.title, fit: x.fit })),
        reasons: best.reasons, watch: best.watch,
        capital: ['многу мало', 'мало', 'средно', 'поголемо', 'големо'][Math.min(...list.slice(0, 4).map((x) => x.capitalLevel))],
        risk: best.risk,
      };
    });
}

/** The profession the person works in now: the first selected one they have not left. */
function activeProf(facts) {
  const profs = facts.profs?.length ? facts.profs : [facts.prof || 'none'];
  const inactive = (p) => {
    const st = facts[`status_${p}`];
    if (st === 'past' || st === 'edu') return true;
    const wh = facts[`where_${p}s`]; return Array.isArray(wh) && wh.length && wh.every((k) => k === 'left' || k === 'none');
  };
  return profs.find((p) => !inactive(p)) || profs[0];
}

/** Career directions inside the profession (for those whose result leans to a job). */
function careerPaths({ facts, verdict }) {
  const P = T.PROFESSIONS[activeProf(facts)];
  const intro = {
    employee: `Во моментов најмногу ќе добиете од вработување. Во Вашата струка („${P.label}") тоа значи:`,
    intrapreneur: `Најмногу ќе дадете како водечки човек во постоечка организација. Во Вашата струка („${P.label}"):`,
    selfEmployed: 'Ако сепак изберете вработување, во Вашата струка најмногу Ви одговара:',
    founder: 'Ако сакате прво да стекнете искуство како вработени, во Вашата струка најмногу Ви одговара:',
  }[verdict.key];
  const senior = (facts.roleLevel ?? 0) >= 3;
  const roles = verdict.key === 'intrapreneur' || senior ? [...P.lead, ...P.employee] : verdict.key === 'employee' ? [...P.employee, ...P.lead.slice(0, 1)] : [...P.employee.slice(0, 1), ...P.lead.slice(0, 1)];
  return { profession: P.label, intro, roles: roles.slice(0, 3), primary: ['employee', 'intrapreneur'].includes(verdict.key) };
}

function profileCore(answers, aiDefs = []) {
  const acc = accumulate(answers, aiDefs);
  const t = talentScores(acc);
  const cap = capitalProfile(acc.facts);
  return { acc, t, cap };
}

/** The adaptive part: „day in the life" duels between the three leading directions (3 pairs, no scene repeats). */
function questionsFor(coreAnswers) {
  const top = score(coreAnswers).groups.slice(0, 3).map((g) => g.key);
  const used = Object.fromEntries(top.map((g) => [g, 0]));
  const questions = [];
  for (let i = 0; i < top.length; i++) {
    for (let j = i + 1; j < top.length; j++) {
      const [a, b] = questions.length % 2 ? [top[j], top[i]] : [top[i], top[j]]; // alternate sides
      questions.push(duelQuestion(`D:${a}:${b}:${used[a]++ % 2}${used[b]++ % 2}`));
    }
  }
  return { models: top.map((g) => T.GROUPS[g].title), questions: questions.slice(0, T.DUEL_COUNT) };
}

/** Mid-test „what we see so far" (20-questions feel). */
function preview(answers) {
  const { acc, t, cap } = profileCore(answers);
  const arch = archetypeOf(t, cap);
  const top = Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => T.TALENTS[k].label);
  const models = Object.entries(modelScores(acc, t, cap, acc.facts)).sort((a, b) => b[1] - a[1]).slice(0, 2)
    .map(([k]) => T.MODELS[k].label.replace(/\s*\(.*\)\s*/, ''));
  return { archetype: T.ARCHETYPES[arch.key].label, spec: T.SPEC_AXIS[cap.spec].label, talents: top, leaning: models, exec: execAxisOf(t).label };
}

// Weaknesses = weakest talents that matter for running a business (low team spirit or low need
// for security are not business weaknesses).
const WEAK_CANDIDATES = ['sell', 'money', 'order', 'action', 'grit', 'calm', 'lead', 'risk', 'network', 'analysis', 'resp', 'drive', 'empathy', 'ideas', 'auto', 'learning'];
const weakestTalents = (t) => WEAK_CANDIDATES.map((k) => [k, t[k]])
  .sort((a, b) => (a[1] - b[1]) || (WEAK_CANDIDATES.indexOf(a[0]) - WEAK_CANDIDATES.indexOf(b[0]))).slice(0, 3);
const modelOut = (k, v, rp) => ({
  key: k, fit: v, ...T.MODELS[k],
  risk: T.RISK_LEVEL_LABEL[T.MODEL_RISK[k]],
  riskFit: T.MODEL_RISK[k] <= rp.level ? 'within' : 'above',
});
const talentOut = ([k, v]) => ({ key: k, score: v, ...T.TALENTS[k], domainLabel: T.DOMAINS[T.TALENTS[k].domain].label });

function score(answers, { aiDefs = [] } = {}) {
  const { acc, t, cap } = profileCore(answers, aiDefs);
  const arch = archetypeOf(t, cap);
  const readiness = readinessOf(t, cap, acc.facts, acc.flags);
  const riskProfile = riskProfileOf(t, acc.facts);
  const models = modelScores(acc, t, cap, acc.facts, riskProfile.level);
  const ranked = Object.entries(models).sort((a, b) => b[1] - a[1]);
  const topModels = ranked.map(([k]) => k);
  const talentsRanked = Object.entries(t).sort((a, b) => b[1] - a[1]);
  const exec = execAxisOf(t);
  const domains = domainScores(t);
  const verdict = verdictOf(t, readiness, arch, acc.flags, riskProfile);
  const risks = risksOf(t, cap, acc.facts, acc.flags, topModels, riskProfile, exec);
  const weak = weakestTalents(t);
  const allIdeas = suggestIdeas({ t, facts: acc.facts, models, verdict, rp: riskProfile, aiIdea: acc.aiIdea, prefs: acc.prefs, groupVote: acc.groupVote }, { limit: 200, perModel: 200 });
  const groups = suggestGroups(allIdeas, 6);
  const ideas = allIdeas.slice(0, 10);
  const careers = careerPaths({ facts: acc.facts, verdict });
  const narrative = buildNarrative({ riskProfile, t, cap, facts: acc.facts, flags: acc.flags, modelRaw: acc.modelRaw, readiness, verdict, ranked, risks, arch, exec, weakKey: weak[0][0], ideas, groups, careers });
  const ctaKey = readiness.band === 'notnow' ? 'notnow' : readiness.band === 'parallel' ? 'parallel' : arch.key;

  return {
    readiness: { ...readiness, ...T.BANDS[readiness.band] },
    archetype: { key: arch.key, second: arch.second, ...T.ARCHETYPES[arch.key] },
    spec: { key: cap.spec, position: cap.position, ...T.SPEC_AXIS[cap.spec] },
    exec,
    domains: DOMAIN_KEYS.map((d) => ({ key: d, score: domains[d], ...T.DOMAINS[d] })).sort((a, b) => b.score - a.score),
    talents: talentsRanked.map(talentOut),
    verdict,
    narrative,
    // Entrepreneur vs employee, as two percentages that add up to 100
    fit: { entrepreneur: verdict.scale, employee: 100 - verdict.scale },
    riskProfile,
    // Top 5 talents (strengths) and the 3 weakest business-relevant ones
    strengths: talentsRanked.slice(0, 5).map(([k, v]) => ({ ...talentOut([k, v]), text: `${T.NARRATIVE.strong[k].why.charAt(0).toUpperCase()}${T.NARRATIVE.strong[k].why.slice(1)}.` })),
    weaknesses: weak.map(([k, v]) => ({ ...talentOut([k, v]), text: T.NARRATIVE.weak[k] })),
    // Three business types that fit best (+ the full ranking for the „сите модели" view)
    models: ranked.slice(0, 3).map(([k, v]) => modelOut(k, v, riskProfile)),
    allModels: ranked.map(([k, v]) => modelOut(k, v, riskProfile)),
    groups,     // six directions, each with examples matched to the person
    ideas,      // the ten best individual businesses
    careers,    // career directions in the profession
    profession: { key: activeProf(acc.facts), label: T.PROFESSIONS[activeProf(acc.facts)].label, all: (acc.facts.profs || [acc.facts.prof || 'none']).map((k) => T.PROFESSIONS[k].label), area: acc.facts.profArea ? T.AREA_LABELS[acc.facts.profArea] : null },
    risks,
    steps: nextSteps(readiness.band, topModels[0], acc.flags),
    cta: T.CTA[ctaKey],
    disclaimer: T.DISCLAIMER,
    legal: T.LEGAL_LINE,
    debug: { breadth: cap.breadth, depth: cap.depth, facts: { ...acc.facts, roles: [...acc.facts.roles] }, flags: [...acc.flags], archetypeScores: arch.scores, allModels: models },
  };
}

/** Compact profile for the AI question writer (from the answers so far). */
function aiContext(answers) {
  const r = score(answers);
  const { acc, t, cap } = profileCore(answers);
  const riskProfile = riskProfileOf(t, acc.facts);
  const models = modelScores(acc, t, cap, acc.facts, riskProfile.level);
  const ideas = suggestIdeas({ t, facts: acc.facts, models, verdict: r.verdict, rp: riskProfile, prefs: acc.prefs }, { limit: 8, perModel: 3 });
  const topKeys = r.strengths.slice(0, 4).map((x) => x.key);
  const relevant = WEAK_CANDIDATES.filter((k) => !topKeys.includes(k)).map((k) => [k, t[k]]);
  const unclear = relevant.sort((x, y) => Math.abs(x[1] - 50) - Math.abs(y[1] - 50)).slice(0, 4).map(([k]) => T.TALENTS[k].label);
  return {
    profession: (acc.facts.profs || [acc.facts.prof || 'none']).map((k) => T.PROFESSIONS[k]?.label).filter(Boolean).join(', '),
    role: ['студент/невработен', 'извршна позиција', 'средно раководство', 'највисоко раководство', 'сопственик'][acc.facts.roleLevel ?? 1],
    intents: (acc.facts.intents || []).map((k) => T.INTENTS[k].short),
    enjoys: Object.entries(acc.prefs).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => T.PREFS[k]),
    intentIdeas: (acc.facts.intentIdeas || []).map((k) => T.IDEAS.find((x) => x.key === k)?.title).filter(Boolean),
    area: r.profession.area,
    where: acc.facts.profWhere || null,
    entrepreneur: r.fit.entrepreneur,
    archetype: r.archetype.label,
    exec: r.exec.label,
    top: r.strengths.slice(0, 4).map((x) => x.label),
    unclear,
    models: r.models.map((m) => m.label.replace(/\s*\(.*\)\s*/, '')),
    ideas: ideas.map((x) => ({ key: x.key, title: x.title, modelLabel: x.modelLabel })),
  };
}

module.exports = { questionsFor, preview, score, questionById, applies, aiContext };
