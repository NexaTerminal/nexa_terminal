/**
 * Personal portrait for „Каков бизнис ми одговара?" — 200–250 words, assembled from the reviewed
 * sentence library in data/businessFitTest.js (NARRATIVE). Deterministic: no AI, no invented facts.
 *
 * Required sentences always appear; optional ones are added by priority until the text reaches
 * 200 words without passing 250. The legal line is appended separately.
 */
const T = require('../data/businessFitTest');

const N = T.NARRATIVE;
const MIN_WORDS = 200;
const MAX_WORDS = 250;
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const lcFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const plainLabel = (m) => lcFirst(T.MODELS[m].label.replace(/\s*\(.*\)\s*/, ''));
const joinList = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} и ${xs[xs.length - 1]}`);

const SECTOR_MODELS = {
  trade: ['trade', 'takeover'], production: ['production', 'service'], hospitality: ['hospitality'],
  digital: ['export', 'time'], office: ['time'], public: ['time', 'service'], agro: ['agro', 'production'],
};


function modelReasons(m, { t, cap, facts, modelRaw }) {
  const R = N.modelReasons;
  const prefMax = Math.max(1, ...Object.values(modelRaw));
  const c = [];
  const add = (cond, key) => { if (cond && !c.includes(R[key])) c.push(R[key]); };
  add(modelRaw[m] / prefMax >= 0.6, 'pref');
  add((SECTOR_MODELS[facts.sector] || []).includes(m), 'sector');
  const hi = (k) => t[k] >= 55;
  const specific = {
    time:        [[cap.depth >= 0.6, 'depth'], [hi('auto'), 'auto'], [hi('sell'), 'sell']],
    export:      [[(facts.foreign ?? 0) >= 2, 'foreign'], [cap.depth >= 0.6, 'depth'], [hi('auto'), 'auto']],
    service:     [[hi('lead'), 'lead'], [hi('sell'), 'sell'], [facts.energy === 'people', 'energy'], [hi('grit'), 'grit']],
    trade:       [[hi('money'), 'money'], [hi('sell'), 'sell'], [hi('network'), 'network'], [(facts.capital ?? 0) >= 2, 'capital']],
    production:  [[hi('grit'), 'grit'], [(facts.capital ?? 0) >= 2, 'capital'], [(facts.space ?? 0) >= 2, 'space'], [hi('ideas'), 'ideas'], [hi('money'), 'money']],
    hospitality: [[facts.energy === 'people', 'energy'], [hi('grit'), 'grit'], [hi('lead'), 'lead'], [hi('network'), 'network']],
    takeover:    [[(facts.capital ?? 0) >= 3, 'capital'], [!!facts.familyBiz, 'familyBiz'], [hi('money'), 'money'], [hi('lead'), 'lead']],
    agro:        [[(facts.space ?? 0) >= 2, 'space'], [!!facts.familyBiz, 'familyBiz'], [hi('grit'), 'grit'], [hi('network'), 'network']],
  }[m] || [];
  for (const [cond, key] of specific) add(cond, key);
  return c.length ? c.slice(0, 3) : [R.fallback];
}

function readinessSentence(readiness) {
  const sh = readiness.share;
  const entries = Object.entries(sh).filter(([k]) => N.readiness[k]);
  const strong = entries.filter(([, v]) => v >= 0.6).sort((a, b) => b[1] - a[1])[0];
  const weak = entries.sort((a, b) => a[1] - b[1])[0];
  const head = `Подготвеноста за почеток Ви е ${readiness.score} од 100 („${T.BANDS[readiness.band].label}")`;
  if (strong && weak && weak[1] < 0.5) return `${head}: ${N.readiness[strong[0]][0]}, но ${N.readiness[weak[0]][1]}.`;
  if (weak && weak[1] < 0.5) return `${head}, главно затоа што ${N.readiness[weak[0]][1]}.`;
  if (strong) return `${head}: ${N.readiness[strong[0]][0]}.`;
  return `${head}.`;
}

function buildNarrative(ctx) {
  const { t, cap, facts, verdict, ranked, risks, arch, readiness, riskProfile, exec, weakKey, ideas = [], groups = [], careers } = ctx;
  const talents = Object.entries(t).sort((a, b) => b[1] - a[1]);
  const [s1, s2, s3] = talents.map(([k]) => k);
  const [m1, m2] = ranked.map(([k]) => k);
  const archetype = T.ARCHETYPES[arch.key];

  // { p: paragraph, req: required, prio: lower = added first, text }
  const S = [];
  // `short`: a shorter wording used only if the required sentences alone pass 250 words.
  const put = (p, text, req = false, prio = 0, short = null) => { if (text) S.push({ p, text, req, prio, short }); };

  // 1. Character
  put(1, `Кај Вас најсилно се издвојува ${N.strong[s1].np} — ${N.strong[s1].why}.`, true);
  if (s2 !== weakKey) put(1, `Силна страна Ви е и ${N.strong[s2].np}: ${N.strong[s2].short}.`, false, 2);
  if (exec) put(1, `Во работата сте „${exec.label}": ${lcFirst(exec.text)}`, false, 1);
  const top5 = Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => T.TALENTS[k].label);
  put(1, `Вашите пет најизразени таленти се: ${joinList(top5)}.`, false, 3);
  if (s3 && s3 !== weakKey) put(1, `Добра основа Ви е и ${N.strong[s3].np}.`, false, 9);

  // 2. Background
  const edu = N.edu[facts.edu] || 'Со Вашето образование';
  const yrs = N.years[facts.years ?? 0];
  const sector = (facts.years ?? 0) > 0 && N.sector[facts.sector] ? `, ${N.sector[facts.sector]}` : '';
  const specText = cap.breadth < 0.3 && cap.depth < 0.3 ? N.spec.early : N.spec[cap.spec];
  put(2, `${edu} ${yrs}${sector}, ${specText}`, true);
  put(2, N.employer[facts.employer], false, 3);
  if ((facts.leadExp ?? 0) >= 2) put(2, N.ledTeam, false, 5);

  // 3. Own business or a job
  put(3, `Според Вашите одговори, Вашиот профил е „${verdict.label}". ${verdict.text}`, true, 0, `Според Вашите одговори, Вашиот профил е „${verdict.label}".`);
  put(3, readinessSentence(readiness), true);
  put(3, `Како тип основач сте „${archetype.label}": ${lcFirst(archetype.short)}`, false, 1);
  put(3, T.BANDS[readiness.band].text, false, 8);

  // 3b. Money and risk
  if (riskProfile) {
    put(3, `Вашиот однос кон ризик е „${riskProfile.label}" (подготвеност за ризик ${riskProfile.tolerance}%, финансиска можност ${riskProfile.capacity}%). ${riskProfile.text}`, true, 0,
      `Вашиот однос кон ризик е „${riskProfile.label}" (подготвеност за ризик ${riskProfile.tolerance}%, финансиска можност ${riskProfile.capacity}%).`);
  }
  put(3, N.finStyle[facts.finStyle], false, 2);

  // 4. Which business and why
  const reasons = joinList(modelReasons(m1, ctx));
  const fit1 = ranked[0][1];
  put(4, ['employee', 'intrapreneur'].includes(verdict.key)
    ? `${N.employeeModelIntro} ${plainLabel(m1)} (${fit1}% совпаѓање), почнато мало и покрај работа, бидејќи ${reasons}.`
    : `Од бизнис моделите најмногу Ви одговара ${plainLabel(m1)} (${fit1}% совпаѓање), бидејќи ${reasons}.`, true);
  // Concrete: the best specific business, or — for job-leaning profiles — the best role in the profession
  const top = groups[0];
  const examples = top ? ` (на пр. ${top.examples.slice(0, 3).join(', ')})` : '';
  if (careers && careers.primary) {
    put(4, `Во Вашата струка најмногу Ви одговара улогата: ${lcFirst(careers.roles[0])}.${top ? ` Ако сакате бизнис покрај тоа, најблиску Ви е насоката „${top.title}"${examples}.` : ''}`, true, 0,
      `Во Вашата струка најмногу Ви одговара улогата: ${lcFirst(careers.roles[0])}.`);
  } else if (top) {
    put(4, `Конкретно, најмногу Ви одговара насоката „${top.title}"${examples}${top.reasons[0] ? ` — ${top.reasons[0]}` : ''}.`, true, 0,
      `Конкретно, најмногу Ви одговара насоката „${top.title}"${examples}.`);
  }
  if (riskProfile) put(4, N.modelRiskFit[T.MODEL_RISK[m1] <= riskProfile.level ? 'within' : 'above'], false, T.MODEL_RISK[m1] <= riskProfile.level ? 6 : 1);
  if (m2) put(4, `Втора добра опција е ${plainLabel(m2)} (${ranked[1][1]}%).`, false, 3);
  put(4, `Најчеста замка во овој модел е ${lcFirst(T.MODELS[m1].pitfall)}`, false, 4);
  put(4, T.MODELS[m1].context, false, 7);

  // 5. What to watch out for
  put(5, N.weak[weakKey], true);
  if (risks[0]) put(5, `Главниот ризик на кој треба да внимавате е „${risks[0].title}". ${risks[0].tip}`, true);
  if (risks[1]) put(5, `Обрнете внимание и на „${risks[1].title}": ${lcFirst(risks[1].tip)}`, false, 6);
  put(5, archetype.watch, false, 5);

  // Fit to 200–250 words
  const chosen = S.filter((s) => s.req);
  let count = chosen.reduce((a, s) => a + words(s.text), 0);
  for (const s of chosen) {
    if (count <= MAX_WORDS) break;
    if (s.short) { count -= words(s.text) - words(s.short); s.text = s.short; }
  }
  for (const s of S.filter((x) => !x.req).sort((a, b) => a.prio - b.prio)) {
    if (count >= MIN_WORDS) break;
    if (count + words(s.text) <= MAX_WORDS) { chosen.push(s); count += words(s.text); }
  }

  const paragraphs = [1, 2, 3, 4, 5]
    .map((p) => S.filter((s) => s.p === p && chosen.includes(s)).map((s) => s.text).join(' '))
    .filter(Boolean);
  return { paragraphs, words: count, legal: T.LEGAL_LINE };
}

module.exports = { buildNarrative };
