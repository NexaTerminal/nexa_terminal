/**
 * Money helpers for the calculators — MK number formats in, MK format out.
 */

/** „10.000", „10 000,50", „10000.5", „1,234,567.89" → number (0 if empty/invalid). */
export function parseAmount(raw) {
  let s = String(raw ?? '').replace(/[\s ]/g, '').replace(/ден\.?|мкд|mkd/gi, '');
  if (!s) return 0;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot > -1 && lastComma > -1) {
    const dec = lastDot > lastComma ? '.' : ',';
    s = s.split(dec === '.' ? ',' : '.').join('').replace(dec, '.');
  } else if (lastComma > -1) {
    s = /,\d{1,2}$/.test(s) && s.split(',').length === 2 ? s.replace(',', '.') : s.replace(/,/g, '');
  } else if (lastDot > -1) {
    if (!(/\.\d{1,2}$/.test(s) && s.split('.').length === 2)) s = s.replace(/\./g, '');
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Chrome ships no Macedonian locale and falls back to „1,234.50"; de-DE has the same format as MK.
const money = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1234.5 → „1.234,50" */
export const fmtMoney = (n) => money.format(Math.round(((Number(n) || 0) + Number.EPSILON) * 100) / 100);
