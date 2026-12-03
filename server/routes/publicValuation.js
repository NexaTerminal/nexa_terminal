// „Колку вреди мојот бизнис?" — public indicative valuation (/procenka-biznis).
//
// Mounted BEFORE CSRF (no auth, public tool), like /api/public/business-test. The calculation is
// server-side and deterministic (no AI). PRIVACY: financial answers are NOT stored — only anonymous
// usage (started / completed + industry) in `business_fit_usage` with kind 'valuation'.
//
//   GET  /questions → question texts (+ brackets, conditions) — no points or formulas
//   POST /start     → { src } → { sid }
//   POST /submit    → { answers, sid } → { result }

const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const D = require('../data/valuationData');
const engine = require('../services/valuationEngine');

const router = express.Router();
const SID_RE = /^[a-f0-9]{24}$/;
const DAY = 24 * 60 * 60 * 1000;
const envInt = (k, d) => Number.parseInt(process.env[k], 10) || d;
const col = (req) => req.app.locals.db.collection('business_fit_usage');
const limiter = (max, windowMs, message = 'Премногу обиди. Обидете се повторно подоцна.') => rateLimit({
  windowMs, max, standardHeaders: true, legacyHeaders: false, message: { success: false, message },
});
const submitLimiter = limiter(envInt('VALUATION_PER_DAY', 5), DAY,
  'Од оваа мрежа денес се направени повеќе проценки од дозволеното — обидете се повторно утре. Вашите одговори остануваат зачувани.');
const source = (v) => (typeof v === 'string' ? v.replace(/[^a-z0-9_-]/gi, '').slice(0, 60) : '') || null;

// Texts only — never points, flags or formulas.
const publicQuestion = (q) => ({
  id: q.id, kind: q.kind, section: q.section, text: q.text,
  ...(q.kind === 'choice' ? { options: q.options.map((o) => o.t), multi: !!q.multi, ...(q.multi ? { max: q.max || q.options.length, exclusive: q.exclusive || [] } : {}) } : {}),
  ...(q.kind === 'number' ? { brackets: q.brackets.map((b) => b.t), required: !!q.required, negative: !!q.negative } : {}),
  ...(q.showIf ? { showIf: q.showIf } : {}),
});

/** Validate every applicable question; returns { out } or { missing }. */
function clean(answers) {
  if (!answers || typeof answers !== 'object') return { out: null, missing: null };
  const out = {};
  for (const q of D.QUESTIONS) {
    if (!engine.applies(q, out)) continue;
    const a = answers[q.id];
    if (q.kind === 'number') {
      if (a && Number.isFinite(a.x) && (q.negative || a.x >= 0) && Math.abs(a.x) < 1e10) { out[q.id] = { x: a.x }; continue; }
      if (a && Number.isInteger(a.b) && a.b >= 0 && a.b < q.brackets.length) { out[q.id] = { b: a.b }; continue; }
      if (a && a.u === true && !q.required) { out[q.id] = { u: true }; continue; }
      return { out: null, missing: q.id };
    }
    const ok = (i) => Number.isInteger(i) && i >= 0 && i < q.options.length;
    if (q.multi) {
      const arr = Number.isInteger(a) ? [a] : a;
      if (!Array.isArray(arr) || !arr.length || !arr.every(ok)) return { out: null, missing: q.id };
      out[q.id] = [...new Set(arr)].slice(0, q.max || q.options.length);
    } else {
      if (!ok(a)) return { out: null, missing: q.id };
      out[q.id] = a;
    }
  }
  return { out, missing: null };
}

router.get('/questions', (req, res) => {
  res.json({ success: true, data: { questions: D.QUESTIONS.map(publicQuestion), legal: D.LEGAL } });
});

router.post('/start', limiter(20, DAY), async (req, res) => {
  try {
    const sid = crypto.randomBytes(12).toString('hex');
    await col(req).insertOne({ kind: 'valuation', sid, source: source(req.body?.src), at: new Date(), completedAt: null, stats: {} });
    res.json({ success: true, data: { sid } });
  } catch (_) { res.json({ success: true, data: { sid: null } }); }
});

router.post('/submit', submitLimiter, async (req, res) => {
  try {
    const { answers, sid, website } = req.body || {};
    if (website) return res.status(400).json({ success: false, message: 'Неважечко барање.' }); // honeypot
    const { out, missing } = clean(answers);
    if (!out) return res.status(400).json({ success: false, missing, message: 'Едно прашање остана без одговор — одговорете го за да продолжите.' });
    const result = engine.compute(out);
    delete result.facts; // not needed by the browser
    if (typeof sid === 'string' && SID_RE.test(sid)) {
      await col(req).updateOne({ sid, kind: 'valuation', completedAt: null }, { $set: { completedAt: new Date(), industry: result.industry.key } }).catch(() => {});
    }
    res.json({ success: true, data: { result } });
  } catch (e) {
    console.error('valuation submit:', e.message);
    res.status(500).json({ success: false, message: 'Проценката не може да се пресмета. Обидете се повторно.' });
  }
});

module.exports = router;
