import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList } from '../../../components/seo/schemaGraph';
import { HUB, getTool, listPublicDocs, DOC_PAGE } from '../../../data/publicTools';
import documentCategories from '../../../data/documentCategories.json';
import { trackTool } from '../../../lib/toolEvents';
import { DOC_CATEGORY_INTRO } from '../../../data/toolContent';
import { toolImage } from '../../../data/toolImages';
import ToolHero from './ToolHero';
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
    const id = decodeURIComponent(window.location.hash.slice(1)).trim();
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  });
  const tree = docTree(DOCS);
  const image = toolImage('group:dokumenti');
  return (
    <PublicLayout>
      <SEOHelmet
        title={TOOL.title}
        description={TOOL.description}
        canonical={TOOL.path}
        locale="mk_MK"
        {...(image ? { ogImage: image.og, ogImageAlt: image.alt, ogImageWidth: image.ogW, ogImageHeight: image.ogH } : {})}
        jsonLd={[
          webPage({ url: `https://nexa.mk${TOOL.path}`, name: TOOL.title, description: TOOL.description }),
          breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path], ['Документи', TOOL.path]]),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <ToolHero
            crumbs={[['Nexa', '/'], ['Алатки', HUB.path], ['Документи']]}
            eyebrow="Алатки"
            title={TOOL.h1}
            lead={TOOL.lead}
            meta={[`${DOCS.length} документи`, 'Бесплатен преглед', 'Word (.docx)']}
            note={DOC_PAGE.gateLine}
            image={image}
          />
          <nav className={styles.catNav} aria-label="Категории">
            {tree.map((c) => <a key={c.id} href={`#${c.id.trim()}`}>{c.title}</a>)}
          </nav>
          {tree.map((c) => {
            const cid = c.id.trim();
            const cimg = toolImage(`doccat:${cid}`);
            return (
              <section key={cid} id={cid} className={styles.docCat}>
                <div className={styles.docCatHead}>
                  {cimg && <img src={cimg.thumb} alt={cimg.alt} loading="lazy" decoding="async" width="480" height="270" referrerPolicy="no-referrer" />}
                  <div>
                    <h2>{c.title}</h2>
                    {DOC_CATEGORY_INTRO[cid] && <p>{DOC_CATEGORY_INTRO[cid]}</p>}
                  </div>
                </div>
                {c.subs.map((s) => (
                  <div key={s.title || cid}>
                    {s.title && c.subs.length > 1 && <h3 className={styles.docSub}>{s.title}</h3>}
                    <div className={styles.cards}>
                      {s.docs.map((d) => (
                        <Link key={d.slug} to={d.path} className={styles.card}>
                          <strong>{d.name}</strong>
                          {d.description && <span>{d.description.length > 110 ? `${d.description.slice(0, 107).replace(/\s+\S*$/, '')}…` : d.description}</span>}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            );
          })}
          <p className={styles.note}>Образците се општи и не се правен совет за Вашиот конкретен случај.</p>
        </div>
      </section>
    </PublicLayout>
  );
}
