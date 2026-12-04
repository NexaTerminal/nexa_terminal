/**
 * NBRM reference rates for statutory penalty interest (казнена камата),
 * чл. 266-а ЗОО. Source: the NBRM decisions published on
 * https://www.nbrm.mk/ns-newsarticle-odluka-za-referentna-kamatna-stapka-za-presmetuvane-na-stapkata-na-kaznena-kamata.nspx
 * (imported from the „Казнени камати со референтни од НБРМ" Excel, v3).
 *
 * Each segment starts on `from` and runs until the next segment's `from`.
 * `ref` is the reference rate (in %) that APPLIES during that half-year —
 * i.e. the rate valid on the last day of the previous half-year, published by
 * NBRM on 2 January / 1 July.
 *
 * ── HOW TO UPDATE (every 2 January and 1 July) ──────────────────────────────
 *   Replace the next `ref: null` below with the published rate, e.g.
 *     { from: '2027-01-01', ref: 4.25 },
 *   and add a couple more placeholders at the end when they run low.
 *   Until the code is updated, an admin can enter the rate on the calculator
 *   page; it is kept only in that admin's browser (localStorage).
 *
 * `covid: true` — Уредба со законска сила за време на вонредна состојба
 * (03.04.2020 – 30.06.2020): reference rate + 4 pp / + 5 pp instead of + 8 / + 10.
 */
export const PENALTY_RATE_SEGMENTS = [
  { from: '2010-01-01', ref: 8.5 },
  { from: '2010-07-01', ref: 5.0 },
  { from: '2011-01-01', ref: 4.0 },
  { from: '2011-07-01', ref: 4.0 },
  { from: '2012-01-01', ref: 4.0 },
  { from: '2012-07-01', ref: 3.75 },
  { from: '2013-01-01', ref: 3.75 },
  { from: '2013-07-01', ref: 3.5 },
  { from: '2014-01-01', ref: 3.25 },
  { from: '2014-07-01', ref: 3.25 },
  { from: '2015-01-01', ref: 3.25 },
  { from: '2015-07-01', ref: 3.25 },
  { from: '2016-01-01', ref: 3.25 },
  { from: '2016-07-01', ref: 4.0 },
  { from: '2017-01-01', ref: 3.75 },
  { from: '2017-07-01', ref: 3.25 },
  { from: '2018-01-01', ref: 3.25 },
  { from: '2018-07-01', ref: 3.0 },
  { from: '2019-01-01', ref: 2.5 },
  { from: '2019-07-01', ref: 2.25 },
  { from: '2020-01-01', ref: 2.25 },
  { from: '2020-04-03', ref: 1.75, covid: true },
  { from: '2020-06-01', ref: 1.5, covid: true },
  { from: '2020-07-01', ref: 1.5 },
  { from: '2021-01-01', ref: 1.5 },
  { from: '2021-07-01', ref: 1.25 },
  { from: '2022-01-01', ref: 1.25 },
  { from: '2022-07-01', ref: 2.0 },
  { from: '2023-01-01', ref: 4.75 },
  { from: '2023-07-01', ref: 6.0 },
  { from: '2024-01-01', ref: 6.3 },
  { from: '2024-07-01', ref: 6.3 },
  { from: '2025-01-01', ref: 5.55 },
  { from: '2025-07-01', ref: 5.35 },
  { from: '2026-01-01', ref: 4.0 },
  { from: '2026-07-01', ref: 4.25 },
  // ── Placeholders — fill in as NBRM publishes (2 Jan / 1 Jul) ──
  { from: '2027-01-01', ref: null },
  { from: '2027-07-01', ref: null },
  { from: '2028-01-01', ref: null },
  { from: '2028-07-01', ref: null },
  { from: '2029-01-01', ref: null },
  { from: '2029-07-01', ref: null },
  { from: '2030-01-01', ref: null },
  { from: '2030-07-01', ref: null },
  { from: '2031-01-01', ref: null },
  { from: '2031-07-01', ref: null },
  { from: '2032-01-01', ref: null },
  { from: '2032-07-01', ref: null },
];

/** Percentage points added to the reference rate (чл. 266-а ст. 1). */
export const PENALTY_SPREADS = {
  merchant:    { standard: 10, covid: 5 }, // трговец ↔ трговец / лице на јавното право
  nonMerchant: { standard: 8,  covid: 4 }, // барем едното лице не е трговец (+ чл. 266-б)
};

/** First day we have data for, and the day after the last placeholder. */
export const PENALTY_DATA_START = '2010-01-01';
export const PENALTY_DATA_END = '2033-01-01';
