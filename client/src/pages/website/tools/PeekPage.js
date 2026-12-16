import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import { webPage, breadcrumbList, faqPage } from '../../../components/seo/schemaGraph';
import { useAuth } from '../../../contexts/AuthContext';
import { HUB } from '../../../data/publicTools';
import { GROUPS, PEEKS, findPeek, peekPath, LHC_DEFAULT_GETS } from '../../../data/publicCatalog';
import { PEEK_SAMPLES } from '../../../data/peekSamples';
import { PEEK_CONTENT, GROUP_HOW } from '../../../data/toolContent';
import { trackTool } from '../../../lib/toolEvents';
import { toolImage, CONTENT_UPDATED } from '../../../data/toolImages';
import ToolHero, { Steps, Checks, Faq, ToolBody, AsideCard, AreaGrid } from './ToolHero';
import styles from './PublicTools.module.css';

const PART = { video: 'видео', reading: 'материјал', quiz: 'тест', infographic: 'инфографик', download: 'преземање' };

/**
 * /alatki/<group>/<slug> — a „peek" at a Terminal tool: what it is, what it covers
 * (areas + a few real sample questions, read-only) and what you get. Using it
 * needs a free account: „Започни" → signup → straight to the tool.
 */
export default function PeekPage() {
  const { group, slug } = useParams();
  const { currentUser } = useAuth();
  const p = findPeek(group, slug);
  useEffect(() => { if (p) trackTool(p.group, 'view', { once: false }); }, [p]);
  if (!p) return <Navigate to={GROUPS.find((g) => g.id === group)?.path || HUB.path} replace />;

  const g = GROUPS.find((x) => x.id === p.group);
  const c = PEEK_CONTENT[`${p.group}/${p.slug}`] || {};
  const how = c.how || GROUP_HOW[p.group] || [];
  const s = p.sample ? PEEK_SAMPLES[p.sample] : null;
  const course = p.course ? PEEK_SAMPLES.courses[p.course] : null;
  const gets = p.gets || (p.group === 'usoglasenost' ? LHC_DEFAULT_GETS : []);
  const startHref = currentUser ? p.terminalPath : `/login?mode=register&tool=${p.group}&redirect=${encodeURIComponent(p.terminalPath)}`;
  const title = `${p.title} — ${g.label} · Nexa`;
  const description = `${p.line} ${s ? `${s.count} прашања. ` : ''}Погледнете што содржи; користењето е бесплатно по регистрација.`;
  const siblings = PEEKS.filter((x) => x.group === p.group && x !== p).slice(0, 8);
  const image = toolImage(`peek:${p.group}/${p.slug}`, `group:${p.group}`);
  const start = (
    <Link to={startHref} className={styles.cta} onClick={() => trackTool(p.group, 'gate', { once: false })}>
      {currentUser ? 'Отвори во Терминалот' : (course ? 'Започни го курсот — бесплатна регистрација' : 'Започни — бесплатна регистрација')}
    </Link>
  );

  return (
    <PublicLayout>
      <SEOHelmet
        title={title}
        description={description}
        canonical={peekPath(p)}
        locale="mk_MK"
        {...(image ? { ogImage: image.og, ogImageAlt: image.alt, ogImageWidth: image.ogW, ogImageHeight: image.ogH } : {})}
        jsonLd={[
          webPage({ url: `https://nexa.mk${peekPath(p)}`, name: title, description }),
          breadcrumbList([['Nexa', '/'], ['Алатки', HUB.path], [g.label, g.path], [p.title, peekPath(p)]]),
          ...(c.faq?.length ? [faqPage(c.faq)] : []),
        ]}
      />
      <section className={styles.wrap}>
        <div className={styles.container}>
          <ToolHero
            crumbs={[['Nexa', '/'], ['Алатки', HUB.path], [g.label, g.path], [p.title]]}
            eyebrow={g.label}
            title={p.title}
            lead={p.line}
            meta={[p.subtitle, s && !String(p.subtitle).includes(`${s.count} прашања`) && `${s.count} прашања`, s?.poolCount && `од база од ${s.poolCount}`, course && `${course.modules.length} модули`]}
            note="Ова е преглед — за да ја користите алатката, потребна е бесплатна регистрација."
            actions={start}
            image={image}
          />

          <ToolBody aside={
            <AsideCard
              facts={[
                ['Област', g.label],
                ['Прашања', s && (s.poolCount ? `${s.count} од ${s.poolCount}` : s.count)],
                ['Модули', course && course.modules.length],
                ['Области', s?.areas?.length],
                ['Пристап', 'Бесплатна регистрација'],
                ['Ажурирано', p.group === 'usoglasenost' && CONTENT_UPDATED],
              ]}
              related={siblings.map((x) => ({ to: peekPath(x), title: x.title, img: toolImage(`peek:${x.group}/${x.slug}`, `group:${x.group}`)?.thumb }))}
              relatedTitle={`Други: ${g.label}`}
              more={[`Сите: ${g.label} →`, g.path]}
            >
              {start}
            </AsideCard>
          }>
          {c.about?.length > 0 && (
            <section className={styles.prose}>
              <h2>За што служи</h2>
              {c.about.map((x) => <p key={x.slice(0, 40)}>{x}</p>)}
              {c.who && <p><strong>Наменета за:</strong> {c.who}</p>}
              {p.group === 'usoglasenost' && <p className={styles.updated}>Ажурирано: {CONTENT_UPDATED}</p>}
            </section>
          )}

          {s?.areas?.length > 0 && (
            <section className={styles.prose}>
              <h2>Што проверува</h2>
              <AreaGrid items={s.areas} />
            </section>
          )}

          {s?.samples?.length > 0 && (
            <section className={styles.prose}>
              <h2>Пример прашања</h2>
              <ol className={styles.samples}>{s.samples.map((q) => <li key={q}>{q}</li>)}</ol>
              <p className={styles.small}>Ова се {s.samples.length} од {s.poolCount || s.count} прашања. Прашањата се прилагодуваат на Вашата фирма во Терминалот.</p>
            </section>
          )}

          {course && (
            <section className={styles.prose}>
              <h2>Содржина на курсот</h2>
              <ol className={styles.samples}>
                {course.modules.map((m) => (
                  <li key={m.title}>
                    {m.title}
                    {m.parts.length > 0 && <span className={styles.small}> — {[...new Set(m.parts)].map((x) => PART[x] || x).join(', ')}</span>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {how.length > 0 && (
            <section className={styles.prose}>
              <h2>Како функционира</h2>
              <Steps items={how} />
            </section>
          )}

          {gets.length > 0 && (
            <section className={styles.prose}>
              <h2>Што добивате</h2>
              <Checks items={gets} />
              {start}
            </section>
          )}

          {c.faq?.length > 0 && (
            <section className={styles.prose}>
              <h2>Најчести прашања</h2>
              <Faq items={c.faq} />
            </section>
          )}

          </ToolBody>

          <p className={styles.note}>Алатките се информативни и не се правен, даночен или стручен совет за Вашиот конкретен случај.</p>
        </div>
      </section>
    </PublicLayout>
  );
}
