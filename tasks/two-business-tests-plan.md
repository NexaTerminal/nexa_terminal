# Two business tests: implementation plan

**Goal:** replace `/test-biznis` with a business-matching test and add `/test-rabota`.
**Spec:** `tasks/two-business-tests-design.md`. **Execution:** inline, branch `feat/two-business-tests`; push to `main` only after the user has seen it.
**Architecture:** pure engines + reviewable text data on the server (weights never reach the browser), one route file for both tests, one shared quiz screen on the client. Nothing typed is stored on the server.

## Constraints
Macedonian, formal „Вие", gender-neutral. No AI. No licensed professions, no investment advice, no invented prices. Test 1 = 33 questions (7+21+5), Test 2 = 31 (24+7). Old `/test-biznis/r/…` links keep opening. CSS Modules, no inline styles.

## Review focus
1. Village + €5,000 + evenings only → still ≥10 options, never an over-budget one.
2. All-neutral answers → a sensible result, not the same business for everyone.
3. Changing a practical answer after the scenes were chosen → scenes are asked again, no dead end.
4. Reload in the middle / old saved progress from the previous test → resumes or starts clean.
5. A tampered or old share link → old ones render, broken ones say so.

## Tasks
- [ ] 1. Questions + engine for Test 1 — `server/data/careerTests/matchQuestions.js`, `server/services/careerTests/matchEngine.js`; tests `server/__tests__/matchEngine.test.js` (`node --test`)
- [ ] 2. Catalogue — `server/data/careerTests/businesses/*.js`, loader `businesses/index.js`; test: complete fields, unique ids/titles, counts, reachability, ≤2 % concentration
- [ ] 3. Permit check of the whole catalogue against current law
- [ ] 4. Test 2 — `workQuestions.js`, `workEngine.js`, test: 8 paths reachable, gates hold
- [ ] 5. Route `server/routes/publicCareerTests.js` (`/api/public/career-tests/:test/{questions,scenes,submit,start,event,labels}`); old route trimmed to `/labels` + `/event` with frozen labels; old engine, AI and data removed
- [ ] 6. Client — `client/src/pages/website/careerTests/` (quiz, two landings, two results, shared page), Terminal page for the saved result, routes, nav, SEO, page copy
- [ ] 7. Browser run desktop + phone, 25 personas, reading check

## Status and rulings (Dec 31 2026)
Built on `feat/two-business-tests`; not on main. Catalogue: 337 businesses, 26 directions.
- Permit notes say what to check and with whom; they were NOT verified against the current laws (searches returned only drafts and old texts).
- Answers do not carry over between the tests: only one question (time) overlaps.
- The saved plan lives in the browser only; the pages say so.
- Elderly care stays as companionship and practical help, with a note about home-care licensing.
