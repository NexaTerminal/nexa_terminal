// „Каков бизнис ми одговара?" — public founder self-assessment (/test-biznis).
//
// Mounted BEFORE CSRF in server.js (no auth — public acquisition funnel). Scoring is strictly
// server-side: the browser receives question and answer texts only, never the weights.
//
// PRIVACY BY DESIGN: answers and results are NOT stored. We keep only anonymous usage —
// started / completed + dates + traffic source + click counters. The person keeps their result
// in their own browser; the share link carries its short summary inside the URL itself.
//
//   GET  /questions   → core questions (49)
//   POST /start       → { src } → { sid } anonymous usage record (startedAt)
//   POST /branch      → { answers: core } → 3 „day in the life" duels + „what we see so far"
//   POST /preview     → { answers } → mid-test guess
//   POST /submit      → { answers, sid } → { result, share } (marks completedAt; nothing else saved)
//   POST /ai-questions → { answers } → up to 6 AI-written pairs for this combination + signed token (nothing stored)
//   GET  /labels      → label lists used to render a shared link
//   POST /event       → { type, sid? } click counters (signup suggestion, shares, shared-page views)

const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const T = require('../data/businessFitTest');
const engine = require('../services/businessFitEngine');
const ai = require('../services/businessFitAI');

const router = express.Router();
const COLLECTION = 'business_fit_usage';
const SID_RE = /^[a-f0-9]{24}$/;
const SESSION_EVENTS = new Set(['cta_click', 'share', 'retake']); // counted on the test's own record
const SHARE_EVENTS = new Set(['share_view', 'share_cta', 'share_signup']); // visits to a shared link

let indexed = false;
const col = (req) => {
  const c = req.app.locals.db.collection(COLLECTION);
  if (!indexed) {
    indexed = true;
    Promise.all([c.createIndex({ sid: 1 }, { unique: true, sparse: true }), c.createIndex({ kind: 1, at: -1 })])
      .catch(() => { indexed = false; });
  }
  return c;
};

// ── Spam / bot protection (public, no login). Per IP; adjustable via env without code changes. ──
// Many people share an IP (offices, schools, mobile operators), so the daily caps are not too tight.
const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const envInt = (k, d) => Number.parseInt(process.env[k], 10) || d;
const limiter = (max, windowMs = HOUR, message = 'Премногу обиди. Обидете се повторно подоцна.') => rateLimit({
  windowMs, max, standardHeaders: true, legacyHeaders: false, message: { success: false, message },
});
// Completed tests per IP per day
const submitLimiter = limiter(envInt('BUSINESS_TEST_SUBMITS_PER_DAY', 5), DAY,
  'Од оваа мрежа денес се направени повеќе тестови од дозволеното — обидете се повторно утре. Вашите одговори остануваат зачувани.');
// AI questions per IP per day (the only part with a cost). Over the limit the test simply continues
// without them — no error for the person.
const aiLimiter = rateLimit({
  windowMs: DAY, max: envInt('BUSINESS_TEST_AI_PER_DAY', 3), standardHeaders: true, legacyHeaders: false,
  handler: (req, res) => res.json({ success: true, data: { questions: [], token: null } }),
});

// Texts only — never weights, models or flags.
const publicQuestion = (q) => ({
  ...(q.kind === 'pair'
    ? { id: q.id, kind: 'pair', section: q.section, a: q.a.t, b: q.b.t }
    : { id: q.id, kind: q.kind, multi: !!q.multi, section: q.section, text: q.text, options: q.options.map((o) => o.t),
      ...(q.multi ? { max: q.max || q.options.length, exclusive: q.exclusive || [] } : {}) }),
  ...(q.showIf ? { showIf: q.showIf } : {}), // which earlier answers open this question (no scoring info)
  ...(q.group ? { group: q.group } : {}),
  ...(q.slot ? { slot: q.slot } : {}), // two versions share a slot; each test shows one
});

const source = (v) => (typeof v === 'string' ? v.replace(/[^a-z0-9_-]/gi, '').slice(0, 60) : '') || null;

/**
 * Keep only valid answers for the given questions. Returns null if any is missing/invalid.
 * Single answers are an option index; F4 (multi) is a non-empty array of distinct indexes.
 */
// Valid answer for this question, or undefined
function validAnswer(q, a) {
  if (q.kind === 'pair') return Number.isInteger(a) && a >= 0 && a <= 4 ? a : undefined;
  const ok = (i) => Number.isInteger(i) && i >= 0 && i < q.options.length;
  if (q.multi) {
    if (Number.isInteger(a)) a = [a]; // an answer saved as a single choice before the question became multi-select
    return Array.isArray(a) && a.length && a.every(ok) ? [...new Set(a)].slice(0, q.max || q.options.length) : undefined;
  }
  return ok(a) ? a : undefined;
}
const SLOT_VERSIONS = {};
for (const q of T.CORE) (SLOT_VERSIONS[q.slot] ||= []).push(q);

/** Every applicable question needs exactly one answered version (each test shows one version per slot). */
function cleanDetailed(answers, questions) {
  if (!answers || typeof answers !== 'object') return { out: null, missing: null };
  const out = {};
  const taken = new Set();
  for (const q of questions) {
    if (q.slot && taken.has(q.slot)) continue;
    if (!engine.applies(q, out)) continue; // follow-ups of other professions are ignored
    const v = validAnswer(q, answers[q.id]);
    if (v !== undefined) { out[q.id] = v; if (q.slot) taken.add(q.slot); continue; }
    const other = q.slot && (SLOT_VERSIONS[q.slot] || []).find((x) => x.id !== q.id && validAnswer(x, answers[x.id]) !== undefined);
    if (other) continue; // the other version was answered — taken when we reach it
    return { out: null, missing: q.id, missingSlot: q.slot || q.id };
  }
  return { out, missing: null };
}
const clean = (answers, questions) => cleanDetailed(answers, questions).out;
// 400 that names the first unanswered question, so the page can take the person straight to it
const missingReply = (res, missing, missingSlot) => res.status(400).json({ success: false, missing, missingSlot, message: 'Едно прашање остана без одговор — одговорете го за да продолжите.' });

// Label lists — their ORDER defines the indexes used in a share code. Append only, never reorder.
const LISTS = {
  archetypes: Object.keys(T.ARCHETYPES),
  spec: Object.keys(T.SPEC_AXIS),
  verdicts: Object.keys(T.VERDICTS),
  models: Object.keys(T.MODELS),
  talents: Object.keys(T.TALENTS),
  risk: Object.keys(T.RISK_PROFILES),
};

/** Share code: the summary as numbers inside the URL (17 numbers: version, type, spec, verdict, %, 3×model+fit, top 5 talents, risk) — nothing stored. */
function shareCode(r) {
  const i = (list, key) => LISTS[list].indexOf(key);
  return [
    1, // format version
    i('archetypes', r.archetype.key), i('spec', r.spec.key), i('verdicts', r.verdict.key), r.fit.entrepreneur,
    ...r.models.flatMap((m) => [i('models', m.key), m.fit]),
    ...r.strengths.map((s) => i('talents', s.key)),
    i('risk', r.riskProfile.key),
  ].join('.');
}

router.get('/questions', (req, res) => {
  res.json({ success: true, data: { questions: T.CORE.map(publicQuestion), branchCount: T.DUEL_COUNT + T.FOCUS_COUNT, midCheckAt: T.MID_CHECK_AT, disclaimer: T.DISCLAIMER } });
});

router.post('/start', limiter(20, DAY), async (req, res) => {
  try {
    const sid = crypto.randomBytes(12).toString('hex');
    await col(req).insertOne({ kind: 'test', sid, source: source(req.body?.src), at: new Date(), completedAt: null, stats: {} });
    res.json({ success: true, data: { sid } });
  } catch (e) {
    res.json({ success: true, data: { sid: null } }); // usage stats must never block the test
  }
});

router.post('/branch', limiter(60), (req, res) => {
  const { out: core, missing, missingSlot } = cleanDetailed(req.body?.answers, T.CORE);
  if (!core) return missingReply(res, missing, missingSlot);
  const { models, questions } = engine.questionsFor(core);
  res.json({
    success: true,
    data: { models, preview: engine.preview(core), questions: questions.map(publicQuestion) }, // models = the leading directions' titles
  });
});

router.post('/preview', limiter(60), (req, res) => {
  const raw = req.body?.answers;
  if (!raw || typeof raw !== 'object') return res.status(400).json({ success: false, message: 'Недостасуваат одговори.' });
  const partial = {}; // partial answers are fine here
  for (const q of T.CORE) { const v = clean({ [q.id]: raw[q.id] }, [q]); if (v) Object.assign(partial, v); }
  res.json({ success: true, data: engine.preview(partial) });
});

router.post('/ai-questions', aiLimiter, async (req, res) => {
  // Partial answers are fine (facts + statement pairs so far); keep only valid ones.
  const raw = req.body?.answers;
  if (!raw || typeof raw !== 'object') return res.status(400).json({ success: false, message: 'Недостасуваат одговори.' });
  const partial = {};
  for (const q of T.CORE) {
    if (!engine.applies(q, partial)) continue;
    const v = clean({ [q.id]: raw[q.id] }, [q]);
    if (v) Object.assign(partial, v);
  }
  const examples = T.CORE.filter((q) => q.kind === 'pair' && q.id.startsWith('P')).slice(0, 8).map((q) => q.a.t);
  const out = await ai.generate(partial, { examples });
  res.json({ success: true, data: { questions: out.questions, token: out.token || null } });
});

router.post('/submit', submitLimiter, async (req, res) => {
  try {
    const { answers, sid, website, ai: aiToken } = req.body || {};
    if (website) return res.status(400).json({ success: false, message: 'Неважечко барање.' }); // honeypot
    const { out: core, missing, missingSlot } = cleanDetailed(answers, T.CORE);
    if (!core) return missingReply(res, missing, missingSlot);
    // The adaptive questions are recomputed here — the client cannot choose its own branch.
    const { questions } = engine.questionsFor(core);
    const { out: branch, missing: missingB } = cleanDetailed(answers, questions);
    if (!branch) return missingReply(res, missingB);

    // AI questions: only those whose signed tags verify and that were answered 0..4
    const aiDefs = ai.readToken(aiToken).filter((d) => Number.isInteger(answers[d.id]) && answers[d.id] >= 0 && answers[d.id] <= 4);
    const aiAnswers = Object.fromEntries(aiDefs.map((d) => [d.id, answers[d.id]]));
    const { debug, ...result } = engine.score({ ...core, ...branch, ...aiAnswers }, { aiDefs });
    if (typeof sid === 'string' && SID_RE.test(sid)) {
      await col(req).updateOne({ sid, completedAt: null }, { $set: { completedAt: new Date() } }).catch(() => {});
    }
    res.json({ success: true, data: { result, share: shareCode(result) } });
  } catch (e) {
    console.error('business-test submit:', e.message);
    res.status(500).json({ success: false, message: 'Резултатот не може да се пресмета. Обидете се повторно.' });
  }
});

router.get('/labels', (req, res) => {
  const pick = (obj, keys, fields) => keys.map((k) => Object.fromEntries([['key', k], ...fields.map((f) => [f, obj[k][f]])]));
  res.set('Cache-Control', 'public, max-age=3600');
  res.json({
    success: true,
    data: {
      archetypes: pick(T.ARCHETYPES, LISTS.archetypes, ['label', 'short']),
      spec: pick(T.SPEC_AXIS, LISTS.spec, ['label']),
      verdicts: pick(T.VERDICTS, LISTS.verdicts, ['label']),
      models: pick(T.MODELS, LISTS.models, ['label']),
      talents: pick(T.TALENTS, LISTS.talents, ['label']),
      risk: pick(T.RISK_PROFILES, LISTS.risk, ['label']),
    },
  });
});

router.post('/event', limiter(120), async (req, res) => {
  const { type, sid } = req.body || {};
  try {
    if (SESSION_EVENTS.has(type) && typeof sid === 'string' && SID_RE.test(sid)) {
      await col(req).updateOne({ sid }, { $inc: { [`stats.${type}`]: 1 } });
    } else if (SHARE_EVENTS.has(type)) {
      await col(req).insertOne({ kind: type, at: new Date() });
    } else {
      return res.status(400).json({ success: false });
    }
    res.json({ success: true });
  } catch (_) { res.json({ success: true }); }
});

module.exports = router;
module.exports.shareCode = shareCode;
module.exports.LISTS = LISTS;
