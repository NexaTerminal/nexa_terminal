// Public НБРМ middle rates for the дневници calculator (/alatki/dnevnici-stranstvo).
//
// Mounted BEFORE CSRF (no auth), like the other /api/public/* routes. Read-only, takes
// no parameters and stores nothing; the trip itself never leaves the browser.
//
//   GET / → { success, date, rates: { EUR, USD, GBP, CHF, AUD, CAD } }  denars per ONE unit
const express = require('express');
const rateLimit = require('express-rate-limit');
const { fetchLatestRates } = require('../chatbot/nbrmRates');

const router = express.Router();
const CODES = ['EUR', 'USD', 'GBP', 'CHF', 'AUD', 'CAD'];
const limiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false, message: { success: false } });

router.get('/', limiter, async (req, res) => {
  const latest = await fetchLatestRates();
  const rates = {};
  CODES.forEach((code) => {
    const row = latest?.byCode?.[code];
    if (row?.rate > 0) rates[code] = row.rate / row.nomin;
  });
  if (!Object.keys(rates).length) return res.status(503).json({ success: false });
  res.set('Cache-Control', 'public, max-age=3600');
  res.json({ success: true, date: latest.date, rates });
});

module.exports = router;
