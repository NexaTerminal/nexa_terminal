/**
 * Јавни алатки — the grouped „Алатки" menu and the public „peek" pages for
 * everything inside the Terminal (tasks/public-tools-plan.md, Phase 2b).
 *
 * A peek page shows what a Terminal tool is, what it checks / contains (from the
 * real question banks — see data/peekSamples.js, generated) and what you get;
 * USING it needs a free account. Plain data (no imports) so the SEO prerender
 * can read it.
 */

/** Menu groups, in order. `path` is the group page; `items` are filled from the lists below. */
export const GROUPS = [
  {
    id: 'kalkulatori', label: 'Калкулатори', labelEn: 'Calculators', path: '/alatki/kalkulatori',
    title: 'Бесплатни калкулатори за фирми — плата, камата, данок · Nexa',
    description: 'Бруто–нето плата, законска казнена камата и данок на добивка — бесплатно и без регистрација.',
    h1: 'Калкулатори',
    lead: 'Пресметките се бесплатни и веднаш, без регистрација. За печатење или PDF — бесплатна сметка.',
  },
  { id: 'dokumenti', label: 'Документи', labelEn: 'Documents', path: '/alatki/dokumenti' },
  { id: 'ai-tim', label: 'AI Тим', labelEn: 'AI Team', path: '/alatki/ai-tim' },
  {
    id: 'usoglasenost', label: 'Усогласеност', labelEn: 'Compliance', path: '/alatki/usoglasenost',
    title: 'Проверка на правна усогласеност на фирма — работни односи, БЗР, ГДПР, даноци · Nexa',
    description: 'Бесплатна проверка од 15 прашања и детални проверки по закон: работни односи, безбедност при работа, лични податоци, архива, заштита и спасување, отпад и даноци.',
    h1: 'Правна усогласеност',
    lead: 'Проверете дали фирмата ги исполнува законските обврски — прашање по прашање, со извештај што покажува каде има пропусти и како да ги поправите.',
  },
  {
    id: 'proverki', label: 'Проверки', labelEn: 'Checks', path: '/alatki/proverki',
    title: 'Деловни проверки — HR, маркетинг, сајбер безбедност, кандидати · Nexa',
    description: 'HR и оперативна проверка, маркетинг проверка, сајбер безбедност, проценка на карактер, интервју скен и тестови за бизнисот.',
    h1: 'Проверки',
    lead: 'Проверки за тоа како работи фирмата — луѓе и процеси, маркетинг, сајбер безбедност — и алатки за проценка на кандидати.',
  },
  {
    id: 'kursevi', label: 'Курсеви', labelEn: 'Courses', path: '/alatki/kursevi',
    title: 'Бесплатни курсеви за фирми — право и маркетинг · Nexa',
    description: 'Курсеви со видео, материјали за читање и тестови: удел во трговско друштво, извршување врз недвижности, локално SEO.',
    h1: 'Курсеви',
    lead: 'Кратки курсеви по модули, со видео, материјали за читање и тест на крајот на секој модул. Бесплатни за корисниците на Nexa.',
  },
  {
    id: 'vo-terminalot', label: 'Во Терминалот', labelEn: 'In the Terminal', path: '/alatki/vo-terminalot',
    title: 'Nexa Терминал — вработени, договори, клиенти и понуди на едно место · Nexa',
    description: 'Регистар на вработени со годишен одмор и потсетници, договори со рокови, анализа на договор, клиенти и понуди, набавки и јавен профил на фирмата.',
    h1: 'Сè друго во Терминалот',
    lead: 'Секојдневната работа на фирмата на едно место — бесплатно за мали и средни фирми, по регистрација.',
  },
];

// Shared „what you get" lines.
const LHC_GETS = [
  'Оцена и ниво на усогласеност за областа.',
  'Листа на пропусти, со членот од законот и што треба да направите.',
  'Документите за поправка — директно од извештајот, пополнети со податоците на фирмата.',
  'AI објаснување на извештајот и можност да прашате советник.',
];
const CHECK_GETS = [
  'Оцена по области и ниво на зрелост.',
  'Конкретни препораки за секоја област.',
  'Извештајот останува во Терминалот за да ја следите промената со текот на времето.',
];

/**
 * Peek pages. `group` → URL `/alatki/<group>/<slug>`. `sample` → key in PEEK_SAMPLES,
 * `course` → key in PEEK_SAMPLES.courses. `terminalPath` is where „Започни" leads
 * after signup. `external` items already have a public page (link straight to it).
 */
export const PEEKS = [
  // ── Усогласеност ────────────────────────────────────────────────────────
  { group: 'usoglasenost', external: '/proverka', title: 'Бесплатна проверка (15 прашања)', subtitle: 'Без регистрација', line: 'Брза проверка низ работни односи, лични податоци и безбедност при работа — резултатот веднаш.' },
  { group: 'usoglasenost', slug: 'brz-pregled', sample: 'general', terminalPath: '/terminal/legal-screening/general', title: 'Брз преглед', subtitle: '20 прашања од сите области', line: 'Случајно избрани прашања од сите области — брза слика за тоа каде стоите.' },
  { group: 'usoglasenost', slug: 'vrabotuvanje-i-dogovori', sample: 'employment-part1', terminalPath: '/terminal/legal-screening/employment-part1', title: 'Работни односи — вработување и договори', subtitle: 'Дел 1', line: 'Огласи и избор, договори за вработување, организација на работата и посебни договори.' },
  { group: 'usoglasenost', slug: 'zashtita-i-prestanok', sample: 'employment-part2', terminalPath: '/terminal/legal-screening/employment-part2', title: 'Работни односи — заштита, плата и престанок', subtitle: 'Дел 2', line: 'Заштита на работниците, исплата на плата и постапка при престанок на работниот однос.' },
  { group: 'usoglasenost', slug: 'rabotno-vreme-i-odmor', sample: 'employment-part3', terminalPath: '/terminal/legal-screening/employment-part3', title: 'Работни односи — работно време и одмор', subtitle: 'Дел 3', line: 'Работно време, прекувремена и ноќна работа, паузи, одмори и отсуства.' },
  { group: 'usoglasenost', slug: 'posebna-zashtita', sample: 'employment-part4', terminalPath: '/terminal/legal-screening/employment-part4', title: 'Работни односи — посебна заштита', subtitle: 'Дел 4', line: 'Бремени работнички, родители и лица со намалена работна способност.' },
  { group: 'usoglasenost', slug: 'bezbednost-i-zdravje-pri-rabota', sample: 'health-safety', terminalPath: '/terminal/legal-screening/health-safety', title: 'Безбедност и здравје при работа', subtitle: 'ЗБЗР и правилници', line: 'Изјава за безбедност, стручно лице и медицина на трудот, обуки, прегледи, прва помош, опрема и евиденции.' },
  { group: 'usoglasenost', slug: 'lichni-podatoci', sample: 'gdpr', terminalPath: '/terminal/legal-screening/gdpr', title: 'Заштита на лични податоци', subtitle: 'ЗЗЛП / GDPR', line: 'Евиденција на обработките, правни основи, права на субјектите, безбедност и пренос на податоци.' },
  { group: 'usoglasenost', slug: 'arhivsko-rabotenje', sample: 'archives', terminalPath: '/terminal/legal-screening/archives', title: 'Архивско и канцелариско работење', subtitle: 'Закон 135/2025', line: 'План на архивски знаци, листи со рокови, деловодник, чување, одбирање и уништување.' },
  { group: 'usoglasenost', slug: 'zashtita-i-spasuvanje', sample: 'protection-rescue', terminalPath: '/terminal/legal-screening/protection-rescue', title: 'Заштита, спасување и пожари', subtitle: 'ЗЗС и Закон за пожарникарството', line: 'Процена на загрозеност, план за заштита и спасување, противпожарна опрема и евакуација.' },
  { group: 'usoglasenost', slug: 'otpad-i-pakuvanje', sample: 'waste-management', terminalPath: '/terminal/legal-screening/waste-management', title: 'Отпад, пакување и батерии', subtitle: 'Прилагодено на дејноста', line: 'Овластен собирач, евиденција, пакување, пластични кеси, батерии и опасен отпад.' },
  { group: 'usoglasenost', slug: 'danok-na-dobivka', sample: 'tax-profit', terminalPath: '/terminal/legal-screening/tax-profit', title: 'Даноци — данок на добивка', subtitle: 'ЗДД', line: 'Непризнаени расходи, даночен режим (ДБ / ДБ-ВП), аконтации, отписи и трансферни цени.' },
  { group: 'usoglasenost', slug: 'ddv', sample: 'tax-vat', terminalPath: '/terminal/legal-screening/tax-vat', title: 'Даноци — ДДВ', subtitle: 'Закон за ДДВ', line: 'Одбивка на претходен данок, пријави и уплати, евиденции, ослободен промет и фискални сметки.' },
  { group: 'usoglasenost', slug: 'plati-i-pridonesi', sample: 'tax-payroll', terminalPath: '/terminal/legal-screening/tax-payroll', title: 'Даноци — плати и придонеси', subtitle: 'Персонален данок и придонеси', line: 'Бруто основица, бенефиции во натура, вработување наспроти договор на дело, МПИН.' },
  { group: 'usoglasenost', slug: 'danochna-disciplina', sample: 'tax-general', terminalPath: '/terminal/legal-screening/tax-general', title: 'Даноци — општа даночна дисциплина', subtitle: 'За секоја фирма', line: 'Деловни книги, чување документи, рокови на плаќање, готовина и данок по задршка.' },

  // ── Проверки ───────────────────────────────────────────────────────────
  { group: 'proverki', slug: 'hr-i-operativna', sample: 'hr', terminalPath: '/terminal/hr-screening', title: 'HR и оперативна проверка', subtitle: '20 прашања', line: 'Колку се уредени процесите, улогите, комуникацијата и мерењето во фирмата.', gets: CHECK_GETS },
  { group: 'proverki', slug: 'marketing', sample: 'marketing', terminalPath: '/terminal/marketing-screening', title: 'Маркетинг проверка', subtitle: 'Прилагодено на дејноста', line: 'Стратегија, бренд, веб, социјални мрежи, содржина, доверба, B2B канали и мерење.', gets: CHECK_GETS },
  { group: 'proverki', slug: 'sajber-bezbednost', sample: 'cyber', terminalPath: '/terminal/cyber-screening', title: 'Сајбер безбедност', subtitle: 'Прилагодено на дејноста', line: 'Уреди, податоци, мрежа, е-пошта и фишинг, пристапи, обука, инциденти и политики.', gets: CHECK_GETS },
  { group: 'proverki', slug: 'procenka-na-karakter', terminalPath: '/terminal/karakter', title: 'Проценка на карактер', subtitle: 'Nexa профил на личноста', line: 'Испратете кратка проценка на личноста до кандидат или вработен и добијте визуелен профил со објаснувања.', gets: ['Линк што го праќате до кандидатот — тој одговара без сметка.', 'Визуелен профил по пет особини, со објаснувања.', 'Сите проценки на едно место во Терминалот.'] },
  { group: 'proverki', slug: 'intervju-sken', terminalPath: '/terminal/interviews/scan', title: 'Интервју скен', subtitle: 'Пред разговорот', line: 'Кратки прашања до кандидат пред интервјуто — за меките вештини и карактерот.', gets: ['Линк што го праќате до кандидатот.', 'Преглед на одговорите со AI резиме.', 'Подготвени прашања за разговорот.'] },
  { group: 'proverki', slug: 'izlezno-intervju', terminalPath: '/terminal/interviews/exit', title: 'Излезно интервју', subtitle: 'При заминување', line: 'Структурирано излезно интервју за вработен што заминува — зошто заминува и што да подобрите.', gets: ['Линк што го праќате до вработениот.', 'Преглед на одговорите со AI резиме.', 'Насоки за подобро задржување на луѓето.'] },
  { group: 'proverki', slug: 'analiza-na-dogovor', terminalPath: '/terminal/contract-analysis', title: 'Анализа на договор', subtitle: 'AI', line: 'Прикачете договор и добијте анализа од Ваша перспектива: ризици, неповолни одредби и што да побарате да се смени.', gets: ['Анализа на ризиците од Ваша страна во договорот.', 'Одредби што се неповолни или нејасни, со предлог измени.', 'Можност да прашате Лекс или да побарате професионалец.'] },
  { group: 'proverki', external: '/test-biznis', title: 'Кој бизнис да го отворам?', subtitle: 'Без регистрација', line: 'Осум конкретни идеи за мал бизнис според Вашиот карактер, буџет и град.' },
  { group: 'proverki', external: '/test-rabota', title: 'Како да работам?', subtitle: 'Без регистрација', line: 'Вработување, самостојно, фирма со тим, производство или дуќан: што Ви одговара и дали сега е моментот.' },
  { group: 'proverki', external: '/procenka-biznis', title: 'Колку вреди мојот бизнис?', subtitle: 'Без регистрација', line: 'Индикативна проценка на вредноста на бизнисот во опсег од–до.' },
  { group: 'proverki', external: '/proverka-rabotodavac', title: 'Проверен работодавач', subtitle: 'Значка', line: 'Значка за фирмите што ги почитуваат работничките права.' },

  // ── Курсеви ───────────────────────────────────────────────────────────
  { group: 'kursevi', slug: 'udel-vo-trgovsko-drushtvo', course: 'udel-vo-drushtvo', terminalPath: '/terminal/education/course/udel-vo-drushtvo', title: 'Удел во трговско друштво', subtitle: 'Право', line: 'Права на сопствениците, стекнување, пренесување и вреднување на удел, излез од друштвото.' },
  { group: 'kursevi', slug: 'izvrshuvanje-vrz-nedvizhnosti', course: 'izvrsuvanje-nedviznosti', terminalPath: '/terminal/education/course/izvrsuvanje-nedviznosti', title: 'Извршување врз недвижности', subtitle: 'Право', line: 'Постапката од прибелешка до намирување на доверителите и предавање на имотот.' },
  { group: 'kursevi', slug: 'lokalno-seo', course: 'lokalno-seo', terminalPath: '/terminal/education/course/lokalno-seo', title: 'Локално SEO', subtitle: 'Маркетинг', line: 'Google Business Profile, NAP конзистентност, рецензии и AI SEO за локален бизнис.' },

  // ── Во Терминалот ──────────────────────────────────────────────────────
  { group: 'vo-terminalot', slug: 'vraboteni', terminalPath: '/terminal/employees', title: 'Вработени', subtitle: 'Регистар', line: 'Регистар на вработените — договори, годишен одмор и автоматски потсетници за рокови.', gets: ['Сите вработени и нивните договори на едно место.', 'Пресметан преостанат годишен одмор.', 'Потсетници пред истек на договори и рокови.', 'Документите се пополнуваат со податоците на вработениот.'] },
  { group: 'vo-terminalot', slug: 'dogovori', terminalPath: '/terminal/contracts', title: 'Договори', subtitle: 'Рокови и обврски', line: 'Следете ги договорите на фирмата — рокови, обврски и потсетници пред истек.', gets: ['Регистар на договорите со клиенти, добавувачи и закупи.', 'Потсетници пред истек и обнова.', 'Анализа на договор со AI од истото место.'] },
  { group: 'vo-terminalot', slug: 'klienti-i-ponudi', terminalPath: '/terminal/sales', title: 'Клиенти и понуди', subtitle: 'Продажба', line: 'Водете ги клиентите од прв контакт до затворена зделка и праќајте понуди што клиентот ги прифаќа со еден клик.', gets: ['Продажна инка со фази и зделки.', 'Понуди со јавен линк за прифаќање.', 'Преглед што е отворено и што чека одговор.'] },
  { group: 'vo-terminalot', slug: 'nabavki', terminalPath: '/terminal/nabavki', title: 'Регистар на набавки', subtitle: 'Понуди и обнови', line: 'Едно место по тип на набавка: понудите што ги добивате, најдобрата и потсетник кога да побарате нови.', gets: ['Понудите по тип на набавка, едни до други.', 'Датум за обнова и навремен потсетник.'] },
  { group: 'vo-terminalot', slug: 'profil-i-objavi', terminalPath: '/terminal/moj-profil', title: 'Профил на фирмата и објави', subtitle: 'Деловна мрежа', line: 'Јавна страница на фирмата и објави до деловната мрежа на Nexa.', gets: ['Јавна страница на фирмата со линк за споделување.', 'Објави и коментари во деловната мрежа.'] },
];

/** URL of a peek page (or the existing public page). */
export const peekPath = (p) => p.external || `/alatki/${p.group}/${p.slug}`;
export const groupItems = (groupId) => PEEKS.filter((p) => p.group === groupId);
export const findPeek = (groupId, slug) => PEEKS.find((p) => p.group === groupId && p.slug === slug) || null;
export const LHC_DEFAULT_GETS = LHC_GETS;

/** Login context line for peeks (?tool=<group>). */
export const LOGIN_LINE_PEEK = 'Уште еден чекор: по бесплатната регистрација Ве носиме директно до алатката.';
