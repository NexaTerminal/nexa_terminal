// Јавни алатки — anonymous funnel events (tasks/public-tools-plan.md §7).
//
// Mounted BEFORE CSRF (no auth, public pages), like the other /api/public/* routes.
// PRIVACY: stores only { tool, step, anonId, src, path, createdAt }. Never anything a
// visitor typed into a tool, and never the IP address. anonId is a random id kept in
// the visitor's browser. 180-day TTL.
//
//   POST /                → { tool, step, anonId, src?, path? }     (anonymous)
//   POST /claim           → { tool, anonId }  (JWT) — after signup/login with a pending draft
//   GET  /admin/funnel    → ?days=30           (admin) — per tool: distinct visitors per step
const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticateJWT, isAdmin } = require('../middleware/auth');

const router = express.Router();
const COLLECTION = 'public_tool_events';
const TTL_DAYS = 180;

const TOOLS = new Set(['neto-plata', 'kaznena-kamata', 'danok-na-dobivka', 'dnevnici-stranstvo', 'proverka', 'test-biznis', 'test-rabota', 'procenka-biznis', 'documents', 'ai-tim', 'usoglasenost', 'proverki', 'kursevi', 'vo-terminalot']);
const STEPS = new Set(['view', 'start', 'complete', 'gate', 'signup_click', 'signup_view']);
const ANON_RE = /^[a-z0-9]{8,40}$/i;
const clean = (v, max) => (typeof v === 'string' ? v.replace(/[^a-z0-9_\-/]/gi, '').slice(0, max) : '') || null;

const col = (req) => req.app.locals.db.collection(COLLECTION);
let indexesReady = false;
async function ensureIndexes(req) {
  if (indexesReady) return;
  indexesReady = true;
  const c = col(req);
  await Promise.all([
    c.createIndex({ createdAt: 1 }, { expireAfterSeconds: TTL_DAYS * 24 * 3600 }),
    c.createIndex({ tool: 1, step: 1, createdAt: 1 }),
    c.createIndex({ anonId: 1 }),
  ]).catch((e) => { indexesReady = false; console.error('public_tool_events indexes:', e.message); });
}

const eventLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false, message: { success: false } });

router.post('/', eventLimiter, async (req, res) => {
  const { tool, step, anonId } = req.body || {};
  if (!TOOLS.has(tool) || !STEPS.has(step) || !ANON_RE.test(String(anonId || ''))) {
    return res.status(400).json({ success: false });
  }
  try {
    await ensureIndexes(req);
    await col(req).insertOne({
      tool, step, anonId,
      src: clean(req.body.src, 60),
      path: clean(req.body.path, 80),
      createdAt: new Date(),
    });
    res.json({ success: true });
  } catch (e) {
    console.error('tool event failed:', e.message);
    res.status(500).json({ success: false });
  }
});

// After signup (or login) the Terminal restores the visitor's draft and links the
// anonymous id to the account: 'signup' if the account is under 2 hours old, else
// 'login'; plus 'resumed'. Idempotent per (anonId, tool, user).
router.post('/claim', authenticateJWT, async (req, res) => {
  const { tool, anonId } = req.body || {};
  if (!TOOLS.has(tool) || !ANON_RE.test(String(anonId || ''))) return res.status(400).json({ success: false });
  try {
    await ensureIndexes(req);
    const userId = req.user._id;
    const exists = await col(req).findOne({ anonId, tool, userId, step: 'resumed' });
    if (exists) return res.json({ success: true });
    const created = req.user.createdAt ? new Date(req.user.createdAt) : null;
    const isNew = created && Date.now() - created.getTime() < 2 * 60 * 60 * 1000;
    const now = new Date();
    await col(req).insertMany([
      { tool, step: isNew ? 'signup' : 'login', anonId, userId, createdAt: now },
      { tool, step: 'resumed', anonId, userId, createdAt: now },
    ]);
    res.json({ success: true });
  } catch (e) {
    console.error('tool claim failed:', e.message);
    res.status(500).json({ success: false });
  }
});

router.get('/admin/funnel', authenticateJWT, isAdmin, async (req, res) => {
  const days = Math.min(Math.max(Number.parseInt(req.query.days, 10) || 30, 1), TTL_DAYS);
  const since = new Date(Date.now() - days * 24 * 3600 * 1000);
  try {
    const [byStep, bySource] = await Promise.all([
      col(req).aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: { tool: '$tool', step: '$step' }, visitors: { $addToSet: '$anonId' } } },
        { $project: { _id: 0, tool: '$_id.tool', step: '$_id.step', count: { $size: '$visitors' } } },
      ]).toArray(),
      col(req).aggregate([
        { $match: { createdAt: { $gte: since }, step: { $in: ['view', 'gate'] } } },
        { $group: { _id: { src: { $ifNull: ['$src', '(директно)'] }, step: '$step' }, visitors: { $addToSet: '$anonId' } } },
        { $project: { _id: 0, src: '$_id.src', step: '$_id.step', count: { $size: '$visitors' } } },
      ]).toArray(),
    ]);
    res.json({ success: true, days, byStep, bySource });
  } catch (e) {
    console.error('tool funnel failed:', e.message);
    res.status(500).json({ success: false, message: 'Грешка при вчитување.' });
  }
});

module.exports = router;
