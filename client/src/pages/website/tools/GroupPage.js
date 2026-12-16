import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList } from '../../../components/seo/schemaGraph';
import { HUB, PUBLIC_TOOLS } from '../../../data/publicTools';
import { GROUPS, PEEKS, peekPath } from '../../../data/publicCatalog';
import { GROUP_INTRO } from '../../../data/toolContent';
import { PEEK_SAMPLES } from '../../../data/peekSamples';
import { trackTool } from '../../../lib/toolEvents';
import { toolImage } from '../../../data/toolImages';
import ToolHero from './ToolHero';
import styles from './PublicTools.module.css';

/** Section headings inside the Усогласеност group (by slug prefix of the peek). */
const LHC_SECTIONS = [
  ['Брзо', (p) => !p.slug || p.slug === 'brz-pregled'],
  ['Работни односи', (p) => p.sample?.startsWith('employment')],
  ['Области', (p) => ['health-safety', 'gdpr', 'archives', 'protection-rescue', 'waste-management'].includes(p.sample)],
  ['Даноци', (p) => p.sample?.startsWith('tax')],
];

const count = (p) => {
  if (p.course) { const c = PEEK_SAMPLES.courses[p.course]; return c ? `${c.modules.length} модули` : null; }
  const s = p.sample && PEEK_SAMPLES[p.sample];
  return s ? `${s.count} прашања` : null;
};

/** Card thumbnail: the item's own page photo, if it has one. */
const thumb = (p) => (p.slug ? toolImage(`peek:${p.group}/${p.slug}`) : (p.imageKey ? toolImage(p.imageKey) : null));

export function Cards({ items }) {
  return (
    <div className={styles.cards}>
      {items.map((p) => (
        <Link key={peekPath(p)} to={peekPath(p)} className={styles.card}>
          {thumb(p) && <img className={styles.cardImg} src={thumb(p).thumb} alt="" loading="lazy" decoding="async" width="480" height="270" referrerPolicy="no-referrer" />}
          <strong>{p.title}</strong>
          <span>{p.line}</span>
          <small className={styles.cardMeta}>
            {[p.subtitle, count(p) && !String(p.subtitle).includes(count(p)) ? count(p) : null].filter(Boolean).join(' · ')}
            {p.external ? '' : ' · по регистрација'}
          </small>
        </Link>
      ))}
    </div>
  );
}

/** /alatki/<group> — Калкулатори, Усогласеност, Проверки, Курсеви, Во Терминалот. */
export default function GroupPage({ groupId: fixed }) {
  const params = useParams();
  const groupId = fixed || params.group;
  const g = GROUPS.find((x) => x.id === groupId && x.h1);
  useEffect(() => { if (g && g.id !== 'kalkulatori') trackTool(g.id, 'view', { once: false }); }, [g]);
  if (!g) return <Navigate to={HUB.path} replace />;

  const items = g.id === 'kalkulatori'
    ? PUBLIC_TOOLS.filter((t) => t.kind === 'calculator').map((t) => ({ title: t.h1, line: t.hubLine, external: t.path, subtitle: 'Без регистрација', imageKey: `tool:${t.id}` }))
    : PEEKS.filter((p) => p.group === g.id);
  const image = toolImage(`group:${g.id}`);
  const sections = g.id === 'usoglasenost'
    ? LHC_SECTIONS.map(([h, f]) => [h, items.filter(f)]).filter(([, list]) => list.length)
    : [[null, items]];

  return (
    <PublicLayout>
      <SEOHelmet
        title={g.title}
        description={g.description}
        canonical={g.path}
        locale="mk_MK"
        {...(image ? { ogImage: image.og, ogImageAlt: image.alt, ogImageWidth: image.ogW, ogImageHeight: image.ogH } : {})}
        jsonLd={[webPage({ url: `https://nexa.mk${g.path}`, name: g.title, description: g.description }), breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path], [g.label, g.path]])]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <ToolHero
            crumbs={[['Nexa', '/'], ['Алатки', HUB.path], [g.label]]}
            eyebrow="Алатки"
            title={g.h1}
            lead={g.lead}
            note={g.id !== 'kalkulatori' ? 'Погледнете што содржи секоја алатка. За да ја користите — бесплатна регистрација.' : null}
            image={image}
          />
          {sections.map(([h, list]) => (
            <section key={h || 'all'} className={styles.prose}>
              {h && <h2>{h}</h2>}
              <Cards items={list} />
            </section>
          ))}
          {(GROUP_INTRO[g.id]?.explanation || []).map((sec) => (
            <section key={sec.h} className={styles.prose}>
              <h2>{sec.h}</h2>
              {sec.p.map((x) => <p key={x.slice(0, 40)}>{x}</p>)}
            </section>
          ))}
          <p className={styles.note}>Проверките се информативни и не се правен совет за Вашиот конкретен случај.</p>
        </div>
      </section>
    </PublicLayout>
  );
}
