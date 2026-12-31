const test = require('node:test');
const assert = require('node:assert');
const express = require('express');

const calls = [];
const fake = new Proxy({}, { get: (_, name) => async (...a) => { calls.push([name, a]); return {}; } });
const app = express();
app.use(express.json());
app.locals.db = { collection: () => fake };
app.use('/t', require('../routes/publicCareerTests'));
let base;
const server = app.listen(0);
test.before(() => { base = `http://127.0.0.1:${server.address().port}/t`; });
test.after(() => server.close());
const get = async (p) => { const r = await fetch(base + p); return { status: r.status, ...(await r.json()) }; };
const post = async (p, body) => { const r = await fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
const answer = (qs, v = 1) => Object.fromEntries(qs.map((q) => [q.id, q.kind === 'multi' ? [0] : v]));

test('questions carry texts only, never weights', async () => {
  for (const t of ['biznis', 'rabota']) {
    const raw = JSON.stringify((await get(`/${t}/questions`)).data);
    for (const leak of ['"say"', '"w"', '"i"', '"s"', '"v"', '"tr"', '"dir"']) assert.ok(!raw.includes(leak), `${t} ${leak}`);
  }
});
test('biznis: questions → scenes → result → shared link; nothing personal stored', async () => {
  const { data } = await get('/biznis/questions');
  const answers = answer(data.questions);
  const { data: { sid } } = await post('/biznis/start', { src: 'fb' });
  const s = await post('/biznis/scenes', { answers });
  assert.equal(s.data.questions.length, data.sceneCount);
  assert.ok(!JSON.stringify(s.data.questions).includes('"dir"'));
  Object.assign(answers, answer(s.data.questions, 3));
  const r = await post('/biznis/submit', { answers, sid });
  assert.equal(r.data.result.main.length, 3);
  const shared = await get(`/biznis/shared/${r.data.share}`);
  assert.deepEqual(shared.data.main.map((x) => x.title), r.data.result.main.map((x) => x.title));
  assert.ok(!JSON.stringify(calls).includes('answers') && !JSON.stringify(calls).includes(r.data.result.main[0].title));
});
test('rabota: questions → result → shared link', async () => {
  const { data } = await get('/rabota/questions');
  const r = await post('/rabota/submit', { answers: answer(data.questions) });
  assert.equal(r.data.result.paths.length, 8);
  assert.equal((await get(`/rabota/shared/${r.data.share}`)).data.main.label, r.data.result.main.label);
});
test('gaps and nonsense are refused politely', async () => {
  const { data } = await get('/biznis/questions');
  const answers = answer(data.questions); delete answers.I3;
  const gap = await post('/biznis/scenes', { answers });
  assert.equal(gap.status, 400); assert.equal(gap.missing, 'I3');
  for (const bad of [null, 'x', { ...answers, I3: 9 }, { ...answers, I3: '1' }]) assert.equal((await post('/biznis/submit', { answers: bad })).status, 400);
  for (const c of ['x', '2.0.1', '2.99.1.90.2.90.3.90.4.90.5.90', '2.0.99999.90.2.90.3.90.4.90.5.90']) assert.equal((await get(`/biznis/shared/${c}`)).status, 404);
  assert.equal((await get('/constructor/questions')).status, 404);
  assert.equal((await post('/event', { type: 'drop' })).status, 400);
});
test('„nothing of these" stands alone in a multi-choice answer', async () => {
  const { data } = await get('/biznis/questions');
  const answers = { ...answer(data.questions), assets: [0, 6], skills: [1, 11] };
  assert.equal((await post('/biznis/scenes', { answers })).status, 200);
});
test('links from the old test still have their texts', async () => {
  const { data } = await get('/old-labels');
  assert.ok(data.archetypes[0].label && data.talents.length === 18 && data.models.length && data.risk.length);
});
