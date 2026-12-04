/**
 * Казнена камата — calculation engine (чл. 266-а, 266-б, 266-в ЗОО). Pure, no I/O.
 *
 *  • Simple decursive interest on the principal, never compounded (266-в ст. 1).
 *  • interest = principal × rate × days / 36500 (36600 in a leap year), computed
 *    per segment, so long periods equal the "years" formula (266-в ст. 2–3).
 *  • Rate = NBRM reference rate for the half-year + 10 pp (merchants) / + 8 pp.
 *  • Interest stops once the accrued, unpaid interest reaches the principal (266-а ст. 8).
 *  • Days are counted on half-open intervals [from, to): the start day counts,
 *    the payment / end day does not — 01.01–01.07 = 181 days, as in the NBRM table.
 *
 * Many debts (e.g. invoices), each with its own start date; many payments, each
 * applied on its date to a chosen debt or automatically to the oldest one.
 */
import {
  PENALTY_RATE_SEGMENTS,
  PENALTY_SPREADS,
  PENALTY_DATA_START,
  PENALTY_DATA_END,
} from '../config/penaltyInterestRates';

const DAY = 86400000;
const EPS = 1e-9;

export const toDayNum = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  return Number.isNaN(t) ? null : Math.round(t / DAY);
};
export const fromDayNum = (n) => new Date(n * DAY).toISOString().slice(0, 10);
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const yearOf = (n) => new Date(n * DAY).getUTCFullYear();

/** Segments resolved against admin overrides ({ 'YYYY-MM-DD': number }). */
export function resolveSegments(overrides = {}) {
  return PENALTY_RATE_SEGMENTS.map((s, i) => {
    const next = PENALTY_RATE_SEGMENTS[i + 1];
    const override = overrides[s.from];
    const ref = s.ref ?? (Number.isFinite(override) ? override : null);
    return {
      ...s,
      ref,
      fromOverride: s.ref == null && ref != null,
      start: toDayNum(s.from),
      end: toDayNum(next ? next.from : PENALTY_DATA_END),
    };
  });
}

/**
 * @param {object}   input
 * @param {Array}    input.debts     [{ id, label, amount, from }]   from = date interest runs from
 * @param {Array}    input.payments  [{ id, amount, date, debtId? }] debtId '' = automatic
 * @param {string}   input.endDate   calculate up to (not including) this day
 * @param {'merchant'|'nonMerchant'} input.party
 * @param {'principalFirst'|'interestFirst'} input.allocation
 * @param {object}   [input.overrides] admin-entered rates, keyed by segment `from`
 */
export function calculatePenaltyInterest({
  debts = [],
  payments = [],
  endDate,
  party = 'merchant',
  allocation = 'principalFirst',
  overrides = {},
}) {
  const errors = [];
  const warnings = [];
  const end = toDayNum(endDate);
  const dataStart = toDayNum(PENALTY_DATA_START);
  const dataEnd = toDayNum(PENALTY_DATA_END);
  const spreads = PENALTY_SPREADS[party] || PENALTY_SPREADS.merchant;

  if (end == null) errors.push('Внесете датум „Пресметај до".');

  const ds = debts
    .map((d, idx) => ({
      id: d.id,
      label: (d.label || '').trim() || `Долг ${idx + 1}`,
      amount: Number(d.amount) || 0,
      start: toDayNum(d.from),
      from: d.from,
      idx,
    }))
    .filter((d) => d.amount > 0 && d.start != null);

  if (!ds.length) errors.push('Внесете барем еден долг (износ и датум).');
  ds.forEach((d) => {
    if (d.start < dataStart) errors.push(`${d.label}: нема референтни стапки пред 01.01.2010.`);
  });
  if (end != null && end > dataEnd) errors.push('Датумот „Пресметај до" е предалеку во иднината.');
  if (errors.length) return { ok: false, errors, warnings, missing: [] };

  // Running state per debt.
  const state = ds.map((d) => ({
    ...d,
    principal: d.amount,
    unpaidInterest: 0,
    interestAccrued: 0,
    interestPaid: 0,
    principalPaid: 0,
    capped: null, // first date the 266-а(8) cap was hit
    rows: [],
    events: [],
  }));
  const byStart = [...state].sort((a, b) => a.start - b.start || a.idx - b.idx);

  const ps = payments
    .map((p, idx) => ({
      id: p.id,
      amount: Number(p.amount) || 0,
      day: toDayNum(p.date),
      date: p.date,
      debtId: p.debtId || '',
      idx,
    }))
    .filter((p) => p.amount > 0 && p.day != null)
    .sort((a, b) => a.day - b.day || a.idx - b.idx);

  ps.filter((p) => p.day > end).forEach((p) =>
    warnings.push(`Уплатата од ${fmtDate(p.date)} е по датумот „Пресметај до" и не е земена предвид.`));
  const active = ps.filter((p) => p.day <= end);

  const segments = resolveSegments(overrides);
  const firstStart = Math.min(...state.map((d) => d.start));

  // Breakpoints: debt starts, payment dates, segment and year boundaries, end.
  const points = new Set([end]);
  state.forEach((d) => d.start < end && points.add(d.start));
  active.forEach((p) => points.add(Math.max(p.day, firstStart)));
  segments.forEach((s) => s.start > firstStart && s.start < end && points.add(s.start));
  const sorted = [...points].filter((t) => t >= firstStart && t <= end).sort((a, b) => a - b);

  const missing = new Set();
  let overpayment = 0;
  let pi = 0;

  const take = (d, kind, amt) => {
    if (amt <= EPS) return 0;
    if (kind === 'interest') {
      const x = Math.min(amt, d.unpaidInterest);
      d.unpaidInterest -= x; d.interestPaid += x;
      return x;
    }
    const x = Math.min(amt, d.principal);
    d.principal -= x; d.principalPaid += x;
    return x;
  };

  const applyPayment = (p) => {
    let left = p.amount;
    const target = p.debtId ? state.find((d) => d.id === p.debtId) : null;
    const order = target ? [target, ...byStart.filter((d) => d !== target)] : byStart;
    const log = new Map();
    const note = (d, kind, x) => {
      if (x <= EPS) return;
      const e = log.get(d) || { toInterest: 0, toPrincipal: 0 };
      e[kind === 'interest' ? 'toInterest' : 'toPrincipal'] += x;
      log.set(d, e);
    };

    if (allocation === 'interestFirst') {
      // Statutory order, debt by debt: interest, then principal.
      for (const d of order) {
        let x = take(d, 'interest', left); left -= x; note(d, 'interest', x);
        x = take(d, 'principal', left); left -= x; note(d, 'principal', x);
      }
    } else {
      // Payments cover the invoices first (oldest first), then the interest.
      for (const d of order) { const x = take(d, 'principal', left); left -= x; note(d, 'principal', x); }
      for (const d of order) { const x = take(d, 'interest', left); left -= x; note(d, 'interest', x); }
    }
    log.forEach((e, d) => d.events.push({ date: p.date, amount: p.amount, ...e }));
    if (left > EPS) overpayment += left;
  };

  for (let i = 0; i < sorted.length; i++) {
    const t = sorted[i];
    while (pi < active.length && Math.max(active[pi].day, firstStart) === t) applyPayment(active[pi++]);
    const next = sorted[i + 1];
    if (next == null) break;

    const seg = segments.find((s) => s.start <= t && t < s.end);
    const days = next - t;
    const yearDays = isLeap(yearOf(t)) ? 366 : 365;
    const spread = seg?.covid ? spreads.covid : spreads.standard;

    for (const d of state) {
      if (d.start > t || d.principal <= EPS) continue;
      if (!seg || seg.ref == null) { missing.add(seg ? seg.from : fromDayNum(t)); continue; }
      const rate = seg.ref + spread;
      const raw = (d.principal * rate * days) / (yearDays * 100);
      const room = d.principal - d.unpaidInterest; // 266-а ст. 8
      const interest = Math.max(0, Math.min(raw, room));
      const hitCap = raw > room + EPS;
      if (hitCap && !d.capped) {
        const perDay = (d.principal * rate) / (yearDays * 100);
        d.capped = fromDayNum(t + Math.ceil(Math.max(room, 0) / perDay));
      }
      d.unpaidInterest += interest;
      d.interestAccrued += interest;

      const last = d.rows[d.rows.length - 1];
      if (last && last.toDay === t && Math.abs(last.base - d.principal) < EPS
          && last.rate === rate && last.yearDays === yearDays && !last.capped && !hitCap) {
        last.toDay = next; last.days += days; last.interest += interest;
      } else {
        d.rows.push({
          fromDay: t, toDay: next, days, base: d.principal, ref: seg.ref, spread, rate,
          yearDays, interest, capped: hitCap, covid: !!seg.covid, override: seg.fromOverride,
        });
      }
    }
  }
  const rows = (d) => d.rows.map((r) => ({ ...r, from: fromDayNum(r.fromDay), to: fromDayNum(r.toDay) }));
  const debtsOut = state.map((d) => ({
    id: d.id,
    label: d.label,
    amount: d.amount,
    from: d.from,
    principalPaid: d.principalPaid,
    principalRemaining: d.principal,
    interestAccrued: d.interestAccrued,
    interestPaid: d.interestPaid,
    interestRemaining: d.unpaidInterest,
    capped: d.capped,
    rows: rows(d),
    events: d.events,
  }));

  const sum = (k) => debtsOut.reduce((s, d) => s + d[k], 0);
  const totals = {
    principal: sum('amount'),
    paid: active.reduce((s, p) => s + p.amount, 0),
    principalRemaining: sum('principalRemaining'),
    interestAccrued: sum('interestAccrued'),
    interestPaid: sum('interestPaid'),
    interestRemaining: sum('interestRemaining'),
    overpayment,
  };
  totals.totalOwed = totals.principalRemaining + totals.interestRemaining;

  const missingList = [...missing].sort();
  return {
    ok: missingList.length === 0,
    errors: [],
    warnings,
    missing: missingList,
    debts: debtsOut,
    totals,
  };
}

/** 'YYYY-MM-DD' → 'DD.MM.YYYY' */
export function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

/** Label for a half-year segment: '2027-01-01' → 'I полугодие 2027'. */
export function halfYearLabel(iso) {
  const [y, m] = iso.split('-');
  return `${Number(m) < 7 ? 'I' : 'II'} полугодие ${y}`;
}
