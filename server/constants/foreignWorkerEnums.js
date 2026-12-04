'use strict';

/**
 * Option keys + labels for foreign-worker listings („Најди странски работници").
 *
 * Keys MUST match immigration.mk: `api/workers.ts` and `src/lib/workerOptions.ts`
 * in the north-macedonia-guide project. `en` labels are also used to parse older
 * registration emails that predate the JSON block (text rows like "Sectors: Construction").
 * `mk` labels are what Terminal users see.
 */

const L = (en, mk) => ({ en, mk });

const APPLICANT_TYPES = Object.freeze({
  individual: L('Individual worker', 'Поединец (работник)'),
  group: L('Group of workers', 'Група работници'),
  agency: L('Recruitment agency', 'Агенција за вработување'),
});

const WORKER_COUNTS = Object.freeze({
  '1': L('1', '1 работник'),
  '2-10': L('2–10', '2–10 работници'),
  '11-50': L('11–50', '11–50 работници'),
  '51-200': L('51–200', '51–200 работници'),
  '200+': L('200+', 'над 200 работници'),
});

const SECTORS = Object.freeze({
  construction: L('Construction', 'Градежништво'),
  manufacturing: L('Factory / manufacturing', 'Фабрика / производство'),
  textile: L('Textile & garment', 'Текстил и конфекција'),
  food: L('Food processing', 'Прехранбена индустрија'),
  agriculture: L('Agriculture', 'Земјоделство'),
  hospitality: L('Hospitality', 'Хотели и ресторани'),
  driving: L('Drivers (C/CE)', 'Возачи (C/CE)'),
  metalwork: L('Welding & metalwork', 'Заварување и металопреработка'),
  warehouse: L('Warehouse & logistics', 'Магацин и логистика'),
  cleaning: L('Cleaning & maintenance', 'Хигиена и одржување'),
  care: L('Caregiving & healthcare', 'Нега и здравство'),
  it: L('IT & office', 'IT и канцелариска работа'),
  other: L('Other', 'Друго'),
});

const EXPERIENCE = Object.freeze({
  '0-1': L('< 1 year', 'помалку од 1 година'),
  '1-3': L('1–3 years', '1–3 години'),
  '3-5': L('3–5 years', '3–5 години'),
  '5+': L('5+ years', 'над 5 години'),
});

const AGE_RANGES = Object.freeze({
  '18-25': L('18–25', '18–25'),
  '26-35': L('26–35', '26–35'),
  '36-45': L('36–45', '36–45'),
  '46+': L('46+', '46+'),
  mixed: L('Mixed', 'различна'),
});

const ENGLISH_LEVELS = Object.freeze({
  none: L('None', 'без англиски'),
  basic: L('Basic', 'основно'),
  good: L('Good', 'добро'),
  fluent: L('Fluent', 'течно'),
});

const LOCATIONS = Object.freeze({
  home: L('Home country', 'во матичната земја'),
  gulf: L('Gulf countries', 'во Заливот'),
  europe: L('Elsewhere in Europe', 'во друга европска земја'),
  mk: L('Already in North Macedonia', 'веќе во Северна Македонија'),
  other: L('Other', 'друго'),
});

const PASSPORT = Object.freeze({
  yes: L('Yes', 'да'),
  some: L('Some workers', 'дел од работниците'),
  no: L('Not yet', 'сè уште не'),
});

const AVAILABILITY = Object.freeze({
  '1m': L('Within 1 month', 'за 1 месец'),
  '1-3m': L('1–3 months', 'за 1–3 месеци'),
  '3-6m': L('3–6 months', 'за 3–6 месеци'),
  '6m+': L('6+ months', 'по 6 месеци'),
});

const TRAVEL_COSTS = Object.freeze({
  self: L('Workers pay own travel & visa', 'работниците сами ги плаќаат патот и визата'),
  employer: L('Employer should cover travel', 'работодавачот треба да го покрие патот'),
  depends: L('Open to discuss', 'по договор'),
});

const ACCOMMODATION = Object.freeze({
  employer: L('Needs accommodation from employer', 'потребно сместување од работодавачот'),
  own: L('Can arrange own accommodation', 'сами обезбедуваат сместување'),
});

const LISTING_STATUS = Object.freeze({
  OPEN: 'open',     // visible, contact can be requested
  TAKEN: 'taken',   // a company received the contact; stays visible, greyed out
  HIDDEN: 'hidden', // admin hid it; not shown to companies
});

// Field → label map, used by the parser and exposed to the client as `labels`.
const FIELD_LABELS = Object.freeze({
  applicantType: APPLICANT_TYPES,
  workersCount: WORKER_COUNTS,
  sectors: SECTORS,
  experience: EXPERIENCE,
  ageRange: AGE_RANGES,
  english: ENGLISH_LEVELS,
  location: LOCATIONS,
  passport: PASSPORT,
  availability: AVAILABILITY,
  travelCosts: TRAVEL_COSTS,
  accommodation: ACCOMMODATION,
});

/** Macedonian labels only, for the client (`{ field: { key: mkLabel } }`). */
function mkLabels() {
  const out = {};
  for (const [field, map] of Object.entries(FIELD_LABELS)) {
    out[field] = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v.mk]));
  }
  return out;
}

module.exports = {
  APPLICANT_TYPES, WORKER_COUNTS, SECTORS, EXPERIENCE, AGE_RANGES, ENGLISH_LEVELS,
  LOCATIONS, PASSPORT, AVAILABILITY, TRAVEL_COSTS, ACCOMMODATION,
  LISTING_STATUS, FIELD_LABELS, mkLabels,
};
