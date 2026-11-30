/**
 * AI-adapted questions for „Каков бизнис ми одговара?".
 *
 * After ~40 answers the AI writes up to 6 extra statement pairs for this person's combination
 * (profession + area, the closest business ideas, the talents that are still unclear). AI works
 * inside a fixed frame: every statement may only be tagged with existing talents and with the
 * candidate ideas we pass in. The server validates everything, gives AI questions a smaller
 * weight, and the report stays deterministic and in the same style.
 *
 * Env: BUSINESS_TEST_AI=off (kill switch), BUSINESS_TEST_AI_MODEL, BUSINESS_TEST_AI_DAILY (cap, default 1500),
 *      BUSINESS_TEST_SECRET (token signing; falls back to JWT_SECRET).
 *
 * Nothing is stored: the tags travel back to the browser inside an HMAC-signed token and are
 * verified on submit. If AI is off, slow or fails, the test simply continues without them.
 */
const crypto = require('crypto');
const OpenAI = require('openai');
const aiModels = require('../config/aiModels');
const T = require('../data/businessFitTest');
const engine = require('./businessFitEngine');

const COUNT = 6;
const TIMEOUT_MS = 30000;
const ASK = 8; // ask for a few extra, keep the best 6 that pass validation
const TALENT_KEYS = Object.keys(T.TALENTS);
const DAILY_CAP = Number(process.env.BUSINESS_TEST_AI_DAILY || 1500);
const enabled = () => process.env.BUSINESS_TEST_AI !== 'off' && !!process.env.OPENAI_API_KEY;
const secret = () => process.env.BUSINESS_TEST_SECRET || process.env.JWT_SECRET || 'dev-only-secret';

let _openai = null;
const openai = () => (_openai ||= new OpenAI({ apiKey: process.env.OPENAI_API_KEY }));

// Simple in-memory daily cap (cost guard). Resets at midnight server time.
const usage = { day: '', count: 0 };
function underCap() {
  const day = new Date().toISOString().slice(0, 10);
  if (usage.day !== day) { usage.day = day; usage.count = 0; }
  return usage.count < DAILY_CAP;
}

// ── Signed token: tags of the AI questions, so we can score them later without storage ──
const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (payload) => crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
function makeToken(defs) {
  const payload = b64(JSON.stringify({ v: 1, exp: Date.now() + 24 * 3600 * 1000, q: defs }));
  return `${payload}.${sign(payload)}`;
}
/** Verified AI question definitions (tags only), or [] if the token is missing/invalid/expired. */
function readToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return [];
  const [payload, mac] = token.split('.');
  const expected = sign(payload);
  if (!mac || mac.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return [];
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.v === 1 && data.exp > Date.now() && Array.isArray(data.q) ? data.q : [];
  } catch (_) { return []; }
}

// ── Validation of what the AI wrote ─────────────────────────────────────────
const GENDERED = /(^|[^а-яѓѕјљњќџ])(сам|сама|подготвен[а]?|сигурен|сигурна|задоволен[а]?|убеден[а]?|спремен|спремна|одговорен|одговорна|смирен|смирена|среќен|среќна|горд|горда|би сакал|би сакала|би бил|би била)([^а-яѓѕјљњќџ]|$)/i;
const CYRILLIC = /[а-шѓѕјљњќџ]/i;
const MIXED = /[а-шѓѕјљњќџ][a-z]|[a-z][а-шѓѕјљњќџ]/i; // Latin letters inside a Cyrillic word
// Statements describe preferences, not what the person already does.
const OPENERS = ['Ме привлекува', 'Ми прија', 'Повеќе сакам', 'Повеќе ме привлекува', 'Повеќе ми прија', 'Уживам', 'Сакам', 'Ми одговара', 'Ме мотивира', 'Ми е важно', 'Најдобро се чувствувам', 'Ме исполнува', 'Ми е поблиску', 'Посакувам'];
// Statements must stay indirect: never name a business, a venue or a profession.
const BUSINESS_WORDS = /(ресторан|кафе|кафул|бурек|пицер|пекар|слаткар|салон|продавниц|маркет|агенциј|ординаци|аптек|фарм|работилниц|кетеринг|хотел|апартман|бизнис|дуќан|студио|канцеларија|бутик|адвокат|сметковод)/i;
const TYPOS = /(превзем|меню|докумен[еи]т|сеуште|некој пат|граднам)/i;
const L = 'а-шѓѕјљњќџ';
// 2nd-person verbs (тестираш, правиш…) and 1st-person past tense (изградив, направив) are not our voice.
const WRONG_FORM = new RegExp(`(^|[^${L}])(?!наш|ваш)[${L}]{3,}(аш|еш|иш)([^${L}]|$)|(^|[^${L}])[${L}]{4,}(ив|ав)([^${L}]|$)|[${L}]\\.[ ${L}]`, 'i');
const clean = (t) => String(t || '').replace(/\s+/g, ' ').replace(/^["„]|["“]$/g, '').trim();

function validSide(side, ideaKeys) {
  const t = clean(side && side.t);
  if (t.length < 20 || t.length > 170 || !CYRILLIC.test(t) || GENDERED.test(t) || MIXED.test(t) || TYPOS.test(t) || WRONG_FORM.test(t)) return null;
  if (!OPENERS.some((o) => t.startsWith(o))) return null;
  if (BUSINESS_WORDS.test(t)) return null; // too obvious — the direction must be inferred, not named
  if ((t.match(/[a-z]{4,}/gi) || []).length > 1) return null; // mostly Macedonian, at most one foreign word (e.g. „online")
  const talents = [...new Set((side.talents || []).filter((k) => TALENT_KEYS.includes(k)))].slice(0, 2);
  const ideas = [...new Set((side.ideas || []).filter((k) => ideaKeys.includes(k)))].slice(0, 1);
  if (!talents.length && !ideas.length) return null;
  return { t, talents, ideas };
}

function validate(raw, ideaKeys, known) {
  const seen = new Set(known);
  const out = [];
  for (const p of (raw && Array.isArray(raw.pairs) ? raw.pairs : [])) {
    if (out.length === COUNT) break;
    const a = validSide(p.a, ideaKeys);
    const b = validSide(p.b, ideaKeys);
    if (!a || !b || a.t === b.t || seen.has(a.t) || seen.has(b.t)) continue;
    const same = a.talents.join() === b.talents.join() && a.ideas.join() === b.ideas.join();
    if (same) continue; // both sides must point somewhere different
    seen.add(a.t); seen.add(b.t);
    out.push({ a, b });
  }
  return out;
}

// ── Prompt ──────────────────────────────────────────────────────────────────
function buildPrompt(ctx) {
  const talents = TALENT_KEYS.map((k) => `${k} = ${T.TALENTS[k].label} (${T.TALENTS[k].desc})`).join('\n');
  const ideas = ctx.ideas.map((x) => `${x.key} = ${x.title} [${x.modelLabel}]`).join('\n');
  return [
    'Пишуваш дополнителни прашања за бесплатен тест „Каков бизнис ми одговара?" за луѓе во Македонија.',
    `Напиши точно ${ASK} пара изјави. Секој пар има изјава А и изјава Б; лицето избира која подобро го опишува.`,
    '',
    'ПРАВИЛА:',
    '- Стандарден македонски јазик, без правописни грешки, само кирилица.',
    `- Секоја изјава е ПРЕФЕРЕНЦИЈА, не опис на тоа што лицето веќе го работи. Мора да почне со еден од овие изрази: ${OPENERS.map((o) => `„${o}"`).join(', ')}.`,
    '- Пример за добар пар: А: „Ми прија кога секој ден е различен и сум постојано меѓу нови луѓе." Б: „Ми прија кога работам мирно и длабоко на една задача до крај."',
    '- Родово неутрално: БЕЗ „сам/сама", без придавки со род (подготвен, сигурен, задоволен…), без „би сакал/а". Користи глаголи и „самостојно".',
    '- Двете изјави во парот се подеднакво добри и привлечни — нема очигледно „точен" одговор.',
    '- НЕ спомнувај бизниси, дејности, професии ни објекти (ресторан, салон, продавница, агенција, фарма, канцеларија…). Опиши однесување, ситуации и секојдневие што индиректно откриваат дали на лицето ќе му одговара одредена насока.',
    '- Конкретно за оваа личност: нејзиното искуство, интереси и македонски услови (луѓе, градови, сезони, пари, време).',
    '- Секоја изјава 40–140 знаци. Без имиња на луѓе и брендови, без цени и без ветувања.',
    '- Цел на паровите: (1) да ги разграничат најблиските бизнис идеи; (2) да ги проверат талентите што се неизвесни; (3) да навлезат подлабоко во струката.',
    '- Ознаки: секоја изјава мора да има 1–2 таленти од листата и/или една идеја од листата. Двете страни мора да водат на различни ознаки.',
    '- Не ги повторувај примерите подолу и не пиши две слични изјави.',
    '',
    `ПРОФИЛ: образование и искуство: ${ctx.profession}${ctx.area ? `, област: ${ctx.area}` : ''}; сегашна позиција: ${ctx.role}.`,
    ctx.enjoys.length ? `Интереси (изведени од однесувањето): ${ctx.enjoys.join(', ')}.` : '',
    `Засега: ${ctx.entrepreneur}% претприемач, тип „${ctx.archetype}", ${ctx.exec}.`,
    `Најсилни таленти: ${ctx.top.join(', ')}. Неизвесни таленти (за проверка): ${ctx.unclear.join(', ')}.`,
    `Најблиски типови бизнис: ${ctx.models.join(', ')}.`,
    '',
    `ТАЛЕНТИ (клуч = значење):\n${talents}`,
    '',
    `ИДЕИ ЗА БИЗНИС (клуч = наслов):\n${ideas}`,
    '',
    `ПРИМЕРИ ШТО ВЕЌЕ ГИ ИМА (не ги повторувај):\n- ${ctx.examples.join('\n- ')}`,
    '',
    'Врати САМО JSON: {"pairs":[{"a":{"t":"…","talents":["…"],"ideas":["…"]},"b":{"t":"…","talents":["…"],"ideas":[]}}]}',
  ].join('\n');
}

/**
 * Generate the AI questions for the answers so far.
 * Returns { questions: [{id, kind:'pair', section:'ai', a, b}], token } — or { questions: [] }.
 */
async function generate(answers, { examples = [] } = {}) {
  if (!enabled() || !underCap()) return { questions: [], reason: 'off' };
  const ctx = engine.aiContext(answers);
  if (!ctx.ideas.length) return { questions: [], reason: 'nocontext' };
  ctx.examples = examples.slice(0, 8);
  usage.count += 1;
  try {
    const call = openai().chat.completions.create(aiModels.completionParams({
      model: process.env.BUSINESS_TEST_AI_MODEL || aiModels.OPENAI_UTILITY_MODEL, // switchable without code changes
      max_tokens: 4000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Ти си внимателен автор на психометриски прашања на македонски јазик. Одговараш само со валиден JSON.' },
        { role: 'user', content: buildPrompt(ctx) },
      ],
    }, { effort: 'low' }));
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS));
    const resp = await Promise.race([call, timeout]);
    const raw = JSON.parse(resp?.choices?.[0]?.message?.content || '{}');
    const known = T.CORE.filter((q) => q.kind === 'pair').flatMap((q) => [q.a.t, q.b.t]);
    const pairs = validate(raw, ctx.ideas.map((x) => x.key), known);
    if (!pairs.length) return { questions: [], reason: 'invalid' };
    const defs = pairs.map((p, i) => ({
      id: `AI:${i + 1}`,
      a: { talents: p.a.talents, ideas: p.a.ideas },
      b: { talents: p.b.talents, ideas: p.b.ideas },
    }));
    return {
      questions: pairs.map((p, i) => ({ id: `AI:${i + 1}`, kind: 'pair', section: 'ai', a: p.a.t, b: p.b.t })),
      token: makeToken(defs),
    };
  } catch (e) {
    console.error('[business-test] AI questions:', e.message);
    return { questions: [], reason: 'error' };
  }
}

module.exports = { generate, readToken, validate, makeToken, COUNT };
