import { Link, useLocation } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList, faqPage } from '../../../components/seo/schemaGraph';
import { useAuth } from '../../../contexts/AuthContext';
import { PAGE_CONTENT } from '../../../data/pageContent';
import { toolImage, CONTENT_UPDATED } from '../../../data/toolImages';
import ToolHero, { ToolBody } from './ToolHero';
import { PageSections, PageAside } from './PageSections';
import styles from './PublicTools.module.css';

const HUB_PATH = '/topics';
const TOPICS = ['/employment', '/corporate', '/trademark', '/residence'];

/**
 * „Правни теми" — /topics hub and the topic pages /employment, /corporate, /trademark,
 * /residence. Copy lives in data/pageContent.js (also used by the SEO prerender).
 */
export default function TopicLanding() {
  const { pathname } = useLocation();
  const { currentUser } = useAuth();
  const path = pathname.replace(/\/+$/, '') || HUB_PATH;
  const c = PAGE_CONTENT[path] || {};
  const isHub = path === HUB_PATH;
  const image = toolImage(`page:${path}`);
  const h1 = c.h1 || 'Правни теми';
  const crumbs = isHub ? [['Nexa', '/'], [h1]] : [['Nexa', '/'], ['Правни теми', HUB_PATH], [h1]];
  const related = TOPICS.filter((t) => t !== path).map((t) => ({
    to: t, title: PAGE_CONTENT[t]?.h1 || t, img: toolImage(`page:${t}`)?.thumb,
  }));

  return (
    <PublicLayout>
      <SEOHelmet
        title={c.title || `${h1} · Nexa`}
        description={c.description}
        canonical={path}
        locale="mk_MK"
        {...(image ? { ogImage: image.og, ogImageAlt: image.alt, ogImageWidth: image.ogW, ogImageHeight: image.ogH } : {})}
        jsonLd={[
          webPage({ url: `https://nexa.mk${path}`, name: c.title || h1, description: c.description }),
          breadcrumbList(crumbs.map(([l, to]) => [l, to || path])),
          ...(c.faq?.length ? [faqPage(c.faq)] : []),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <ToolHero
            crumbs={crumbs}
            eyebrow={c.eyebrow || 'Правни теми'}
            title={h1}
            lead={c.lead}
            meta={[`Ажурирано: ${CONTENT_UPDATED}`, 'Општа информација']}
            actions={<Link to="/alatki" className={styles.cta}>Бесплатни алатки за фирми</Link>}
            image={image}
          />
          <ToolBody aside={
            <PageAside c={c} related={related} relatedTitle="Други теми" more={isHub ? null : ['Сите теми →', HUB_PATH]}>
              <Link to={currentUser ? '/terminal' : '/login?mode=register'} className={styles.cta}>
                {currentUser ? 'Отвори го Терминалот' : 'Бесплатна сметка'}
              </Link>
            </PageAside>
          }>
            <PageSections c={c} />
          </ToolBody>
          <p className={styles.note}>
            Текстот е општа информација, а не правен совет. За Вашата конкретна ситуација најдобро е да побарате совет од
            лиценциран адвокат од <a href="https://mba.org.mk/index.php/mk/imenik-advokati/imenik-aktivni-advokati" target="_blank" rel="noopener noreferrer">Именикот на адвокати</a>.
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
