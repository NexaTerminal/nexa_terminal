import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList } from '../../../components/seo/schemaGraph';
import { HUB, getTool, listPublicDocs, DOC_PAGE } from '../../../data/publicTools';
import documentCategories from '../../../data/documentCategories.json';
import { trackTool } from '../../../lib/toolEvents';
import styles from './PublicTools.module.css';

const DOCS = listPublicDocs(documentCategories);
const TOOL = getTool('documents');

/** Group the flat list back into category → subcategory, preserving tree order. */
export function docTree(docs) {
  const cats = [];
  for (const d of docs) {
    let c = cats.find((x) => x.id === d.categoryId);
    if (!c) { c = { id: d.categoryId, title: d.categoryTitle, subs: [] }; cats.push(c); }
    let s = c.subs.find((x) => x.title === d.subTitle);
    if (!s) { s = { title: d.subTitle, docs: [] }; c.subs.push(s); }
    s.docs.push(d);
  }
  return cats;
}

/** /alatki/dokumenti — the whole tree of automated documents, each with a public preview page. */
export default function DocumentsIndex() {
  useEffect(() => { trackTool('documents', 'view'); }, []);
  // /alatki/dokumenti#<category> (from the „Алатки" menu) — scroll to that category.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  });
  const tree = docTree(DOCS);
  return (
    <PublicLayout>
      <SEOHelmet
        title={TOOL.title}
        description={TOOL.description}
        canonical={TOOL.path}
        locale="mk_MK"
        jsonLd={[
          webPage({ url: `https://nexa.mk${TOOL.path}`, name: TOOL.title, description: TOOL.description }),
          breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path], ['Документи', TOOL.path]]),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <nav className={styles.crumbs} aria-label="Патека">
            <Link to="/">Nexa</Link> / <Link to={HUB.path}>Алатки</Link> / <span>Документи</span>
          </nav>
          <header className={styles.head}>
            <h1 className={styles.h1}>{TOOL.h1}</h1>
            <p className={styles.lead}>{TOOL.lead}</p>
            <p className={styles.gate}>{DOC_PAGE.gateLine}</p>
          </header>
          <div className={styles.tree}>
            {tree.map((c) => (
              <div key={c.id} id={c.id} className={styles.treeCat}>
                <h3>{c.title}</h3>
                {c.subs.map((s) => (
                  <div key={s.title || c.id} className={styles.treeSub}>
                    {s.title && c.subs.length > 1 && <h4>{s.title}</h4>}
                    <ul>{s.docs.map((d) => <li key={d.slug}><Link to={d.path}>{d.name}</Link></li>)}</ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <p className={styles.note}>Образците се општи и не се правен совет за Вашиот конкретен случај.</p>
        </div>
      </section>
    </PublicLayout>
  );
}
