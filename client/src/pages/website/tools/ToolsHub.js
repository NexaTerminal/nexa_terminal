import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList } from '../../../components/seo/schemaGraph';
import { PUBLIC_TOOLS, HUB, getTool, listPublicDocs } from '../../../data/publicTools';
import { GROUPS, PEEKS } from '../../../data/publicCatalog';
import documentCategories from '../../../data/documentCategories.json';
import { docTree } from './DocumentsIndex';
import { Cards } from './GroupPage';
import { toolImage } from '../../../data/toolImages';
import ToolHero from './ToolHero';
import styles from './PublicTools.module.css';

/**
 * /alatki — everything, in the same groups as the „Алатки" bar. Calculators,
 * documents (whole tree) and the free checks are usable without an account;
 * everything else is a peek that leads to free signup.
 */
const DOCS = listPublicDocs(documentCategories);
const documentTree = docTree(DOCS);

export default function ToolsHub() {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const ai = getTool('ai-tim');
  const calcs = PUBLIC_TOOLS.filter((t) => t.kind === 'calculator')
    .map((t) => ({ title: t.h1, line: t.hubLine, external: t.path, subtitle: 'Без регистрација' }));

  const body = (g) => {
    if (g.id === 'kalkulatori') return <Cards items={calcs} />;
    if (g.id === 'ai-tim') {
      return <Cards items={[{ title: ai.h1, line: ai.hubLine, external: ai.path, subtitle: 'Примери разговори' }]} />;
    }
    if (g.id === 'dokumenti') {
      return (
        <>
          <p>Изберете документ, пополнете го и веднаш погледнете го — бесплатно и без регистрација. Преземањето во Word е бесплатно по регистрација.</p>
          <div className={styles.tree}>
            {documentTree.map((c) => (
              <div key={c.id} className={styles.treeCat}>
                <h3>{c.title}</h3>
                {c.subs.map((sub) => (
                  <div key={sub.title || c.id} className={styles.treeSub}>
                    {sub.title && c.subs.length > 1 && <h4>{sub.title}</h4>}
                    <ul>{sub.docs.map((d) => <li key={d.slug}><Link to={d.path}>{d.name}</Link></li>)}</ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      );
    }
    return <Cards items={PEEKS.filter((p) => p.group === g.id)} />;
  };

  const heroImage = toolImage('hub');
  return (
    <PublicLayout>
      <SEOHelmet
        title={HUB.title}
        description={HUB.description}
        canonical={HUB.path}
        locale="mk_MK"
        {...(heroImage ? { ogImage: heroImage.og, ogImageAlt: heroImage.alt, ogImageWidth: heroImage.ogW, ogImageHeight: heroImage.ogH } : {})}
        jsonLd={[
          webPage({ url: `https://nexa.mk${HUB.path}`, name: HUB.title, description: HUB.description }),
          breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path]]),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <ToolHero
            crumbs={[]}
            eyebrow="Nexa"
            title={HUB.h1}
            lead={HUB.lead}
            note={null}
            image={heroImage}
          />
          {GROUPS.map((g) => (
            <section key={g.id} id={g.id} className={`${styles.prose} ${styles.hubGroup}`}>
              <h2>
                <span>{g.label}{g.id === 'dokumenti' ? ` (${DOCS.length})` : ''}</span>
                <Link to={g.path}>Отвори →</Link>
              </h2>
              {body(g)}
            </section>
          ))}
          <p className={styles.note}>Алатките се информативни и не се правен, даночен или стручен совет за Вашиот конкретен случај.</p>
        </div>
      </section>
    </PublicLayout>
  );
}
