# „Колку вреди мојот бизнис?" — business valuation (/procenka-biznis)

Status: PLAN (Dec 1, 2026), extended with revenue quality, margin durability and the industry adaptive part. Nothing built. Menu: „Проверки" ▾ next to „Услуги" (the link is marked „наскоро" until it is built).

## 1. Goal
A free, no-login tool for small business owners in Macedonia. In about 12 minutes (45–50 questions, 3–4 per page) the owner gets:
- an **indicative value of the business as a range from X to Y €** with a midpoint;
- an explanation of how it was calculated;
- **what raises and what lowers the value**, with an estimated impact in €.

Same style as /test-biznis: pages, percentage progress, autosave in the browser, nothing stored.

**Honesty (mandatory):**
- „Индикативна проценка за информација — не е овластена проценка, правен, даночен ни инвестициски совет."
- For a sale, court, bank or tax purposes → a licensed appraiser.

No "certified" claims and no prices.

## 2. Methodology — three approaches + qualitative correction

This is what professional valuations of small private companies do (the CFA private company valuation reading, Damodaran on private firms).

### 2.1 Normalised earnings (the basis for everything)
- **SDE** (seller's discretionary earnings) = profit before tax + owner salary and benefits + depreciation + interest + one-off costs.
- **Normalised EBITDA** = SDE − market salary for a manager who would replace the owner. Indicative salary for Macedonia: €1,000–2,500/month, depending on size.
- **Which basis:** SDE for owner-run businesses (revenue < €500k or < 10 employees); EBITDA for larger ones.
- **Declared vs. undeclared income:** only declared earnings count. Cash outside the books is mentioned in the report as "invisible to a buyer" and lowers the confidence.

### 2.2 Approach A — market multiples (comparable transactions)
- **Value = normalised earnings × the industry multiple**, adjusted by the scorecard (2.5).
- **Base ranges per industry:** small private deals worldwide run about 2–3× SDE for the smallest and 3.5–6× EBITDA for larger firms (BizBuySell average 2.61×; DealStats median 3.5× EBITDA).
- **Adjustment for Macedonia: ×0.7** (small market, few buyers, more expensive financing). This is our assumption, stated in the methodology.
- Within an industry's range, the scorecard decides whether the business is low or high (0–100 percentile).
- **Loss-making or very young businesses** (< 2 years, EBITDA ≤ 0): a **revenue multiple** per industry instead of an earnings multiple.

### 2.3 Approach B — discounted cash flow (DCF, 5 years + terminal value)
- **Base free cash flow** = normalised EBITDA × (1 − 10% profit tax) − investments needed − change in working capital.
  - Working capital = revenue × (customer payment days + inventory days − supplier payment days) / 365.
- **Growth:**
  - Year 1 = the owner's expected growth, limited by the industry outlook and history (last 2 years) and corrected for contracts already signed.
  - It falls linearly to **2% terminal growth** by year 5.
- **Discount rate (build-up):** risk-free EUR ~3% + mature-market premium 4.2% + **country risk for North Macedonia ~4.7%** (Damodaran, January 2026, Ba3; to be checked against his live table) + **specific risk 4–14%** from the scorecard.
  - That gives **~16–26%** for a Macedonian SME, realistic for small private firms.
- **Terminal value** = FCF₆ / (r − g). Its share is limited (if > 75% of the value, a lower confidence is shown).

### 2.4 Approach C — assets (floor)
- **Net assets** = equipment at market value + inventory × 0.7 + receivables × 0.8 + cash − debts.
- **Real estate owned by the company:** shown separately at the owner's value × 0.9, as a "non-operating asset" (not mixed with operations).
- **Liquidation floor** = assets × 0.6 − debts. The lower end of the range never goes below it for a profitable business.

### 2.5 Scorecard (qualitative factors) — moves the multiple and the specific risk
About 20 factors, each −2 … +2:
- dependence on the owner;
- dependence on the largest customer (> 30% of revenue = strong minus);
- recurring and contract revenue;
- growth history and expectation;
- documented processes;
- second line of management;
- staff turnover;
- systems and software;
- brand and online presence;
- registered trademark;
- patents, designs, recipes and own software;
- licences and permits that are hard to obtain;
- quality of the location and a long lease;
- market position (leader / challenger / niche);
- pricing power;
- export share;
- regulatory and technology risk of the industry;
- legal and tax compliance (clean books);
- disputes;
- dependence on one supplier.

**Result:**
- percentile within the industry multiple range;
- specific risk premium in the DCF (4–14%);
- IP and brand as a **multiple uplift**, not a separate value (no double counting).

### 2.6 Combining the approaches into a range
**Weights by profile:**
| Profile | Multiples | DCF | Assets |
|---|---|---|---|
| Profitable, ≥ 3 years | 45% | 40% | 15% |
| Asset-heavy industries (production, transport, agro, real estate) | 35% | 35% | 30% |
| Loss-making or young | revenue multiple 50% | — (only if the plan is credible) | 50% |

**Midpoint M** = weighted average of the approaches.

**Range width:**
- base ±15%;
- + data uncertainty: answers given as ranges instead of exact figures +up to 10%, "I don't know" +up to 10%;
- + disagreement between the approaches (dispersion);
- **X = M × (1 − width), Y = M × (1 + width)**, with X never below the liquidation floor.

**Enterprise value → value of the shares (equity):** − debts + cash + real estate outside operations. Both are shown.

**Data confidence:** high, medium or low, based on how exact and complete the answers are. Shown next to the range.

### 2.7 Revenue quality and margin durability (two separate indices, Dec 1 — user's request)

These are the most important value factors for small businesses, so they get their own **indices (0–100)** that directly move the multiple and the discount rate, and are shown in the result.

**A. Revenue quality index — „колку е сигурен приходот":**
- **Customer base:** number of active customers, share of the top 1 and the top 5, a customer list held in a system (CRM/table) vs. "in my head".
- **Whose customers they are:** do they stay with the business or follow the owner? Personal relationship with the owner, the brand or the location; would they stay with a new owner; is the owner the only point of contact.
- **Contracting:** share of revenue under written contracts, average contract length, automatic renewals, subscription and maintenance contracts, signed but unrealised contracts (backlog in months of revenue).
- **Churn:** share of customers lost per year, how long the average customer stays.
- **Protection of revenue:** licences and permits that limit competition, exclusive distribution or franchise, public tenders and framework agreements, regulated activity, high switching costs for the customer (integrations, contracts, habit).
- **Seasonality and cycle:** how much revenue varies by month; dependence on tourism, construction or public money.

**B. Margin durability index — „што може да ги скрши маржите":**
- **Margins:** gross and net margin vs. the industry norm, and their trend over the last 2–3 years.
- **Suppliers:** share of the largest supplier, alternatives, exclusive or fixed prices, dependence on imports and the exchange rate.
- **Input prices:** sensitivity to energy, raw materials, fuel, rent; can price rises be passed on to customers (pricing power)?
- **Labour:** share of labour cost, shortage of staff (emigration), pressure on salaries.
- **Competition and substitutes:** new competitors, online and big chains, AI/digital substitution, low barriers to entry.
- **Regulation and contracts:** rent (lease length and renewal), concessions, legal changes that could raise costs.

**Effect:**
- revenue quality → multiple percentile (±) and specific risk in the DCF;
- margin durability → band for future margins in the DCF (lower durability → margins shrink in the projection) and the width of the range;
- both enter "what raises / lowers the value" (e.g. „Склучете годишни договори со топ 5 клиенти → +€…"; „Втор добавувач за главната суровина → +€…").

## 3. Industries (~20) — table in the data file

Each industry has:
- SDE and EBITDA multiple range (adjusted for Macedonia);
- revenue multiple for loss-makers;
- asset intensity;
- **outlook 2026–2031** (growth, AI/digital disruption, regulation), which affects growth and risk;
- typical margin, to check the inputs ("profit of 60% for a shop — check the figure").

The industries:
- retail;
- wholesale and distribution;
- online shop;
- café and restaurant;
- bakery and food production;
- light manufacturing;
- construction and trades;
- transport and logistics;
- IT services / outsourcing;
- own software (SaaS);
- marketing and creative agency (AI pressure → lower outlook);
- professional services (law, accounting, consulting);
- healthcare / dental / pharmacy;
- beauty and wellness;
- education and training;
- tourism and accommodation;
- agriculture and processing;
- real estate services;
- auto services;
- cleaning and facility services.

Labelled "индикативно, ажурирано 2026".

## 4. Questions (about 48, 3–4 per page)

**Formats:**
- a–d brackets;
- numbers with the option "approximately" (range) or "I don't know";
- multi-select where it makes sense.

Every number has a range alternative, because owners often don't know exact figures. This raises the uncertainty instead of blocking.

| Block | Questions | Examples |
|---|---|---|
| A. Basics | 6 | industry, legal form, age of the business, city, number of employees, owner's role (hours/week) |
| B. Finances | 12 | revenue last year and 2 years ago, profit before tax, owner salary and benefits, depreciation, interest, one-off costs, debts, cash, customer/supplier payment days, inventory, investments needed per year |
| C. Customers and revenue quality | 12 | number of customers, top 1 and top 5 %, customer list in a system, do customers stay without the owner, contracts % and length, subscriptions/maintenance, backlog in months, churn per year, protection (licence/exclusivity/tender), switching costs, seasonality |
| C2. Margins and suppliers | 8 | gross and net margin + trend, largest supplier %, alternative suppliers, import/exchange-rate dependence, sensitivity to energy/raw materials/rent, passing price rises on, labour share and shortage, threat from competition/substitutes |
| C3. Market | 4 | B2B/B2C/public sector, export %, market position, brand / online presence |
| D. Operations and people | 7 | "can the business run a month without the owner?", key staff, procedures, turnover, management team, software/systems, certificates |
| E. Assets and IP | 5 | equipment (market value), real estate (owned/leased, value), trademark, patents/designs/recipes/software, permits and licences |
| F. Growth and future | 6 | expected growth for 3 years, signed contracts, planned investments, the owner's view of the industry, scalability (new locations/export), technology risk (AI/digital) |
| G. Risk and compliance | 4 | clean books and taxes, disputes, share of income outside the books, dependence on one supplier |

**Adaptive part — like /test-biznis (questions follow the direction):**
- **Industry → industry module (4–6 questions)** with `showIf`. Examples:
  - **Café/restaurant:** remaining lease and location (foot traffic), seasonality, kitchen and staff, terrace permit, share of delivery.
  - **IT/outsourcing/SaaS:** contract length and model (time & material / fixed / subscription), dependence on key developers, foreign customers and currency, MRR and churn, own code / IP.
  - **Production:** capacity utilisation, age of equipment, raw-material contracts, export certificates, waiting list of orders.
  - **Retail/distribution:** inventory turnover, exclusive brands, location and lease, share online, terms with suppliers.
  - **Healthcare/pharmacy/dental:** licences, patient base and recurrence, Health Insurance Fund contract, specialists who could leave.
  - **Transport:** age of the fleet, long-term contracts, fuel and drivers.
  - **Professional services:** recurring monthly clients (retainer), how many clients would leave with the owner, licences.
  - **Tourism:** occupancy, platform ratings, season, ownership of the property.
  - **Construction:** backlog, public tenders, guarantees, subcontractors.
- **Answer → deeper question:** e.g. "top customer > 30%" → "Is there a written contract with them? For how long?"; "customers follow the owner" → "Is there a successor or key person who keeps the contacts?"; "imported raw material" → "Can the price be fixed or the supplier changed?"
- **Two versions per question** and random selection (like /test-biznis) — not needed here; the questions are factual, the same for everyone.
- Expected total: **48 common + 4–8 industry + 2–6 deeper ≈ 55–60 questions**, ~12–15 min, 3–4 per page.

**Sanity checks during entry:**
- profit > revenue;
- margin far from the industry norm;
- negative values.

They show a quiet warning, not a block.

## 5. Result
1. **„Индикативна вредност: €X – €Y"** (midpoint, data confidence) + equity vs. enterprise value.
2. **How it was calculated:** three bars (multiples / DCF / assets) with values and weights, plus the key assumptions (multiple, discount rate, growth).
3. **What raises the value — top 5 with € impact.** The engine recalculates the value with an improved answer, e.g. „Намалете ја зависноста од Вас → +€18.000 до +€26.000" or „Договори на 12 месеци со клиентите → +…".
4. **What lowers it** (risks) with a short explanation.
5. **Deterministic portrait** of 150–200 words (like /test-biznis), without AI.
6. **Next steps:** documents for a share sale (договор за пренос на удел — Nexa documents), Борис for a growth plan, a free page for the business.
7. **The legal line** and "for a sale, court, bank → a licensed appraiser".

## 6. Privacy and protection
- **Financials are sensitive:** nothing is stored (as in /test-biznis), only anonymous started/completed + industry.
- **Sharing:** only a generic "I checked the value of my business" without figures, or no sharing at all.
- **Limits per IP:** 5 valuations/day, plus the honeypot.
- **No AI** in the calculation (numbers must be repeatable and explainable). AI is optional only for clarifying text, later.

## 7. Technical
- `server/data/valuationIndustries.js` (table), `server/data/valuationQuestions.js`, `server/services/valuationEngine.js` (pure functions: normalisation, multiples, DCF, assets, scorecard, combination, sensitivity), `server/routes/publicValuation.js` (`/api/public/valuation`).
- Client: `/procenka-biznis` with the same page/progress components as /test-biznis + result page.
- Checks: ~15 example businesses with expected ranges (café, bakery, IT agency, transport, shop, dental practice, loss-making start-up…), random runs (no NaN/negatives, X ≤ M ≤ Y, floor respected), API and UI E2E.

## 8. Phases
1. **Industry table + questions + engine + example-business tests** — reviewable before the UI.
2. **Page, result, sensitivity, protection, menu link (remove „наскоро").**
3. Later: saving with login (together with /test-biznis), PDF report.

## 9. Open for the user
- Currency: € only, or also денари?
- Owner can enter exact figures (optional) or only ranges?
- Sharing the result: generic message or none?
- English version?

Sources: [Damodaran country risk premiums (January 2026)](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/ctryprem.html) · [Damodaran — Valuing private companies](https://pages.stern.nyu.edu/~adamodar/pdfiles/country/PvtCoValuations.pdf) · [Damodaran — illiquidity discounts](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/valquestions/illiquiddisc.htm) · [CFA Institute — Private Company Valuation](https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/private-company-valuation) · [Sofer Advisors — multiples by industry 2026](https://soferadvisors.com/insights/blog/what-multiple-do-businesses-sell-for-by-industry-in-2026) · [BizBuySell — valuation guide](https://www.bizbuysell.com/learning-center/guide/value-business/)
