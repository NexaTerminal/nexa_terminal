#!/usr/bin/env node
/**
 * Post-build SEO/GEO prerender — no headless browser (react-snap broke the
 * Vercel build before, see commit b4b3d2d).
 *
 * For every public route it writes build/<route>/index.html containing:
 *   - route-specific <title>, description, canonical, robots, Open Graph,
 *     Twitter, hreflang and JSON-LD (all tagged data-rh="true", so
 *     react-helmet-async REPLACES them at runtime instead of duplicating);
 *   - the page's real text as semantic HTML inside #root (#seo-shell), so
 *     crawlers that don't run JavaScript (GPTBot, ClaudeBot, PerplexityBot…)
 *     can read and cite it. React replaces it on mount; it only fades in if
 *     JS hasn't rendered within ~1s, so normal visitors never see it.
 * It also generates build/sitemap.xml (with hreflang alternates) and
 * build/llms-full.txt (full Markdown text of the key pages).
 *
 * Content sources are the same files the React pages render from:
 *   src/data/services/*  ·  src/i18n/locales/website/mk.json
 * Pages whose copy lives inline in JSX get title/description/summary from
 * PAGES below — keep those in sync when you edit the page's <SEOHelmet>.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// BUILD_PATH matches react-scripts' own override (used for test builds).
const BUILD = process.env.BUILD_PATH ? path.resolve(process.env.BUILD_PATH) : path.join(ROOT, 'build');
const SRC = path.join(ROOT, 'src');
const SITE = 'https://nexa.mk';
const TODAY = new Date().toISOString().slice(0, 10);
// Routes that exist in both languages (?lang=en). Others are Macedonian-only
// and get no hreflang alternates.
const BILINGUAL = new Set(['/', '/uslugi', '/contact', '/privacy-policy', '/terms-conditions', '/smetkovoditeli']);
const isBilingual = (p) => BILINGUAL.has(p) || p.startsWith('/uslugi/');
const DEFAULT_OG = { url: `${SITE}/nexa-blog-share-v2.png`, w: 1200, h: 630 };

// ── helpers ────────────────────────────────────────────────────────────
const esc = (s = '') => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ul = (items) => `<ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
const dataUrl = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');

async function loadServices() {
  const dir = path.join(SRC, 'data/services');
  const indexSrc = await fs.readFile(path.join(dir, 'index.js'), 'utf8');
  const g = (globalThis.__nexaSvc = {});
  const imports = [...indexSrc.matchAll(/^import (\w+) from '\.\/(\w+)';$/gm)];
  for (const [, name, file] of imports) {
    g[name] = (await import(dataUrl(await fs.readFile(path.join(dir, `${file}.js`), 'utf8')))).default;
  }
  const patched = indexSrc.replace(/^import (\w+) from '\.\/\w+';$/gm, 'const $1 = globalThis.__nexaSvc.$1;');
  return import(dataUrl(patched));
}

// ── JSON-LD builders (mirror src/components/seo/schemaGraph.js) ────────
const ORG = {
  '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE}/#organization`,
  name: 'Nexa', legalName: 'Company for Services NEKSA AMD DOOEL Skopje', url: SITE,
  logo: `${SITE}/nexa-logo-navbar.png`, email: 'info@nexa.mk', telephone: '+389-78-534-258',
  address: { '@type': 'PostalAddress', streetAddress: 'Bulevar Partizanski Odredi 102/2-14', addressLocality: 'Skopje', addressRegion: 'Karposh', postalCode: '1000', addressCountry: 'MK' },
  areaServed: { '@type': 'Country', name: 'North Macedonia' },
  knowsLanguage: ['mk', 'en'],
};
const WEBSITE = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}/#website`, url: SITE, name: 'Nexa', publisher: { '@id': `${SITE}/#organization` }, inLanguage: ['mk', 'en'] };
const webPage = (url, name, description) => ({ '@context': 'https://schema.org', '@type': 'WebPage', '@id': `${url}#webpage`, url, name, description, inLanguage: 'mk', isPartOf: { '@id': `${SITE}/#website` }, publisher: { '@id': `${SITE}/#organization` }, dateModified: TODAY });
const breadcrumb = (trail) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${p}` })) });
const faqLd = (faq) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });

// ── route builders ─────────────────────────────────────────────────────
function homeRoute(mk) {
  const h = mk.home;
  const features = [1, 2, 3, 4, 5, 6].map(n => [h[`feature${n}Title`], h[`feature${n}Desc`]]);
  const body = `
<header><h1>${esc(h.heroTitle)}</h1><p>${esc(h.heroSubtitle)}</p>
<p><a href="/login?mode=register">Започнете бесплатно</a> · <a href="/proverka">Бесплатна проверка на усогласеноста</a></p></header>
<section><h2>${esc(h.terminalHeading)}</h2><p>${esc(h.terminalLead)}</p>
${features.map(([t, d]) => `<h3>${esc(t)}</h3><p>${esc(d)}</p>`).join('\n')}</section>
<section id="paketi"><h2>Пакети за Nexa Terminal</h2>
<h3>Основен — бесплатно засекогаш за фирми</h3>${ul(['Автоматизирани документи (над 45 шаблони) и сопствени шаблони', 'AI-асистенти и анализа на договори', 'Проверки на усогласеноста: правна, заштита на лични податоци, даноци, работни односи, сајбер-безбедност', 'Кадровски алатки: евиденција на вработени, проценка на кандидати, интервјуа', 'Деловна социјална мрежа: профил на фирмата, објави и разговори', 'До 3 корисници во фирмата'])}
<h3>Про — по покана, за адвокати</h3><p>Барања од клиенти преку мрежата Nexa, до 25 сметки за клиенти, стручни одговори и блог, професионален профил.</p>
<p>Советувањето и водењето проекти не се дел од пакетите — види <a href="/uslugi">Услуги</a>.</p></section>`;
  return {
    path: '/', title: h.seoTitle, description: h.seoDesc, priority: '1.0', changefreq: 'weekly', body,
    jsonLd: [ORG, WEBSITE, webPage(`${SITE}/`, 'Nexa', h.seoDesc), {
      '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Nexa Terminal',
      applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url: SITE, inLanguage: ['mk', 'en'],
      description: h.terminalLead, publisher: { '@id': `${SITE}/#organization` },
      offers: { '@type': 'Offer', name: 'Основен', price: '0', priceCurrency: 'EUR', description: 'Бесплатно засекогаш за мали и средни фирми', category: 'free' },
      featureList: features.map(([t]) => t),
    }],
    md: `# Nexa — Nexa Terminal\n\n${h.heroSubtitle}\n\n## ${h.terminalHeading}\n\n${h.terminalLead}\n\n${features.map(([t, d]) => `- **${t}** — ${d}`).join('\n')}\n\n## Пакети\n\n- **Основен** — бесплатно засекогаш за мали и средни фирми (документи, AI-асистенти, проверки на усогласеноста, кадровски алатки, деловна социјална мрежа, до 3 корисници).\n- **Про** — по покана, за адвокати.\n`,
  };
}

function hubRoute({ SERVICES, SERVICES_COMMON }) {
  const c = SERVICES_COMMON.mk;
  const url = `${SITE}/uslugi`;
  const body = `
<header><h1>${esc(c.heroTitle)}</h1><p>${esc(c.heroLead)}</p><p><a href="/uslugi#kontakt">${esc(c.heroCta)}</a></p></header>
<section><h2>${esc(c.servicesHeading)}</h2>
${SERVICES.map(s => `<article><h3><a href="/uslugi/${s.slug}">${esc(s.mk.title)}</a></h3><p>${esc(s.mk.short)}</p></article>`).join('\n')}</section>
<section><h2>${esc(c.processHeading)}</h2><ol>${c.process.map(p => `<li><strong>${esc(p.t)}</strong> — ${esc(p.d)}</li>`).join('')}</ol><p>${esc(c.partnersNote)}</p></section>
<section><h2>${esc(c.experienceHeading)}</h2>${c.experience.map(x => `<h3>${esc(x.t)}</h3><p>${esc(x.d)}</p>`).join('')}</section>`;
  return {
    path: '/uslugi', title: c.seoTitle, description: c.seoDesc, priority: '0.9', changefreq: 'monthly', body,
    og: { url: `${SITE}/images/services/hub.jpg`, w: 1600, h: 900, alt: c.navLabel },
    jsonLd: [ORG, webPage(url, c.seoTitle, c.seoDesc), breadcrumb([['Nexa', '/'], [c.navLabel, '/uslugi']]), {
      '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': `${url}#service`, name: `Nexa — ${c.navLabel}`, url,
      description: c.seoDesc, areaServed: { '@type': 'Country', name: 'North Macedonia' }, availableLanguage: ['mk', 'en'],
      provider: { '@id': `${SITE}/#organization` }, image: `${SITE}/images/services/hub.jpg`,
      hasOfferCatalog: { '@type': 'OfferCatalog', name: c.navLabel, itemListElement: SERVICES.map(s => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.mk.title, description: s.mk.short, url: `${url}/${s.slug}` } })) },
    }],
    md: `# ${c.heroTitle}\n\n${c.heroLead}\n\n${SERVICES.map(s => `- [${s.mk.title}](${url}/${s.slug}) — ${s.mk.short}`).join('\n')}\n\n## ${c.processHeading}\n\n${c.process.map((p, i) => `${i + 1}. **${p.t}** — ${p.d}`).join('\n')}\n\n${c.partnersNote}\n`,
  };
}

function serviceRoute(service, { SERVICES, SERVICES_COMMON }) {
  const c = SERVICES_COMMON.mk;
  const s = service.mk;
  const p = `/uslugi/${service.slug}`;
  const url = `${SITE}${p}`;
  const img = `${SITE}/images/services/${service.slug}.jpg`;
  const others = SERVICES.filter(x => x.slug !== service.slug);
  const body = `
<nav aria-label="breadcrumb"><a href="/">Nexa</a> › <a href="/uslugi">${esc(c.navLabel)}</a> › ${esc(s.title)}</nav>
<header><h1>${esc(s.heroTitle)}</h1><p>${esc(s.heroLead)}</p><p><strong>${esc(s.title)}</strong> — ${esc(s.short)}</p></header>
<section><h2>${esc(c.introHeading)}</h2>${s.intro.map(x => `<p>${esc(x)}</p>`).join('')}</section>
${s.example ? `<section><h2>${esc(c.exampleHeading)}</h2><blockquote>${esc(s.example)}</blockquote><p><em>${esc(c.exampleNote)}</em></p></section>` : ''}
<section><h2>${esc(c.signalsHeading)}</h2>${ul(s.signals)}<h2>${esc(c.forWhomHeading)}</h2>${ul(s.forWhom)}</section>
<section><h2>${esc(c.roadmapHeading)}</h2><p>${esc(c.roadmapNote)}</p><ol>${s.roadmap.map(ph => `<li><h3>${esc(ph.phase)} <small>(${esc(ph.duration)})</small></h3><p>${esc(ph.text)}</p>${ul(ph.activities)}<p><strong>${esc(c.outputLabel)}</strong> ${esc(ph.output)}</p></li>`).join('')}</ol></section>
<section><h2>${esc(c.localHeading)}</h2>${s.localNotes.map(n => `<h3>${esc(n.t)}</h3><p>${esc(n.d)}</p>`).join('')}</section>
<section><h2>${esc(c.mistakesHeading)}</h2><p>${esc(c.mistakesLead)}</p><ol>${s.mistakes.map(m => `<li><strong>${esc(m.t)}</strong> — ${esc(m.d)}</li>`).join('')}</ol></section>
<section><h2>${esc(c.deliverablesHeading)}</h2>${ul(s.deliverables)}<h2>${esc(c.clientDocsHeading)}</h2>${ul(s.clientDocs)}</section>
<section><h2>${esc(c.rolesHeading)}</h2><p>${esc(c.partnersNote)}</p><h3>${esc(c.rolesWe)}</h3>${ul(s.roles.we)}<h3>${esc(c.rolesPartners)}</h3>${ul(s.roles.partners)}<h3>${esc(c.rolesYou)}</h3>${ul(s.roles.you)}</section>
<section><h2>${esc(c.processHeading)}</h2><ol>${c.process.map(x => `<li><strong>${esc(x.t)}</strong> — ${esc(x.d)}</li>`).join('')}</ol></section>
<section><h2>${esc(c.faqHeading)}</h2>${s.faq.map(f => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>
<section><h2>${esc(c.otherServices)}</h2><ul>${others.map(o => `<li><a href="/uslugi/${o.slug}">${esc(o.mk.title)}</a> — ${esc(o.mk.short)}</li>`).join('')}</ul><p><small>${esc(c.disclaimer)}</small></p></section>`;
  const md = [
    `# ${s.title}`, '', `${s.heroTitle} ${s.heroLead}`, '', `URL: ${url}`, '',
    `## ${c.introHeading}`, '', s.intro.join('\n\n'), '',
    s.example ? `## ${c.exampleHeading}\n\n> ${s.example}\n\n_${c.exampleNote}_\n` : '',
    `## ${c.signalsHeading}`, '', s.signals.map(x => `- ${x}`).join('\n'), '',
    `## ${c.forWhomHeading}`, '', s.forWhom.map(x => `- ${x}`).join('\n'), '',
    `## ${c.roadmapHeading}`, '', s.roadmap.map((ph, i) => `${i + 1}. **${ph.phase}** (${ph.duration}) — ${ph.text} ${c.outputLabel} ${ph.output}`).join('\n'), '',
    `## ${c.localHeading}`, '', s.localNotes.map(n => `- **${n.t}** — ${n.d}`).join('\n'), '',
    `## ${c.mistakesHeading}`, '', s.mistakes.map(m => `- **${m.t}** — ${m.d}`).join('\n'), '',
    `## ${c.deliverablesHeading}`, '', s.deliverables.map(x => `- ${x}`).join('\n'), '',
    `## ${c.faqHeading}`, '', s.faq.map(f => `**${f.q}**\n${f.a}`).join('\n\n'), '',
    `_${c.disclaimer}_`, '',
  ].join('\n');
  return {
    path: p, title: `${s.title} · Nexa`, description: s.short, priority: '0.8', changefreq: 'monthly', body, md,
    og: { url: img, w: 1600, h: 900, alt: s.title },
    jsonLd: [ORG, webPage(url, s.title, s.short),
      breadcrumb([['Nexa', '/'], [c.navLabel, '/uslugi'], [s.title, p]]),
      { '@context': 'https://schema.org', '@type': 'Service', '@id': `${url}#service`, name: s.title, serviceType: s.title, description: s.short, url, image: img,
        areaServed: { '@type': 'Country', name: 'North Macedonia' }, availableLanguage: ['mk', 'en'], provider: { '@id': `${SITE}/#organization` } },
      faqLd(s.faq)],
  };
}

// Pages whose copy is inline JSX: keep in sync with each page's <SEOHelmet>.
function simpleRoutes(mk) {
  const PAGES = [
    ['/contact', mk.contact.seoTitle, mk.contact.seoDesc, 'Контакт', '0.6', 'NEKSA AMD DOOEL, Бул. Партизански Одреди 102/2-14, Скопје – Карпош · +389 78 534 258 · info@nexa.mk'],
    ['/login', 'Регистрација и најава · Nexa Terminal', 'Создадете бесплатен профил за Вашата фирма: документи, AI-асистенти, проверки на усогласеноста и деловна социјална мрежа. Бесплатно засекогаш за мали и средни фирми.', 'Регистрација во Nexa Terminal', '0.7'],
    ['/proverka', 'Бесплатна проверка на усогласеност · Nexa', 'Одговорете 15 прашања и дознајте колку Вашата фирма е усогласена со работните односи, личните податоци, безбедноста при работа и повеќе — бесплатно, за 3 минути.', 'Бесплатна проверка на усогласеноста', '0.8'],
    ['/test-biznis', 'Каков бизнис ми одговара? Бесплатен тест · Nexa', 'Бесплатен тест за идни сопственици: дали Ви одговара свој бизнис или работа, кои 3 типа бизнис Ви одговараат, Вашите силни и слаби страни и однос кон ризик — прилагодено за Македонија.', 'Каков бизнис ми одговара?', '0.7'],
    ['/procenka-biznis', 'Колку вреди мојот бизнис? Бесплатна проценка · Nexa', 'Бесплатна индикативна проценка на вредноста на Вашиот бизнис — опсег од X до Y €, според мултипликатори, идни парични текови и средства, прилагодено за Македонија.', 'Колку вреди мојот бизнис?', '0.7'],
    ['/proverka-rabotodavac', 'Станете „Проверен работодавач“ · Nexa', 'Одговорете на 19 прашања и добијте значка „Проверен работодавач“ што ја покажува Вашата посветеност на работничките права.', 'Проверен работодавач', '0.6'],
    ['/smetkovoditeli', 'Nexa за сметководители — управувајте ги сите клиенти од едно место', 'Сметководителите ги водат документите, усогласеноста и роковите на сите свои клиенти преку една сметка на Nexa — до 25 клиентски фирми.', 'Nexa за сметководители', '0.6'],
    ['/blog', 'Блог — деловни совети и правни насоки за фирми · Nexa', 'Совети за правни прашања, работни односи, маркетинг и водење бизнис во Македонија.', 'Блог', '0.7'],
    ['/topics', 'Теми — правни прашања и одговори · Nexa', 'Најчести правни прашања и одговори за македонски фирми: работно право, договори, лични податоци, корпоративно право.', 'Правни теми и прашања', '0.5'],
    ['/residence', 'Престој и дозволи за живеење во Македонија · Nexa', 'Водич за дозволи за престој, работни дозволи и документи за странци во Северна Македонија: процедури, рокови и потребни документи.', 'Престој и дозволи за живеење', '0.5'],
    ['/employment', 'Работни односи — договори за вработување и работно право · Nexa', 'Договори за вработување, откажување, права на вработените, годишни одмори и работното законодавство во Македонија.', 'Работни односи', '0.5'],
    ['/trademark', 'Трговска марка — регистрација на жиг во Македонија · Nexa', 'Регистрација на жиг, обновување, меѓународна регистрација и заштита на интелектуалната сопственост во Македонија.', 'Трговска марка', '0.5'],
    ['/corporate', 'Корпоративно право — основање и промени во фирма · Nexa', 'Основање фирма, статут, акционерско друштво, реорганизација, спојување и ликвидација на друштва во Македонија.', 'Корпоративно право', '0.5'],
    ['/privacy-policy', mk.privacy.seoTitle, 'Како Nexa ги собира, користи и заштитува личните податоци на корисниците.', mk.privacy.title, '0.3'],
    ['/terms-conditions', mk.terms.seoTitle, 'Услови за користење на Nexa Terminal и јавните страници на Nexa.', mk.terms.title, '0.3'],
  ];
  return PAGES.map(([p, title, description, h1, priority, extra]) => ({
    path: p, title, description, priority, changefreq: 'monthly',
    body: `<header><h1>${esc(h1)}</h1><p>${esc(description)}</p>${extra ? `<p>${esc(extra)}</p>` : ''}</header>`,
    jsonLd: [ORG, webPage(`${SITE}${p}`, title, description), breadcrumb([['Nexa', '/'], [h1, p]])],
  }));
}

// Јавни алатки (/alatki + calculator pages) — copy from src/data/publicTools.js
// (plain data, imported as-is) and the document tree from documentCategories.json.
async function toolRoutes() {
  const T = await import(dataUrl(await fs.readFile(path.join(SRC, 'data/publicTools.js'), 'utf8')));
  const cats = JSON.parse(await fs.readFile(path.join(SRC, 'data/documentCategories.json'), 'utf8'));
  const tree = cats.map((c) => ({
    title: c.title,
    docs: (c.subcategories || [{ templates: c.templates || [] }]).flatMap((s) => s.templates || []).filter((d) => !d.comingSoon && d.route),
  })).filter((c) => c.docs.length);
  const calcs = T.PUBLIC_TOOLS.filter((t) => t.kind === 'calculator');
  const others = T.PUBLIC_TOOLS.filter((t) => t.kind === 'existing');
  const S = await import(dataUrl(await fs.readFile(path.join(SRC, 'data/aiSamples.js'), 'utf8')));
  const docs = T.listPublicDocs(cats);
  const D = T.getTool('documents');
  const AI = T.getTool('ai-tim');
  const AI_NAMES = { legal: 'Лекс', hr: 'Вера', accounting: 'Дина', insurance: 'Стојан', business: 'Борис' };
  const docTreeHtml = tree.map((c) => `<h3>${esc(c.title)}</h3><ul>${c.docs.map((d) => `<li><a href="/alatki/dokumenti/${T.docSlug(d.name)}">${esc(d.name)}</a></li>`).join('')}</ul>`).join('');
  const hubUrl = `${SITE}${T.HUB.path}`;
  const hub = {
    path: T.HUB.path, title: T.HUB.title, description: T.HUB.description, priority: '0.8', changefreq: 'weekly', img: ['hub'],
    body: `<header><h1>${esc(T.HUB.h1)}</h1><p>${esc(T.HUB.lead)}</p></header>
<section><h2>Калкулатори</h2><ul>${calcs.map((t) => `<li><a href="${t.path}">${esc(t.h1)}</a> — ${esc(t.hubLine)}</li>`).join('')}</ul></section>
<section><h2>Проверки и тестови</h2><ul>${others.map((t) => `<li><a href="${t.path}">${esc(t.h1)}</a> — ${esc(t.hubLine)}</li>`).join('')}</ul></section>
<section><h2>AI Тим</h2><p><a href="${AI.path}">${esc(AI.h1)}</a> — ${esc(AI.hubLine)}</p></section>
<section><h2>Автоматизирани документи</h2>${docTreeHtml}</section>`,
    jsonLd: [ORG, webPage(hubUrl, T.HUB.title, T.HUB.description), breadcrumb([['Nexa', '/'], ['Алатки', T.HUB.path]])],
    md: [`# ${T.HUB.h1}`, `URL: ${hubUrl}`, '', T.HUB.lead, '', '## Калкулатори', ...calcs.map((t) => `- [${t.h1}](${SITE}${t.path}) — ${t.hubLine}`), '',
      '## Автоматизирани документи', ...tree.flatMap((c) => [`### ${c.title}`, ...c.docs.map((d) => `- ${d.name}`)]), ''].join('\n'),
  };
  const TCc = await import(dataUrl(await fs.readFile(path.join(SRC, 'data/toolContent.js'), 'utf8')));
  const pages = calcs.map((t0) => {
    // Calculator legal basis (CALC_ABOUT) first, same as PublicToolPage.
    const L = TCc.CALC_ABOUT?.[t0.id];
    const t = { ...t0,
      explanation: [...(L?.about?.length ? [{ h: 'Правна основа на пресметката', p: L.about }] : []), ...(t0.explanation || [])],
      faq: [...(L?.faq || []), ...(t0.faq || []).filter((f) => !L?.faq?.some((x) => x.q === f.q))] };
    const url = `${SITE}${t.path}`;
    return {
      path: t.path, title: t.title, description: t.description, priority: '0.8', changefreq: 'monthly', img: [`tool:${t.id}`, 'group:kalkulatori'],
      body: `<header><h1>${esc(t.h1)}</h1><p>${esc(t.lead)}</p></header>
${t.explanation.map((sec) => `<section><h2>${esc(sec.h)}</h2>${sec.p.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`).join('\n')}
<section><h2>Најчести прашања</h2>${t.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>
<p><a href="${T.HUB.path}">Сите бесплатни алатки</a></p>`,
      jsonLd: [ORG, webPage(url, t.title, t.description),
        { '@context': 'https://schema.org', '@type': 'WebApplication', name: t.h1, url, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'mk', offers: { '@type': 'Offer', price: '0', priceCurrency: 'MKD' }, publisher: { '@id': `${SITE}/#organization` } },
        breadcrumb([['Nexa', '/'], ['Алатки', T.HUB.path], [t.h1, t.path]]), faqLd(t.faq)],
      md: [`# ${t.h1}`, `URL: ${url}`, '', t.lead, '', ...t.explanation.flatMap((sec) => [`## ${sec.h}`, ...sec.p, '']),
        '## Најчести прашања', ...t.faq.flatMap((f) => [`**${f.q}** ${f.a}`, '']), ''].join('\n'),
    };
  });
  const docsIndex = {
    path: D.path, title: D.title, description: D.description, priority: '0.8', changefreq: 'weekly', img: ['group:dokumenti'],
    body: `<header><h1>${esc(D.h1)}</h1><p>${esc(D.lead)}</p><p>${esc(T.DOC_PAGE.gateLine)}</p></header>\n<section>${docTreeHtml}</section>`,
    jsonLd: [ORG, webPage(`${SITE}${D.path}`, D.title, D.description), breadcrumb([['Nexa', '/'], ['Алатки', T.HUB.path], ['Документи', D.path]])],
    md: [`# ${D.h1}`, `URL: ${SITE}${D.path}`, '', D.lead, '', ...docs.map((d) => `- [${d.name}](${SITE}${d.path}) — ${d.categoryTitle}`), ''].join('\n'),
  };
  const TC = await import(dataUrl(await fs.readFile(path.join(SRC, 'data/toolContent.js'), 'utf8')));
  const docPages = docs.map((d) => {
    const c0 = T.DOC_CONTENT[d.slug] || TC.DOC_LEGAL?.[d.slug] || {};
    const grp = TC.docGroupContent(d);
    // Same rule as PublicDocumentPreview: own legal explainer, else the shared group copy.
    const c = { ...c0, explanation: c0.explanation?.length ? c0.explanation : (grp.explanation || []), faq: [...(c0.faq || []), ...(grp.faq || []), ...TC.DOC_COMMON_FAQ].filter((f, i, all) => all.findIndex((x) => x.q.trim() === f.q.trim()) === i) };
    const title = c0.title || `${d.name} — образец · Nexa`;
    const description = c.description || `${d.name}: пополнете го образецот бесплатно и веднаш погледнете го документот. Преземање во Word (.docx) по бесплатна регистрација.`;
    const lead = c.lead || (d.interactive ? 'Пополнете ги податоците и веднаш погледнете како изгледа документот. Преземањето во Word (.docx) е бесплатно по регистрација — со податоците на Вашата фирма.' : d.description);
    const sib = docs.filter((x) => x.categoryId === d.categoryId && x.slug !== d.slug);
    const url = `${SITE}${d.path}`;
    return {
      path: d.path, title, description, priority: c0.title ? '0.7' : '0.5', changefreq: 'monthly', img: [`doc:${d.slug}`, `doccat:${String(d.categoryId).trim()}`],
      body: `<header><h1>${esc(d.name)}</h1><p>${esc(lead)}</p><p>${esc(d.interactive ? T.DOC_PAGE.gateLine : T.DOC_PAGE.infoOnlyLine)}</p></header>
${d.interactive && d.description && !c0.explanation ? `<section><h2>За документот</h2><p>${esc(d.description)}</p></section>` : ''}
<section><h2>Како функционира</h2><ol>${T.DOC_PAGE.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></section>
${(c.explanation || []).map((sec) => `<section><h2>${esc(sec.h)}</h2>${sec.p.map((x) => `<p>${esc(x)}</p>`).join('')}</section>`).join('\n')}
${TC.DOC_GUIDES?.[d.slug] ? `<section><h2>Водичи</h2><ul>${TC.DOC_GUIDES[d.slug].map((g) => `<li><a href="${g.href}">${esc(g.label)}</a></li>`).join('')}</ul></section>` : ''}
${c.faq ? `<section><h2>Најчести прашања</h2>${c.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>` : ''}
${sib.length ? `<section><h2>Други документи: ${esc(d.categoryTitle)}</h2><ul>${sib.map((x) => `<li><a href="${x.path}">${esc(x.name)}</a></li>`).join('')}</ul></section>` : ''}
<p><a href="${D.path}">Сите документи</a></p>`,
      jsonLd: [ORG, webPage(url, title, description), breadcrumb([['Nexa', '/'], ['Алатки', T.HUB.path], ['Документи', D.path], [d.name, d.path]]), ...(c.faq ? [faqLd(c.faq)] : [])],
      md: [`# ${d.name}`, `URL: ${url}`, '', lead, '', ...(c.explanation || []).flatMap((sec) => [`## ${sec.h}`, ...sec.p, '']),
        ...(c.faq ? ['## Најчести прашања', ...c.faq.flatMap((f) => [`**${f.q}** ${f.a}`, ''])] : [])].join('\n'),
    };
  });
  const samples = S.AI_SAMPLE_AGENTS.flatMap((k) => (S.AI_SAMPLES[k] || []).map((x) => ({ ...x, who: AI_NAMES[k] || k })));
  const aiPage = {
    path: AI.path, title: AI.title, description: AI.description, priority: '0.7', changefreq: 'monthly', img: ['group:ai-tim'],
    body: `<header><h1>${esc(AI.h1)}</h1><p>${esc(AI.lead)}</p></header>
<section><h2>Примери разговори</h2>${samples.map((x) => `<h3>${esc(x.q)}</h3><p><strong>${esc(x.who)} · AI:</strong> ${esc(x.a).replace(/\n\n/g, '</p><p>')}</p>`).join('\n')}</section>
${AI.explanation.map((sec) => `<section><h2>${esc(sec.h)}</h2>${sec.p.map((x) => `<p>${esc(x)}</p>`).join('')}</section>`).join('\n')}
<section><h2>Најчести прашања</h2>${AI.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>`,
    jsonLd: [ORG, webPage(`${SITE}${AI.path}`, AI.title, AI.description), breadcrumb([['Nexa', '/'], ['Алатки', T.HUB.path], ['AI Тим', AI.path]]), faqLd(AI.faq)],
    md: [`# ${AI.h1}`, `URL: ${SITE}${AI.path}`, '', AI.lead, '', '## Примери разговори', ...samples.flatMap((x) => [`**Прашање:** ${x.q}`, '', `**${x.who} · AI:** ${x.a}`, '']), ''].join('\n'),
  };
  // Groups + peeks (Усогласеност, Проверки, Курсеви, Во Терминалот, Калкулатори).
  const C = await import(dataUrl(await fs.readFile(path.join(SRC, 'data/publicCatalog.js'), 'utf8')));
  const P = (await import(dataUrl(await fs.readFile(path.join(SRC, 'data/peekSamples.js'), 'utf8')))).PEEK_SAMPLES;
  const PART = { video: 'видео', reading: 'материјал', quiz: 'тест', infographic: 'инфографик', download: 'преземање' };
  const groupPages = C.GROUPS.filter((g) => g.h1).map((g) => {
    const items = g.id === 'kalkulatori'
      ? calcs.map((t) => ({ title: t.h1, line: t.hubLine, href: t.path }))
      : C.PEEKS.filter((x) => x.group === g.id).map((x) => ({ title: x.title, line: x.line, href: C.peekPath(x) }));
    return {
      path: g.path, title: g.title, description: g.description, priority: '0.7', changefreq: 'monthly', img: [`group:${g.id}`],
      body: `<header><h1>${esc(g.h1)}</h1><p>${esc(g.lead)}</p></header>\n<section><ul>${items.map((i) => `<li><a href="${i.href}">${esc(i.title)}</a> — ${esc(i.line)}</li>`).join('')}</ul></section>
${(TC.GROUP_INTRO[g.id]?.explanation || []).map((sec) => `<section><h2>${esc(sec.h)}</h2>${sec.p.map((x) => `<p>${esc(x)}</p>`).join('')}</section>`).join('\n')}`,
      jsonLd: [ORG, webPage(`${SITE}${g.path}`, g.title, g.description), breadcrumb([['Nexa', '/'], ['Алатки', T.HUB.path], [g.label, g.path]])],
      md: [`# ${g.h1}`, `URL: ${SITE}${g.path}`, '', g.lead, '', ...items.map((i) => `- [${i.title}](${SITE}${i.href}) — ${i.line}`), ''].join('\n'),
    };
  });
  const peekPages = C.PEEKS.filter((x) => !x.external).map((x) => {
    const g = C.GROUPS.find((y) => y.id === x.group);
    const smp = x.sample ? P[x.sample] : null;
    const course = x.course ? P.courses[x.course] : null;
    const gets = x.gets || (x.group === 'usoglasenost' ? C.LHC_DEFAULT_GETS : []);
    const pc = TC.PEEK_CONTENT[`${x.group}/${x.slug}`] || {};
    const how = pc.how || TC.GROUP_HOW[x.group] || [];
    const url = `${SITE}${C.peekPath(x)}`;
    const title = `${x.title} — ${g.label} · Nexa`;
    const description = `${x.line} ${smp ? `${smp.count} прашања. ` : ''}Погледнете што содржи; користењето е бесплатно по регистрација.`;
    return {
      path: C.peekPath(x), title, description, priority: '0.5', changefreq: 'monthly', img: [`peek:${x.group}/${x.slug}`, `group:${x.group}`],
      body: `<header><h1>${esc(x.title)}</h1><p>${esc(x.line)}</p><p>${esc([x.subtitle, smp && `${smp.count} прашања`, course && `${course.modules.length} модули`].filter(Boolean).join(' · '))}</p></header>
${pc.about ? `<section><h2>За што служи</h2>${pc.about.map((y) => `<p>${esc(y)}</p>`).join('')}${pc.who ? `<p><strong>Наменета за:</strong> ${esc(pc.who)}</p>` : ''}</section>` : ''}
${smp?.areas?.length ? `<section><h2>Што проверува</h2>${ul(smp.areas)}</section>` : ''}
${smp?.samples?.length ? `<section><h2>Пример прашања</h2><ol>${smp.samples.map((q) => `<li>${esc(q)}</li>`).join('')}</ol></section>` : ''}
${course ? `<section><h2>Содржина на курсот</h2><ol>${course.modules.map((m) => `<li>${esc(m.title)}${m.parts.length ? ` — ${esc([...new Set(m.parts)].map((y) => PART[y] || y).join(', '))}` : ''}</li>`).join('')}</ol></section>` : ''}
${how.length ? `<section><h2>Како функционира</h2><ol>${how.map((y) => `<li>${esc(y)}</li>`).join('')}</ol></section>` : ''}
${gets.length ? `<section><h2>Што добивате</h2>${ul(gets)}</section>` : ''}
${pc.faq ? `<section><h2>Најчести прашања</h2>${pc.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>` : ''}
<p><a href="${g.path}">${esc(g.label)}</a> · <a href="${T.HUB.path}">Сите алатки</a></p>`,
      jsonLd: [ORG, webPage(url, title, description), breadcrumb([['Nexa', '/'], ['Алатки', T.HUB.path], [g.label, g.path], [x.title, C.peekPath(x)]]), ...(pc.faq ? [faqLd(pc.faq)] : [])],
      md: [`# ${x.title}`, `URL: ${url}`, '', x.line, '', ...(pc.about || []), '', ...(smp?.areas?.length ? ['## Што проверува', ...smp.areas.map((a) => `- ${a}`), ''] : []),
        ...(smp?.samples?.length ? ['## Пример прашања', ...smp.samples.map((q) => `- ${q}`), ''] : []),
        ...(course ? ['## Содржина', ...course.modules.map((m) => `- ${m.title}`), ''] : [])].join('\n'),
    };
  });
  // Page photo (src/data/toolImages.js): og:image + a <figure> after the header.
  const IMG = await import(dataUrl(await fs.readFile(path.join(SRC, 'data/toolImages.js'), 'utf8')));
  const all = [hub, ...pages, docsIndex, ...docPages, aiPage, ...groupPages, ...peekPages];
  for (const r of all) {
    const im = r.img && IMG.toolImage(...r.img);
    delete r.img;
    if (!im) continue;
    const abs = (u) => (u.startsWith('/') ? `${SITE}${u}` : u);
    r.og = { url: abs(im.og), w: im.ogW, h: im.ogH, alt: im.alt };
    const cap = im.credit ? `<figcaption>Фото: ${esc(im.credit)} / Unsplash</figcaption>` : '';
    const fig = `<figure><img src="${im.hero}" alt="${esc(im.alt)}" width="${im.ogW === 1200 ? 960 : 640}" height="${im.ogW === 1200 ? 720 : 427}">${cap}</figure>`;
    r.body = r.body.replace('</header>', `</header>\n${fig}`);
  }
  return all;
}

// Pages outside /alatki with copy in src/data/pageContent.js (free tools, topic pages,
// contact, accountants, blog): full text, FAQ, og:image and a figure from toolImages.js.
// Topic pages (TopicLanding) also take their title/description/h1 from there.
async function enrichPages(routes) {
  const { PAGE_CONTENT } = await import(dataUrl(await fs.readFile(path.join(SRC, 'data/pageContent.js'), 'utf8')));
  const IMG = await import(dataUrl(await fs.readFile(path.join(SRC, 'data/toolImages.js'), 'utf8')));
  const TOPIC = new Set(['/topics', '/employment', '/corporate', '/trademark', '/residence']);
  for (const r of routes) {
    const c = PAGE_CONTENT[r.path];
    if (!c) continue;
    if (TOPIC.has(r.path)) {
      if (c.title) r.title = c.title;
      if (c.description) r.description = c.description;
    }
    const h1 = c.h1 || (r.body.match(/<h1>(.*?)<\/h1>/) || [])[1] || '';
    const lead = c.lead || r.description;
    const im = IMG.toolImage(`page:${r.path}`);
    const abs = (u) => (u.startsWith('/') ? `${SITE}${u}` : u);
    if (im) r.og = { url: abs(im.og), w: im.ogW, h: im.ogH, alt: im.alt };
    const fig = im ? `\n<figure><img src="${im.hero}" alt="${esc(im.alt)}" width="640" height="427"></figure>` : '';
    const link = (l) => `<li><a href="${l.to}">${esc(l.label)}</a></li>`;
    r.body = `<header><h1>${TOPIC.has(r.path) ? esc(h1) : h1}</h1><p>${esc(lead)}</p></header>${fig}
${(c.sections || []).map((sec) => `<section><h2>${esc(sec.h)}</h2>${sec.p.map((x) => `<p>${esc(x)}</p>`).join('')}</section>`).join('\n')}
${c.links?.length ? `<section><h2>Поврзано</h2><ul>${c.links.map(link).join('')}</ul></section>` : ''}
${c.faq?.length ? `<section><h2>Најчести прашања</h2>${c.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</section>` : ''}`;
    if (c.faq?.length) r.jsonLd = [...(r.jsonLd || []), faqLd(c.faq)];
  }
}

// ── HTML assembly ──────────────────────────────────────────────────────
const SITE_NAV = `<nav aria-label="Nexa"><a href="/">Nexa</a> · <a href="/uslugi">Услуги</a> · <a href="/alatki">Алатки</a> · <a href="/#paketi">Пакети</a> · <a href="/blog">Блог</a> · <a href="/contact">Контакт</a> · <a href="/login?mode=register">Регистрација</a></nav>`;
const SITE_FOOT = `<footer><p>NEKSA AMD DOOEL — Бул. Партизански Одреди 102/2-14, Скопје – Карпош · +389 78 534 258 · <a href="mailto:info@nexa.mk">info@nexa.mk</a></p><p><a href="/privacy-policy">Политика за приватност</a> · <a href="/terms-conditions">Услови за користење</a></p></footer>`;

function headTags(r) {
  const url = `${SITE}${r.path}`;
  const og = r.og || DEFAULT_OG;
  const sep = r.path.includes('?') ? '&' : '?';
  const t = (tag) => tag.replace(/^<(\w+)/, '<$1 data-rh="true"');
  return [
    `<title>${esc(r.title)}</title>`,
    t(`<meta name="description" content="${esc(r.description)}" />`),
    t(`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />`),
    t(`<link rel="canonical" href="${url}" />`),
    ...(isBilingual(r.path) ? [
      t(`<link rel="alternate" hreflang="mk" href="${url}" />`),
      t(`<link rel="alternate" hreflang="en" href="${url}${sep}lang=en" />`),
      t(`<link rel="alternate" hreflang="x-default" href="${url}" />`),
    ] : []),
    t(`<meta property="og:type" content="website" />`),
    t(`<meta property="og:site_name" content="Nexa" />`),
    t(`<meta property="og:title" content="${esc(r.title)}" />`),
    t(`<meta property="og:description" content="${esc(r.description)}" />`),
    t(`<meta property="og:url" content="${url}" />`),
    t(`<meta property="og:image" content="${og.url}" />`),
    t(`<meta property="og:image:width" content="${og.w}" />`),
    t(`<meta property="og:image:height" content="${og.h}" />`),
    t(`<meta property="og:image:alt" content="${esc(og.alt || r.title)}" />`),
    t(`<meta property="og:locale" content="mk_MK" />`),
    ...(isBilingual(r.path) ? [t(`<meta property="og:locale:alternate" content="en_US" />`)] : []),
    t(`<meta name="twitter:card" content="summary_large_image" />`),
    t(`<meta name="twitter:title" content="${esc(r.title)}" />`),
    t(`<meta name="twitter:description" content="${esc(r.description)}" />`),
    t(`<meta name="twitter:image" content="${og.url}" />`),
    ...r.jsonLd.map(b => t(`<script type="application/ld+json">${JSON.stringify(b).replace(/</g, '\\u003c')}</script>`)),
  ].join('\n    ');
}

// Strip the template's generic per-page tags; the route block replaces them.
function stripGeneric(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+(name|property)="(description|robots|og:[^"]+|twitter:[^"]+)"[^>]*>/g, '')
    .replace(/<link\s+rel="(canonical|alternate)"[^>]*>/g, '');
}

const SHELL_STYLE = `<style id="seo-shell-style">#seo-shell{max-width:820px;margin:0 auto;padding:40px 20px 64px;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#1f2937;line-height:1.65;animation:seoShellIn .25s ease 1s both}#seo-shell h1{font-size:2rem;line-height:1.2;color:#0b1220}#seo-shell h2{margin-top:2rem;color:#0b1220}#seo-shell a{color:#1e4db7}@keyframes seoShellIn{from{opacity:0}to{opacity:1}}</style>`;
// Drop the shell synchronously if this HTML is served as the SPA fallback for
// another path (e.g. index.html for /terminal/*), so it never flashes there.
const SHELL_GUARD = (p) => `<script>(function(){var s=document.getElementById('seo-shell');var p=location.pathname.replace(/\\/+$/,'')||'/';if(s&&p!==${JSON.stringify(p)})s.parentNode.removeChild(s);})();</script>`;

function renderPage(template, r) {
  let html = stripGeneric(template)
    .replace(/<html lang="[^"]*"/, '<html lang="mk"')
    .replace('</head>', `    ${headTags(r)}\n    ${SHELL_STYLE}\n  </head>`);
  const shell = `<div id="seo-shell" data-path="${r.path}">${SITE_NAV}<main>${r.body}</main>${SITE_FOOT}</div>`;
  html = html.replace('<div id="root"></div>', `<div id="root">${shell}</div>${SHELL_GUARD(r.path)}`);
  if (!html.includes('id="seo-shell"')) throw new Error(`#root not found in template for ${r.path}`);
  return html;
}

function sitemap(routes) {
  const entry = (loc, r, alts) => `  <url>
    <loc>${esc(loc)}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>${alts}${r.og && r.og !== DEFAULT_OG ? `
    <image:image><image:loc>${r.og.url}</image:loc><image:title>${esc(r.og.alt || r.title)}</image:title></image:image>` : ''}
  </url>`;
  const urls = [];
  for (const r of routes.filter(x => x.path !== '/login')) {
    const mkUrl = `${SITE}${r.path}`;
    if (!isBilingual(r.path)) { urls.push(entry(mkUrl, r, '')); continue; }
    const enUrl = `${mkUrl}?lang=en`;
    const alts = `
    <xhtml:link rel="alternate" hreflang="mk" href="${esc(mkUrl)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${esc(enUrl)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(mkUrl)}"/>`;
    urls.push(entry(mkUrl, r, alts), entry(enUrl, r, alts));
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`;
}

async function main() {
  const template = await fs.readFile(path.join(BUILD, 'index.html'), 'utf8');
  if (template.includes('id="seo-shell"')) throw new Error('build/index.html already prerendered — run a fresh build first');
  const mk = JSON.parse(await fs.readFile(path.join(SRC, 'i18n/locales/website/mk.json'), 'utf8'));
  const services = await loadServices();

  const routes = [
    homeRoute(mk),
    hubRoute(services),
    ...services.SERVICES.map(s => serviceRoute(s, services)),
    ...simpleRoutes(mk),
    ...(await toolRoutes()),
  ];
  await enrichPages(routes);

  for (const r of routes) {
    const out = r.path === '/' ? path.join(BUILD, 'index.html') : path.join(BUILD, r.path.slice(1), 'index.html');
    await fs.mkdir(path.dirname(out), { recursive: true });
    await fs.writeFile(out, renderPage(template, r));
  }
  await fs.writeFile(path.join(BUILD, 'sitemap.xml'), sitemap(routes));

  const llmsFull = [
    '# Nexa — full text of key pages', '',
    '> Nexa (NEKSA AMD DOOEL, Skopje) builds Nexa Terminal — free-forever legal, HR and compliance tools plus a business social network for SMEs in North Macedonia — and runs consulting / project-management services for complex deals. Information is general and is not legal advice; legal opinions are issued by licensed partner lawyers.', '',
    `Last updated: ${TODAY}. Primary language: Macedonian (English versions at the same URLs with ?lang=en).`, '',
    ...routes.filter(r => r.md).map(r => `${r.md}\n---\n`),
  ].join('\n');
  await fs.writeFile(path.join(BUILD, 'llms-full.txt'), llmsFull);

  console.log(`seo-prerender: ${routes.length} pages, sitemap.xml, llms-full.txt (${Math.round(llmsFull.length / 1024)} KB)`);
}

main().catch((e) => { console.error('seo-prerender failed:', e); process.exit(1); });
