import { useEffect, useState } from 'react';
import PublicLayout from '../../components/website/PublicLayout';
import SEOHelmet from '../../components/seo/SEOHelmet';
import { NEXA_ORG, webPage, breadcrumbList } from '../../components/seo/schemaGraph';
import Icon from '../../components/website/Icon';
import styles from './Proverka.module.css';
import { trackTool } from '../../lib/toolEvents';
import { PAGE_CONTENT } from '../../data/pageContent';
import { toolImage } from '../../data/toolImages';
import ToolHero, { ToolBody, Checks } from './tools/ToolHero';
import { PageSections, PageAside } from './tools/PageSections';
import t from './tools/PublicTools.module.css';

const PC = PAGE_CONTENT['/proverka'];
const IMAGE = toolImage('page:/proverka');

/**
 * „Бесплатна проверка" — public teaser compliance screening (no login).
 * The acquisition funnel: 10 questions → score + top gaps → email capture
 * → register CTA. Master-plan Phase 1.1.
 *
 * Answers are evaluated server-side (/api/public/screening) — this page
 * never sees the correct answers.
 */

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5002/api';
export const PROVERKA_RESULT_KEY = 'nexa_proverka_result_id';

const SEVERITY_LABEL = {
  high: 'Висок ризик',
  medium: 'Среден ризик',
  advisory: 'Препорака'
};

export default function Proverka() {
  const [phase, setPhase] = useState('intro'); // intro | quiz | results
  // Јавни алатки funnel (step names only).
  useEffect(() => { trackTool('proverka', 'view'); }, []);
  useEffect(() => {
    if (phase === 'quiz') trackTool('proverka', 'start');
    if (phase === 'results') trackTool('proverka', 'complete');
  }, [phase]);
  const [questions, setQuestions] = useState([]);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Email capture on the results screen.
  const [email, setEmail] = useState('');
  const [emailState, setEmailState] = useState(null); // { ok, msg }
  const [emailBusy, setEmailBusy] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/public/screening/questions`)
      .then((r) => r.json())
      .then((d) => setQuestions(d.data || []))
      .catch(() => setError('Прашањата не може да се вчитаат. Обидете се повторно.'));
  }, []);

  const answer = (value) => {
    const q = questions[step];
    const next = { ...answers, [q.id]: value };
    setAnswers(next);
    if (step + 1 < questions.length) {
      setStep(step + 1);
    } else {
      submit(next);
    }
  };

  const submit = async (finalAnswers) => {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`${API_BASE}/public/screening/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: finalAnswers })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Грешка');
      setResult(data.data);
      try { localStorage.setItem(PROVERKA_RESULT_KEY, data.data.id); } catch (_) { /* private mode */ }
      setPhase('results');
    } catch (ex) {
      setError(ex.message || 'Резултатот не може да се пресмета. Обидете се повторно.');
    } finally {
      setBusy(false);
    }
  };

  const captureEmail = async (e) => {
    e.preventDefault();
    if (!email.trim() || !result) return;
    setEmailBusy(true); setEmailState(null);
    try {
      const res = await fetch(`${API_BASE}/public/screening/result/${result.id}/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Грешка');
      setEmailState({ ok: true, msg: 'Извештајот е испратен на вашата е-пошта.' });
    } catch (ex) {
      setEmailState({ ok: false, msg: ex.message || 'Обидете се повторно.' });
    } finally {
      setEmailBusy(false);
    }
  };

  // Google-first entry: carry the result id through OAuth so the visitor lands
  // in the app on their report (LockedWelcome reads ?result=).
  const continueWithGoogle = () => {
    const redirect = result
      ? `/terminal?welcome=proverka&result=${result.id}`
      : '/terminal';
    trackTool('proverka', 'gate');
    window.location.href = `${API_BASE}/auth/google?state=${encodeURIComponent(redirect)}`;
  };

  const q = questions[step];
  const progressPct = questions.length ? Math.round((step / questions.length) * 100) : 0;

  return (
    <PublicLayout>
      <SEOHelmet
        title="Бесплатна проверка на усогласеност · Nexa"
        description="Одговорете 15 прашања и дознајте колку Вашата фирма е усогласена со работните односи, личните податоци, безбедноста при работа и повеќе — бесплатно, за 3 минути."
        canonical="/proverka"
        locale="mk_MK"
        jsonLd={[NEXA_ORG,
          webPage({ url: 'https://nexa.mk/proverka', name: 'Бесплатна проверка на усогласеност', description: 'Одговорете 15 прашања и дознајте колку Вашата фирма е усогласена — бесплатно, за 3 минути.' }),
          breadcrumbList([['Nexa', '/'], ['Проверка на усогласеност', '/proverka']])]}
      />

      {phase === 'intro' ? (
        <section className={t.wrap}>
          <div className={t.container}>
            <ToolHero
              crumbs={[['Nexa', '/'], ['Алатки', '/alatki'], ['Бесплатна проверка']]}
              eyebrow={PC?.eyebrow || 'Усогласеност'}
              title="Колку е усогласена Вашата фирма?"
              lead="15 прашања за работните односи, личните податоци, безбедноста при работа, заштитата од пожари и архивското работење — областите што инспекциите најчесто ги проверуваат. Веднаш добивате резултат и листа што Ви недостасува."
              meta={['Бесплатно', 'Без најава', '3 минути']}
              actions={
                <>
                  <button type="button" className={t.cta} onClick={() => setPhase('quiz')} disabled={!questions.length}>
                    {questions.length ? 'Започни ја проверката →' : 'Се вчитува…'}
                  </button>
                  {error && <p className={styles.error}>{error}</p>}
                </>
              }
              image={IMAGE}
            />
            <ToolBody aside={
              <PageAside c={PC}>
                <Checks items={[
                  'Прашањата се засновани на конкретни членови од македонските закони.',
                  'Резултатот е анонимен — е-пошта е потребна само ако сакате извештај.',
                  'За секој недостаток гледате како Nexa го решава.',
                ]} />
              </PageAside>
            }>
              <PageSections c={PC} />
            </ToolBody>
          </div>
        </section>
      ) : (
      <section className={`nx-section ${styles.wrap}`}>
        <div className="nexa-container">

          {phase === 'quiz' && q && (
            <div className={styles.quiz}>
              <div className={styles.progressRow}>
                <span className={styles.progressLabel}>Прашање {step + 1} / {questions.length}</span>
                <div className={styles.progressTrack}>
                  <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
                </div>
              </div>

              <div className={styles.card}>
                <div className={styles.article}>{q.article}</div>
                <h2 className={styles.question}>{q.text}</h2>
                <div className={styles.answerRow}>
                  <button type="button" className={`${styles.answerBtn} ${styles.answerYes}`} onClick={() => answer('yes')} disabled={busy}>Да</button>
                  <button type="button" className={`${styles.answerBtn} ${styles.answerNo}`} onClick={() => answer('no')} disabled={busy}>Не</button>
                  <button type="button" className={styles.answerNa} onClick={() => answer('na')} disabled={busy}>Не е применливо</button>
                </div>
              </div>

              {step > 0 && (
                <button type="button" className={styles.backLink} onClick={() => setStep(step - 1)} disabled={busy}>
                  ← Претходно прашање
                </button>
              )}
              {busy && <p className={styles.hint}>Се пресметува…</p>}
              {error && <p className={styles.error}>{error}</p>}
            </div>
          )}

          {phase === 'results' && result && (
            <div className={styles.results}>
              <div className={styles.scoreBlock}>
                <div className={`${styles.scoreRing} ${styles[`ring_${result.gradeClass}`]}`}>
                  <span className={styles.scoreNum}>{result.percentage}%</span>
                </div>
                <div>
                  <h1 className={styles.gradeTitle}>{result.grade}</h1>
                  <p className={styles.gradeSub}>
                    {result.gapCount === 0
                      ? 'Одлично — не идентификувавме недостатоци во опфатените области.'
                      : `Идентификувавме ${result.gapCount} ${result.gapCount === 1 ? 'недостаток' : 'недостатоци'}${result.gapCount > 3 ? ' — еве ги трите најважни' : ''}:`}
                  </p>
                </div>
              </div>

              {result.topGaps.map((g) => (
                <div key={g.id} className={styles.gapCard}>
                  <div className={styles.gapHead}>
                    <span className={`${styles.sevBadge} ${styles[`sev_${g.severity}`]}`}>
                      {SEVERITY_LABEL[g.severity] || g.severity}
                    </span>
                    <span className={styles.gapArticle}>{g.article}</span>
                  </div>
                  <h3 className={styles.gapTitle}>{g.gapTitle}</h3>
                  <p className={styles.gapRisk}>{g.risk}</p>
                  <div className={styles.gapFix}>
                    <Icon name="check" size={15} />
                    {g.fix}
                  </div>
                </div>
              ))}

              <div className={styles.ctaBlock}>
                <h2 className={styles.ctaTitle}>Решете ги недостатоците уште оваа недела</h2>
                <p className={styles.ctaLead}>
                  Продолжете со Google за да го отворите целосниот извештај и
                  документите што ви недостасуваат — Nexa ги генерира за 30 секунди,
                  на македонски, според македонското право. Бесплатно.
                </p>
                <button type="button" className="nexa-btn nexa-btn-accent nexa-btn-lg" onClick={continueWithGoogle}>
                  Продолжи со Google
                  <Icon name="arrowRight" size={18} />
                </button>
              </div>

              <form className={styles.emailForm} onSubmit={captureEmail}>
                <label className={styles.emailLabel} htmlFor="proverka-email">
                  Или добијте го извештајот на е-пошта (опционално):
                </label>
                <div className={styles.emailRow}>
                  <input
                    id="proverka-email"
                    type="email"
                    className={styles.emailInput}
                    placeholder="vasata@firma.mk"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={emailBusy || emailState?.ok}
                  />
                  <button type="submit" className={styles.emailBtn} disabled={emailBusy || emailState?.ok || !email.trim()}>
                    {emailBusy ? 'Се испраќа…' : emailState?.ok ? 'Испратено ✓' : 'Испрати'}
                  </button>
                </div>
                {emailState && (
                  <p className={emailState.ok ? styles.emailOk : styles.error}>{emailState.msg}</p>
                )}
              </form>

              <p className={styles.disclaimer}>
                Оваа проверка е информативна и не претставува правен совет. Резултатот
                се заснова исклучиво на вашите одговори.
              </p>
            </div>
          )}
        </div>
      </section>
      )}
    </PublicLayout>
  );
}
