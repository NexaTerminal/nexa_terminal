'use strict';

/**
 * „Најди странски работници" API.
 *   GET  /api/foreign-workers                     → anonymized listings (+ mk labels)
 *   POST /api/foreign-workers/:id/request-contact → claim: email the contact, mark taken
 *   POST /api/admin/foreign-workers/:id/status    → admin: open | hidden | taken
 *   POST /api/admin/foreign-workers/import        → admin: backfill from Resend sent log
 */

const ForeignWorkersService = require('../services/foreignWorkersService');
const foreignWorkerIngest = require('../services/foreignWorkerIngestService');
const emailService = require('../services/emailService');
const emails = require('../emails/foreignWorkerEmails');
const inboundCfg = require('../config/resendInboundConfig');
const { mkLabels } = require('../constants/foreignWorkerEnums');

const MAX_CLAIMS_PER_DAY = 5;

const svc = (req) => new ForeignWorkersService(req.app.locals.db);

exports.requireAdmin = (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  return res.status(403).json({ success: false, code: 'NOT_ADMIN', message: 'Admin only.' });
};

exports.list = async (req, res) => {
  try {
    const items = await svc(req).list(req.user);
    return res.json({ success: true, items, labels: mkLabels() });
  } catch (err) {
    console.error('[foreignWorkers] list failed:', err.message);
    return res.status(500).json({ success: false, message: 'Грешка при вчитување.' });
  }
};

exports.requestContact = async (req, res) => {
  const user = req.user;
  if (!user?.email) {
    return res.status(400).json({ success: false, code: 'NO_EMAIL', message: 'Вашиот профил нема е-пошта на која да го испратиме контактот.' });
  }
  const s = svc(req);
  try {
    if (user.role !== 'admin' && (await s.claimsInLastDay(user._id)) >= MAX_CLAIMS_PER_DAY) {
      return res.status(429).json({ success: false, code: 'DAILY_LIMIT', message: `Можете да побарате најмногу ${MAX_CLAIMS_PER_DAY} контакти дневно.` });
    }

    const listing = await s.claim(req.params.id, user, req.body?.note);
    if (!listing) {
      return res.status(409).json({ success: false, code: 'NOT_AVAILABLE', message: 'Овој оглас е веќе преземен или не постои.' });
    }

    // Deliver the contact. If the email fails, release the claim so it's not lost.
    const t = emails.contactReleased(listing, user);
    const sent = await emailService.sendEmail(user.email, t.subject, t.html, {
      from: inboundCfg.FROM,
      replyTo: listing.contact?.email || undefined,
    });
    if (sent && sent.success === false) {
      await s.releaseClaim(listing._id, user._id);
      return res.status(502).json({ success: false, code: 'EMAIL_FAILED', message: 'Е-поштата не можеше да се испрати. Обидете се повторно.' });
    }

    // Admin copy (best-effort).
    try {
      const a = emails.adminContactReleased(listing, user);
      await emailService.sendEmail(inboundCfg.NOTIFY_EMAIL, a.subject, a.html, { from: inboundCfg.FROM });
    } catch (e) {
      console.warn('[foreignWorkers] admin copy failed:', e.message);
    }

    return res.json({ success: true, item: ForeignWorkersService.publicView(listing, user) });
  } catch (err) {
    console.error('[foreignWorkers] request-contact failed:', err.message);
    try { await s.releaseClaim(req.params.id, user._id); } catch { /* ignore */ }
    return res.status(500).json({ success: false, message: 'Грешка. Обидете се повторно.' });
  }
};

exports.adminSetStatus = async (req, res) => {
  try {
    const doc = await svc(req).setStatus(req.params.id, req.body?.status);
    if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
    return res.json({ success: true, item: ForeignWorkersService.publicView(doc, req.user) });
  } catch (err) {
    if (err.code === 'INVALID_STATUS') return res.status(400).json({ success: false, message: err.message });
    console.error('[foreignWorkers] status failed:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.adminImport = async (req, res) => {
  const resend = emailService.getResendClient();
  if (!resend) return res.status(503).json({ success: false, message: 'Resend not configured' });
  const days = Math.min(Math.max(parseInt(req.body?.days || '15', 10) || 15, 1), 60);
  try {
    const result = await foreignWorkerIngest.importFromSentLog(req.app.locals.db, resend, { days });
    return res.json({ success: true, days, ...result });
  } catch (err) {
    console.error('[foreignWorkers] import failed:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};
