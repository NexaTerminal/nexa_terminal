const test = require('node:test');
const assert = require('node:assert');
const Q = require('../data/careerTests/matchQuestions');
const E = require('../services/careerTests/matchEngine');
const { BUSINESSES, DIRECTIONS } = require('../data/careerTests/businesses');

let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const R = (n) => Math.floor(rnd() * n);
const person = (fix = {}) => {
  const a = {};
  for (const q of Q.FIXED) a[q.id] = q.kind === 'pair' ? R(5) : q.kind === 'multi' ? [R(q.options.length)] : R(q.options.length);
  Object.assign(a, fix);
  for (const s of E.scenesFor(a)) a[s.id] = R(5);
  return a;
};
const byId = Object.fromEntries(BUSINESSES.map((b) => [b.id, b]));

test('33 questions: 7 practical, 21 pairs, 5 scenes', () => {
  assert.equal(Q.PRACTICAL.length, 7); assert.equal(Q.PAIRS.length, 21); assert.equal(E.scenesFor(person()).length, 5);
});
test('every business is complete and unique', () => {
  assert.ok(BUSINESSES.length >= 300, `${BUSINESSES.length}`);
  assert.equal(new Set(BUSINESSES.map((b) => b.id)).size, BUSINESSES.length);
  assert.equal(new Set(BUSINESSES.map((b) => b.title)).size, BUSINESSES.length);
  const needs = new Set(Q.PRACTICAL.find((q) => q.id === 'skills').options.map((o) => o.v));
  const assets = new Set(Q.PRACTICAL.find((q) => q.id === 'assets').options.map((o) => o.v));
  for (const b of BUSINESSES) {
    for (const k of ['title', 'what', 'fit', 'day', 'first', 'watch']) assert.ok(b[k] && b[k].length > (k === 'title' ? 4 : 20), `${b.title}: ${k}`);
    assert.ok(b.interests.length && b.interests.every((k) => Q.INTERESTS[k]), `${b.title}: interests ${b.interests}`);
    assert.ok(Object.keys(b.style).length >= 2 && Object.keys(b.style).every((k) => Q.AXES[k]), `${b.title}: style`);
    assert.ok([5000, 10000, 20000, 50000, 100000].includes(b.cost), `${b.title}: cost`);
    assert.ok('GBST'.includes(b.place) && ['local', 'modern', 'new'].includes(b.kind), b.title);
    assert.ok(!b.need || needs.has(b.need), `${b.title}: need ${b.need}`);
    assert.ok(b.res.every((r) => assets.has(r)), `${b.title}: res ${b.res}`);
    assert.ok(DIRECTIONS[b.dir]?.scenes?.length === 2, `${b.title}: dir ${b.dir}`);
    for (const k of ['what', 'fit', 'day', 'first', 'watch']) assert.ok(!/[a-z][а-шѓѕјљњќџ]|[а-шѓѕјљњќџ][a-z]/i.test(b[k]), `${b.title}: mixed script in ${k}: ${b[k]}`);
  }
});
test('at least 10 options for every budget, place and amount of time, even with no special skill', () => {
  for (let budget = 0; budget < 5; budget++) for (let place = 0; place < 5; place++) for (let time = 0; time < 3; time++) {
    const f = E.factsOf({ budget, place, time, company: 0, assets: [6], skills: [11], evenings: 2 });
    const n = BUSINESSES.filter((b) => E.possible(b, f)).length;
    assert.ok(n >= 10, `budget ${budget} place ${place} time ${time}: ${n}`);
  }
});
test('results never break the budget or place, never repeat, always 3 + 2 + 5', () => {
  for (let i = 0; i < 3000; i++) {
    const a = person(); const f = E.factsOf(a); const r = E.score(a);
    const all = [...r.main, ...r.surprise, ...r.more];
    assert.equal(r.main.length, 3); assert.equal(r.surprise.length, 2); assert.equal(r.more.length, 5);
    assert.equal(new Set(all.map((x) => x.id)).size, 10);
    assert.equal(new Set(r.main.map((x) => x.direction)).size, 3); assert.equal(new Set(r.surprise.map((x) => x.direction)).size, 2);
    for (const x of all) assert.ok(E.possible(byId[x.id], f));
  }
});
test('variety: every business can be a main or surprise match, none takes over 2 % of first places', () => {
  const first = {}; const seen = new Set(); const N = 20000;
  for (let i = 0; i < N; i++) {
    const r = E.score(person({ place: rnd() < 0.8 ? R(2) : 2 + R(3) })); first[r.main[0].id] = (first[r.main[0].id] || 0) + 1;
    for (const x of [...r.main, ...r.surprise]) seen.add(x.id);
  }
  const top = Object.entries(first).sort((x, y) => y[1] - x[1])[0];
  const never = BUSINESSES.filter((b) => !seen.has(b.id)).map((b) => b.title);
  assert.ok(top[1] / N <= 0.02, `${byId[top[0]].title}: ${(top[1] / N * 100).toFixed(1)} %`);
  assert.deepEqual(never, []);
});
test('all-neutral answers still give a full result', () => {
  const a = { budget: 1, place: 0, time: 0, company: 0, assets: [6], skills: [11], evenings: 1 };
  for (const q of Q.PAIRS) a[q.id] = 2;
  for (const s of E.scenesFor(a)) a[s.id] = 2;
  assert.equal(E.score(a).main.length, 3);
});
