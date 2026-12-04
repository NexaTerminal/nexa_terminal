/**
 * Gross ↔ net salary for North Macedonia (pure functions, runs in the browser — nothing is sent).
 * Rates for July–December 2026 (УЈП; Сл. весник 148/2026): ПИО 19.9%, health 7.5%,
 * unemployment 0.1%, injury 0.5% (= 28% of gross). Personal income tax 10% on
 * (gross − contributions − personal exemption). Contribution base capped at 16 × average salary.
 * Every amount is rounded to the denar, item by item, like the payroll forms (МПИН).
 */
// When these change, check the copy in data/publicTools.js (it avoids yearly numbers on purpose).
export const PARAMS = {
  period: 'јули – декември 2026',
  avgSalary: 69141,        // average gross salary used for the contribution base cap
  exemption: 10932,        // monthly personal exemption (лично ослободување), 2026
  minGross: 38507,         // minimum wage, gross
  minNet: 26046,           // minimum wage, net
  pitRate: 0.1,
  eurMkd: 61.5,
};
export const CONTRIBUTIONS = [
  { key: 'pio', rate: 0.199, label: 'Пензиско и инвалидско осигурување (ПИО)', short: 'Пензиско (ПИО)', to: 'Фонд на ПИО — за Вашата и сегашните пензии' },
  { key: 'health', rate: 0.075, label: 'Здравствено осигурување', short: 'Здравствено', to: 'Фонд за здравство — лекар, болница, боледување' },
  { key: 'unemp', rate: 0.001, label: 'Осигурување во случај на невработеност', short: 'Невработеност', to: 'Агенција за вработување — надоместок ако останете без работа' },
  { key: 'injury', rate: 0.005, label: 'Дополнителен придонес за повреда на работа и професионално заболување', short: 'Повреда на работа', to: 'Фонд за здравство — повреди и професионални болести' },
];

export function fromGross(gross) {
  const g = Math.max(0, Math.round(gross || 0));
  const base = Math.min(g, PARAMS.avgSalary * 16);
  const items = CONTRIBUTIONS.map((c) => ({ ...c, amount: Math.round(base * c.rate) }));
  const contributions = items.reduce((s, c) => s + c.amount, 0);
  const taxBase = Math.max(0, g - contributions - PARAMS.exemption);
  const tax = Math.round(taxBase * PARAMS.pitRate);
  const net = g - contributions - tax;
  return { gross: g, base, capped: g > base, items, contributions, afterContrib: g - contributions, taxBase, tax, net };
}

/** Smallest gross that gives at least `net` (binary search over the exact rounding rules). */
export function fromNet(net) {
  const n = Math.max(0, Math.round(net || 0));
  let lo = n; let hi = Math.max(n * 3, 1000);
  while (fromGross(hi).net < n) hi *= 2;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (fromGross(mid).net < n) lo = mid + 1; else hi = mid;
  }
  return fromGross(lo);
}
