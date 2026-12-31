// Two public self-assessments (no login, everything free):
//   biznis → „Кој бизнис да го отворам?" (/test-biznis)
//   rabota → „Како да работам?"          (/test-rabota)
//
// Mounted BEFORE CSRF in server.js. Scoring is strictly server-side: the browser receives question
// and answer texts only, never the weights.
//
// PRIVACY BY DESIGN: answers and results are NOT stored. We keep only anonymous usage — started /
// completed + dates + traffic source + click counters. The person keeps the result in their own
// browser; a share link carries its short summary inside the URL itself.
//
//   GET  /:test/questions → fixed questions
//   POST /:test/start     → { src } → { sid }
//   POST /biznis/scenes   → { answers } → 5 scenes for this person + „what we see so far"
//   POST /:test/submit    → { answers, sid } → { result, share }
//   GET  /:test/shared/:code → summary behind a shared link
//   POST /event           → { type, sid? } click counters
//   GET  /old-labels      → texts for links shared from the test that /test-biznis replaced
const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const matchQ = require('../data/careerTests/matchQuestions');
const matchEngine = require('../services/careerTests/matchEngine');
const { TYPES } = require('../data/careerTests/matchTexts');
const { BUSINESSES, DIRECTIONS } = require('../data/careerTests/businesses');
const workQ = require('../data/careerTests/workQuestions');
const workEngine = require('../services/careerTests/workEngine');
const workT = require('../data/careerTests/workTexts');
const OLD_LABELS = require('../data/careerTests/oldShareLabels.json');

const router = express.Router();
const COLLECTION = 'business_fit_usage'; // shared with the valuation tool; records are told apart by kind/test
const SID_RE = /^[a-f0-9]{24}$/;
const SESSION_EVENTS = new Set(['cta_click', 'share', 'retake', 'other_test']);
const SHARE_EVENTS = new Set(['share_view', 'share_cta']);

const TESTS = {
  biznis: { fixed: matchQ.FIXED, scenes: matchEngine.scenesFor, sceneCount: matchQ.SCENE_COUNT, score: matchEngine.score },
  rabota: { fixed: workQ.FIXED, scenes: () => [], sceneCount: 0, score: workEngine.score },
};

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

// Many people share an IP (offices, schools, mobile operators), so the caps are not too tight.
const HOUR = 60 * 60 * 1000;
const limiter = (max, windowMs = HOUR, message = 'Премногу обиди. Обидете се повторно подоцна.') => rateLimit({
  windowMs, max, standardHeaders: true, legacyHeaders: false, message: { success: false, message },
});
const submitLimiter = limiter(Number.parseInt(process.env.CAREER_TEST_SUBMITS_PER_DAY, 10) || 30, 24 * HOUR,
  'Од оваа мрежа денес се направени повеќе тестови од дозволеното. Обидете се утре — Вашите одговори остануваат во прелистувачот.');

const publicQuestion = (q) => (q.kind === 'pair'
  ? { id: q.id, kind: 'pair', section: q.section, a: q.a.t, b: q.b.t }
  : { id: q.id, kind: q.kind, section: q.section, text: q.text, options: q.options.map((o) => o.t), ...(q.kind === 'multi' ? { max: q.max || q.options.length, exclusive: q.exclusive || [] } : {}) });

const source = (v) => (typeof v === 'string' ? v.replace(/[^a-z0-9_-]/gi, '').slice(0, 60) : '') || null;

/** Valid answer for this question, or undefined. */
function validAnswer(q, a) {
  if (q.kind === 'pair') return Number.isInteger(a) && a >= 0 && a <= 4 ? a : undefined;
  const ok = (i) => Number.isInteger(i) && i >= 0 && i < q.options.length;
  if (q.kind !== 'multi') return ok(a) ? a : undefined;
  if (!Array.isArray(a) || !a.length || !a.every(ok)) return undefined;
  const set = [...new Set(a)];
  const none = set.find((i) => (q.exclusive || []).includes(i)); // „nothing of these" stands alone
  return none !== undefined ? [none] : set.slice(0, q.max || q.options.length);
}

/** Every question answered? Returns the clean answers, or the id of the first gap. */
function readAnswers(raw, questions) {
  const out = {};
  for (const q of questions) {
    const v = raw && typeof raw === 'object' ? validAnswer(q, raw[q.id]) : undefined;
    if (v === undefined) return { missing: q.id };
    out[q.id] = v;
  }
  return { out };
}
const missingReply = (res, missing) => res.status(400).json({ success: false, missing, message: 'Едно прашање остана без одговор. Одговорете го за да продолжите.' });

// ── Share codes: numbers inside the URL. Type and path lists are append-only. ──
const byId = Object.fromEntries(BUSINESSES.map((b) => [b.id, b]));
const SHARE = {
  biznis: {
    code: (r) => ['2', TYPES.findIndex((t) => t.key === r.portrait.type.key), ...[...r.main, ...r.surprise].flatMap((x) => [x.id, x.fit])].join('.'),
    read: (n) => {
      const items = [2, 4, 6, 8, 10].map((i) => byId[n[i]] && { title: byId[n[i]].title, direction: DIRECTIONS[byId[n[i]].dir].label, what: byId[n[i]].what, fit: Math.min(100, n[i + 1]) });
      if (n.length !== 12 || n[0] !== 2 || !TYPES[n[1]] || !items.every(Boolean)) return null;
      return { type: { label: TYPES[n[1]].label, text: TYPES[n[1]].text }, main: items.slice(0, 3), surprise: items.slice(3) };
    },
  },
  rabota: {
    code: (r) => ['1', workQ.PATHS.indexOf(r.main.key), r.main.fit, workQ.PATHS.indexOf(r.second.key), r.second.fit].join('.'),
    read: (n) => {
      const card = (i) => { const p = workT.PATHS[workQ.PATHS[n[i]]]; return p && { label: p.label, short: p.short, looks: p.looks, fit: Math.min(100, n[i + 1]) }; };
      if (n.length !== 5 || n[0] !== 1 || !card(1) || !card(3)) return null;
      return { main: card(1), second: card(3) };
    },
  },
};
const parseCode = (code) => { const n = String(code).slice(0, 80).split('.').map(Number); return n.every((x) => Number.isInteger(x) && x >= 0) ? n : []; };

router.param('test', (req, res, next, key) => {
  if (!Object.hasOwn(TESTS, key)) return res.status(404).json({ success: false });
  req.test = TESTS[key];
  return next();
});

router.get('/old-labels', (req, res) => {
  res.set('Cache-Control', 'public, max-age=86400');
  res.json({ success: true, data: OLD_LABELS });
});

router.post('/event', limiter(120), async (req, res) => {
  const { type, sid, test } = req.body || {};
  try {
    if (SESSION_EVENTS.has(type) && typeof sid === 'string' && SID_RE.test(sid)) {
      await col(req).updateOne({ sid }, { $inc: { [`stats.${type}`]: 1 } });
    } else if (SHARE_EVENTS.has(type)) {
      await col(req).insertOne({ kind: type, test: Object.hasOwn(TESTS, String(test)) ? test : null, at: new Date() });
    } else {
      return res.status(400).json({ success: false });
    }
  } catch (_) { /* counters must never bother the visitor */ }
  return res.json({ success: true });
});

router.get('/:test/questions', (req, res) => {
  res.json({ success: true, data: { questions: req.test.fixed.map(publicQuestion), sceneCount: req.test.sceneCount } });
});

router.post('/:test/start', limiter(60), async (req, res) => {
  try {
    const sid = crypto.randomBytes(12).toString('hex');
    await col(req).insertOne({ kind: 'test', test: req.params.test, sid, source: source(req.body?.src), at: new Date(), completedAt: null, stats: {} });
    res.json({ success: true, data: { sid } });
  } catch (_) {
    res.json({ success: true, data: { sid: null } }); // usage stats must never block the test
  }
});

router.post('/:test/scenes', limiter(120), (req, res) => {
  const { out, missing } = readAnswers(req.body?.answers, req.test.fixed);
  if (!out) return missingReply(res, missing);
  const scenes = req.test.scenes(out);
  const p = scenes.length ? req.test.score(out).portrait : null;
  return res.json({ success: true, data: { questions: scenes.map(publicQuestion), preview: p && { type: p.type.label, likes: p.likes } } });
});

router.post('/:test/submit', submitLimiter, async (req, res) => {
  try {
    const { answers, sid } = req.body || {};
    const { out: fixed, missing } = readAnswers(answers, req.test.fixed);
    if (!fixed) return missingReply(res, missing);
    // The scenes are recomputed here — the browser cannot choose its own.
    const { out: scenes, missing: gap } = readAnswers(answers, req.test.scenes(fixed));
    if (!scenes) return missingReply(res, gap);
    const result = req.test.score({ ...fixed, ...scenes });
    if (typeof sid === 'string' && SID_RE.test(sid)) {
      await col(req).updateOne({ sid, completedAt: null }, { $set: { completedAt: new Date() } }).catch(() => {});
    }
    return res.json({ success: true, data: { result, share: SHARE[req.params.test].code(result) } });
  } catch (e) {
    console.error('career-test submit:', e.message);
    return res.status(500).json({ success: false, message: 'Резултатот не може да се пресмета. Обидете се повторно.' });
  }
});

router.get('/:test/shared/:code', (req, res) => {
  const data = SHARE[req.params.test].read(parseCode(req.params.code));
  if (!data) return res.status(404).json({ success: false });
  return res.json({ success: true, data });
});

module.exports = router;
