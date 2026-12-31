const test = require('node:test');
const assert = require('node:assert');
const Q = require('../data/careerTests/workQuestions');
const E = require('../services/careerTests/workEngine');

let seed = 11;
const R = (n) => { seed = (seed * 1664525 + 1013904223) % 4294967296; return Math.floor((seed / 4294967296) * n); };
const person = (fix = {}) => ({ ...Object.fromEntries(Q.FIXED.map((q) => [q.id, q.kind === 'pair' ? R(5) : R(q.options.length)])), ...fix });
/** Someone who always leans to the statement that speaks more for this path. */
const leaning = (path, fix) => person({ ...Object.fromEntries(Q.PAIRS.map((q) => [q.id, (q.a.w[path] || 0) === (q.b.w[path] || 0) ? 2 : (q.a.w[path] || 0) > (q.b.w[path] || 0) ? 0 : 4])), ...fix });

test('31 questions: 7 practical + 24 pairs, gender-neutral', () => {
  assert.equal(Q.PRACTICAL.length, 7); assert.equal(Q.PAIRS.length, 24);
  for (const q of Q.PAIRS) for (const s of [q.a, q.b]) assert.ok(!/\(|\/а/.test(s.t), s.t);
});
test('each of the eight paths wins for a person who leans to it', () => {
  for (const p of Q.PATHS) assert.equal(E.score(leaning(p, { qualified: 0, family: 0, years: 2, paid: 2 })).main.key, p);
});
test('licensed needs a qualification, family needs a business or money to take one over', () => {
  for (let i = 0; i < 3000; i++) {
    const r = E.score(person({ qualified: 3, family: 3 }));
    assert.ok(!['licensed', 'family'].includes(r.main.key) && !['licensed', 'family'].includes(r.second.key));
  }
});
test('nobody is told to start now without savings while others depend on them', () => {
  for (let i = 0; i < 3000; i++) assert.notEqual(E.score(person({ savings: 0, depend: 2 + R(2) })).timing.key, 'now');
});
test('balanced: every path is 5–25 % of random results; all timings occur', () => {
  const n = {}; const t = {}; const N = 10000;
  for (let i = 0; i < N; i++) { const r = E.score(person()); n[r.main.key] = (n[r.main.key] || 0) + 1; t[r.timing.key] = (t[r.timing.key] || 0) + 1; }
  for (const p of Q.PATHS) assert.ok(n[p] / N > 0.05 && n[p] / N < 0.25, `${p} ${n[p] / N}`);
  for (const k of ['now', 'side', 'prepare', 'job']) assert.ok(t[k] > N * 0.03, `${k} ${t[k]}`);
});
