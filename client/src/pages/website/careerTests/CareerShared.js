import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import Icon from '../../../components/website/Icon';
import q from '../Proverka.module.css';
import s from '../BusinessTest.module.css';
import c from './Career.module.css';
import { TESTS } from './config';
import { countEvent, getJson } from './api';
import OldShared from './OldShared';

/** What friends see behind a shared link: titles and percentages only, and an invitation to take the test. */
export default function CareerShared({ test }) {
  const { code } = useParams();
  // Links from the test that /test-biznis replaced start with 1 and have 17 numbers
  if (test === 'biznis' && /^1(\.\d+){16}$/.test(code)) return <OldShared code={code} />;
  return <Shared T={TESTS[test]} code={code} />;
}

function Shared({ T, code }) {
  const [d, setD] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    getJson(`/${T.id}/shared/${encodeURIComponent(code)}`).then((x) => { setD(x); countEvent('share_view', { test: T.id }); }).catch(() => setFailed(true));
  }, [T, code]);

  const cta = (
    <Link to={`${T.path}?src=${T.tool}-share`} className="nexa-btn nexa-btn-accent nexa-btn-lg" onClick={() => countEvent('share_cta', { test: T.id })}>
      Направете го тестот <Icon name="arrowRight" size={18} />
    </Link>
  );
  const row = (b) => <li key={b.title}><div><strong>{b.title}</strong><p>{b.what}</p></div><span>{b.fit}%</span></li>;
  return (
    <PublicLayout>
      <SEOHelmet title={`Резултат · ${T.seoTitle}`} description={T.seoDescription} canonical={T.path} noIndex locale="mk_MK" />
      <section className={`nx-section ${q.wrap}`}>
        <div className="nexa-container">
          {!d && !failed && <p className={q.hint}>Се вчитува…</p>}
          {failed && <div className={q.intro}><h1 className={q.title}>Линкот не е важечки</h1>{cta}</div>}
          {d && (
            <div className={s.result}>
              <header className={s.hero}>
                <span className="nx-pill">„{T.title.join(' ')}" — резултат</span>
                <h1 className={s.heroTitle}>{T.id === 'biznis' ? d.main[0].title : d.main.label}</h1>
                <p className={c.heroText}>{T.id === 'biznis' ? `Тип основач: ${d.type.label}. ${d.type.text}` : d.main.looks}</p>
              </header>
              <section className={s.block}>
                {T.id === 'biznis'
                  ? <><h2 className={c.h2}>Најдобро се совпаѓаат</h2><ul className={c.more}>{d.main.map(row)}</ul><h2 className={c.h2}>Неочекувани идеи</h2><ul className={c.more}>{d.surprise.map(row)}</ul></>
                  : <><h2 className={c.h2}>Вториот најдобар пат: {d.second.label}</h2><p className={c.lead}>{d.second.looks}</p></>}
              </section>
              <div className={`${q.ctaBlock} ${s.sharedCta}`}>
                <h2 className={q.ctaTitle}>{T.title.join(' ')}</h2>
                <p className={q.ctaLead}>{T.eyebrow}</p>
                {cta}
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
