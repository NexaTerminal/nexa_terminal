/**
 * „Каков бизнис ми одговара?" — QUESTIONS (strengths-style paired statements).
 * Results texts live in businessFitTest.js; the engine is services/businessFitEngine.js.
 *
 * Question kinds:
 *   fact   – 5–8 plain options that set facts (education, savings…); F4 is multi-select
 *   choice – plain options without visible scoring (financial style, plan B, fears)
 *   pair   – two statements, both reasonable; the person picks on a 5-step scale which one
 *            describes them more. Each talent appears ~5 times against different opponents,
 *            so no single answer reveals the result.
 */

const ROLE_OPTIONS = [
  { key: 'sales',      t: 'Продажба или работа со клиенти' },
  { key: 'purchasing', t: 'Набавка, магацин или логистика' },
  { key: 'finance',    t: 'Сметки, буџет, фактури или наплата' },
  { key: 'people',     t: 'Водење или распоредување луѓе' },
  { key: 'craft',      t: 'Производство, занает или техничка работа' },
  { key: 'marketing',  t: 'Маркетинг, социјални мрежи или реклама' },
  { key: 'service',    t: 'Услуга лице в лице (угостителство, нега, поправки)' },
  { key: 'digital',    t: 'ИТ, дизајн или дигитални производи' },
];

// ── Talents (18) in five domains ────────────────────────────────────────────
// Nexa's own model for future founders (paired statements, top talents, five areas).
// All area names, talent names and statements are original Nexa wording.
const DOMAINS = {
  executing:   { label: 'Дисциплина и резултат',   desc: 'Како ги завршувате работите.' },
  influencing: { label: 'Продажба и иницијатива',  desc: 'Како ги придобивате другите и ја преземате иницијативата.' },
  relating:    { label: 'Луѓе и доверба',          desc: 'Како градите доверба и тим.' },
  strategic:   { label: 'Идеи и бројки',           desc: 'Како размислувате, анализирате и одлучувате.' },
  uncertainty: { label: 'Ризик и сигурност',       desc: 'Колку Ви прија ризикот и колку Ви треба сигурност.' },
};

const TALENTS = {
  grit:     { domain: 'executing',   label: 'Упорност',               desc: 'Да продолжите и кога нема брз резултат.' },
  order:    { domain: 'executing',   label: 'Ред и планирање',        desc: 'План, рокови, документи — работите се под контрола.' },
  action:   { domain: 'executing',   label: 'Акција',                 desc: 'Брзо тргнувате и учите во од.' },
  resp:     { domain: 'executing',   label: 'Одговорност',            desc: 'Ветеното се исполнува — Вашиот збор важи.' },
  sell:     { domain: 'influencing', label: 'Продажба',               desc: 'Да побарате пари, да убедите и да преговарате.' },
  drive:    { domain: 'influencing', label: 'Амбиција',               desc: 'Сакате да победите, да растете и да се мерите.' },
  auto:     { domain: 'influencing', label: 'Самостојност',           desc: 'Сами одлучувате и Ви прија тоа.' },
  network:  { domain: 'relating',    label: 'Мрежа и односи',         desc: 'Познанства, доверба и препораки.' },
  lead:     { domain: 'relating',    label: 'Водење луѓе',            desc: 'Делегирате, мотивирате и ги развивате другите.' },
  empathy:  { domain: 'relating',    label: 'Разбирање на луѓето',    desc: 'Чувствувате што им треба на клиентите и на тимот.' },
  team:     { domain: 'relating',    label: 'Тимски дух',             desc: 'Заеднички одлуки и заеднички успех.' },
  ideas:    { domain: 'strategic',   label: 'Нови идеи',              desc: 'Гледате можности и подобри начини.' },
  money:    { domain: 'strategic',   label: 'Чувство за пари',        desc: 'Цена, маргина, поврат — знаете дали нешто се исплаќа.' },
  analysis: { domain: 'strategic',   label: 'Анализа',                desc: 'Факти, бројки и причини пред одлука.' },
  learning: { domain: 'strategic',   label: 'Стручност',              desc: 'Длабоко знаење во една област и постојано учење.' },
  risk:     { domain: 'uncertainty', label: 'Храброст за ризик',      desc: 'Тргнувате и без сигурност за исходот.' },
  calm:     { domain: 'uncertainty', label: 'Смиреност под притисок', desc: 'Јасно размислувате кога сè се случува одеднаш.' },
  security: { domain: 'uncertainty', label: 'Потреба од сигурност',   desc: 'Цените предвидливост и стабилен приход.' },
};

const { PROF_QUESTION, ROLE_QUESTION, TRACK, MODEL_STATEMENTS, RESOURCE_QUESTION, BEHAVIOUR_PAIRS } = require('./businessFitCatalog');

const side = (t, w = {}, extra = {}) => ({ t, w, ...extra });
const pair = (id, a, b, extra = {}) => ({ id, kind: 'pair', a, b, ...extra });

// ── Statement pairs: both sides are reasonable, each feeds different talents ─
// Answer = 0..4 (0 = the left statement describes me strongly, 4 = the right one strongly).
// `f` flags fire at moderate or strong agreement, `fStrong` only at strong agreement.
const PAIRS = [
  pair('P01', side('Кога ќе ми текне идеја, веднаш почнувам — деталите ги решавам во од.', { action: 1 }), side('Пред да почнам, правам јасен план со чекори и рокови.', { order: 1 })),
  pair('P02', side('Лесно им објаснувам на луѓето зошто да купат токму од мене.', { sell: 1 }), side('Најмногу уживам кога напредувам во својата струка.', { learning: 1 })),
  pair('P03', side('Ми прија кога работниот ден има јасен почеток и крај.', { security: 1 }), side('Прифаќам неизвесност ако е за нешто што самостојно го градам.', { risk: 1 })),
  pair('P04', side('Лесно чувствувам што му треба на човекот пред мене, уште пред да го каже.', { empathy: 1 }), side('Брзо пресметувам дали нешто носи заработка.', { money: 1 })),
  pair('P05', side('Најдобро работам кога никој не ми кажува како да ја вршам работата.', { auto: 1 }), side('Најдобро работам во тим во кој одлуките ги носиме заедно.', { team: 1 })),
  pair('P06', side('Кога ќе почнам нешто, го завршувам и кога ќе стане досадно.', { grit: 1 }), side('Постојано смислувам нови начини работите да се прават подобро.', { ideas: 1 })),
  pair('P07', side('Сакам да сум меѓу најдобрите во она што го правам — и тоа да се гледа.', { drive: 1 }), side('Ми е важно да имам добри односи со многу луѓе од различни средини.', { network: 1 })),
  pair('P08', side('Природно ги распоредувам задачите кога работиме во група.', { lead: 1 }), side('Пред одлука сакам да ги проверам сите бројки и факти.', { analysis: 1 })),
  pair('P09', side('Кога сè тргнува наопаку одеднаш, останувам смирено и решавам по ред.', { calm: 1 }), side('Кога ќе ветам нешто, го исполнувам по секоја цена.', { resp: 1 })),
  pair('P10', side('Подобро е да пробам и да згрешам, отколку воопшто да не пробам.', { risk: 1, action: 0.5 }), side('Подобро е да почекам и да проверам, отколку да згрешам.', { analysis: 1 })),
  pair('P11', side('Документите, сметките и роковите ми се секогаш уредни.', { order: 1 }), side('Не ми е тешко да побарам пари за својата работа.', { sell: 1 })),
  pair('P12', side('Повеќе ме радува успехот на тимот отколку личниот.', { team: 1 }), side('Сакам јасно да се види кој придонел најмногу.', { drive: 1 })),
  pair('P13', side('Сакам да навлегувам длабоко во една област, наместо да знам по малку од сè.', { learning: 1 }), side('Ме привлекуваат нови области и лесно преминувам од една на друга.', { ideas: 1 })),
  pair('P14', side('Работата најчесто ја наоѓам преку познаници и препораки.', { network: 1 }), side('Повеќе сакам самостојно да ги барам можностите, без да зависам од други.', { auto: 1 })),
  pair('P15', side('Секој месец знам точно колку трошам и на што.', { money: 1, order: 0.5 }), side('Ми е поважно клиентот да биде задоволен отколку да заработам максимално.', { empathy: 1 })),
  pair('P16', side('Не сакам долги состаноци — подобро да тргнеме и да видиме.', { action: 1 }), side('Сакам сите да се согласат пред да тргнеме.', { team: 1 })),
  pair('P17', side('Сакам работа што ќе ја имам и по десет години.', { security: 1 }), side('Сакам самостојно да одлучувам кога и колку ќе работам.', { auto: 1 })),
  pair('P18', side('Можам месеци да работам на нешто без да видам резултат.', { grit: 1 }), side('Неуспехот брзо го оставам зад себе и продолжувам.', { calm: 1 })),
  pair('P19', side('Ми прија кога некој напредува затоа што јас го научив.', { lead: 1 }), side('Ми прија кога самостојно ќе решам тешка стручна задача.', { learning: 1 })),
  pair('P20', side('Чувствувам лична одговорност за сè што ќе тргне наопаку во мојата работа.', { resp: 1 }), side('Лесно одлучувам и кога не ги знам сите информации.', { risk: 1 })),
  pair('P21', side('Ме мотивира кога имам конкуренција.', { drive: 1 }), side('Ме мотивира мирна и предвидлива средина.', { security: 1 })),
  pair('P22', side('Луѓето често ми се доверуваат за своите проблеми.', { empathy: 1 }), side('Сакам секој ден однапред да знам што ме чека.', { order: 1 })),
  pair('P23', side('Лесно започнувам разговор со непознат човек.', { sell: 1 }), side('Повеќе сакам да подготвам добар материјал отколку да убедувам во живо.', { analysis: 1 })),
  pair('P24', side('Често гледам можност таму каде што другите гледаат проблем.', { ideas: 1 }), side('Повеќе ми е важно работата да се заврши сигурно, отколку на нов начин.', { resp: 1 })),
  pair('P25', side('Под притисок работам подобро отколку без него.', { calm: 1 }), side('Најдобро работам кога сè е испланирано однапред, без изненадувања.', { order: 1 })),
  pair('P26', side('На секој настан запознавам барем неколку нови луѓе.', { network: 1 }), side('Повеќе сакам да ја завршам својата работа отколку да се дружам.', { grit: 1 })),
  pair('P27', side('Пред да купам нешто поскапо, споредувам цени и пресметувам.', { money: 1 }), side('Кога нешто ми се допаѓа, одлучувам брзо.', { action: 1 })),
  pair('P28', side('Ми пречи кога мора да барам одобрение за секоја поголема одлука.', { auto: 1 }), side('Сакам да имам луѓе со кои ја делам одговорноста.', { lead: 1 })),
  pair('P29', side('Вложувам свои пари во идеја во која верувам.', { risk: 1 }), side('Моите заштеди се за сигурност, не за ризик.', { security: 1 })),
  pair('P30', side('Пред да понудам услуга, сакам да ја знам совршено.', { learning: 1, analysis: 0.5 }, { fStrong: ['perfection'] }), side('Можам да продадам и нешто што сè уште го усовршувам.', { sell: 1, action: 0.5 })),
  pair('P31', side('Ценам работа со јасен опис, правила и работно време.', { team: 1, security: 0.5 }, { f: ['employeePref'] }), side('Ме мотивира мислата дека она што ќе го изградам ќе го носи моето име.', { drive: 1, auto: 0.5 }, { f: ['founderPref'] })),
  pair('P32', side('Лесно давам задачи на другите и ги проверувам.', { lead: 1 }), side('Повеќе сакам самостојно да ја завршам работата отколку да ја објаснувам на друг.', { grit: 1 }, { f: ['soloHero'] })),
  pair('P33', side('Добро го чувствувам расположението во групата.', { empathy: 1 }), side('Сакам да предлагам идеи што ги менуваат правилата на играта.', { ideas: 1 })),
  pair('P34', side('Не ме вознемирува кога не знам колку ќе заработам следниот месец.', { calm: 1, risk: 0.5 }), side('Ми треба сигурност дека можам да ги покријам сите обврски.', { resp: 1, security: 0.5 }, { fStrong: ['incomeAnxiety'] })),
  pair('P35', side('Кога нешто не оди по план, импровизирам на лице место.', { action: 1 }), side('Кога нешто не оди по план, прво анализирам зошто, па продолжувам.', { analysis: 1 })),
  pair('P36', side('Знам кого да прашам за речиси секој проблем.', { network: 1 }), side('Знам точно колку вреди еден час од моето време.', { money: 1 })),
  pair('P37', side('Користам листи, табели или календар за сè.', { order: 1 }), side('Најдобрите идеи ми доаѓаат кога немам строг распоред.', { ideas: 1 }, { fStrong: ['messy'] })),
  pair('P38', side('Ако другите можат, можам и јас — само подобро.', { drive: 1 }), side('Не ме вознемирува кога другите се подобри од мене.', { calm: 1 })),
  pair('P39', side('Сакам да преговарам за цена.', { sell: 1 }), side('Сакам да помагам и кога нема директна корист за мене.', { empathy: 1 })),
  pair('P40', side('Повеќе ми прија некој друг да ги носи најтешките одлуки.', { security: 1 }, { fStrong: ['safety'] }), side('Повеќе ми прија брзо да одлучам и самостојно да ги поднесам последиците.', { action: 1, risk: 0.5 })),
  pair('P41', side('Мојот збор е договор — и клиентите тоа го знаат.', { resp: 1 }), side('Поставувам свои правила, дури и кога другите не се согласуваат.', { auto: 1 })),
  pair('P42', side('Сакам да ги разберам причините зад секоја бројка.', { analysis: 1 }), side('Сакам да ги мотивирам другите кога е тешко.', { lead: 1 })),
  pair('P43', side('Постојано читам и учам за својата струка.', { learning: 1 }), side('Постојано одржувам контакт со луѓе од мојата бранша.', { network: 1 })),
  pair('P44', side('Ретко се откажувам, дури и кога другите велат дека нема смисла.', { grit: 1 }), side('Ги слушам другите кога велат дека е време да се откажеме.', { team: 1 })),
  pair('P45', side('Ако пријател ми предложи заеднички бизнис, лесно се согласувам да пробаме.', { risk: 1 }), side('Ако пријател ми предложи заеднички бизнис, прво барам план и бројки на хартија.', { money: 1 })),
  pair('P46', side('Сакам да работам без вработени — само јас и моите клиенти.', { auto: 0.5 }, { f: ['soloPref'], m: { time: 1, export: 0.5 } }), side('Сакам да изградам тим што работи и кога мене ме нема.', { lead: 0.5, drive: 0.5 }, { f: ['founderPref'], m: { service: 1, production: 0.5 } })),
  pair('P47', side('Би ме исполнило да напредувам до раководна позиција во позната компанија.', { lead: 0.5, security: 0.5 }, { f: ['intraPref'] }), side('Би ме исполнило да имам своја фирма, па макар и мала.', { auto: 0.5, risk: 0.5 }, { f: ['founderPref'] })),
  pair('P48', side('Кога нешто не успева, прво барам што јас можев да направам подобро.', { resp: 1 }), side('Кога нешто не успева, причината најчесто е во околностите.', { calm: 0.5 }, { f: ['externalLocus'] })),
];

// Money and risk as pairs (they also set facts used by the risk profile; values per answer 0..4)
const MONEY_PAIRS = [
  pair('R2', side('Кредитот е нормален алат, ако бројките се исплаќаат.', { risk: 0.5 }), side('Бизнис треба да се гради само со свои пари.', { security: 0.5 }, { fStrong: ['noDebt'] }), { section: 'money', set5: { debtOk: [2, 2, 1, 0, 0] } }),
  pair('R3', side('Ако изгубам дел од вложеното, продолжувам и барам решение.', { grit: 0.5, risk: 0.5 }), side('Ако изгубам дел од вложеното, се повлекувам навреме за да не изгубам повеќе.', { money: 0.5, analysis: 0.5 }, { fStrong: ['lossAverse'] }), { section: 'money', set5: { lossTol: [4, 3, 2, 1, 0] } }),
  pair('R5', side('Повеќе ме привлекува 50% шанса за 2.500 € отколку сигурни 1.000 €.', { risk: 0.5 }), side('Повеќе ме привлекуваат сигурни 1.000 € отколку 50% шанса за 2.500 €.', { security: 0.5 }, { fStrong: ['safety'] }), { section: 'money', set5: { riskChoice: [3, 3, 2, 1, 0] } }),
];


const FACTS = [
  { id: 'F1', kind: 'fact', text: 'Која е Вашата моментална ситуација?', options: [
    { t: 'Вработен/а сум со полно работно време', set: { situation: 'employed' } },
    { t: 'Студент/ка сум', set: { situation: 'student' } },
    { t: 'Невработен/а сум', set: { situation: 'unemployed' }, f: ['unemployed'] },
    { t: 'Веќе работам самостојно, хонорарно или фриленс', set: { situation: 'freelance' } },
    { t: 'Се вратив од странство или работам за странска фирма', set: { situation: 'abroad' }, m: { export: 1 } },
  ] },
  { id: 'F2', kind: 'fact', text: 'Кое е Вашето највисоко образование?', options: [
    { t: 'Средно стручно — занает или техничко училиште', set: { edu: 'vocational', depthEdu: 2 }, m: { production: 1, service: 1 } },
    { t: 'Средно — гимназија', set: { edu: 'secondary', depthEdu: 0 } },
    { t: 'Факултет — технички, природни науки или ИТ', set: { edu: 'technical', depthEdu: 2 }, m: { export: 1, time: 1 } },
    { t: 'Факултет — економија, право или општествени науки', set: { edu: 'social', depthEdu: 1 }, m: { time: 1, trade: 1 } },
    { t: 'Магистратура, специјализација или повеќе', set: { edu: 'postgrad', depthEdu: 2 }, m: { time: 1 } },
  ] },
  PROF_QUESTION,
  ...TRACK,
  ROLE_QUESTION,
  { id: 'F3', kind: 'fact', text: 'Колку години вкупно работно искуство имате (вклучително хонорарно и во семеен бизнис)?', options: [
    { t: 'Немам уште', set: { years: 0 } },
    { t: 'Помалку од 2 години', set: { years: 1 } },
    { t: '2 до 5 години', set: { years: 2 } },
    { t: '6 до 10 години', set: { years: 3 } },
    { t: 'Над 10 години', set: { years: 4 } },
  ] },
  { id: 'F4', kind: 'fact', multi: true, text: 'Во кои од овие работи имате реално искуство — на работа, во семеен бизнис или самостојно? (изберете сè што важи)',
    options: [...ROLE_OPTIONS.map((r) => ({ t: r.t, set: { role: r.key } })), { t: 'Ништо од ова, сè уште', set: { role: 'none' } }] },
  { id: 'F5', kind: 'fact', text: 'Имате ли вештина за која луѓето веќе плаќаат — или би платиле — по час или по услуга?', options: [
    { t: 'Да — имам лиценца или сертификат и години искуство', set: { depthSkill: 4 }, m: { time: 2 } },
    { t: 'Да — искусен/а сум, без формален сертификат', set: { depthSkill: 3 }, m: { time: 1 } },
    { t: 'Делумно — сè уште учам и се усовршувам', set: { depthSkill: 2 } },
    { t: 'Не баш — повеќе сум „универзалец" што знае по малку од сè', set: { depthSkill: 1 } },
    { t: 'Не уште', set: { depthSkill: 0 } },
  ] },
  { id: 'F6', kind: 'fact', text: 'Колку добро можете да работите на англиски (или друг странски јазик) со клиенти?', options: [
    { t: 'Течно — преговарам и пишувам договори', set: { foreign: 3 }, m: { export: 2 } },
    { t: 'Добро — секојдневна комуникација без проблем', set: { foreign: 2 }, m: { export: 1 } },
    { t: 'Основно — снаоѓам се', set: { foreign: 1 } },
    { t: 'Слабо', set: { foreign: 0 } },
    { t: 'Не, но клиентите ми би биле од Македонија', set: { foreign: 0 } },
  ] },
  { id: 'F7', kind: 'fact', text: 'Ако утре останете без приход, колку месеци би можеле да живеете од заштеденото?', options: [
    { t: 'Помалку од 1 месец', set: { runway: 0 } },
    { t: '1 до 3 месеци', set: { runway: 1 } },
    { t: '3 до 6 месеци', set: { runway: 2 } },
    { t: '6 до 12 месеци', set: { runway: 3 } },
    { t: 'Повеќе од 12 месеци', set: { runway: 4 } },
  ] },
  { id: 'F8', kind: 'fact', text: 'Колку пари би можеле да вложите во бизнис без да се задолжите?', options: [
    { t: 'До 1.000 €', set: { capital: 0 } },
    { t: '1.000 – 5.000 €', set: { capital: 1 } },
    { t: '5.000 – 20.000 €', set: { capital: 2 } },
    { t: '20.000 – 50.000 €', set: { capital: 3 } },
    { t: 'Повеќе од 50.000 €', set: { capital: 4 } },
  ] },
  { id: 'F9', kind: 'fact', text: 'Кое од ова најдобро ја опишува Вашата финансиска ситуација?', options: [
    { t: 'Немам издржувани лица ниту кредит', set: { burden: 0 } },
    { t: 'Имам кредит, но немам издржувани лица', set: { burden: 1 } },
    { t: 'Имам издржувани лица, а партнерот или семејството има стабилен приход', set: { burden: 1 } },
    { t: 'Имам издржувани лица и јас сум главниот приход во домот', set: { burden: 3 }, f: ['mainEarner'] },
    { t: 'Ги поддржувам и родителите или пошироко семејство', set: { burden: 2 } },
  ] },
  { id: 'F10', kind: 'fact', text: 'Што би рекле Вашите најблиски ако утре кажете дека отворате фирма?', options: [
    { t: 'Би ме поддржале и би помогнале', set: { support: 3 }, w: { network: 1 } },
    { t: 'Би ме поддржале, но со страв', set: { support: 2 } },
    { t: '„Остави се, најди сигурна работа"', set: { support: 0 }, f: ['familyDoubt'] },
    { t: 'Кај нас тоа е нормално — имаме семеен бизнис', set: { support: 3, familyBiz: true }, w: { network: 1 }, m: { takeover: 1 } },
    { t: 'Тоа е моја одлука, не би прашувал/а', set: { support: 1 }, w: { auto: 1 } },
  ] },
  { id: 'F11', kind: 'fact', text: 'Дали некогаш сте заработиле пари надвор од платата — продале нешто или наплатиле услуга?', options: [
    { t: 'Да, редовно имам свои клиенти', set: { evidence: 4 } },
    { t: 'Да, неколку пати', set: { evidence: 3 } },
    { t: 'Еднаш-двапати, од пријатели', set: { evidence: 2 } },
    { t: 'Не, но луѓе ме прашуваат дали би им работел/а', set: { evidence: 2 } },
    { t: 'Не', set: { evidence: 0 } },
  ] },
  { id: 'F12', kind: 'fact', multi: true, max: 2, text: 'Кои се главните причини да размислувате за свој бизнис? (до 2)', options: [
    { t: 'Имам конкретна идеја или клиенти и гледам можност', set: { motive: 'pull' }, w: { ideas: 1 } },
    { t: 'Сакам да заработувам повеќе отколку на плата', set: { motive: 'money' }, w: { money: 1 } },
    { t: 'Сакам слобода — свое време и свои одлуки', set: { motive: 'freedom' }, w: { auto: 1 } },
    { t: 'Не ми се допаѓа сегашната работа или шефот', set: { motive: 'escape' } },
    { t: 'Немам работа и не гледам друга опција', set: { motive: 'necessity' } },
  ] },
  { id: 'F15', kind: 'fact', text: 'Дали некогаш сте воделе луѓе?', options: [
    { t: 'Никогаш', set: { leadExp: 0 } },
    { t: 'Повремено — проекти, смени или замена на шефот', set: { leadExp: 1 }, w: { lead: 1 } },
    { t: 'Тим до 5 луѓе', set: { leadExp: 2 }, w: { lead: 1 } },
    { t: 'Тим од 6 до 20 луѓе', set: { leadExp: 3 }, w: { lead: 2 } },
    { t: 'Повеќе од 20 луѓе', set: { leadExp: 4 }, w: { lead: 2 } },
  ] },
];

const MONEY = [
  { id: 'R1', kind: 'choice', section: 'money', text: 'Како управувате со својата плата или приход?', options: [
    { t: 'Секој месец прво одвојувам за штедење, па трошам', w: { order: 1, money: 1 }, set: { finStyle: 'saver' } },
    { t: 'Трошам по потреба, а штедам она што ќе остане', set: { finStyle: 'spender' }, f: ['spender'] },
    { t: 'Водам табела или апликација за секој трошок', w: { order: 2 }, set: { finStyle: 'tracker' } },
    { t: 'Дел вложувам — штедна книшка, фонд, акции или имот', w: { risk: 1, money: 1 }, set: { finStyle: 'investor' } },
    { t: 'Немам простор за штедење — приходот едвај стигнува', set: { finStyle: 'tight' }, f: ['tight'] },
  ] },
  MONEY_PAIRS[0],
  MONEY_PAIRS[1],
  { id: 'R4', kind: 'fact', section: 'money', text: 'Колкав дел од заштеденото сте подготвени да изгубите ако бизнисот не успее — без тоа да Ви го наруши животот?', options: [
    { t: 'Ништо', set: { lossShare: 0 } },
    { t: 'До 10%', set: { lossShare: 1 } },
    { t: 'До една четвртина', set: { lossShare: 2 } },
    { t: 'До половина', set: { lossShare: 3 } },
    { t: 'Повеќе од половина', set: { lossShare: 4 } },
  ] },
  MONEY_PAIRS[2],
  { id: 'R6', kind: 'fact', section: 'money', text: 'Има ли во домаќинството друг приход што ги покрива основните трошоци?', options: [
    { t: 'Да, целосно', set: { otherIncome: 3 } },
    { t: 'Делумно', set: { otherIncome: 2 } },
    { t: 'Имам имот или кирија што носи приход', set: { otherIncome: 2 } },
    { t: 'Не', set: { otherIncome: 0 } },
    { t: 'Јас сум единствениот приход во домот', set: { otherIncome: 0 } },
  ] },
  { id: 'R7', kind: 'choice', section: 'money', text: 'Ако бизнисот мора да запре три месеци (болест, криза, губење голем клиент), што би се случило?', options: [
    { t: 'Имам резерва и план за тоа', w: { order: 1, calm: 1 }, set: { contingency: 3 } },
    { t: 'Би се снашол/а со помош од семејството', w: { network: 1 }, set: { contingency: 2 } },
    { t: 'Би земал/а кредит за да го преживеам периодот', w: { risk: 1 }, set: { contingency: 1 } },
    { t: 'Би затворил/а и би се вратил/а на плата', w: { money: 1 }, set: { contingency: 1 } },
    { t: 'Не сум размислувал/а за тоа', set: { contingency: 0 }, f: ['noPlan'] },
  ] },
  { id: 'S19', kind: 'choice', section: 'money', multi: true, max: 2, text: 'Што најмногу Ве плаши кај свој бизнис? (до 2)', options: [
    { t: 'Дека нема да имам доволно клиенти', f: ['fearClients'] },
    { t: 'Пари — да не можам да ги платам сметките', f: ['fearMoney'] },
    { t: 'Луѓето — вработени и партнери', f: ['fearPeople'] },
    { t: 'Администрацијата, даноците и инспекциите', f: ['fearAdmin'] },
    { t: 'Неуспех пред семејството и пријателите', f: ['fearFailure'] },
  ] },
];

const withSection = (list, section) => list.map((q) => ({ ...q, section: q.section || section }));

// Order: facts → what you enjoy (activities, resources, style pairs) → talent pairs → money & risk.
const { withVariants } = require('./businessFitVariants');
// Every question has two versions (same scoring, different words); each test picks one per slot.
const CORE = withVariants([
  ...withSection(FACTS, 'facts'),
  RESOURCE_QUESTION, ...BEHAVIOUR_PAIRS, // everyday behaviour → interests (no question names a business)
  ...withSection(PAIRS, 'pairs'),
  ...withSection(MONEY, 'money'),
]);

const MID_CHECK_AT = 'P24'; // „what we see so far" after about half of the pairs
const DUEL_COUNT = 3;       // „day in the life" duels between the three leading directions
const FOCUS_COUNT = 0;      // no direct „which business" questions — directions are inferred

module.exports = { DOMAINS, TALENTS, ROLE_OPTIONS, CORE, MODEL_STATEMENTS, MID_CHECK_AT, DUEL_COUNT, FOCUS_COUNT };
