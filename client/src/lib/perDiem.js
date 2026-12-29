import { getCountry } from '../config/perDiemRates';

/**
 * Дневници за службено патување во странство — pure engine, runs in the browser.
 * Уредба за издатоците за службени патувања и селидби во странство: percentages чл. 10,
 * number of дневници чл. 11, borders / flights / several countries чл. 13.
 * Amounts per country: config/perDiemRates.js.
 */

/**
 * Чл. 11 can be read two ways for what is left after the full 24-hour periods:
 *   'half' — over 8 h is always half a дневница (used here)
 *   'full' — over 12 h is a whole one
 */
export const REMAINDER_RULE = 'half';

const LONG_STAY_HOURS = 30 * 24;
export const ACCOMMODATION = [
  { key: 'hotel', label: 'Има сметка за хотел', percent: 50, ref: 'чл. 10 ал. 1' },
  { key: 'hosted', label: 'Сместувањето го плаќа друг (домаќин, организатор)', percent: 50, ref: 'чл. 10 ал. 1' },
  { key: 'hostedFood', label: 'И сместувањето и храната ги плаќа друг', percent: 20, ref: 'чл. 10 ал. 2' },
  { key: 'none', label: 'Нема сметка за хотел и никој друг не плаќа', percent: 100, ref: 'толкување на чл. 10' },
  { key: 'trainingLong', label: 'Обука или семинар над 30 дена, трошоците ги плаќа друг', percent: 5, ref: 'чл. 10 ал. 3', minDays: 30 },
  { key: 'fairLong', label: 'Саем или промоција над 30 дена, трошоците ги плаќа друг', percent: 50, ref: 'чл. 10 ал. 4', minDays: 30 },
];
export const getAccommodation = (key) => ACCOMMODATION.find((a) => a.key === key) || ACCOMMODATION[0];

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/** „2027-01-11T08:00" → hours. Read as UTC so a clock change never adds or drops an hour. */
const toHours = (s) => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s || '') ? Date.parse(`${s}:00Z`) / 3600000 : NaN);

export function countUnits(hours, rule = REMAINDER_RULE) {
  if (!(hours > 8)) return 0;
  if (hours <= 24) return hours > 12 ? 1 : 0.5;
  const full = Math.floor(hours / 24);
  const rest = hours - full * 24;
  if (rest <= 8) return full;
  return full + (rule === 'full' && rest > 12 ? 1 : 0.5);
}

/**
 * Чл. 13: only stays over 12 h count on their own. A shorter one joins the next long stay
 * (the last ones join the previous). If none is over 12 h, the longest counts for all.
 */
function mergeShortStays(stays, end) {
  const long = stays.filter((s) => s.to - s.from > 12);
  if (!long.length) {
    const longest = stays.reduce((a, b) => (b.to - b.from >= a.to - a.from ? b : a));
    return [{ ...longest, from: 0, to: end }];
  }
  return long.map((s, i) => ({ ...s, from: i ? long[i - 1].to : 0, to: i === long.length - 1 ? end : s.to }));
}

/** Each 24-hour block from departure (and the remainder) → the stay with most hours in it. */
function unitsPerStay(stays, hours) {
  const units = stays.map(() => 0);
  const total = countUnits(hours);
  for (let start = 0, given = 0; given < total; start += 24) {
    const end = Math.min(start + 24, hours);
    const share = Math.min(1, total - given);
    const inBlock = stays.map((s) => Math.min(s.to, end) - Math.max(s.from, start));
    units[inBlock.lastIndexOf(Math.max(...inBlock))] += share;
    given += share;
  }
  return units;
}

/**
 * @param {{ departure, returnAt, stays: [{ countryId, placeId, arrival, accommodation }], fx, paidMkd }} input
 *   times „YYYY-MM-DDTHH:mm"; the first stay starts at departure; fx = denars per one unit.
 */
export function calculatePerDiem({ departure, returnAt, stays = [], fx = {}, paidMkd = 0 }) {
  const empty = { errors: [], incomplete: false, hours: null, units: 0, unitsAlt: 0, lines: [], totals: [], totalMkd: null, excessMkd: 0 };
  const start = toHours(departure);
  const hours = toHours(returnAt) - start;
  if (!Number.isFinite(hours) || !stays.length || stays.some((s) => !getCountry(s.countryId))) return { ...empty, incomplete: true };
  if (hours <= 0) return { ...empty, errors: ['Враќањето мора да биде по поаѓањето.'] };

  const from = stays.map((s, i) => (i ? toHours(s.arrival) - start : 0));
  const errors = [];
  stays.forEach((s, i) => {
    const { name } = getCountry(s.countryId);
    if (!i) return;
    if (!Number.isFinite(from[i])) errors.push(`Внесете кога сте влегле во: ${name}.`);
    else if (from[i] <= from[i - 1]) errors.push(`Влегувањето во ${name} мора да биде по претходното.`);
    else if (from[i] >= hours) errors.push(`Влегувањето во ${name} мора да биде пред враќањето.`);
  });
  if (errors.length) return { ...empty, hours, errors };

  const all = stays.map((s, i) => ({ ...s, from: from[i], to: i + 1 < stays.length ? from[i + 1] : hours }));
  all.forEach((s) => {
    const acc = getAccommodation(s.accommodation);
    if (acc.minDays && s.to - s.from <= LONG_STAY_HOURS) {
      errors.push(`„${acc.label}" важи само за престој подолг од ${acc.minDays} дена (${getCountry(s.countryId).name}). Изберете друга опција.`);
    }
  });
  if (errors.length) return { ...empty, hours, errors };

  const merged = mergeShortStays(all, hours);
  const perStay = unitsPerStay(merged, hours);
  const lines = merged.map((s, i) => {
    const country = getCountry(s.countryId);
    const place = country.places.find((p) => p.id === s.placeId) || country.places[country.places.length - 1];
    const { percent } = getAccommodation(s.accommodation);
    return {
      countryId: s.countryId, placeId: place.id, accommodation: s.accommodation, units: perStay[i],
      rate: place.amount, currency: country.currency, percent, amount: round2((perStay[i] * place.amount * percent) / 100),
    };
  }).filter((l) => l.units > 0);

  const totals = [];
  lines.forEach((l) => {
    const t = totals.find((x) => x.currency === l.currency);
    if (t) t.amount = round2(t.amount + l.amount);
    else totals.push({ currency: l.currency, amount: l.amount });
  });
  const totalMkd = totals.every((t) => fx[t.currency] > 0) ? round2(totals.reduce((sum, t) => sum + t.amount * fx[t.currency], 0)) : null;
  return {
    ...empty, hours, units: countUnits(hours), unitsAlt: countUnits(hours, 'full'), lines, totals, totalMkd,
    excessMkd: totalMkd !== null && paidMkd > totalMkd ? round2(paidMkd - totalMkd) : 0,
  };
}
