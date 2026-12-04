import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList, faqPage } from '../../../components/seo/schemaGraph';
import { getTool, HUB } from '../../../data/publicTools';
import { trackTool } from '../../../lib/toolEvents';
import styles from './PublicTools.module.css';

/**
 * Shared anatomy of a public tool page (/alatki/<slug>) — tasks/public-tools-plan.md §4.2:
 * H1 + honest gate line → the tool → what signup adds → explanation → FAQ → related.
 * The tool itself is the same component the Terminal uses, rendered with mode="public".
 */
export default function PublicToolPage({ toolId, children }) {
  const tool = getTool(toolId);
  useEffect(() => { trackTool(toolId, 'view'); }, [toolId]);
  if (!tool) return null;
  const url = `https://nexa.mk${tool.path}`;
  const related = (tool.related || []).map(getTool).filter(Boolean);

  return (
    <PublicLayout>
      <SEOHelmet
        title={tool.title}
        description={tool.description}
        canonical={tool.path}
        locale="mk_MK"
        jsonLd={[
          webPage({ url, name: tool.title, description: tool.description }),
          {
            '@context': 'https://schema.org', '@type': 'WebApplication', name: tool.h1, url,
            applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'mk',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'MKD' },
            publisher: { '@id': 'https://nexa.mk/#organization' },
          },
          breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path], [tool.h1, tool.path]]),
          faqPage(tool.faq || []),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <nav className={styles.crumbs} aria-label="Патека">
            <Link to="/">Nexa</Link> / <Link to={HUB.path}>Алатки</Link> / <span>{tool.strip}</span>
          </nav>
          <header className={styles.head}>
            <h1 className={styles.h1}>{tool.h1}</h1>
            <p className={styles.lead}>{tool.lead}</p>
            <p className={styles.gate}>
              Резултатот е бесплатен и веднаш, без регистрација. За печатење или PDF и за да ја продолжите пресметката во
              Терминалот — бесплатна регистрација. Ништо од внесеното не се испраќа до Nexa.
            </p>
          </header>
        </div>

        {children}

        <div className={styles.container}>
          <aside className={styles.signup}>
            <h2>Со бесплатна сметка во Nexa Терминалот</h2>
            <ul>
              <li>Пресметката се отвора во Терминалот со сè што сте внеле — подготвена за печатење или PDF.</li>
              <li>40+ автоматизирани документи: договори за вработување, решенија, ГДПР, договори, одлуки.</li>
              <li>AI тим за правни, HR, сметководствени и маркетинг прашања, и проверки на усогласеноста.</li>
            </ul>
            <Link to="/login?mode=register" className={styles.cta} onClick={() => trackTool(toolId, 'signup_click', { once: false })}>
              Отворете бесплатна сметка
            </Link>
          </aside>

          {(tool.explanation || []).map((sec) => (
            <section key={sec.h} className={styles.prose}>
              <h2>{sec.h}</h2>
              {sec.p.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
            </section>
          ))}

          {tool.faq?.length > 0 && (
            <section className={styles.prose}>
              <h2>Најчести прашања</h2>
              {tool.faq.map((f) => (
                <details key={f.q} className={styles.faq}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </section>
          )}

          {related.length > 0 && (
            <section className={styles.prose}>
              <h2>Други бесплатни алатки</h2>
              <div className={styles.cards}>
                {related.map((r) => (
                  <Link key={r.id} to={r.path} className={styles.card}>
                    <strong>{r.h1}</strong>
                    <span>{r.hubLine}</span>
                  </Link>
                ))}
                <Link to={HUB.path} className={styles.card}><strong>Сите алатки →</strong><span>Калкулатори, проверки и документи.</span></Link>
              </div>
            </section>
          )}

          <p className={styles.note}>Пресметките се информативни и не се правен или даночен совет.</p>
        </div>
      </section>
    </PublicLayout>
  );
}
