/**
 * Данок на добивка — calculation engine. Pure, no I/O.
 * Закон за данокот на добивка, пречистен текст „Сл. весник на РСМ" 199/2023
 * (UJP: важи од 25.09.2023, no later amendments as of Dec 2026).
 *
 *   1. Финансиски резултат        = приходи − расходи (Биланс на успех)       чл. 7
 *   2. + непризнаени расходи                                                   чл. 8, 9
 *   3. − намалувања на основата: дивиденди (чл. 18), пренесена загуба (чл. 19),
 *        реинвестирана добивка (чл. 28) — never below zero
 *   4. Данок = 10% × основа                                                    чл. 2
 *   5. − намалување на пресметаниот данок (фискални апарати чл. 30, странски данок чл. 37)
 *   6. − платени аконтации → доплата / повраток                                чл. 41
 *   Next year's monthly advance ≈ данок / 12 (+ retail price growth)           чл. 40
 *
 * A negative step-2 result is the tax loss: it can be carried forward for up to
 * 3 years, with UJP approval requested by 31 March (чл. 19).
 */

export const PROFIT_TAX_RATE = 10;          // %
export const REPRESENTATION_SHARE = 90;     // % non-recognised, чл. 9 т. 8
export const DONATIONS_CAP = 5;             // % of total income, чл. 9 т. 9
export const SPONSORSHIP_CAP = 3;           // % of total income, чл. 9 т. 10
export const SMALL_EXEMPT_LIMIT = 3000000;  // MKD, чл. 32
export const SMALL_OPTION_LIMIT = 6000000;  // MKD, чл. 33
export const TOTAL_INCOME_RATE = 1;         // %, чл. 34

const pos = (n) => (Number.isFinite(n) && n > 0 ? n : 0);

/**
 * @param {object} i  all amounts in MKD (numbers)
 *   income, expenses                       — from the income statement
 *   representation, donations, sponsorships — the full amounts booked as expense
 *   fines, unrelated, otherNonRecognised   — non-recognised in full
 *   dividends, lossCarryForward, reinvested — reductions of the base
 *   taxCredit                              — reductions of the computed tax
 *   advancesPaid                           — monthly advances paid during the year
 */
export function calculateProfitTax(i) {
  const income = pos(i.income);
  const expenses = pos(i.expenses);
  const result = income - expenses;

  const nonRecognised = [
    { key: 'representation', label: `Репрезентација (${REPRESENTATION_SHARE}%)`, ref: 'чл. 9 т. 8',
      booked: pos(i.representation), amount: pos(i.representation) * REPRESENTATION_SHARE / 100 },
    { key: 'donations', label: `Донации над ${DONATIONS_CAP}% од приходот`, ref: 'чл. 9 т. 9',
      booked: pos(i.donations), amount: pos(pos(i.donations) - income * DONATIONS_CAP / 100) },
    { key: 'sponsorships', label: `Спонзорства над ${SPONSORSHIP_CAP}% од приходот`, ref: 'чл. 9 т. 10',
      booked: pos(i.sponsorships), amount: pos(pos(i.sponsorships) - income * SPONSORSHIP_CAP / 100) },
    { key: 'fines', label: 'Казни, пенали и казнени камати', ref: 'чл. 9 т. 14',
      booked: pos(i.fines), amount: pos(i.fines) },
    { key: 'unrelated', label: 'Трошоци неповрзани со дејноста / лични', ref: 'чл. 9 т. 1',
      booked: pos(i.unrelated), amount: pos(i.unrelated) },
    { key: 'other', label: 'Други непризнаени расходи', ref: 'чл. 8, 9',
      booked: pos(i.otherNonRecognised), amount: pos(i.otherNonRecognised) },
  ];
  const nonRecognisedTotal = nonRecognised.reduce((s, x) => s + x.amount, 0);
  const baseBefore = result + nonRecognisedTotal;

  // Reductions only apply to a positive base, in this order, never below zero.
  let remaining = pos(baseBefore);
  const reductions = [
    { key: 'dividends', label: 'Приходи од дивиденди (веќе оданочени)', ref: 'чл. 18', claimed: pos(i.dividends) },
    { key: 'loss', label: 'Пренесена даночна загуба (до 3 години)', ref: 'чл. 19', claimed: pos(i.lossCarryForward) },
    { key: 'reinvested', label: 'Реинвестирана добивка', ref: 'чл. 28', claimed: pos(i.reinvested) },
  ].map((r) => {
    const used = Math.min(r.claimed, remaining);
    remaining -= used;
    return { ...r, used };
  });

  const base = remaining;
  const taxComputed = base * PROFIT_TAX_RATE / 100;
  const creditUsed = Math.min(pos(i.taxCredit), taxComputed);
  const tax = taxComputed - creditUsed;
  const advancesPaid = pos(i.advancesPaid);
  const balance = tax - advancesPaid; // > 0 доплата, < 0 повраток / пребивање

  // Small-company regime (чл. 31–34) — informative comparison only.
  let smallCompany = null;
  if (income > 0 && income <= SMALL_EXEMPT_LIMIT) {
    smallCompany = { regime: 'exempt', totalIncomeTax: 0 };
  } else if (income > SMALL_EXEMPT_LIMIT && income <= SMALL_OPTION_LIMIT) {
    smallCompany = { regime: 'option', totalIncomeTax: income * TOTAL_INCOME_RATE / 100 };
  }

  return {
    income,
    expenses,
    result,
    nonRecognised,
    nonRecognisedTotal,
    baseBefore,
    taxLoss: baseBefore < 0 ? -baseBefore : 0,
    reductions,
    base,
    taxComputed,
    creditUsed,
    tax,
    effectiveRate: result > 0 ? (tax / result) * 100 : null,
    advancesPaid,
    balance,
    monthlyAdvance: tax / 12,
    smallCompany,
  };
}
