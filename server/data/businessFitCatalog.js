/**
 * „Каков бизнис ми одговара?" — PROFESSIONS, profession follow-up questions and the catalog of
 * specific business ideas + career directions. Used by the engine to turn the general profile
 * into concrete suggestions with reasons.
 *
 * Profession tracks: the profession question (F13) opens 2–4 follow-up questions for that
 * profession only (`showIf`). Deeper branches use `showIf` on a follow-up answer.
 */

// ── Professions (F13). Order = option index in F13; append only. ───────────
const PROFESSIONS = {
  law:       { label: 'Право', sector: 'office', models: { time: 2 },
    employee: ['Правник во компанија (in-house)', 'Службеник за усогласеност и заштита на лични податоци'],
    lead: ['Раководител на правен сектор во поголема фирма', 'Партнер во адвокатско друштво'] },
  econ:      { label: 'Економија, финансии или сметководство', sector: 'office', models: { time: 2, trade: 0.5 },
    employee: ['Сметководител или финансиски аналитичар во фирма', 'Кредитен референт или аналитичар во банка'],
    lead: ['Финансиски директор во мала или средна фирма', 'Раководител на контролинг'] },
  med:       { label: 'Медицина, стоматологија или фармација', sector: 'public', models: { service: 1, time: 1 },
    employee: ['Лекар, стоматолог или фармацевт во приватна установа', 'Медицински претставник во фармацевтска компанија'],
    lead: ['Раководител на клиника или аптека', 'Медицински директор'] },
  health:    { label: 'Здравствена нега, физиотерапија или психологија', sector: 'public', models: { service: 1.5 },
    employee: ['Терапевт во приватен центар или бања', 'Психолог во компанија, училиште или центар'],
    lead: ['Раководител на рехабилитационен или советувалишен центар'] },
  it:        { label: 'ИТ и софтвер', sector: 'digital', models: { export: 2, time: 1 },
    employee: ['Развивач во домашна или странска компанија', 'QA, DevOps или администратор на системи'],
    lead: ['Тим лидер или технички менаџер', 'Продуктен менаџер'] },
  eng:       { label: 'Инженерство (градежно, машинско, електро)', sector: 'production', models: { time: 1, production: 1, service: 0.5 },
    employee: ['Проектант или надзорен инженер', 'Инженер за одржување во индустријата'],
    lead: ['Раководител на градилиште или производство', 'Технички директор'] },
  arch:      { label: 'Архитектура, ентериер или дизајн', sector: 'digital', models: { time: 1.5, export: 0.5 },
    employee: ['Архитект или дизајнер во студио', 'Дизајнер во маркетинг агенција или компанија'],
    lead: ['Креативен директор', 'Водач на проекти во архитектонско биро'] },
  mkt:       { label: 'Маркетинг, медиуми или комуникации', sector: 'digital', models: { service: 1, time: 1 },
    employee: ['Маркетинг менаџер во фирма', 'Специјалист за дигитален маркетинг'],
    lead: ['Раководител на маркетинг', 'Бренд менаџер'] },
  edu:       { label: 'Образование и странски јазици', sector: 'public', models: { service: 1, time: 1 },
    employee: ['Наставник во приватно училиште или центар', 'Тренер за обуки во компании'],
    lead: ['Директор на училиште или образовен центар'] },
  hosp:      { label: 'Кулинарство, угостителство или туризам', sector: 'hospitality', models: { hospitality: 2, production: 0.5 },
    employee: ['Готвач, бармен или менаџер на смена во хотел или ресторан', 'Рецепционер или туристички водич'],
    lead: ['Шеф-готвач', 'Менаџер на хотел или ресторан'] },
  agro:      { label: 'Земјоделство, ветерина или технологија на храна', sector: 'agro', models: { agro: 2, production: 1 },
    employee: ['Агроном или технолог во преработувачка фирма', 'Контрола на квалитет и безбедност на храна'],
    lead: ['Раководител на производство во прехранбена фирма'] },
  sales:     { label: 'Трговија и продажба', sector: 'trade', models: { trade: 2, realestate: 0.5 },
    employee: ['Менаџер за клучни клиенти или теренски продавач', 'Набавувач во поголема фирма'],
    lead: ['Директор на продажба', 'Регионален менаџер'] },
  craft:     { label: 'Занает (електричар, водоинсталатер, механичар, столар…)', sector: 'production', models: { service: 1.5, production: 1, time: 0.5 },
    employee: ['Мајстор во поголема фирма или индустрија', 'Сервисен техничар'],
    lead: ['Предработник или раководител на сервис'] },
  beauty:    { label: 'Убавина, спорт и рекреација', sector: 'hospitality', models: { service: 2 },
    employee: ['Стилист, козметичар или тренер во познат салон или центар'],
    lead: ['Менаџер на салон или спортски центар'] },
  transport: { label: 'Транспорт и логистика', sector: 'trade', models: { service: 1.5, trade: 0.5 },
    employee: ['Диспечер, логистичар или шпедитер', 'Возач во меѓународен транспорт'],
    lead: ['Менаџер на логистика или магацин'] },
  admin:     { label: 'Администрација, менаџмент или човечки ресурси', sector: 'office', models: { service: 1, time: 1 },
    employee: ['Офис, HR или проектен координатор', 'Набавки и администрација во поголема фирма'],
    lead: ['Оперативен директор', 'HR директор'] },
  art:       { label: 'Уметност, фотографија, видео или музика', sector: 'digital', models: { time: 1.5, export: 0.5 },
    employee: ['Фотограф, монтажер или продуцент во агенција или медиум'],
    lead: ['Креативен продуцент'] },
  none:      { label: 'Друго — немам изразена струка', sector: 'mixed', models: {},
    employee: ['Продажба или услуги, каде брзо се учи и напредува', 'Администрација во мала фирма'],
    lead: ['Супервизор на тим, по неколку години искуство'] },
};
const PROF_KEYS = Object.keys(PROFESSIONS);
const profIdx = (k) => PROF_KEYS.indexOf(k);

// Multi-select: education and serious experience can be in different fields (e.g. law + management).
const PROF_QUESTION = {
  id: 'F13', kind: 'fact', multi: true, max: 3, exclusive: [PROF_KEYS.length - 1],
  text: 'Во кои области имате образование или сериозно работно искуство? (до 3)',
  options: PROF_KEYS.map((k) => ({ t: PROFESSIONS[k].label, set: { prof: k, sector: PROFESSIONS[k].sector }, m: PROFESSIONS[k].models })),
};

// Current role — independent of the profession (a lawyer by education can be a COO today).
const ROLE_QUESTION = {
  id: 'F13R', kind: 'fact', text: 'Каква е Вашата сегашна (или последна) работна позиција?', options: [
    { t: 'Извршна позиција — работам според зададени задачи', set: { roleLevel: 1 } },
    { t: 'Тимски водач или средно раководство', set: { roleLevel: 2 }, w: { lead: 0.5 } },
    { t: 'Највисоко раководство — директор, COO, CEO', set: { roleLevel: 3 }, w: { lead: 1, money: 0.5 } },
    { t: 'Сопственик или сосопственик на фирма', set: { roleLevel: 4 }, w: { auto: 1, risk: 0.5 } },
    { t: 'Студент, невработен или во пауза', set: { roleLevel: 0 } },
  ],
};

// Helpers for follow-up questions
const when = (prof) => ({ F13: [profIdx(prof)] });
// Areas: choose up to 3 (all count in the result), or „no particular area".
const area = (id, prof, text, list) => ({
  id, kind: 'fact', multi: true, max: 3, exclusive: [list.length], showIf: when(prof), text: `${text} (до 3)`,
  options: [...list.map(([t, key]) => ({ t, set: { profArea: key } })), { t: 'Немам изразена област', set: {} }],
});
// Where / in what role: up to 3, plus „I work in something else now" — never closes the door.
const where = (id, prof, text, list) => {
  const options = [...list.map(([t, key, extra = {}]) => ({ t, set: { profWhere: key, [`where_${prof}`]: key }, ...extra })),
    { t: 'Сега работам нешто друго (порано работев во оваа област)', set: { profWhere: 'left', [`where_${prof}`]: 'left' } }];
  return { id, kind: 'fact', multi: true, max: 3, exclusive: [list.findIndex(([, k]) => k === 'none')].filter((i) => i >= 0), showIf: when(prof), text: `${text} (до 3)`, options };
};
const license = (id, prof, text, yes = 'Да', mid = 'Во подготовка сум', no = 'Не', gate = {}) => ({
  id, kind: 'fact', showIf: { ...when(prof), ...gate }, text,
  options: [{ t: yes, set: { profLicense: 2 } }, { t: mid, set: { profLicense: 1 } }, { t: no, set: { profLicense: 0 } }],
});

// ── Profession follow-ups (only the chosen profession's questions are shown) ─
const TRACK = [
  // Law — the deepest track
  where('L1', 'law', 'Во каква улога сте работеле како правник?', [
    ['Во адвокатска канцеларија', 'private'], ['Во фирма — како правник во компанија', 'inhouse'],
    ['Кај нотар, извршител или во суд', 'justice'], ['Во државна институција или општина', 'public'],
    ['Сè уште немам работено во струката', 'none'],
  ]),
  license('L2', 'law', 'Имате ли положен правосуден испит?', 'Да', 'Се подготвувам', 'Не', { L1: [0, 1, 2, 3] }),
  area('L3', 'law', 'Која област на правото најмногу ја познавате?', [
    ['Трговско право и договори', 'commercial'], ['Работно право', 'labor'], ['Недвижности и имотно право', 'realestate'],
    ['Семејно и наследно право', 'family'], ['Кривично право', 'criminal'],
    ['ИТ, лични податоци и интелектуална сопственост', 'it'], ['Даночно и финансиско право', 'tax'],
  ]),
  { id: 'L4', kind: 'fact', multi: true, max: 2, showIf: { ...when('law'), L1: [0, 1, 2, 3] }, text: 'Што Ве привлекува во правото? (до 2)', options: [
    { t: 'Застапување пред суд', set: { profPref: 'court' } },
    { t: 'Советување, договори и преговори', set: { profPref: 'advisory' } },
    { t: 'Посредување и мирно решавање спорови', set: { profPref: 'mediation' } },
    { t: 'Бизнис — правото ми е поддршка, не цел', set: { profPref: 'business' } },
  ] },
  { id: 'L5', kind: 'fact', showIf: { ...when('law'), L1: [0] }, text: 'Колку долго работите (или работевте) во адвокатура?', options: [
    { t: 'Помалку од 2 години (приправник)', set: { profDepth: 1 } }, { t: '2 до 5 години', set: { profDepth: 2 } },
    { t: 'Повеќе од 5 години', set: { profDepth: 3 } }, { t: 'Имам своја канцеларија', set: { profDepth: 4 } },
  ] },

  // Economics / finance / accounting
  where('E1', 'econ', 'Каде сте работеле во струката?', [
    ['Во сметководствено биро', 'bureau'], ['Во финансии на фирма', 'inhouse'], ['Во банка или осигурување', 'bank'],
    ['Во државна институција', 'public'], ['Сè уште немам работено во струката', 'none'],
  ]),
  license('E2', 'econ', 'Имате ли лиценца за сметководител, ревизор или финансиски советник?', 'Да', 'Во подготовка сум', 'Не', { E1: [0, 1, 2, 3] }),
  area('E3', 'econ', 'Што најдобро го знаете?', [
    ['Сметководство и даноци', 'tax'], ['Финансиска анализа и планирање', 'finance'], ['Банкарство и кредити', 'bank'],
    ['Продажба и маркетинг', 'sales'], ['ЕУ проекти и грантови', 'grants'], ['Увоз и извоз', 'trade'],
  ]),

  // Medicine / dentistry / pharmacy
  area('D1', 'med', 'Која е Вашата област?', [
    ['Општа медицина', 'general'], ['Стоматологија', 'dental'], ['Фармација', 'pharmacy'],
    ['Специјалистичка медицина', 'specialist'], ['Естетска медицина', 'aesthetic'],
  ]),
  where('D2', 'med', 'Каде работите (или работевте)?', [
    ['Во јавна болница или здравен дом', 'public'], ['Во приватна ординација или клиника', 'private'],
    ['Во аптека', 'pharmacy'], ['Во фармацевтска компанија', 'industry'], ['Сè уште немам работено во струката', 'none'],
  ]),
  license('D3', 'med', 'Имате ли лиценца за самостојна работа?', 'Да', 'Во подготовка сум', 'Не', { D2: [0, 1, 2, 3] }),

  // Health care / physiotherapy / psychology
  area('H1', 'health', 'Која е Вашата област?', [
    ['Физиотерапија и рехабилитација', 'physio'], ['Медицинска нега', 'nursing'], ['Психологија и советување', 'psych'],
    ['Нутриционизам', 'nutrition'], ['Логопедија и дефектологија', 'speech'],
  ]),
  where('H2', 'health', 'Каде работите (или работевте)?', [
    ['Во јавна установа', 'public'], ['Во приватен центар', 'private'], ['Самостојно, со свои клиенти', 'self'],
    ['Во странство', 'abroad'], ['Сè уште немам работено во струката', 'none'],
  ]),

  // IT
  area('I1', 'it', 'Што најмногу работите?', [
    ['Веб и мобилни апликации', 'web'], ['Бекенд, системи и облак', 'backend'], ['UI/UX дизајн', 'design'],
    ['Податоци и вештачка интелигенција', 'data'], ['Тестирање и квалитет', 'qa'], ['Мрежи и одржување на ИТ', 'support'],
  ]),
  where('I2', 'it', 'За кого работите?', [
    ['За домашна фирма', 'local'], ['За странска фирма, од дома', 'foreign', { m: { export: 1 } }],
    ['Фриленс, за повеќе клиенти', 'freelance', { m: { export: 1, time: 1 } }], ['Сè уште учам', 'none'],
  ]),

  // Engineering
  area('N1', 'eng', 'Која е Вашата инженерска област?', [
    ['Градежништво', 'civil'], ['Машинство', 'mechanical'], ['Електро и енергетика', 'electrical'],
    ['Хемија и технологија', 'chemical'], ['Сообраќај и транспорт', 'traffic'],
  ]),
  license('N2', 'eng', 'Имате ли овластување или лиценца за проектирање или надзор?'),

  // Architecture / design
  area('A1', 'arch', 'Што најмногу работите?', [
    ['Архитектура', 'architecture'], ['Ентериер', 'interior'], ['Графички дизајн и бренд', 'graphic'],
    ['Индустриски и продуктен дизајн', 'product'], ['Пејзажна архитектура', 'landscape'],
  ]),

  // Marketing / media
  area('K1', 'mkt', 'Што најмногу работите?', [
    ['Дигитален маркетинг и реклами', 'digital'], ['Социјални мрежи и содржини', 'social'], ['ПР и комуникации', 'pr'],
    ['Новинарство', 'journalism'], ['Маркетинг на производи и продажба', 'product'],
  ]),

  // Education / languages
  area('U1', 'edu', 'Која е Вашата област?', [
    ['Странски јазици', 'languages'], ['Математика и природни науки', 'stem'], ['Предучилишно воспитување', 'preschool'],
    ['Обуки за возрасни и компании', 'training'], ['Музика или уметност', 'arts'],
  ]),
  where('U2', 'edu', 'Каде предавате (или предававте)?', [
    ['Во јавно училиште', 'public'], ['Во приватно училиште или центар', 'private'], ['Приватни часови', 'self'],
    ['Онлајн, за странски ученици', 'online', { m: { export: 1 } }], ['Сè уште не предавам', 'none'],
  ]),

  // Hospitality / tourism
  area('O1', 'hosp', 'Каде е Вашето искуство?', [
    ['Кујна и готвење', 'kitchen'], ['Слатки и пекарство', 'pastry'], ['Бар и кафе', 'bar'],
    ['Хотел и рецепција', 'hotel'], ['Туризам и водење тури', 'tourism'], ['Настани и кетеринг', 'events'],
  ]),
  where('O2', 'hosp', 'Каде работевте најмногу?', [
    ['Во ресторан или хотел во Македонија', 'local'], ['Во странство (сезонски или постојано)', 'abroad'],
    ['Имам свој објект', 'own'], ['Сè уште немам работено во струката', 'none'],
  ]),

  // Agriculture / food technology
  area('G1', 'agro', 'Која е Вашата област?', [
    ['Поледелство и градинарство', 'crops'], ['Овоштарство и лозарство', 'orchard'], ['Сточарство и ветерина', 'livestock'],
    ['Технологија и преработка на храна', 'foodtech'], ['Пчеларство', 'bees'],
  ]),
  { id: 'G2', kind: 'fact', showIf: when('agro'), text: 'Имате ли земја, стопанство или простор за производство?', options: [
    { t: 'Да, сопствени', set: { space: 2 } }, { t: 'Семејни — може да се користат', set: { space: 2, familyBiz: true } },
    { t: 'Не, би изнајмил/а', set: { space: 1 } }, { t: 'Не', set: { space: 0 } },
  ] },

  // Trade / sales
  area('S1', 'sales', 'Што најмногу сте продавале?', [
    ['Храна и широка потрошувачка', 'fmcg'], ['Техника и електроника', 'tech'], ['Градежни материјали', 'building'],
    ['Облека и обувки', 'fashion'], ['Опрема за фирми (Б2Б)', 'b2b'], ['Онлајн продажба', 'online'],
  ]),
  where('S2', 'sales', 'Во каков вид продажба?', [
    ['Малопродажба (во дуќан)', 'retail'], ['Големопродажба и дистрибуција', 'wholesale'], ['Теренска продажба', 'field'],
    ['Имам свој дуќан', 'own'], ['Онлајн', 'online'],
  ]),

  // Crafts
  area('C1', 'craft', 'Кој е Вашиот занает?', [
    ['Електрика', 'electric'], ['Водовод и греење', 'plumbing'], ['Механика и возила', 'mechanic'],
    ['Столарија', 'carpentry'], ['Метал и бравар', 'metal'], ['Градежни работи', 'construction'], ['Шиење и текстил', 'textile'],
  ]),
  license('C2', 'craft', 'Имате ли сертификат или мајсторска диплома?', 'Да', 'Не, но имам многу искуство', 'Не'),

  // Beauty / sport
  area('B1', 'beauty', 'Која е Вашата област?', [
    ['Фризерство', 'hair'], ['Козметика и нокти', 'cosmetics'], ['Масажа и спа', 'spa'],
    ['Фитнес и персонален тренинг', 'fitness'], ['Јога, пилатес или танц', 'yoga'],
  ]),

  // Transport / logistics
  area('R1T', 'transport', 'Што најмногу работите?', [
    ['Меѓународен транспорт', 'intl'], ['Локална достава', 'delivery'], ['Шпедиција и царина', 'customs'],
    ['Магацин и логистика', 'warehouse'], ['Патнички превоз', 'passenger'],
  ]),
  { id: 'R2T', kind: 'fact', showIf: when('transport'), text: 'Имате ли свое возило или професионална возачка дозвола?', options: [
    { t: 'Да, и возило и дозвола', set: { vehicle: 2 } }, { t: 'Само професионална дозвола', set: { vehicle: 1 } }, { t: 'Не', set: { vehicle: 0 } },
  ] },

  // Administration / HR
  area('M1A', 'admin', 'Што најмногу работите?', [
    ['Човечки ресурси', 'hr'], ['Проектен менаџмент', 'projects'], ['Канцелариско работење', 'office'],
    ['Набавки', 'purchasing'], ['Оперативно водење', 'operations'],
  ]),

  // Art / photo / video / music
  area('V1', 'art', 'Што најмногу работите?', [
    ['Фотографија', 'photo'], ['Видео и монтажа', 'video'], ['Музика', 'music'],
    ['Ликовна и применета уметност', 'fineart'], ['Пишување и содржини', 'writing'],
  ]),

  // No specific profession
  area('X1', 'none', 'Што најмногу сакате да работите?', [
    ['Со луѓе', 'people'], ['Со раце — нешто конкретно', 'hands'], ['Со бројки и компјутер', 'numbers'],
    ['Продавање', 'selling'], ['Организирање', 'organizing'],
  ]),
];

// ── Business direction the person already has in mind — the strongest signal, even outside the profession ──
const INTENTS = {
  food:       { label: 'Храна и пијалаци (ресторан, кафе, пекара, кетеринг, преработка)', short: 'храна и пијалаци', m: { hospitality: 1.5, production: 1 },
    ideas: ['restaurant', 'cafe', 'bakery', 'catering', 'food_processing', 'food_truck', 'winery', 'farm_box'] },
  trade:      { label: 'Трговија (продавница, онлајн продажба, увоз)', short: 'трговија', m: { trade: 2 },
    ideas: ['online_shop', 'import_distribution', 'specialty_shop', 'building_supplies', 'medical_supplies', 'agri_inputs'] },
  services:   { label: 'Услуги за домаќинства и фирми', short: 'услуги', m: { service: 2 },
    ideas: ['cleaning', 'renovation_company', 'craft_solo', 'car_service', 'courier', 'it_support', 'elder_care', 'events_agency'] },
  knowledge:  { label: 'Стручни услуги и консултации', short: 'стручни услуги', m: { time: 2 },
    ideas: ['company_services', 'solo_lawyer', 'legal_compliance', 'accounting_office', 'grants_consult', 'cfo_service', 'business_consult', 'corporate_training', 'design_bureau', 'translation'] },
  digital:    { label: 'ИТ, дизајн и дигитални производи', short: 'дигитални услуги', m: { export: 1.5, time: 0.5 },
    ideas: ['it_freelance', 'software_agency', 'saas_product', 'brand_design', 'marketing_agency', 'online_courses', 'content_studio'] },
  production: { label: 'Производство и занаети', short: 'производство', m: { production: 2 },
    ideas: ['food_processing', 'bakery', 'furniture', 'textile', 'solar_install', 'winery'] },
  tourism:    { label: 'Туризам и сместување', short: 'туризам', m: { hospitality: 2 },
    ideas: ['guesthouse', 'tours', 're_management', 'cafe', 'restaurant'] },
  realestate: { label: 'Недвижности', short: 'недвижности', m: { realestate: 2 },
    ideas: ['re_agency', 're_rent', 're_management', 're_flip', 're_legal'] },
  agro:       { label: 'Земјоделство', short: 'земјоделство', m: { agro: 2 },
    ideas: ['greenhouse', 'orchard', 'honey', 'dairy_farm', 'farm_box', 'winery'] },
  wellness:   { label: 'Здравје, убавина и спорт', short: 'здравје и убавина', m: { service: 2 },
    ideas: ['beauty_salon', 'fitness_studio', 'personal_trainer', 'physio_studio', 'aesthetic_clinic', 'private_practice', 'psych_practice'] },
  education:  { label: 'Образование и обуки', short: 'образование', m: { service: 1, time: 1 },
    ideas: ['language_school', 'online_courses', 'tutoring_center', 'kindergarten', 'music_school', 'corporate_training'] },
};
const INTENT_KEYS = Object.keys(INTENTS);
const INTENT_QUESTION = {
  id: 'W1', kind: 'fact', multi: true, max: 3, exclusive: [INTENT_KEYS.length],
  text: 'Имате ли веќе насока за бизнис што би сакале да го почнете? (до 3)',
  options: [
    ...INTENT_KEYS.map((k) => ({ t: INTENTS[k].label, set: { intent: k }, m: INTENTS[k].m })),
    { t: 'Сè уште немам насока', set: {} },
  ],
};
// „What specifically?" — one follow-up per chosen direction; options are concrete businesses.
const buildIntentFollowups = (IDEA_TITLES) => INTENT_KEYS.map((k, i) => {
  const list = INTENTS[k].ideas.map((key) => IDEA_TITLES[key]).filter(Boolean);
  return {
    id: `W_${k}`, kind: 'fact', multi: true, max: 3, exclusive: [list.length], showIf: { W1: [i] },
    text: `Што конкретно Ве привлекува во „${INTENTS[k].short}"? (до 3)`,
    options: [...INTENTS[k].ideas.filter((key) => IDEA_TITLES[key]).map((key) => ({ t: IDEA_TITLES[key], set: { intentIdea: key } })),
      { t: 'Нешто друго / сè уште не знам', set: {} }],
  };
});

// ── Per selected field, first ask the relationship to it; detailed questions only with real experience ──
// („Право — каква е Вашата врска?" → work now / worked before / education only / experience without a degree)
const STATUS_OK = [0, 1, 3]; // work now, worked before, experience without a degree → ask the details
const statusQuestion = (prof) => ({
  id: `S_${prof}`, kind: 'fact', showIf: when(prof),
  text: `„${PROFESSIONS[prof].label}" — каква е Вашата врска со оваа област?`,
  options: [
    { t: 'Работам во неа сега', set: { [`status_${prof}`]: 'active' } },
    { t: 'Работев во неа порано', set: { [`status_${prof}`]: 'past' } },
    { t: 'Само образование — немам работено во неа', set: { [`status_${prof}`]: 'edu' } },
    { t: 'Имам искуство без формално образование', set: { [`status_${prof}`]: 'self' } },
  ],
});
const TRACK_GATED = [];
{
  let last = null;
  for (const q of TRACK) {
    const prof = PROF_KEYS[q.showIf.F13[0]];
    const group = PROFESSIONS[prof].label; // shown in the progress line while inside this field's block
    if (prof !== 'none' && prof !== last) TRACK_GATED.push({ ...statusQuestion(prof), group });
    last = prof;
    TRACK_GATED.push(prof === 'none' ? q : { ...q, group, showIf: { ...q.showIf, [`S_${prof}`]: STATUS_OK } });
  }
}

// Readable labels for the areas (used in reasons)
const AREA_LABELS = Object.fromEntries(TRACK.flatMap((q) => q.options.filter((o) => o.set && o.set.profArea).map((o) => [o.set.profArea, o.t])));

// ── Real estate as a business type (added to MODELS) ────────────────────────
const REALESTATE_MODEL = {
  label: 'Недвижности',
  examples: 'агенција за недвижности, издавање станови и локали, управување со објекти, реновирање и препродажба',
  capital: 'од ниско (агенција) до високо (купување)',
  context: 'Пазарот на недвижности во Македонија е активен, но непрегледен: купувачите и продавачите бараат доверба, проверени документи и добар посредник. Агенцијата бара малку капитал, а купувањето и издавањето бараат многу.',
  pitfall: 'Нерешени имотни документи и преценето очекување за брза заработка.',
};

/**
 * Specific business ideas. Fields:
 *   model    – business type (MODELS key)
 *   prof     – { profession: ['area', …] | '*' } professional match ('*' = any area)
 *   talents  – talents that matter most
 *   paths    – profiles it suits: founder | selfEmployed | intrapreneur | employee(as a side business)
 *   capital  – needed start capital level 0–4 (same scale as F8)
 *   risk     – 1 low · 2 medium · 3 high
 *   license  – true if a licence/permit is a precondition (mentioned in the reasons)
 *   why      – one line: why this business makes sense in Macedonia
 *   first    – the first concrete step
 */
const idea = (key, title, model, o) => ({ key, title, model, prof: {}, talents: [], paths: ['founder', 'selfEmployed'], capital: 1, risk: 2, ...o });
const IDEAS = [
  // Law
  idea('solo_lawyer', 'Самостојна адвокатска канцеларија', 'time', { prof: { law: '*' }, talents: ['resp', 'sell', 'auto'], paths: ['selfEmployed', 'founder'], capital: 1, risk: 1, license: true,
    why: 'Фирмите и граѓаните бараат адвокат на кого може да му веруваат — препораките и специјализацијата носат клиенти.', first: 'Проверете ги условите за упис во Адвокатската комора и изберете една област по која ќе бидете препознатливи.' }),
  idea('law_firm', 'Адвокатско друштво со тим', 'service', { prof: { law: ['commercial', 'labor', 'realestate', 'tax'] }, talents: ['lead', 'sell', 'network'], paths: ['founder'], capital: 2, risk: 2, license: true,
    why: 'Средните фирми бараат канцеларија што покрива повеќе области — тим со јасна поделба на работата расте побрзо од соло канцеларија.', first: 'Најдете партнер со комплементарна област и договорете поделба на клиенти и трошоци.' }),
  idea('mediator', 'Медијатор за деловни и семејни спорови', 'time', { prof: { law: '*', health: ['psych'] }, talents: ['empathy', 'calm', 'resp'], paths: ['selfEmployed'], capital: 0, risk: 1, license: true,
    why: 'Судските постапки траат долго; медијацијата е побрза и поевтина, а свеста за неа расте.', first: 'Проверете ја обуката и уписот во Именикот на медијатори.' }),
  idea('company_services', 'Агенција за основање фирми и деловни документи', 'time', { prof: { law: ['commercial', 'labor', 'tax'], econ: ['tax'], admin: '*' }, talents: ['order', 'resp', 'sell'], capital: 1, risk: 1,
    why: 'Секоја нова фирма има потреба од основање, договори и редовни документи — пакет-услуга е лесно разбирлива за клиентите.', first: 'Направете три пакети со фиксна цена (основање, вработување, годишно одржување) и понудете ги на сметководители.' }),
  idea('legal_compliance', 'Консултант за усогласеност и заштита на лични податоци', 'time', { prof: { law: ['it', 'labor', 'commercial'], admin: ['hr'] }, talents: ['analysis', 'order', 'learning'], paths: ['selfEmployed', 'founder'], capital: 0, risk: 1,
    why: 'Фирмите имаат обврски за лични податоци, работни односи и безбедност — мнозина не знаат каде стојат.', first: 'Подгответе чек-листа за усогласеност и понудете бесплатна проверка на пет фирми.' }),

  // Economics / finance
  idea('accounting_office', 'Сметководствено биро', 'time', { prof: { econ: ['tax', 'finance'] }, talents: ['order', 'resp', 'analysis'], capital: 1, risk: 1, license: true,
    why: 'Секоја фирма мора да има сметководител — приходот е месечен и предвидлив, а клиентите ретко менуваат биро.', first: 'Проверете ги условите за лиценца и почнете со неколку мали фирми од Вашата мрежа.' }),
  idea('grants_consult', 'Консултант за грантови и ЕУ проекти', 'time', { prof: { econ: ['grants', 'finance'], admin: ['projects'], agro: '*' }, talents: ['analysis', 'order', 'network'], paths: ['selfEmployed', 'founder'], capital: 0, risk: 2,
    why: 'Земјоделците и малите фирми не ги користат доволно ИПАРД, Фондот за иновации и други програми — потребна им е помош.', first: 'Изберете еден фонд, научете ги условите детално и понудете подготовка на апликација за успешна провизија.' }),
  idea('cfo_service', 'Финансиски директор „на повик" за мали фирми', 'time', { prof: { econ: ['finance', 'bank'] }, talents: ['money', 'analysis', 'sell'], paths: ['selfEmployed'], capital: 0, risk: 1,
    why: 'Малите фирми не можат да платат финансиски директор со полно работно време, но им треба некој да ги води бројките.', first: 'Понудете месечен пакет: буџет, паричен тек и средба со сопственикот еднаш месечно.' }),
  idea('foreign_bookkeeping', 'Сметководство и бек-офис за странски фирми', 'export', { prof: { econ: ['tax', 'finance'], admin: '*' }, talents: ['order', 'auto', 'learning'], paths: ['selfEmployed', 'founder'], capital: 0, risk: 1,
    why: 'Странските фирми бараат прецизна и поевтина поддршка — со добар англиски, тоа е стабилен извоз на услуги.', first: 'Поставете профил на меѓународни платформи и понудете пробен месец на една странска фирма.' }),

  // Medicine / health
  idea('private_practice', 'Приватна ординација', 'service', { prof: { med: ['general', 'specialist'] }, talents: ['resp', 'empathy', 'lead'], capital: 3, risk: 2, license: true,
    why: 'Пациентите сè почесто избираат приватна ординација поради брзина и однос — доверливиот лекар носи постојани пациенти.', first: 'Проверете ги условите за дозвола и опрема, и пресметајте колку пациенти неделно Ви се потребни за рентабилност.' }),
  idea('dental_office', 'Стоматолошка ординација', 'service', { prof: { med: ['dental'] }, talents: ['resp', 'learning', 'empathy'], capital: 3, risk: 2, license: true,
    why: 'Стоматологијата е една од најбараните приватни здравствени услуги, вклучително и за пациенти од странство.', first: 'Започнете со помала опрема или со заеднички простор со друг стоматолог.' }),
  idea('pharmacy', 'Аптека', 'trade', { prof: { med: ['pharmacy'] }, talents: ['order', 'resp', 'money'], capital: 4, risk: 2, license: true,
    why: 'Аптеката има постојан промет, но маргините се мали и конкуренцијата на синџирите е голема — локацијата одлучува.', first: 'Анализирајте три локации според бројот на ординации и жители во близина.' }),
  idea('aesthetic_clinic', 'Естетски центар', 'service', { prof: { med: ['aesthetic', 'dental'], beauty: ['cosmetics', 'spa'] }, talents: ['sell', 'empathy', 'drive'], paths: ['founder'], capital: 3, risk: 3, license: true,
    why: 'Побарувачката за естетски третмани расте брзо, а клиентите плаќаат за доверба и резултат.', first: 'Почнете со неколку третмани во изнајмен простор и градете портфолио со дозвола од клиентите.' }),
  idea('physio_studio', 'Физиотерапевтско студио', 'service', { prof: { health: ['physio'], beauty: ['fitness', 'spa'] }, talents: ['empathy', 'resp', 'grit'], capital: 2, risk: 1,
    why: 'Канцелариската работа и спортот носат постојана потреба од физиотерапија, а приватните термини се брзо полни.', first: 'Почнете со термини во изнајмен простор и соработка со фитнес центри и спортски клубови.' }),
  idea('psych_practice', 'Психолошко советувалиште (во живо и онлајн)', 'time', { prof: { health: ['psych'] }, talents: ['empathy', 'calm', 'resp'], paths: ['selfEmployed'], capital: 0, risk: 1, license: true,
    why: 'Свеста за менталното здравје расте, а онлајн советувањето ги отвора и дијаспората и другите градови.', first: 'Проверете ги условите за самостојна работа и понудете онлајн термини за почеток.' }),
  idea('elder_care', 'Нега и помош на постари лица дома', 'service', { prof: { health: ['nursing'], none: ['people'] }, talents: ['empathy', 'resp', 'lead'], capital: 1, risk: 1,
    why: 'Многу постари луѓе живеат сами, а децата им се во странство — бараат сигурна и чесна нега.', first: 'Формирајте тим од двајца-тројца негуватели и понудете месечни пакети на семејства во дијаспората.' }),

  // IT
  idea('it_freelance', 'ИТ фриленс за странски клиенти', 'export', { prof: { it: '*' }, talents: ['auto', 'learning', 'resp'], paths: ['selfEmployed'], capital: 0, risk: 1,
    why: 'Цени по странски стандард, трошоци по домашен — едно од најисплатливите самовработувања во Македонија.', first: 'Поставете портфолио со три проекти и аплицирајте на пет проекти неделно на меѓународни платформи.' }),
  idea('software_agency', 'Софтверска агенција', 'service', { prof: { it: ['web', 'backend', 'design', 'data'] }, talents: ['lead', 'sell', 'order'], paths: ['founder'], capital: 1, risk: 2,
    why: 'Странските клиенти бараат сигурни тимови, а растот доаѓа со добри луѓе и добри процеси.', first: 'Почнете со еден редовен клиент и еден соработник, па растете од заработеното.' }),
  idea('saas_product', 'Свој дигитален производ или апликација', 'export', { prof: { it: ['web', 'backend', 'data'], arch: ['product'] }, talents: ['ideas', 'risk', 'grit'], paths: ['founder', 'selfEmployed'], capital: 1, risk: 3,
    why: 'Производот може да се продава и додека спиете, но бара трпение и маркетинг пред да донесе приход.', first: 'Разговарајте со 10 потенцијални корисници пред да напишете ред код.' }),
  idea('it_support', 'ИТ поддршка и одржување за мали фирми', 'service', { prof: { it: ['support', 'backend'] }, talents: ['resp', 'calm', 'empathy'], capital: 1, risk: 1,
    why: 'Малите фирми немаат свој ИТ човек, а без компјутери не можат да работат — месечните договори носат стабилен приход.', first: 'Понудете месечен пакет на 10 фирми во Вашиот град.' }),

  // Engineering / construction / energy
  idea('design_bureau', 'Проектантско биро и надзор', 'time', { prof: { eng: ['civil', 'electrical', 'mechanical'], arch: ['architecture'] }, talents: ['order', 'analysis', 'resp'], capital: 1, risk: 1, license: true,
    why: 'Секоја градба бара проект и надзор — со овластување и добри референци, работата доаѓа преку инвеститори.', first: 'Поврзете се со двајца-тројца градежни инвеститори и понудете соработка по проект.' }),
  idea('solar_install', 'Инсталација на соларни панели и енергетска ефикасност', 'service', { prof: { eng: ['electrical', 'mechanical'], craft: ['electric', 'plumbing'] }, talents: ['action', 'sell', 'resp'], paths: ['founder', 'selfEmployed'], capital: 2, risk: 2,
    why: 'Цените на струјата и субвенциите го забрзаа интересот за соларни системи кај домаќинства и фирми.', first: 'Работете неколку проекти со искусен инсталатер и подгответе понуда со пресметка на враќање на инвестицијата.' }),
  idea('renovation_company', 'Фирма за реновирање и градежни работи', 'service', { prof: { craft: ['construction', 'plumbing', 'electric', 'carpentry'], eng: ['civil'] }, talents: ['lead', 'resp', 'grit'], paths: ['founder'], capital: 2, risk: 2,
    why: 'Реновирањата се бараат постојано, а клиентите тешко наоѓаат мајстори што ги почитуваат роковите.', first: 'Формирајте мала екипа, фотографирајте ги завршените работи и градете препораки.' }),

  // Architecture / design / media / art
  idea('arch_studio', 'Студио за архитектура и ентериер', 'time', { prof: { arch: ['architecture', 'interior', 'landscape'] }, talents: ['ideas', 'sell', 'resp'], capital: 1, risk: 2,
    why: 'Купувачите на нови станови и деловни простори бараат ентериер и проект „клуч на рака".', first: 'Соработувајте со агенција за недвижности или градежна фирма за прв проект со видливо портфолио.' }),
  idea('brand_design', 'Графички дизајн и брендирање', 'export', { prof: { arch: ['graphic', 'product'], mkt: '*', art: ['fineart'] }, talents: ['ideas', 'auto', 'empathy'], paths: ['selfEmployed'], capital: 0, risk: 1,
    why: 'Малите фирми и странските клиенти бараат лого, визуелен идентитет и материјали — портфолиото ги носи нарачките.', first: 'Направете пакет „бренд за нова фирма" и понудете го преку сметководители и агенции за основање.' }),
  idea('marketing_agency', 'Дигитална маркетинг агенција', 'service', { prof: { mkt: ['digital', 'social', 'product'] }, talents: ['sell', 'ideas', 'drive'], paths: ['founder', 'selfEmployed'], capital: 1, risk: 2,
    why: 'Повеќето мали фирми знаат дека треба реклами на интернет, но немаат кој да ги води.', first: 'Водете ги мрежите на две-три локални фирми и покажете мерливи резултати пред да растете.' }),
  idea('content_studio', 'Продукција на видео и фото содржини', 'time', { prof: { art: ['photo', 'video'], mkt: ['social'] }, talents: ['ideas', 'auto', 'grit'], paths: ['selfEmployed', 'founder'], capital: 2, risk: 2,
    why: 'Фирмите сè повеќе комуницираат преку видео, а настаните (свадби, конференции) бараат професионалец.', first: 'Изберете ниша (храна, недвижности, настани) и снимете три примери бесплатно за портфолио.' }),
  idea('pr_writing', 'ПР и пишување содржини за фирми', 'time', { prof: { mkt: ['pr', 'journalism'], art: ['writing'] }, talents: ['ideas', 'network', 'auto'], paths: ['selfEmployed'], capital: 0, risk: 1,
    why: 'Фирмите бараат јасни текстови за веб, мрежи и медиуми — добриот пишувач е редок.', first: 'Понудете месечен пакет од четири текста на пет фирми.' }),
  idea('music_school', 'Музичка или уметничка школа', 'service', { prof: { art: ['music', 'fineart'], edu: ['arts'] }, talents: ['empathy', 'grit', 'lead'], capital: 1, risk: 1,
    why: 'Родителите вложуваат во хоби и таленти на децата — групните часови носат стабилен месечен приход.', first: 'Почнете со групи во изнајмен простор попладне и на викенд.' }),

  // Education / languages
  idea('language_school', 'Школа за странски јазици', 'service', { prof: { edu: ['languages'] }, talents: ['empathy', 'lead', 'order'], capital: 1, risk: 1,
    why: 'Германскиот и англискиот се бараат поради работа во странство и странски фирми — побарувачката е постојана.', first: 'Почнете со групи за возрасни навечер и курсеви за вработување во Германија.' }),
  idea('online_courses', 'Онлајн часови и курсеви', 'export', { prof: { edu: '*', it: ['data', 'web'] }, talents: ['learning', 'auto', 'ideas'], paths: ['selfEmployed'], capital: 0, risk: 1,
    why: 'Онлајн можете да предавате на ученици од цела Македонија, па и од дијаспората.', first: 'Снимете бесплатна мини-лекција и понудете платен курс на тие што ќе ја погледнат.' }),
  idea('tutoring_center', 'Центар за подготовка за матура и студии', 'service', { prof: { edu: ['stem', 'languages'] }, talents: ['resp', 'lead', 'empathy'], capital: 1, risk: 1,
    why: 'Родителите плаќаат за подготовка за матура, студии и натпревари — сезоната е предвидлива.', first: 'Формирајте две групи пред следната матурска сезона.' }),
  idea('kindergarten', 'Приватна градинка или дневен престој', 'service', { prof: { edu: ['preschool'] }, talents: ['resp', 'empathy', 'lead'], paths: ['founder'], capital: 3, risk: 2, license: true,
    why: 'Местата во државните градинки не се доволни, а родителите бараат сигурно и квалитетно место.', first: 'Проверете ги условите за простор и кадар, и испитајте интерес кај родители во Вашата населба.' }),
  idea('corporate_training', 'Обуки за вработени во компании', 'time', { prof: { edu: ['training'], admin: ['hr'], mkt: '*' }, talents: ['sell', 'network', 'learning'], paths: ['selfEmployed'], capital: 0, risk: 1,
    why: 'Фирмите вложуваат во обуки за продажба, раководење и дигитални вештини, особено кога им недостасуваат кадри.', first: 'Подгответе една обука од два часа и понудете ја бесплатно на една фирма за препорака.' }),
  idea('translation', 'Преведувачка агенција и судски преводи', 'time', { prof: { edu: ['languages'], law: '*' }, talents: ['order', 'resp', 'learning'], paths: ['selfEmployed', 'founder'], capital: 0, risk: 1, license: true,
    why: 'Документите за работа и живот во странство носат постојана побарувачка за заверени преводи.', first: 'Проверете ги условите за овластен преведувач и соработувајте со агенции за вработување во странство.' }),

  // Hospitality / food
  idea('cafe', 'Кафе-бар или специјализирано кафе', 'hospitality', { prof: { hosp: ['bar'], none: ['people'] }, talents: ['empathy', 'grit', 'network'], paths: ['founder'], capital: 3, risk: 3,
    why: 'Кафето е дел од секојдневието кај нас, но конкуренцијата е огромна — успеваат местата со јасен концепт и добра локација.', first: 'Пред закуп, бројте минувачи на три локации во различни делови од денот.' }),
  idea('restaurant', 'Ресторан или брза храна', 'hospitality', { prof: { hosp: ['kitchen'] }, talents: ['lead', 'grit', 'order'], paths: ['founder'], capital: 4, risk: 3,
    why: 'Добрата храна по фер цена секогаш има гости, но трошоците и персоналот се најголемиот предизвик.', first: 'Тестирајте го менито преку достава или кетеринг пред да отворите локал.' }),
  idea('catering', 'Кетеринг и ручеци за фирми', 'hospitality', { prof: { hosp: ['kitchen', 'events', 'pastry'] }, talents: ['order', 'resp', 'sell'], capital: 2, risk: 2,
    why: 'Фирмите бараат ручеци за вработените и храна за настани — договорите носат предвидлив приход без локал за гости.', first: 'Понудете пробна недела ручеци на три фирми со 20 или повеќе вработени.' }),
  idea('bakery', 'Пекара или слаткарница', 'production', { prof: { hosp: ['pastry', 'kitchen'], agro: ['foodtech'] }, talents: ['grit', 'order', 'resp'], capital: 3, risk: 2,
    why: 'Свежото пециво и слатките се купуваат секој ден — квалитетот и рокот на испорака градат лојалност.', first: 'Почнете со нарачки за торти и колачи од дома (по прописите), па отворете производство.' }),
  idea('guesthouse', 'Апартмани и сместување за туристи', 'hospitality', { prof: { hosp: ['hotel', 'tourism'], none: '*' }, talents: ['empathy', 'order', 'resp'], capital: 4, risk: 2,
    why: 'Туризмот расте во Охрид, Скопје и планинските места, а гостите бараат уредно сместување со добри оценки.', first: 'Ако имате простор, опремете една единица и тестирајте ја една сезона на платформите за резервации.' }),
  idea('tours', 'Тури и доживувања за туристи', 'hospitality', { prof: { hosp: ['tourism'], edu: ['languages'], agro: ['orchard'] }, talents: ['empathy', 'network', 'action'], paths: ['selfEmployed', 'founder'], capital: 1, risk: 2,
    why: 'Странските туристи бараат искуства — вински тури, планинарење, готвење со домаќини — повеќе од класично разгледување.', first: 'Креирајте една тура и понудете ја на платформи за доживувања и преку хотели.' }),
  idea('food_truck', 'Храна на тркала или киоск', 'hospitality', { prof: { hosp: ['kitchen', 'bar'], none: ['hands'] }, talents: ['action', 'grit', 'sell'], capital: 2, risk: 2,
    why: 'Помало вложување од ресторан и можност да одите таму каде што се луѓето — фестивали, плажи, деловни зони.', first: 'Проверете ги дозволите и тестирајте го производот на неколку настани.' }),
  idea('events_agency', 'Агенција за настани и свадби', 'service', { prof: { hosp: ['events'], mkt: ['pr'] }, talents: ['order', 'network', 'calm'], capital: 1, risk: 2,
    why: 'Свадбите и фирмените настани се големи буџети, а организаторите што не прават грешки ги препорачуваат.', first: 'Организирајте два настани по цена на чинење за портфолио и препораки.' }),

  // Agriculture / food production
  idea('food_processing', 'Преработка на храна (ајвар, зимница, сосови)', 'production', { prof: { agro: ['foodtech', 'crops'], hosp: ['kitchen'] }, talents: ['order', 'grit', 'sell'], capital: 2, risk: 2,
    why: 'Домашниот вкус се продава добро и кај нас и во дијаспората — брендот и безбедноста на храна ја прават разликата.', first: 'Регистрирајте мал производен објект и тестирајте две-три производи на пазари и онлајн.' }),
  idea('winery', 'Вино, ракија или крафт пиво', 'production', { prof: { agro: ['orchard', 'foodtech'] }, talents: ['grit', 'learning', 'sell'], paths: ['founder'], capital: 4, risk: 3,
    why: 'Македонските вина и ракии имаат приказна, а вински туризам и извозот растат.', first: 'Почнете со мало производство и вински тури пред да вложите во голема опрема.' }),
  idea('greenhouse', 'Пластеници и зеленчук', 'agro', { prof: { agro: ['crops'] }, talents: ['grit', 'resp', 'money'], capital: 2, risk: 2,
    why: 'Свежиот домашен зеленчук има пазар цела година, особено со директна продажба и договори со маркети.', first: 'Почнете со еден пластеник и договорен купувач пред да ја зголемите површината.' }),
  idea('orchard', 'Овоштарство и јагодови плодови', 'agro', { prof: { agro: ['orchard'] }, talents: ['grit', 'resp', 'analysis'], capital: 3, risk: 2,
    why: 'Боровинки, јагоди и јаболка имаат добар извозен потенцијал, а ИПАРД поддржува нови насади.', first: 'Проверете ги условите за ИПАРД и анализирајте ја почвата пред садење.' }),
  idea('honey', 'Пчеларство и мед', 'agro', { prof: { agro: ['bees'], none: ['hands'] }, talents: ['grit', 'resp', 'calm'], paths: ['selfEmployed'], capital: 1, risk: 1,
    why: 'Мало вложување, а медот и пчелните производи се продаваат лесно со добро пакување и приказна.', first: 'Почнете со 10–20 кошници и обука кај искусен пчелар.' }),
  idea('dairy_farm', 'Мини-фарма и сирење', 'agro', { prof: { agro: ['livestock', 'foodtech'] }, talents: ['grit', 'resp', 'order'], capital: 3, risk: 2,
    why: 'Домашното сирење и млечните производи се бараат, а директната продажба носи повисока цена.', first: 'Проверете ги ветеринарните и санитарните услови и почнете со мало стадо.' }),
  idea('farm_box', 'Директна продажба на домашни производи (претплата и достава)', 'trade', { prof: { agro: '*', sales: ['fmcg', 'online'] }, talents: ['sell', 'network', 'order'], capital: 1, risk: 1,
    why: 'Градските семејства бараат свежо и домашно, а земјоделците немаат време за продажба — Вие сте мостот.', first: 'Склучете договор со пет производители и понудете неделна кутија на 30 семејства.' }),

  // Trade
  idea('online_shop', 'Онлајн продавница', 'trade', { prof: { sales: ['online', 'fashion', 'tech'], mkt: ['digital', 'social'] }, talents: ['sell', 'ideas', 'money'], paths: ['founder', 'selfEmployed'], capital: 1, risk: 2,
    why: 'Пазарувањето преку интернет расте, а нишните продавници со добар сервис се натпреваруваат со големите.', first: 'Изберете една ниша и тестирајте ја со 20 производи и платени реклами со мал буџет.' }),
  idea('import_distribution', 'Увоз и дистрибуција', 'trade', { prof: { sales: ['wholesale', 'b2b', 'fmcg'], econ: ['trade'] }, talents: ['money', 'network', 'risk'], paths: ['founder'], capital: 3, risk: 3,
    why: 'Многу производи немаат добар застапник во Македонија — ексклузивноста носи маргина.', first: 'Најдете производител без дистрибутер кај нас и договорете пробна нарачка.' }),
  idea('specialty_shop', 'Специјализирана продавница во населбата', 'trade', { prof: { sales: ['retail', 'fmcg', 'fashion'], none: ['selling'] }, talents: ['sell', 'empathy', 'order'], paths: ['founder', 'selfEmployed'], capital: 2, risk: 2,
    why: 'Луѓето пазаруваат блиску до дома, а специјализираната понуда и личниот однос ги враќаат.', first: 'Пред закуп, анализирајте што недостасува во населбата и каде минуваат луѓето.' }),
  idea('building_supplies', 'Продажба на градежни материјали и опрема', 'trade', { prof: { sales: ['building'], craft: ['construction'], eng: ['civil'] }, talents: ['network', 'money', 'sell'], paths: ['founder'], capital: 3, risk: 2,
    why: 'Градежништвото и реновирањата се постојани, а мајсторите купуваат кај оној што ги познава и им дава рок.', first: 'Почнете со договори со неколку градежни екипи пред да отворите магацин.' }),
  idea('medical_supplies', 'Медицински помагала и опрема', 'trade', { prof: { med: '*', health: '*' }, talents: ['network', 'resp', 'sell'], capital: 2, risk: 2,
    why: 'Ординациите и семејствата бараат доверлив снабдувач, а стручното знаење е предност пред обичниот трговец.', first: 'Понудете ги производите прво на ординации со кои веќе соработувате.' }),
  idea('agri_inputs', 'Агро-аптека и репроматеријали', 'trade', { prof: { agro: ['crops', 'orchard'] }, talents: ['network', 'learning', 'sell'], capital: 3, risk: 2,
    why: 'Земјоделците купуваат од стручно лице што ќе им даде и совет — знаењето е Вашата предност.', first: 'Изберете регион со многу производители и понудете бесплатни совети на терен.' }),

  // Crafts / services
  idea('craft_solo', 'Самостоен мајстор со свој бренд', 'time', { prof: { craft: '*' }, talents: ['resp', 'auto', 'grit'], paths: ['selfEmployed'], capital: 1, risk: 1,
    why: 'Добрите мајстори се бараат повеќе отколку што ги има — точноста и роковите градат листа на чекање.', first: 'Направете страница со фотографии од работите и цени „од" за најчестите интервенции.' }),
  idea('car_service', 'Авто-сервис', 'service', { prof: { craft: ['mechanic'] }, talents: ['resp', 'lead', 'learning'], paths: ['founder'], capital: 3, risk: 2,
    why: 'Возилата кај нас се постари и бараат постојан сервис — чесниот сервисер станува „семеен механичар".', first: 'Почнете во изнајмена работилница со основна опрема и градете лојални клиенти.' }),
  idea('furniture', 'Мебел по мерка и столарија', 'production', { prof: { craft: ['carpentry'], arch: ['interior', 'product'] }, talents: ['resp', 'ideas', 'grit'], capital: 2, risk: 2,
    why: 'Новите станови бараат кујни и плакари по мерка, а квалитетната домашна изработка е конкурентна на увозот.', first: 'Соработувајте со дизајнер на ентериер или агенција за недвижности за првите нарачки.' }),
  idea('textile', 'Шиење и текстил по нарачка', 'production', { prof: { craft: ['textile'], art: ['fineart'] }, talents: ['resp', 'order', 'grit'], capital: 2, risk: 2,
    why: 'Брендираната облека, работните униформи и мали серии се бараат од фирми и локални брендови.', first: 'Понудете униформи и брендирани маици на ресторани и фирми во Вашиот град.' }),
  idea('cleaning', 'Сервис за чистење домови и канцеларии', 'service', { prof: { none: ['people', 'organizing', 'hands'], admin: ['operations'] }, talents: ['order', 'lead', 'resp'], paths: ['founder'], capital: 1, risk: 1,
    why: 'Мало вложување и постојана побарувачка — фирмите и зградите бараат редовно, сигурно чистење.', first: 'Склучете договор со една зграда или фирма и вработете прв соработник.' }),
  idea('beauty_salon', 'Салон за убавина или фризерски салон', 'service', { prof: { beauty: ['hair', 'cosmetics', 'spa'] }, talents: ['empathy', 'sell', 'grit'], capital: 2, risk: 2,
    why: 'Редовните клиенти доаѓаат секој месец — сервисот и однесувањето градат лојалност.', first: 'Почнете со изнајмено место во постоечки салон и пренесете ги своите клиенти.' }),
  idea('fitness_studio', 'Фитнес, пилатес или јога студио', 'service', { prof: { beauty: ['fitness', 'yoga'], health: ['physio'] }, talents: ['empathy', 'drive', 'grit'], capital: 2, risk: 2,
    why: 'Луѓето плаќаат за заедница и резултати — малите студија со личен пристап се натпреваруваат со големите теретани.', first: 'Почнете со групни часови во изнајмен простор и месечни членарини.' }),
  idea('personal_trainer', 'Персонален тренер (во живо и онлајн)', 'time', { prof: { beauty: ['fitness'], health: ['nutrition', 'physio'] }, talents: ['empathy', 'drive', 'sell'], paths: ['selfEmployed'], capital: 0, risk: 1,
    why: 'Онлајн програмите Ви овозможуваат да имате клиенти и од дијаспората.', first: 'Документирајте ги резултатите на три клиенти и објавете ги со нивна дозвола.' }),

  // Transport / logistics
  idea('transport_company', 'Транспорт и превоз на стока', 'service', { prof: { transport: ['intl', 'delivery'] }, talents: ['resp', 'grit', 'money'], paths: ['founder', 'selfEmployed'], capital: 3, risk: 2,
    why: 'Македонските возачи и транспортни фирми се барани во регионот, а редовните линии носат стабилна работа.', first: 'Почнете со едно возило и договор со една фирма што редовно испраќа стока.' }),
  idea('courier', 'Локална достава и курирска служба', 'service', { prof: { transport: ['delivery', 'passenger'], none: ['hands'] }, talents: ['action', 'order', 'resp'], capital: 1, risk: 1,
    why: 'Онлајн продавниците и ресторани бараат брза и сигурна достава во градот.', first: 'Понудете договор за достава на три онлајн продавници во Вашиот град.' }),
  idea('freight_forwarding', 'Шпедиција и царинско застапување', 'time', { prof: { transport: ['customs', 'warehouse'], econ: ['trade'] }, talents: ['order', 'network', 'resp'], capital: 1, risk: 1, license: true,
    why: 'Увозниците и извозниците бараат некој што ги знае процедурите и брзо ги решава проблемите на граница.', first: 'Проверете ги условите за царински застапник и понудете услуги на увозници од Вашата мрежа.' }),

  // Admin / HR / operations
  idea('hr_agency', 'Агенција за вработување и регрутација', 'service', { prof: { admin: ['hr'], health: ['psych'] }, talents: ['network', 'empathy', 'sell'], paths: ['founder', 'selfEmployed'], capital: 1, risk: 2,
    why: 'Фирмите тешко наоѓаат кадри поради иселувањето — добриот регрутер вреди многу.', first: 'Специјализирајте се за една дејност и понудете провизија само за успешно вработување.' }),
  idea('business_consult', 'Консултант за организација на мали бизниси', 'time', { prof: { admin: ['operations', 'projects'], econ: ['finance'] }, talents: ['analysis', 'order', 'sell'], paths: ['selfEmployed'], capital: 0, risk: 1,
    why: 'Многу сопственици работат „по чувство" — им треба некој да воведе ред, процеси и бројки.', first: 'Понудете бесплатна анализа од еден час на пет мали фирми.' }),
  idea('virtual_assistant', 'Виртуелен асистент и бек-офис за странски фирми', 'export', { prof: { admin: '*', none: ['organizing', 'numbers'] }, talents: ['order', 'resp', 'auto'], paths: ['selfEmployed'], capital: 0, risk: 1,
    why: 'Странските фирми бараат доверлива административна поддршка на далечина — потребни се англиски и организираност.', first: 'Поставете профил на меѓународни платформи со јасна листа на услуги и цена по час.' }),

  // Real estate
  idea('re_agency', 'Агенција за недвижности', 'realestate', { prof: { sales: '*', law: ['realestate'], econ: '*', none: ['selling'] }, talents: ['sell', 'network', 'resp'], paths: ['founder', 'selfEmployed'], capital: 1, risk: 1,
    why: 'Купувачите бараат посредник на кого може да му веруваат — проверените документи и брзата комуникација се ретки.', first: 'Изберете една населба, запознајте ги сите градежни инвеститори и објавувајте проверени огласи.' }),
  idea('re_legal', 'Правна поддршка за купопродажба на недвижности', 'realestate', { prof: { law: ['realestate', 'commercial'] }, talents: ['resp', 'analysis', 'network'], paths: ['selfEmployed'], capital: 0, risk: 1, license: true,
    why: 'Проверката на имотни листови, договори и заеми е најголемата грижа на купувачите — тоа е Ваша предност.', first: 'Понудете фиксен пакет „проверка пред купување" на агенции за недвижности.' }),
  idea('re_rent', 'Купување и издавање станови или локали', 'realestate', { prof: {}, talents: ['money', 'analysis', 'calm'], paths: ['founder', 'selfEmployed', 'employee'], capital: 4, risk: 2,
    why: 'Закупнините се стабилен приход, особено во градовите со студенти и странски работници.', first: 'Пресметајте поврат после сите трошоци (данок, одржување, празни месеци) пред да купите.' }),
  idea('re_management', 'Управување со згради и краткорочно изнајмување', 'realestate', { prof: { admin: ['operations', 'office'], hosp: ['hotel'], none: ['organizing'] }, talents: ['order', 'resp', 'empathy'], capital: 1, risk: 1,
    why: 'Сопствениците во странство бараат некој да се грижи за станот и гостите — плаќаат процент од приходот.', first: 'Преземете управување со два-три стана на познаници и градете оценки на платформите.' }),
  idea('re_flip', 'Реновирање и препродажба на станови', 'realestate', { prof: { eng: ['civil'], craft: ['construction', 'carpentry'], arch: ['interior', 'architecture'] }, talents: ['risk', 'money', 'lead'], paths: ['founder'], capital: 4, risk: 3,
    why: 'Старите станови со добра локација добиваат многу на вредност по квалитетно реновирање.', first: 'Пресметајте ги сите трошоци и рокови на еден стан пред купување и имајте резерва од 20%.' }),

  // Takeover / franchise / general
  idea('franchise', 'Франшиза на познат бренд', 'takeover', { prof: {}, talents: ['order', 'lead', 'money'], paths: ['founder'], capital: 4, risk: 2,
    why: 'Готов систем и бренд, помалку експериментирање — но плаќате надомест и следите туѓи правила.', first: 'Побарајте ги бројките од постоечки франшизанти, не само од франшизорот.' }),
  idea('buy_business', 'Преземање постоечки бизнис', 'takeover', { prof: { sales: '*', econ: '*' }, talents: ['money', 'analysis', 'lead'], paths: ['founder'], capital: 4, risk: 2,
    why: 'Многу сопственици во пензиска возраст бараат наследник — клиентите и приходот веќе постојат.', first: 'Барајте финансиски извештаи за три години и разговарајте со клиентите пред понуда.' }),
  idea('family_succession', 'Преземање и модернизација на семејниот бизнис', 'takeover', { prof: {}, talents: ['resp', 'ideas', 'lead'], paths: ['founder', 'intrapreneur'], capital: 0, risk: 1, needs: 'familyBiz',
    why: 'Семејниот бизнис има клиенти и име — новата генерација може да го дигитализира и прошири.', first: 'Договорете јасна улога и рок за постепено преземање на одговорностите.' }),
];

const INTENT_FOLLOWUPS = buildIntentFollowups(Object.fromEntries(IDEAS.map((x) => [x.key, x.title])));

// Adaptive duel statements: three per type, so a type never repeats a statement.
const MODEL_STATEMENTS = {
  time:        ['Ми се допаѓа идејата луѓето да ми плаќаат за моето знаење и време.', 'Ме привлекува да бидам препознатлив стручњак кај кого доаѓаат по совет.', 'Сакам работа во која мојата вештина е главниот производ.'],
  service:     ['Ми се допаѓа идејата да водам екипа што врши услуга за многу клиенти.', 'Ме привлекува бизнис што расте со секој нов вработен.', 'Сакам да изградам сервис на кој луѓето се потпираат секој месец.'],
  trade:       ['Ми се допаѓа идејата да наоѓам добра стока и да ја продавам со заработка.', 'Ме привлекува бизнис каде парите брзо се вртат.', 'Сакам луѓето прво кај мене да доаѓаат за одреден производ.'],
  production:  ['Ми се допаѓа идејата мој производ да стои на полиците во продавниците.', 'Ме привлекува да градам нешто со опрема, процес и бренд.', 'Сакам да произведувам нешто што носи македонско име.'],
  hospitality: ['Ми се допаѓа идејата гостите да се враќаат кај мене затоа што им било убаво.', 'Ме привлекува бизнис со живост, луѓе и сезона.', 'Сакам место каде што луѓето доаѓаат да уживаат.'],
  export:      ['Ми се допаѓа идејата да работам за странски клиенти од Македонија.', 'Ме привлекува да заработувам по странски цени, со домашни трошоци.', 'Сакам моите клиенти да бидат од различни земји.'],
  takeover:    ['Ми се допаѓа идејата да купам бизнис што веќе има клиенти и приход.', 'Ме привлекува да преземам нешто постоечко и да го направам подобро.', 'Повеќе сакам готов систем отколку да почнувам од нула.'],
  agro:        ['Ми се допаѓа идејата да произведувам храна од земја или од свое стопанство.', 'Ме привлекува да преработувам домашни производи и да ги брендирам.', 'Сакам работа поврзана со природата и сезоните.'],
  realestate:  ['Ми се допаѓа идејата да заработувам од станови, куќи и локали.', 'Ме привлекува да бидам посредник при големи купопродажби.', 'Сакам имот што носи приход секој месец.'],
};

module.exports = { PROFESSIONS, PROF_KEYS, PROF_QUESTION, ROLE_QUESTION, INTENTS, INTENT_KEYS, INTENT_QUESTION, INTENT_FOLLOWUPS, TRACK: TRACK_GATED, AREA_LABELS, REALESTATE_MODEL, IDEAS, MODEL_STATEMENTS };
