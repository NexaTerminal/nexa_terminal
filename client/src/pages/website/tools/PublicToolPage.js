import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList, faqPage } from '../../../components/seo/schemaGraph';
import { getTool, HUB } from '../../../data/publicTools';
import { trackTool } from '../../../lib/toolEvents';
import { toolImage, CONTENT_UPDATED } from '../../../data/toolImages';
import { CALC_ABOUT } from '../../../data/toolContent';
import ToolHero, { Checks, Faq } from './ToolHero';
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
  const legal = CALC_ABOUT[toolId];
  const explanation = [...(legal?.about?.length ? [{ h: 'Правна основа на пресметката', p: legal.about }] : []), ...(tool.explanation || [])];
  const faq = [...(legal?.faq || []), ...(tool.faq || []).filter((f) => !legal?.faq?.some((x) => x.q === f.q))];
  const image = toolImage(`tool:${toolId}`, tool.kind === 'calculator' ? 'group:kalkulatori' : null);

  return (
    <PublicLayout>
      <SEOHelmet
        title={tool.title}
        description={tool.description}
        canonical={tool.path}
        locale="mk_MK"
        {...(image ? { ogImage: image.og, ogImageAlt: image.alt, ogImageWidth: image.ogW, ogImageHeight: image.ogH } : {})}
        jsonLd={[
          webPage({ url, name: tool.title, description: tool.description }),
          {
            '@context': 'https://schema.org', '@type': 'WebApplication', name: tool.h1, url,
            applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'mk',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'MKD' },
            publisher: { '@id': 'https://nexa.mk/#organization' },
          },
          breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path], [tool.h1, tool.path]]),
          faqPage(faq),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <ToolHero
            crumbs={[['Nexa', '/'], ['Алатки', HUB.path], [tool.strip]]}
            eyebrow={tool.kind === 'calculator' ? 'Калкулатор' : null}
            title={tool.h1}
            lead={tool.lead}
            meta={['Бесплатно', 'Без регистрација', 'Резултат веднаш', legal && `Ажурирано: ${CONTENT_UPDATED}`]}
            note="За печатење или PDF и за да ја продолжите пресметката во Терминалот — бесплатна регистрација. Ништо од внесеното не се испраќа до Nexa."
            image={image}
          />
        </div>

        {children}

        <div className={styles.container}>
          <aside className={styles.signup}>
            <h2>Со бесплатна сметка во Nexa Терминалот</h2>
            <Checks items={[
              'Пресметката се отвора во Терминалот со сè што сте внеле — подготвена за печатење или PDF.',
              '40+ автоматизирани документи: договори за вработување, решенија, ГДПР, договори, одлуки.',
              'AI тим за правни, HR, сметководствени и маркетинг прашања, и проверки на усогласеноста.',
            ]} />
            <Link to="/login?mode=register" className={styles.cta} onClick={() => trackTool(toolId, 'signup_click', { once: false })}>
              Отворете бесплатна сметка
            </Link>
          </aside>

          {explanation.map((sec) => (
            <section key={sec.h} className={styles.prose}>
              <h2>{sec.h}</h2>
              {sec.p.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
            </section>
          ))}

          {faq.length > 0 && (
            <section className={styles.prose}>
              <h2>Најчести прашања</h2>
              <Faq items={faq} />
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
