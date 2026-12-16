import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList, faqPage } from '../../../components/seo/schemaGraph';
import { useAuth } from '../../../contexts/AuthContext';
import { DocumentSurfaceContext } from '../../../components/documents/documentSurface';
import { HUB, getTool, listPublicDocs, DOC_PAGE, DOC_CONTENT } from '../../../data/publicTools';
import documentCategories from '../../../data/documentCategories.json';
import { trackTool } from '../../../lib/toolEvents';
import { sweepPending } from '../../../lib/pendingTool';
import { DOCUMENT_PAGES } from './documentPages';
import { docGroupContent, DOC_COMMON_FAQ, DOC_GUIDES, DOC_LEGAL } from '../../../data/toolContent';
import { toolImage, CONTENT_UPDATED } from '../../../data/toolImages';
import ToolHero, { Steps, Faq, ToolBody, AsideCard } from './ToolHero';
import styles from './PublicTools.module.css';

const DOCS = listPublicDocs(documentCategories);
const DOCS_TOOL = getTool('documents');

/**
 * /alatki/dokumenti/<slug> — public preview of one automated document
 * (tasks/public-tools-plan.md, Phase 2). The Terminal's own document page renders
 * inside DocumentSurfaceContext 'public': same form, live preview with company
 * placeholders and a watermark; „Преземи" keeps the form in this browser (24 h)
 * and continues in the Terminal after free signup. Nothing typed is sent to Nexa.
 */
export default function PublicDocumentPreview() {
  const { slug } = useParams();
  const { currentUser } = useAuth();
  const doc = DOCS.find((d) => d.slug === slug);
  useEffect(() => { sweepPending(); }, []);
  useEffect(() => { if (doc) trackTool('documents', 'view', { once: false }); }, [doc]);
  if (!doc) return <Navigate to={DOCS_TOOL.path} replace />;

  const Page = doc.interactive ? DOCUMENT_PAGES[doc.route] : null;
  const content = DOC_CONTENT[slug] || DOC_LEGAL[slug] || {};
  const group = docGroupContent(doc);
  // Own legal explainer when written; the shared group copy only as a fallback (no duplicate text across pages).
  const sections = content.explanation?.length ? content.explanation : (group.explanation || []);
  // De-duplicated by question (the document's own FAQ can repeat its group's).
  const faq = [...(content.faq || []), ...(group.faq || []), ...DOC_COMMON_FAQ]
    .filter((f, i, all) => all.findIndex((x) => x.q.trim() === f.q.trim()) === i);
  const title = content.title || `${doc.name} — образец · Nexa`;
  const description = content.description
    || `${doc.name}: пополнете го образецот бесплатно и веднаш погледнете го документот. Преземање во Word (.docx) по бесплатна регистрација.`;
  const lead = content.lead
    || (Page
      ? 'Пополнете ги податоците и веднаш погледнете како изгледа документот. Преземањето во Word (.docx) е бесплатно по регистрација — со податоците на Вашата фирма.'
      : doc.description);
  const siblings = DOCS.filter((d) => d.categoryId === doc.categoryId && d.slug !== doc.slug);
  const signupHref = currentUser ? doc.route : `/login?mode=register&tool=documents&redirect=${encodeURIComponent(doc.route)}`;
  const url = `https://nexa.mk${doc.path}`;
  const image = toolImage(`doc:${slug}`, `doccat:${String(doc.categoryId).trim()}`);
  const hasLegal = sections.length > 0;

  return (
    <PublicLayout>
      <SEOHelmet
        title={title}
        description={description}
        canonical={doc.path}
        locale="mk_MK"
        {...(image ? { ogImage: image.og, ogImageAlt: image.alt, ogImageWidth: image.ogW, ogImageHeight: image.ogH } : {})}
        jsonLd={[
          webPage({ url, name: title, description }),
          breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path], ['Документи', DOCS_TOOL.path], [doc.name, doc.path]]),
          faqPage(faq),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <ToolHero
            crumbs={[['Nexa', '/'], ['Алатки', HUB.path], ['Документи', DOCS_TOOL.path], [doc.name]]}
            eyebrow={[String(doc.categoryTitle || '').trim(), doc.subTitle].filter(Boolean).join(' · ')}
            title={doc.name}
            lead={lead}
            meta={[Page ? 'Бесплатен преглед' : 'Пакет во Терминалот', 'Word (.docx)', hasLegal && `Ажурирано: ${CONTENT_UPDATED}`]}
            note={Page ? DOC_PAGE.gateLine : DOC_PAGE.infoOnlyLine}
            actions={hasLegal ? <a href="#pravno">Што вели законот ↓</a> : null}
            image={image}
          />
        </div>

        {Page ? (
          <div className={styles.wide}>
            <DocumentSurfaceContext.Provider value={{ surface: 'public', route: doc.route }}>
              <Page />
            </DocumentSurfaceContext.Provider>
          </div>
        ) : (
          <div className={styles.container}>
            <Link to={signupHref} className={styles.cta} onClick={() => trackTool('documents', 'gate', { once: false })}>
              {currentUser ? 'Отвори во Терминалот' : 'Бесплатна регистрација и отвори во Терминалот'}
            </Link>
          </div>
        )}

        <div className={styles.container}>
          <ToolBody aside={
            <AsideCard
              facts={[
                ['Категорија', String(doc.categoryTitle || '').trim()],
                ['Подгрупа', doc.subTitle],
                ['Формат', 'Word (.docx)'],
                ['Преглед', Page ? 'Бесплатно, без регистрација' : 'Во Терминалот'],
                ['Преземање', 'Бесплатна регистрација'],
                ['Ажурирано', hasLegal && CONTENT_UPDATED],
              ]}
              related={siblings.slice(0, 8).map((d) => ({ to: d.path, title: d.name, img: toolImage(`doc:${d.slug}`, `doccat:${String(d.categoryId).trim()}`)?.thumb }))}
              relatedTitle={`Други: ${String(doc.categoryTitle || '').trim()}`}
              more={['Сите документи →', DOCS_TOOL.path]}
            >
              <Link to={signupHref} className={styles.cta} onClick={() => trackTool('documents', 'gate', { once: false })}>
                {currentUser ? 'Отвори во Терминалот' : 'Бесплатна регистрација'}
              </Link>
            </AsideCard>
          }>
          {hasLegal && (
            <div className={styles.legal} id="pravno">
              <p className={styles.sectionLabel}>Правен водич</p>
              {sections.map((sec) => (
                <section key={sec.h} className={styles.prose}>
                  <h2>{sec.h}</h2>
                  {sec.p.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
                </section>
              ))}
              <p className={styles.updated}>Ажурирано: {CONTENT_UPDATED}. Општа информација, не правен совет за Вашиот конкретен случај.</p>
            </div>
          )}

          {Page && doc.description && !content.explanation && (
            <section className={styles.prose}>
              <h2>За документот</h2>
              <p>{doc.description}</p>
            </section>
          )}

          <section className={styles.prose}>
            <h2>Како функционира</h2>
            <Steps items={DOC_PAGE.steps} />
          </section>

          {DOC_GUIDES[slug] && (
            <section className={styles.prose}>
              <h2>Водичи</h2>
              <ul>{DOC_GUIDES[slug].map((g) => <li key={g.href}><a href={g.href}>{g.label}</a></li>)}</ul>
            </section>
          )}

          {faq.length > 0 && (
            <section className={styles.prose}>
              <h2>Најчести прашања</h2>
              <Faq items={faq} />
            </section>
          )}

          </ToolBody>

          <p className={styles.note}>
            Образците се општи и не се правен совет за Вашиот конкретен случај. Пред потпишување проверете дали
            одговараат на Вашата ситуација.
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
