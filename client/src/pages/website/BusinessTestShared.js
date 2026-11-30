import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PublicLayout from '../../components/website/PublicLayout';
import SEOHelmet from '../../components/seo/SEOHelmet';
import Icon from '../../components/website/Icon';
import q from './Proverka.module.css';
import s from './BusinessTest.module.css';

/**
 * Shared result card (/test-biznis/r/:code) — what friends see. Nothing is stored on the server:
 * the summary lives in the link itself („1.2.0.1.61.6.99…"); only label texts are fetched.
 * Shows the summary only (no portrait, no weaknesses) and invites them to take the test.
 */
const API = `${process.env.REACT_APP_API_URL || 'http://localhost:5002/api'}/public/business-test`;
const SHARE_CTA = 'Nexa — бесплатни алатки за мал бизнис: страница, клиенти, понуди и деловни документи.';

const event = (type) => {
  fetch(`${API}/event`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type }) }).catch(() => {});
};

/** Decode the share code against the label lists; null if anything is out of range. */
function decode(code, L) {
  const n = String(code || '').split('.').map(Number);
  if (n.length !== 17 || n[0] !== 1 || n.some((x) => !Number.isInteger(x) || x < 0)) return null;
  const at = (list, i) => L[list][i] || null;
  const pct = (x) => Math.min(100, x);
  const models = [5, 7, 9].map((i) => (at('models', n[i]) ? { ...at('models', n[i]), fit: pct(n[i + 1]) } : null));
  const d = {
    archetype: at('archetypes', n[1]), spec: at('spec', n[2]), verdict: at('verdicts', n[3]),
    fit: { entrepreneur: pct(n[4]), employee: 100 - pct(n[4]) },
    models, strengths: [11, 12, 13, 14, 15].map((i) => at('talents', n[i])), risk: at('risk', n[16]),
  };
  const complete = d.archetype && d.spec && d.verdict && d.risk && models.every(Boolean) && d.strengths.every(Boolean);
  return complete ? d : null;
}

export default function BusinessTestShared() {
  const { code } = useParams();
  const [d, setD] = useState(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    fetch(`${API}/labels`).then((r) => r.json())
      .then((x) => {
        const data = x.success ? decode(code, x.data) : null;
        if (data) { setD(data); setState('ok'); event('share_view'); } else setState('missing');
      })
      .catch(() => setState('missing'));
  }, [code]);

  return (
    <PublicLayout>
      <SEOHelmet
        title="Каков бизнис ми одговара? · Резултат · Nexa"
        description="Погледнете го резултатот и направете го бесплатниот тест: свој бизнис или работа, три типа бизнис што Ви одговараат и Вашите силни страни."
        canonical="/test-biznis"
        noIndex
        locale="mk_MK"
      />
      <section className={`nx-section ${q.wrap}`}>
        <div className="nexa-container">
          {state === 'loading' && <p className={q.hint}>Се вчитува…</p>}
          {state === 'missing' && (
            <div className={q.intro}>
              <h1 className={q.title}>Линкот не е важечки</h1>
              <Link to="/test-biznis?src=test-biznis-share" className="nexa-btn nexa-btn-accent nexa-btn-lg">Направете го тестот</Link>
            </div>
          )}
          {state === 'ok' && d && (
            <div className={s.result}>
              <header className={s.hero}>
                <span className="nx-pill">„Каков бизнис ми одговара?" — резултат</span>
                <h1 className={s.heroTitle}>{d.archetype.label}</h1>
                <p className={s.heroSub}>{d.archetype.short} · {d.spec.label} · {d.verdict.label}</p>
                <div className={s.split}>
                  <div className={s.splitEnt} style={{ width: `${d.fit.entrepreneur}%` }} />
                  <div className={s.splitEmp} style={{ width: `${d.fit.employee}%` }} />
                </div>
                <div className={s.splitLegend}>
                  <span><strong>{d.fit.entrepreneur}%</strong> претприемач</span>
                  <span><strong>{d.fit.employee}%</strong> вработен</span>
                </div>
              </header>

              <section className={s.block}>
                <h2 className={s.h2}>Три типа бизнис</h2>
                <ol className={s.steps}>{d.models.map((m) => <li key={m.key}><strong>{m.label}</strong> — {m.fit}%</li>)}</ol>
                <h2 className={s.h2}>Топ 5 таленти</h2>
                <div className={s.chips}>
                  {d.strengths.map((x) => <span key={x.key} className={s.chip}>{x.label}</span>)}
                  <span className={s.chip}>Ризик: {d.risk.label}</span>
                </div>
              </section>

              <div className={`${q.ctaBlock} ${s.sharedCta}`}>
                <h2 className={q.ctaTitle}>Каков бизнис Ви одговара Вам?</h2>
                <p className={q.ctaLead}>Бесплатно, без регистрација, околу 14 минути. Добивате лична проценка од 200–250 зборови, три типа бизнис и однос кон ризик.</p>
                <Link to="/test-biznis?src=test-biznis-share" className="nexa-btn nexa-btn-accent nexa-btn-lg" onClick={() => event('share_cta')}>
                  Направете го тестот <Icon name="arrowRight" size={18} />
                </Link>
              </div>

              <aside className={s.ad}>
                <span className={s.adTag}>Nexa</span>
                <p>{SHARE_CTA}</p>
                <a className={s.adBtn} href="/login?mode=register&redirect=/terminal" onClick={() => event('share_signup')}>Отворете бесплатна сметка →</a>
              </aside>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
