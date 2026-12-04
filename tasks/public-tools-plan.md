# Јавни алатки — try before signup (plan)

> **Idea (Martin, Dec 4 2026):** organic visitors of the public sites see a slim second navbar with
> Nexa's tools. They can *start* any tool without an account; signup (free) is the step that unlocks
> the valuable part. Test on **nexa.mk only** first, then samodaprasham.mk and topics.nexa.mk.
>
> **Status:** Phase 1 in progress (Dec 4 2026). Decisions taken — see §12.

---

## 0. Goal and how we judge it

**Goal:** turn organic visitors (today: blog, services, /proverka, /test-biznis, /procenka-biznis) into
free Basic users, and win *new* organic traffic through searchable tool pages.

**Measure per tool** (§7): view → start → finished inputs → reached the signup step → signed up →
came back to their result.

**Decision after 4–6 weeks on nexa.mk:**
- A tool that brings signups → keep it, add sibling tools (more documents, more calculators).
- A tool that's used but brings no signups → it's still SEO traffic; keep it if cheap, but rethink what
  signup unlocks.
- A tool nobody starts → drop it from the strip.
- Whole idea works → Phase 4 (samodaprasham, topics).

Targets are guesses until we have a baseline: we don't know today's visitor numbers per page. First
2 weeks = baseline, then set targets.

---

## 1. Principles (agreed Dec 4)

1. **Don't hide what's free everywhere else.** Calculators give the full result without signup;
   signup adds save, PDF, reminders. Facturino gives profit tax free without registration — hiding it
   would only lose us the visitor.
2. **Never lose what they typed.** Input is saved before signup and restored after it — the user
   lands directly on their result or document, not on an empty dashboard.
3. **Few tools, named by the job.** 5–7 items in the strip, not the whole sidebar. The strip replaces
   the current „Проверки" dropdown instead of adding a third layer.
4. **Tool pages are SEO pages.** Each tool has its own public URL, prerendered, with explanation,
   law references and FAQ, so Google can bring people who never heard of Nexa.
5. **Measure from day one**, per tool, from first view to the result after signup.
6. **No free AI for anyone who isn't a user** (Martin). Anonymous visitors get a *taste* — character
   cards, sample conversations written in advance, a question box — but every live AI answer requires
   signup. No AI API call is ever made for an anonymous visitor.
7. **Honest gate.** Say what's free and what needs signup *before* the user starts („Резултатот е
   бесплатен. За преземање на документот — бесплатна регистрација."). Never surprise them at the end
   of a long form. No „проверено од адвокат" claims (master-plan rule).
8. **No personal data from public inputs (Martin).** Nexa does not receive or hold anything a visitor
   types into a public tool: no input is ever sent to the server before signup, events carry no input
   values, and nothing is logged. Drafts exist only in the visitor's own browser (localStorage) until
   they sign up and continue in the Terminal as a user.
9. **Same engine in both places.** The public tool and the terminal tool are one component and one
   engine; only the shell and the gate differ. No second copy of any calculation.

---

## 2. Tools and tiers

| Level | Free without signup | Signup unlocks |
|---|---|---|
| **Open** (deterministic, runs in browser) | Full result | Save, PDF / „Копирај", reminders, history, prefill from company data |
| **Preview** (documents, checks) | Fill in the form; see a watermarked first page / the score band | Download the .docx, full report, fix suggestions |
| **Taste** (anything AI) | Character cards, sample conversations, a question box | Any live AI answer — the question they typed is waiting for them after signup |

### 2.1 Phase 1–2 set (nexa.mk)

| # | Strip label | Public URL | Level | Free | Signup unlocks | Exists today |
|---|---|---|---|---|---|---|
| 1 | Нето плата | `/alatki/neto-plata` | Open | Gross↔net, chart, table | PDF / save, „за колку вработени" total cost, employment contract prefilled with the salary | Terminal page (moved there Dec 3) |
| 2 | Казнена камата | `/alatki/kaznena-kamata` | Open | Full calculation, many invoices, payments | PDF for a lawsuit, saved debtors, „опомена пред тужба" document prefilled with the amount | Terminal page |
| 3 | Данок на добивка | `/alatki/danok-na-dobivka` | Open | Full calculation | PDF, saved per year, reminders for advance payments | Terminal page |
| 4 | Договор за вработување | `/alatki/dogovor-za-vrabotuvanje` | Preview | Whole form + live preview with watermark | Download .docx, saved employee, the other employment documents | Terminal doc page |
| 5 | Провери усогласеност | `/proverka` | Preview | 15 questions, score + band | Full report with gaps, AI narrative, fix documents | **Public already** (has claim-after-signup) |
| 6 | AI Тим | `/alatki/ai-tim` | Taste | Character cards, sample conversations | Asking anything — question carried into the chat | Terminal only |

Strip end item: **„Сите алатки →"** → `/alatki` (hub page listing every public tool + what's in the
Terminal).

### 2.2 Later candidates (Phase 3+)

- **All automated documents, in the full category tree (final goal, Martin).** The public side shows
  the whole tree — every category and every document in it — and each document can be previewed
  (Preview level: form + watermarked preview, download needs signup). Rollout can be gradual (start
  with the employment contract, then the categories with most search demand), but the end state is
  the complete tree. Each document gets its own `/alatki/<slug>` page.
- **Анализа на договор** — AI, so Taste only: a public **sample report** on a demo contract (generated
  once internally, stored as static content); „Анализирај го Вашиот договор" → signup → upload.
- **Проверка на карактер / Интервју скен** — Taste: sample report; sending to a candidate needs signup.
- **Каков бизнис ми одговара?** and **Колку вреди мојот бизнис?** — already public, already free;
  they move from the „Проверки" dropdown into the strip / hub.
- **Проверен работодавач** — already public; listed in the hub.

### 2.3 Not public

Anything that is the user's own data (Вработени, Договори registry, Регистар на набавки, Клиенти,
Понуди, Предмети), all Pro tools, and the social feed. The hub page mentions them as „во Терминалот".

---

## 3. The tool strip (UI)

**Where:** directly under `PublicNavbarV2` on nexa.mk public pages. Not on leads.nexa.mk
(`isLeadsStorefront()`), not inside `/terminal`, not on `/login`.

**Look** (matches the minimal style rule — compact, monochrome, link-style):
- ~36px tall, white or very light grey (#F7F8FA), 1px bottom border, no shadow.
- Small label on the left: „Бесплатни алатки" (muted, 12px uppercase).
- Items as plain text links, 13–14px, separated by spacing (not pills/buttons), dark text; hover =
  underline; current tool = bold + 2px underline.
- Right end: „Сите алатки →".
- Sticky together with the main navbar (both stay on scroll) — **[D]** sticky or scroll away? Recommend
  sticky on desktop, scroll away on mobile.

**Mobile:** one row, horizontal scroll (no wrap, no hamburger), fade on the right edge as a scroll hint.

**Navbar change:** remove the „Проверки" dropdown from `PublicNavbarV2`; its items (business test,
valuation) go into the hub and — if they earn it — the strip. Mobile menu: a „Бесплатни алатки"
heading with the same list.

**Label wording** (job, not feature; formal Вие in page copy, short nouns in the strip):
`Нето плата · Казнена камата · Данок на добивка · Договор за вработување · Провери усогласеност ·
AI Тим · Сите алатки →`

**English (`?lang=en`):** **[D]** keep the strip MK-only at first (the tools are MK-only), or show
English labels that lead to MK tools with a note. Recommend MK-only; hide the strip on EN pages.

**Component:** `client/src/components/website/ToolStrip.js` + `.module.css`; items from one config
`client/src/config/publicTools.js` (also used by the hub, the prerender and the signup context).

---

## 4. Public tool pages (SEO)

### 4.1 URL scheme

- Hub: `/alatki`
- Tools: `/alatki/<mk-slug>` — `neto-plata`, `kaznena-kamata`, `danok-na-dobivka`,
  `dogovor-za-vrabotuvanje`, `ai-tim`; compliance stays at `/proverka`.
- Redirects: `/kalkulator-plata` → `/alatki/neto-plata` (it currently redirects into the terminal —
  change that).

### 4.2 Page anatomy (every tool page)

1. **H1** with the search phrase („Калкулатор за казнена камата") + one-line promise.
2. **Honest gate line** under the H1 (what's free, what needs signup).
3. **The tool** (same component as in the terminal, `mode="public"`).
4. **Signup panel** next to / under the result — what signup adds, one button, Google-first.
5. **Explanation content** (crawlable text, 400–800 words): how it's calculated, the law articles,
   one worked example, common mistakes.
6. **FAQ** (4–6 questions) → `FAQPage` JSON-LD.
7. **Related tools** (2–3 links) + link to the hub.
8. Footer disclaimer (informative, not advice; nothing stored).

### 4.3 Prerender / sitemap

- Add each page to `client/scripts/seo-prerender.mjs` (title, description, H1, priority 0.7–0.8) and
  include the explanation + FAQ text in the static HTML and in `llms-full.txt`.
- JSON-LD: `WebApplication` (applicationCategory `FinanceApplication` / `BusinessApplication`,
  `offers.price 0`), `FAQPage`, `BreadcrumbList` (Почетна → Алатки → tool).
- Keep `<SEOHelmet>` and the prerender table in sync (existing rule).
- MK-only pages → no hreflang alternates.

### 4.4 Terminal versions stay

The terminal keeps `/terminal/kalkulatori/*` and the document pages unchanged for users. Terminal is
private (not crawled), so there's no duplicate-content issue. The public and terminal routes render the
same component with a `mode` prop.

---

## 5. Gate and „keep what they typed" (technical)

### 5.1 Pending-draft store (client)

One small module `client/src/lib/pendingTool.js`:

```
savePending({ tool, version, inputs })   // localStorage 'nexa.pendingTool', with createdAt
readPending(tool)                        // returns inputs if same tool, same version, < 7 days old
clearPending()
```

- Same origin (nexa.mk public → nexa.mk/terminal), so localStorage survives the signup, including the
  Google OAuth round-trip.
- `version` lets us drop drafts after a form changes shape.
- Tools also autosave to it while the visitor types (so a refresh doesn't lose work).

### 5.2 Flow

```
public tool → visitor clicks a gated action (Преземи / Зачувај / PDF / Прашај)
  → savePending(...)
  → /login?mode=register&tool=<id>&redirect=/terminal/<tool-route>?resume=1
  → signup (email or Google; redirect already carried through OAuth state — Login.js:213,
    routes/auth.js:113, allowlisted)
  → terminal tool page sees ?resume=1 → readPending → prefills → performs the gated action
    automatically (download / open PDF / send the AI question) → clearPending
```

- **Login page context:** when `?tool=` is present, show one line above the form, from
  `publicTools.js` — e.g. „Уште еден чекор: бесплатна регистрација и договорот ќе се преземе веднаш."
  Login stays Google-first.
- **Already logged in** visitors who open a public tool: the public page offers „Отвори во
  Терминалот" which carries the draft the same way (no login step).

### 5.3 Per tool

- **Calculators (Open):** full result in public mode. Gated actions: „Зачувај", „PDF", „Подсети ме"
  (profit tax advance reminder, penalty interest debtor). Note: the copy-summary button stays free
  (it's text they can retype anyway) — **[D]** free or gated? Recommend free; PDF gated.
  - Penalty interest public mode: no admin rate inputs (already admin-only); if the end date needs an
    unpublished rate, the same „стапката уште не е објавена" message.
- **Employment contract (Preview):**
  - Public form = same `employmentAgreementConfig` steps; preview = existing client-side
    `DocumentPreview` with a diagonal „NEXA — ПРИМЕРОК" watermark and the text after the first
    section blurred.
  - Employer fields show placeholders („[Назив на фирма]") — anonymous visitors have no company data.
  - „Преземи .docx" → savePending → signup → terminal document page with the form prefilled → the
    user adds company data (§5.4) → generate.
  - **Personal data:** the form can contain an employee's name and ЕМБГ. The draft stays only in the
    visitor's own browser (localStorage) and is never sent to the server before signup. Show a short
    note on the public form. Do **not** store anonymous document drafts on the server.
- **Compliance check:** keep `/proverka` exactly as is (server-side scoring + `resultId` + `/claim`
  after signup); just add it to the strip and hub, and send its event names to the same funnel (§7).
- **AI Тим (Taste):**
  - Page shows the six characters (Лекс, Вера, Миа, Стојан, Дина, Борис): photo, what each is for,
    and **2–3 sample conversations each**, written in advance (generated once internally with the
    real characters, reviewed by Martin, stored as static content in `client/src/data/aiSamples.js`).
  - A question box per character: „Поставете прашање на Лекс". Submit → savePending({ agent,
    question }) → signup → AI chat opens with that character and **sends the question
    automatically** (they're a user now).
  - No anonymous AI endpoint. Verify all `/api/chatbot` / AI routes stay behind `authenticateJWT`.

### 5.4 After signup — company data step

Documents use `req.user.companyInfo` (CLAUDE.md rule). `requireVerifiedCompany` is non-blocking
today (sets `req.companyDataComplete`), and there's a credit check (`checkCredits`) on generation.
**Verify before Phase 2:**
- What a brand-new Basic user sees when generating without company data — the resume flow must show a
  short inline „Податоци за фирмата" step (name, address, tax number, manager) instead of failing.
- That a new user has enough credits / the free-document rule allows the first download
  (master plan D-2 „one free doc" may still apply) — the promise on the public page must match.

---

## 6. Signup context and onboarding

- Login page: tool-specific line (§5.2); after signup no tier modal (already removed), straight to
  the resumed tool.
- First dashboard visit after a resumed tool: a small „Продолжете" card linking back to the tool and
  2 related tools.
- Welcome email (if one is sent today) — **[D]** mention the tool they came from? Recommend yes, one
  line.

---

## 7. Measurement

### 7.1 Anonymous events (pre-signup)

- Endpoint `POST /api/public/tool-events` (mounted before CSRF like the other `public*` routes; rate
  limited; no auth).
- Body: `{ tool, step, anonId, src, path }`
  - `step`: `view` · `start` (first input) · `complete` (result shown / form finished) · `gate`
    (clicked a gated action) · `signup_view` (login page with `?tool=`)
  - `anonId`: random id in localStorage (`nexa.anonId`), no personal data, no IP stored.
  - `src`: `?src=` / UTM if present (same idea as the /proverka per-source links).
- Collection `public_tool_events`, TTL 180 days, index on `{ tool, step, createdAt }`.

### 7.2 After signup

- On signup with a pending tool: `POST /api/public/tool-events/claim` (authenticated) links the
  `anonId` to the new user and records `signup` and `resumed` (when the gated action actually ran).
- Logged-in usage is already in the activity log (`user_events`).

### 7.3 Admin view

Admin page „Јавни алатки" (`/terminal/admin/public-tools`), modelled on `ProverkaFunnel`: per tool
and per week — views → starts → completes → gates → signups → resumed, conversion % per step, top
sources. Link it from the admin menu.

### 7.4 Baseline

Weeks 1–2 after launch = baseline; then set targets per tool and run the §0 decision rule at week 4–6.

---

## 8. Content to write (the big part)

All copy: native business Macedonian, formal Вие, honest, no lawyer-review claims (use the
nexa-brand-voice skill). Law references must be checked against the texts in
`server/legal sources/` and `server/accounting sources/`.

### 8.1 Per tool page — deliverables

| Item | Length | Notes |
|---|---|---|
| SEO title + meta description | 60 / 155 chars | In prerender + SEOHelmet |
| H1 + one-line promise | 1 line each | |
| Honest gate line | 1 line | What's free / what needs signup |
| Signup panel copy | 3 bullets + button | What signup adds for *this* tool |
| Explanation | 400–800 words | How it works, law articles, worked example, common mistakes |
| FAQ | 4–6 Q&A | FAQPage JSON-LD |
| Related tools | 2–3 links | |
| Login context line | 1 line | §5.2 |

### 8.2 Draft titles (starting point)

| Page | Title (draft) | H1 (draft) | FAQ ideas |
|---|---|---|---|
| `/alatki` | Бесплатни алатки за фирми · Nexa | Бесплатни алатки за Вашата фирма | Дали се бесплатни? Што е потребно за регистрација? Дали се чуваат податоците? |
| `/alatki/neto-plata` | Калкулатор бруто – нето плата 2026 · Nexa | Калкулатор бруто – нето плата | Колку се придонесите? Што е лично ослободување? Минимална плата 2026? Колку чини вработен на фирмата? |
| `/alatki/kaznena-kamata` | Калкулатор за казнена камата (НБРМ) · Nexa | Калкулатор за законска казнена камата | Која стапка важи? Од кога тече каматата? Што ако долгот е делумно платен? Кога престанува да тече (чл. 266-а ст. 8)? Трговец или нетрговец? |
| `/alatki/danok-na-dobivka` | Калкулатор за данок на добивка · Nexa | Пресметка на данок на добивка | Кои трошоци не се признаваат? Колку репрезентација се признава? Како се пресметуваат аконтациите? Што ако имам загуба? Данок на вкупен приход за мали фирми? |
| `/alatki/dogovor-za-vrabotuvanje` | Договор за вработување — образец и генератор · Nexa | Договор за вработување | Што мора да содржи договорот? Определено или неопределено време? Пробна работа? Дали треба заверка? |
| `/alatki/ai-tim` | AI Тим — правник, HR, сметководство, маркетинг · Nexa | Запознајте го AI Тимот на Nexa | Дали е бесплатно? На кои закони се базира? Дали може да се вклучи вистински адвокат? Што се случува со моите прашања? |

Keyword wording is a hypothesis — check real search volume before writing (Ahrefs/Similarweb plugins
are available but need authentication; Google Search Console data if connected).

### 8.3 AI samples

6 characters × 2–3 sample conversations = 12–18 short exchanges (question + answer, ≤150 words each,
with law citations where relevant). Generated once internally from the real characters, reviewed and
edited by Martin, stored static. Topics should mirror the strip tools (e.g. Лекс on a debtor who paid
part; Дина on representation expenses; Вера on probation period; Борис on pricing).

### 8.4 Small copy

Strip labels, „Сите алатки", hub intro, watermark text, public-form privacy note, „Отвори во
Терминалот", the „Продолжете" dashboard card, admin page labels.

---

## 9. Rollout

### Phase 0 — decisions & content brief (before code)
- [ ] Martin answers the **[D]** items (§3 sticky/mobile, EN strip, §5.3 copy-free, §6 welcome email)
- [ ] Verify §5.4 (company-data step + first free download for a new Basic user)
- [ ] Check search volume for the page titles; finalise slugs

### Phase 1 — strip, hub, calculators, tracking (nexa.mk) — BUILT Dec 4 2026 (uncommitted)
- [x] `src/data/publicTools.js` (one source for strip, hub, tool pages, login line, prerender)
- [x] `ToolStrip` (desktop inside the sticky navbar, mobile below it and scrolls away; MK only; hidden on
      leads.nexa.mk, /login and respondent pages); „Проверки" dropdown removed; mobile menu list
- [x] Calculators take `surface="public" | "terminal"` (`calculators/calculatorSurface.js`); public routes
      `/alatki/neto-plata`, `/alatki/kaznena-kamata`, `/alatki/danok-na-dobivka` in `PublicToolPage`
- [x] `lib/pendingTool.js` + `?resume=1` restore on the three terminal calculator pages (+ green banner)
- [x] Gated action: „Печати / PDF" (public → keep draft → signup → Terminal; terminal → prints only the
      calculator). „Копирај пресметка" stays free. *Save per user: not built (Phase 2 if wanted).*
- [x] Login `?tool=` context line (+ `signup_view` event)
- [x] `/kalkulator-plata` → `/alatki/neto-plata`
- [x] `/alatki` hub: calculators, checks, and the **whole document tree (45 docs)** — each document goes
      through signup straight into that document (public preview per document = later)
- [x] `public_tool_events` endpoint + claim + admin „Јавни алатки — функел" (`/terminal/admin/public-tools`)
- [x] Prerender + JSON-LD (WebApplication, FAQPage, Breadcrumb) + sitemap + llms-full for hub + 3 pages
- [x] Content for these 4 pages (explanations + FAQ, no yearly numbers in static copy)
- [ ] Visual check in a browser (extension not connected during the build)
- [ ] Welcome email line — **no welcome email exists on signup today**; nothing to attach it to

### Phase 2 — document preview, AI taste, /proverka in the funnel — BUILT Dec 4 2026 (uncommitted)
- [x] **The whole document tree is public, not only the employment contract.** All 43 documents in
      `documentCategories.json` get `/alatki/dokumenti/<slug>` (slug = Latin form of the Macedonian
      name). One switch: `DocumentSurfaceContext` 'public' makes `BaseDocumentPage` render without
      Terminal chrome, with placeholder company data, a watermark („NEXA · ПРИМЕРОК", not selectable),
      a privacy note, and one action: „Преземи (.docx) — бесплатна регистрација". Registry:
      `pages/website/tools/documentPages.js` (keep in sync with App.js document routes).
- [x] The 3 Централен регистар packages (they read the signed-in company / upload the act to AI)
      get an info page + signup CTA instead of a public form.
- [x] Resume: the form (and step) is kept in the visitor's browser for **24 h only** (documents can
      hold a name/ЕМБГ), restored on the Terminal document page with a green note, then deleted.
      Company data step: the existing profile reminder covers it; 14 free credits/week cover the download.
- [x] `/alatki/dokumenti` index (whole tree); hub tree links to the public pages.
- [x] Hand-written page content for „Договор за вработување" (ЗРО чл. 15, 28, 28-а, 46, 53, 60, 74, 88
      — checked against the law text). Other documents: shared template copy (Phase 3: write content
      for the most searched ones).
- [x] `/alatki/ai-tim`: 5 characters (Лекс, Вера, Дина, Стојан, Борис), 9 static sample conversations
      (`data/aiSamples.js`, articles checked), question box → kept locally 24 h → signup →
      `PendingAiQuestion` asks it in the chosen character's chat on `/terminal?resume=1`. No AI call
      for anonymous visitors. **Martin: review the samples.**
- [x] Funnel events from `/proverka`, `/test-biznis`, `/procenka-biznis` (view/start/complete/gate);
      strip now: Нето плата · Казнена камата · Данок на добивка · Документи · AI Тим · Усогласеност ·
      Каков бизнис · Вредност на бизнис.
- [x] Prerender: 71 pages (adds documents index, 43 document pages, AI Тим), sitemap, llms-full.
- [x] Verified with jsdom render tests (all 43 pages render logged out; gate saves locally and sends no
      input; Terminal resume restores + clears; AI question resumes into the right chat; expired drafts
      ignored). Not yet seen in a real browser (extension not connected).

### Phase 2b — grouped „Алатки" bar + peeks of everything in the Terminal — BUILT Dec 4 2026 (uncommitted)
- [x] Bar label „Алатки"; groups with hover dropdowns (desktop) / group links (mobile):
      Калкулатори · Документи · AI Тим · Усогласеност · Проверки · Курсеви · Во Терминалот.
      Menu data: `lib/toolMenu.js` from `data/publicCatalog.js` (GROUPS + PEEKS).
- [x] Group pages `/alatki/<group>`; peek pages `/alatki/<group>/<slug>` (29): what it is, areas,
      4 real sample questions (read-only), question count, „Што добивате", „Започни — бесплатна
      регистрација" → straight to the Terminal tool after signup.
- [x] Усогласеност = free /proverka + all 14 legal checks (Брз преглед, Работни односи 1–4, БЗР, ГДПР,
      Архива, Заштита и спасување, Отпад, 4 даночни). Проверки = HR и оперативна, Маркетинг,
      Сајбер, Проценка на карактер, Интервју скен, Излезно интервју, Анализа на договор +
      the free business test / valuation / verified employer. Курсеви = 3 courses with syllabus.
      Во Терминалот = Вработени, Договори, Клиенти и понуди, Набавки, Профил и објави.
- [x] Sample questions generated from the real banks: `node client/scripts/build-public-peeks.mjs`
      → `data/peekSamples.js` (question text only — no answers, scoring, articles; rerun after
      changing a bank).
- [x] Hub `/alatki` follows the same groups; prerender 105 pages; funnel rows per group.

### Fix — EN switch froze the public site (Dec 4 2026, uncommitted)
- Root cause in `contexts/LanguageContext.js` (on main too, every public page): the URL→language
  effect also reacted to the language itself, so on a MK/EN click the two effects ping-ponged
  (?lang=mk ↔ en) → „Maximum update depth exceeded". Now the URL is written only when the user
  switches (or it has no ?lang=), and the URL is read only when ?lang= itself changes.
  Tested: click EN/MK, back/forward, links without ?lang, terminal forces mk, all /alatki pages.
- EN visitors: the „Алатки" bar shows in English (Tools · Calculators · Documents · AI Team ·
  Compliance · Checks · Courses · In the Terminal); /alatki pages show „available in Macedonian
  only" + „Switch to Macedonian" (content stays Macedonian — Macedonian law).

### More copy on the /alatki pages (Dec 4 2026, uncommitted)
- New `client/src/data/toolContent.js` (plain data, prerender reads it):
  - `PEEK_CONTENT` — what it's for, who it's for, FAQ, for all 27 Terminal-tool pages
  - `GROUP_HOW` — „Како функционира" steps per group
  - `DOC_GROUP_CONTENT` — per document category / labour-law subcategory, plus `DOC_COMMON_FAQ`
  - `GROUP_INTRO` — text under the cards on the group pages
- Two new sections on the salary calculator page.
- Rendered in PeekPage, PublicDocumentPreview (also shows the template's own description) and GroupPage, and in seo-prerender (FAQ JSON-LD too).
- Words per page: Terminal-tool pages ~155 → ~330; group pages +80–120; document pages roughly doubled.
- Labour-law figures checked against the ЗРО text: 20 days of annual leave, overtime 8 h/week and 190 h/year, 30-minute break, 1-month notice (up to 3).

### Phase 3 — more pages
- [ ] 3–6 more document pages by search demand
- [ ] Contract analysis sample report page
- [ ] Business test + valuation moved into strip/hub with events

### Phase 4 — decide (week 4–6)
- [ ] Review funnel numbers vs. §0 rule

### Later — satellite sites (samodaprasham.mk, topics.nexa.mk, company.nexa.mk): general rules only

Not part of this plan's build. When we get there, each satellite gets its own, possibly simplified
strip, with only the tools that fit that site's content — e.g. samodaprasham.mk (self-employment,
employment questions) would show the employment agreement and the salary calculator, not profit tax;
company.nexa.mk would show company-formation and profit-tax tools. General rules: the tools always run
on nexa.mk (satellite links go to `nexa.mk/alatki/...?src=<site>`), so drafts and signup stay on one
origin and no data crosses domains; same honest gate and same no-personal-data rule; same strip style
adapted to the site's look; each site's traffic is visible per `src` in the admin funnel.

---

## 10. Risks

| Risk | Mitigation |
|---|---|
| Visitors feel tricked by a wall after a long form | Gate stated up front (principle 7); Open tools give the full result |
| Lost input at signup = lost user | §5 pending draft + automatic resume; test the Google round-trip end to end |
| Personal data (ЕМБГ) in anonymous drafts | Browser-only drafts; never sent before signup; note on the form |
| New user can't download (no company data / no credits) | §5.4 checks before Phase 2 |
| AI cost from anonymous visitors | No anonymous AI endpoint (principle 6) |
| Strip clutters pages / mobile | 36px, one row, horizontal scroll, MK-only; remove „Проверки" dropdown |
| Wrong legal/tax numbers on public pages hurt trust | Engines verified (penalty interest = Excel to the denar); rates file updated 2 Jan / 1 Jul; disclaimer |
| Bot load on public pages | Calculators run in the browser (no server cost); events endpoint rate limited |
| leads.nexa.mk shows the strip by mistake | Strip renders only when `!isLeadsStorefront()` |

---

## 12. Decisions (Martin, Dec 4 2026)

- Strip: sticky on desktop, scrolls away on mobile.
- No strip on English pages.
- „Копирај пресметка" stays free on public calculators; PDF/print is the gated action.
- Welcome email: one line about the tool the user came from.
- No free AI for non-users; AI = taste only.
- No personal data from public inputs (principle 8).
- Documents: the final goal is the whole document tree publicly previewable.
- Satellite sites: later, general rules only (Phase 4 section).

## 11. Files (expected)

New
- `client/src/config/publicTools.js`
- `client/src/components/website/ToolStrip.js` (+ `.module.css`)
- `client/src/lib/pendingTool.js`, `client/src/lib/toolEvents.js` (anonId + send)
- `client/src/pages/website/tools/ToolsHub.js`, `ToolPage.js` (shared page anatomy), per-tool content
  files `client/src/data/toolPages/*.js`
- `client/src/pages/website/tools/EmploymentContractPublic.js` (Phase 2), `AiTeamPublic.js`
  (Phase 2), `client/src/data/aiSamples.js`
- `server/routes/publicToolEvents.js`; admin page `client/src/pages/terminal/admin/PublicToolsFunnel.js`

Changed
- `client/src/components/website/PublicNavbarV2.js` (strip, remove „Проверки")
- `client/src/pages/terminal/calculators/*` (`mode` prop, resume)
- `client/src/pages/website/Login.js` (`?tool=` context)
- `client/src/App.js` (public routes, redirects), `server/server.js` (mount events route pre-CSRF)
- `client/scripts/seo-prerender.mjs` (new pages)
- document page / `useDocumentForm` (resume + company step) — Phase 2
- AI chat (auto-send a resumed question) — Phase 2
- `nexaProduct.md` (§5.16, §7, change log) when shipped
