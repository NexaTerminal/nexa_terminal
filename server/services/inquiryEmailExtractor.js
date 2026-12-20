/**
 * Inquiry Email Extractor — the AI assist behind the admin „Внеси ново барање" form.
 *
 * The satellite sites (samodaprasham.mk, immigration.mk, macedoniancitizenship.mk, …)
 * forward client enquiries to info@nexa.mk. An admin used to read each email, strip the
 * personal data by hand, and retype it into the inquiry form. This service does that
 * reading: given the raw email text it returns a STRUCTURED DRAFT —
 *   - contact fields (name/email/phone) extracted verbatim → the private panel, and
 *   - an ANONYMIZED topic + summary + a best-effort classification (city, categories,
 *     procedure, language, urgency) → the board-facing fields.
 *
 * It only drafts; nothing is persisted. The admin reviews/edits and publishes through the
 * existing create endpoint, so validation/board/privacy are untouched.
 *
 * Mirrors aiSummaryService.js: lazy OpenAI client, cheap utility model, JSON mode, and it
 * ALWAYS fails safe — on any error / missing key it returns an empty-ish draft (with the raw
 * text echoed into originalEmailBody) so the admin can still fill the form by hand.
 */

const OpenAI = require('openai');
const { redactPii } = require('../utils/redactPii');
const {
  INQUIRY_SOURCES, INQUIRY_CATEGORIES, INQUIRY_CITIES, INQUIRY_LANGUAGES, INQUIRY_URGENCY,
} = require('../constants/inquiryEnums');
const { isValidProcedure, categoriesForProcedure, PROCEDURE_TEMPLATES } = require('../config/procedureTemplates');

const aiModels = require('../config/aiModels');
const MODEL = aiModels.OPENAI_UTILITY_MODEL;
const PROCEDURE_KEYS = Object.keys(PROCEDURE_TEMPLATES);

let _client = null;
function client() {
  if (_client) return _client;
  if (!process.env.OPENAI_API_KEY) return null;
  _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _client;
}

const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const oneOf = (v, list, dflt = null) => (list.includes(v) ? v : dflt);

/** Empty-but-valid draft shape (used as the fail-safe and the coercion base). */
function emptyDraft(rawText) {
  return {
    source: null,
    topic: '',
    summary: '',
    city: null,
    language: null,
    urgency: 'standard',
    categories: [],
    procedureType: null,
    inquirerName: '',
    inquirerEmail: '',
    inquirerPhone: '',
    originalEmailBody: clip(rawText, 20000),
  };
}

/**
 * Coerce the model's free-form JSON into a draft with ONLY valid enum tokens. Anything
 * unrecognized becomes null/empty so the admin notices and fills it. topic + summary get
 * the redactPii safety net (contact fields are deliberately left intact for the private
 * panel). A procedure with no categories derives them, matching the form's behavior.
 */
function coerce(raw, rawText) {
  const d = emptyDraft(rawText);

  d.source = oneOf(raw.source, INQUIRY_SOURCES);
  d.city = oneOf(raw.city, INQUIRY_CITIES);
  d.language = oneOf(raw.language, INQUIRY_LANGUAGES);
  d.urgency = oneOf(raw.urgency, INQUIRY_URGENCY, 'standard');
  d.procedureType = isValidProcedure(raw.procedureType) ? raw.procedureType : null;

  d.categories = Array.isArray(raw.categories)
    ? Array.from(new Set(raw.categories.filter((c) => INQUIRY_CATEGORIES.includes(c))))
    : [];
  if (d.procedureType && d.categories.length === 0) {
    d.categories = categoriesForProcedure(d.procedureType).filter((c) => INQUIRY_CATEGORIES.includes(c));
  }

  // Board-facing text — anonymize as a belt over the model's own anonymization.
  d.topic = redactPii(clip(raw.topic, 240));
  d.summary = redactPii(clip(raw.summary, 1200));

  // Private contact fields — kept verbatim (never shown on the board).
  d.inquirerName = clip(raw.inquirerName, 240);
  d.inquirerEmail = clip(raw.inquirerEmail, 240);
  d.inquirerPhone = clip(raw.inquirerPhone, 64);

  return d;
}

// ── No-AI fallback for the satellite contact form ────────────────────────────
// Satellite sites send a fixed „Key: value" form (Име / Email / Град / Теми /
// Статија / Порака). If the AI step fails we still build a useful, ANONYMOUS card
// from the public parts only — the article title and the city. The visitor's own
// message is never copied to the board here (it may contain names/details).
const CITY_MK = {
  'скопје': 'Skopje', 'битола': 'Bitola', 'куманово': 'Kumanovo', 'прилеп': 'Prilep',
  'тетово': 'Tetovo', 'велес': 'Veles', 'штип': 'Štip', 'охрид': 'Ohrid',
  'струмица': 'Strumica', 'гостивар': 'Gostivar', 'кавадарци': 'Kavadarci', 'кочани': 'Kočani',
};
const CITY_LOCATIVE = {
  Skopje: 'од Скопје', Bitola: 'од Битола', Kumanovo: 'од Куманово', Prilep: 'од Прилеп',
  Tetovo: 'од Тетово', Veles: 'од Велес', 'Štip': 'од Штип', Ohrid: 'од Охрид',
  Strumica: 'од Струмица', Gostivar: 'од Гостивар', Kavadarci: 'од Кавадарци', 'Kočani': 'од Кочани',
};

function formField(text, label) {
  const m = String(text).match(new RegExp(`^\\s*${label}\\s*:\\s*(.+)$`, 'mi'));
  return m ? m[1].trim() : '';
}

/** Draft from the satellite form fields alone (null if the text isn't that form). */
function formFallback(rawText) {
  const text = String(rawText || '');
  const article = formField(text, 'Статија').replace(/\s*\(https?:\/\/[^)]*\)\s*$/, '').trim();
  const cityRaw = formField(text, 'Град');
  const topicRaw = formField(text, 'Теми');
  if (!article && !cityRaw && !topicRaw) return null;

  const d = emptyDraft(rawText);
  const city = CITY_MK[cityRaw.toLowerCase()] || (cityRaw ? 'Other' : null);
  const area = topicRaw && !/не е избрана/i.test(topicRaw) ? topicRaw : '';
  d.city = city;
  d.language = 'mk';
  d.categories = ['legal_questions'];
  d.inquirerName = clip(formField(text, 'Име'), 240);
  d.inquirerEmail = clip(formField(text, 'Email'), 240);
  d.inquirerPhone = clip(formField(text, 'Телефон'), 64);
  d.topic = redactPii(clip(article ? `Прашање поврзано со: ${article}` : (area ? `Прашање: ${area}` : 'Ново правно прашање'), 240));
  const who = ['Читател', CITY_LOCATIVE[city]].filter(Boolean).join(' ');
  d.summary = redactPii(clip(
    article
      ? `${who} ја прочитал статијата „${article}“ и бара правен совет во врска со својата ситуација.${area ? ` Област: ${area}.` : ''}`
      : `${who} бара правен совет${area ? ` од областа: ${area}` : ''}.`,
    1200));
  return d;
}

/** AI draft, or — when the AI gave nothing usable — the form fallback. */
function withFallback(draft, rawText) {
  if (draft.topic && draft.summary) return draft;
  const fb = formFallback(rawText);
  if (!fb) return draft;
  return {
    ...fb,
    ...Object.fromEntries(Object.entries(draft).filter(([, v]) => v && (!Array.isArray(v) || v.length))),
    topic: draft.topic || fb.topic,
    summary: draft.summary || fb.summary,
  };
}

const SYSTEM_PROMPT =
  'Ти си асистент што обработува е-пошти со правни барања од клиенти, пристигнати преку сателитски веб-страници на Nexa. ' +
  'Од суровиот текст на е-поштата извлечи структуриран опис за внатрешна табла со барања. Врати ИСКЛУЧИВО валиден JSON објект. ' +
  'Пиши ги „topic" и „summary" на македонски (освен ако барањето е јасно на друг јазик). ' +
  'КЛУЧНО — АНОНИМИЗАЦИЈА: во „topic" и „summary" НЕ смее да има имиња на лица/фирми, адреси, е-пошта, телефони, ЕМБГ/ЕДБ или матични броеви, ниту било каков податок што открива идентитет. Користи неутрални описи („клиентот", „странски државјанин", „фирма"). ' +
  'Личните контакт податоци стави ги ОДВОЕНО во полињата inquirerName/inquirerEmail/inquirerPhone (таму дозволено е вистинско име/е-пошта/телефон; ако нема, остави празно). ' +
  'JSON полиња: ' +
  'topic (краток наслов, до 240 знаци), ' +
  'summary (2–4 реченици, анонимизирано, најмалку 40 знаци), ' +
  `city (еден од: ${INQUIRY_CITIES.join(', ')}; „Anywhere" ако е флексибилно; null ако е непознато), ` +
  `language (еден од: ${INQUIRY_LANGUAGES.join(', ')}), ` +
  `urgency (standard или urgent), ` +
  `categories (низа, подмножество од: ${INQUIRY_CATEGORIES.join(', ')}), ` +
  `procedureType (еден од: ${PROCEDURE_KEYS.join(', ')}; или null ако ниедна не одговара), ` +
  `source (еден од: ${INQUIRY_SOURCES.join(', ')}; погоди од заглавјето/потписот на е-поштата ако е проследена; инаку null), ` +
  'inquirerName, inquirerEmail, inquirerPhone (вистински контакт податоци на клиентот, или празен стринг). ' +
  'Ако нешто не може да се определи, стави null (или празна низа/стринг). Не измислувај факти.';

/**
 * Parse a raw inquiry email into a structured, anonymized draft.
 * @param {string} rawText - the pasted email text
 * @returns {Promise<object>} draft (see emptyDraft shape) — never throws.
 */
async function extractFromEmail(rawText) {
  const text = clip(rawText, 20000);
  if (!text) return emptyDraft(rawText);

  const api = client();
  if (!api) return withFallback(emptyDraft(rawText), rawText);

  try {
    const resp = await api.chat.completions.create(aiModels.completionParams({
      model: MODEL,
      temperature: 0.2,
      max_tokens: 700,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Текст на е-поштата:\n\n${text}` },
      ],
    }, { effort: aiModels.EFFORT_UTILITY }));
    const content = resp?.choices?.[0]?.message?.content?.trim();
    if (!content) return withFallback(emptyDraft(rawText), rawText);
    let parsed;
    try { parsed = JSON.parse(content); } catch { return withFallback(emptyDraft(rawText), rawText); }
    return withFallback(coerce(parsed || {}, rawText), rawText);
  } catch (e) {
    console.error('[inquiryEmailExtractor] AI extract FAILED, using form fallback:', e.message);
    return withFallback(emptyDraft(rawText), rawText);
  }
}

module.exports = { extractFromEmail, formFallback };
