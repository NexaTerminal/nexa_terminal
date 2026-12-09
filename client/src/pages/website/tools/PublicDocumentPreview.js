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
import { docGroupContent, DOC_COMMON_FAQ, DOC_GUIDES } from '../../../data/toolContent';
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
  const content = DOC_CONTENT[slug] || {};
  const group = docGroupContent(doc);
  const sections = [...(content.explanation || []), ...(group.explanation || [])];
  const faq = [...(content.faq || []), ...(group.faq || []), ...DOC_COMMON_FAQ];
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

  return (
    <PublicLayout>
      <SEOHelmet
        title={title}
        description={description}
        canonical={doc.path}
        locale="mk_MK"
        jsonLd={[
          webPage({ url, name: title, description }),
          breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path], ['Документи', DOCS_TOOL.path], [doc.name, doc.path]]),
          faqPage(faq),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <nav className={styles.crumbs} aria-label="Патека">
            <Link to="/">Nexa</Link> / <Link to={HUB.path}>Алатки</Link> / <Link to={DOCS_TOOL.path}>Документи</Link> / <span>{doc.name}</span>
          </nav>
          <header className={styles.head}>
            <h1 className={styles.h1}>{doc.name}</h1>
            <p className={styles.lead}>{lead}</p>
            <p className={styles.gate}>{Page ? DOC_PAGE.gateLine : DOC_PAGE.infoOnlyLine}</p>
          </header>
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
          <section className={styles.prose}>
            <h2>Како функционира</h2>
            <ol>{DOC_PAGE.steps.map((t) => <li key={t}>{t}</li>)}</ol>
          </section>

          {Page && doc.description && (
            <section className={styles.prose}>
              <h2>За документот</h2>
              <p>{doc.description}</p>
              {doc.subTitle && <p className={styles.small}>{doc.categoryTitle} · {doc.subTitle}</p>}
            </section>
          )}

          {sections.map((sec) => (
            <section key={sec.h} className={styles.prose}>
              <h2>{sec.h}</h2>
              {sec.p.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
            </section>
          ))}

          {DOC_GUIDES[slug] && (
            <section className={styles.prose}>
              <h2>Водичи</h2>
              <ul>{DOC_GUIDES[slug].map((g) => <li key={g.href}><a href={g.href}>{g.label}</a></li>)}</ul>
            </section>
          )}

          {faq.length > 0 && (
            <section className={styles.prose}>
              <h2>Најчести прашања</h2>
              {faq.map((f) => (
                <details key={f.q} className={styles.faq}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </section>
          )}

          {siblings.length > 0 && (
            <section className={styles.prose}>
              <h2>Други документи: {doc.categoryTitle}</h2>
              <ul className={styles.docList}>
                {siblings.map((d) => <li key={d.slug}><Link to={d.path}>{d.name}</Link></li>)}
              </ul>
              <p><Link to={DOCS_TOOL.path}>Сите документи →</Link></p>
            </section>
          )}

          <p className={styles.note}>
            Образците се општи и не се правен совет за Вашиот конкретен случај. Пред потпишување проверете дали
            одговараат на Вашата ситуација.
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
