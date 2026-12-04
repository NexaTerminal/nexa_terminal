# Калкулатор: Казнена камата (чл. 266-а, 266-б, 266-в ЗОО)

Source: `Казнени-камати-со-референтни-од-НБРМ-до-31.12.2024-31.12.2026-v3-20082025.xlsx`
(half-year NBRM reference rates 2010-H1 … 2026-H2, plus the 2020 state-of-emergency decree:
4 / 5 pp instead of 8 / 10 pp for 03.04.2020–30.06.2020).

## Legal model
- Rate per half-year = NBRM reference rate valid on the last day of the previous half-year
  (published 2 Jan / 1 Jul) + **10 pp** (trader↔trader, trader↔public-law body) or **+8 pp**
  (at least one party not a trader; also all other obligations, чл. 266-б).
- Simple decursive interest on principal, no compounding (266-в(1)).
- Interest = principal × rate × days / 36500 (36600 in a leap year) — computed per segment, so
  periods > 1 year are the same as the "years" formula (266-в(2)).
- Interest stops when accrued unpaid interest reaches the principal (266-а(8)).
- Day count: half-open [from, to) — same as the Excel (01.01–01.07 = 181 days). The payment day /
  end day is not counted, so a payment never double-counts a day.

## Scope (v1)
- MKD only (EUR/Euribor 266-а(2) not in data → note in UI).
- Statutory rate only (no contractual +50% rate).

## Design
- **Pure client-side**, nothing stored in MongoDB.
- `client/src/config/penaltyInterestRates.js` — the rate table + 12 `null` placeholder
  half-years (2027-H1 … 2032-H2). Martin updates these by hand each 2 Jan / 1 Jul.
- Admin-only: when a needed half-year is `null`, admin sees an input; value saved in browser
  localStorage (`nexa.penaltyRates.overrides`) — a temporary bridge until the code is updated.
  Non-admins get a clear "стапката за … уште не е објавена" message.
- `client/src/lib/penaltyInterest.js` — engine: debts[] + payments[] + endDate + party +
  allocation → per-debt segment rows + totals.
  - Many debts (invoices), each with its own start date.
  - Payments: applied on their date; to a chosen debt, or automatically oldest-first.
  - Allocation toggle: „прво главнина" (default, as Martin's example) or
    „прво камата" (statutory order costs → interest → principal).
  - Overpayment reported.
- Page `/terminal/kalkulatori/kaznena-kamata` (TerminalShell), live results, print.
- Nav: „Калкулатори → Казнена камата" under Администрација (SMB) and Алатки (Pro), + Header.

## Todo
- [x] Decode Excel; verify 2026 rates (NBRM: 4% through May 2026, 4.25% from June 2026)
- [x] Rates config + placeholders (`client/src/config/penaltyInterestRates.js`)
- [x] Engine + node test (`client/src/lib/penaltyInterest.js`)
- [x] Page + CSS module (`client/src/pages/terminal/calculators/`)
- [x] Route + nav (App.js, nav.js SMB+Pro, Header.js, Sidebar `calc` icon)
- [x] Build passes
- [ ] Visual check in browser (extension wasn't connected)

## Review
- Engine == Excel to the denar: 100 000 MKD, 01.01–01.07.2020, merchant → 4 733,61 (incl. covid rows).
- Martin's example (10 000 from 01.01.2025, 3 000 paid 31.12.2025, to 01.07.2026, merchant):
  771,11 + 769,60 + 2,94 (7 000 × 1 day) + 485,97 = 2 029,63 interest; total owed 9 029,63.
- Cap (266-а ст. 8): 1 000 from 2010, non-merchant → interest stops at 1 000 on 16.05.2018.
- Paste parser handles Excel rows („Фактура 12/2025 ⇥ 10.000 ⇥ 15.01.2025"), MK number formats.

---

# Калкулатор: Данок на добивка (added Dec 3 2026)

Source: Закон за данокот на добивка, пречистен текст 199/2023 (`server/accounting sources/`).
UJP (ujp.gov.mk/mk/regulativa/opis/295) lists 199/2023, важи од 25.09.2023, as the latest — no later amendments.

Scope (Martin): simple guided version, inside Калкулатори only.
- Engine `client/src/lib/profitTax.js`: result (чл. 7) + non-recognised (чл. 8–9: repr. 90%, donations >5%,
  sponsorships >3%, fines, unrelated, other) − reductions (dividends чл. 18, loss чл. 19, reinvested чл. 28, floor 0)
  → 10% (чл. 2) − tax credit (чл. 30, 37) − advances → доплата/повраток (чл. 41); monthly advance tax/12 (чл. 40).
  Tax loss note (3 yrs, UJP by 31 March); small-company note (≤3M exempt чл. 32; 3–6M option 1% чл. 33–34).
- Page `/terminal/kalkulatori/danok-na-dobivka`; shared `lib/moneyInput.js` + `calculators/Calculator.module.css`.
- Tests: 12.5M/10.8M + repr 200k + don 700k + spons 300k + fines 20k − adv 150k → base 1,975,000, tax 197,500,
  доплата 47,500 ✓; loss and reductions-exceed-base cases ✓. Build ✓. Visual check pending (no browser).
