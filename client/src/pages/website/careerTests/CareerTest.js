import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../../components/website/PublicLayout';
import SEOHelmet from '../../../components/seo/SEOHelmet';
import Icon from '../../../components/website/Icon';
import { trackTool } from '../../../lib/toolEvents';
import { PAGE_CONTENT } from '../../../data/pageContent';
import { ToolBody } from '../tools/ToolHero';
import { PageSections, PageAside } from '../tools/PageSections';
import pt from '../tools/PublicTools.module.css';
import q from '../Proverka.module.css';
import s from '../BusinessTest.module.css';
import c from './Career.module.css';
import { TESTS, DISCLAIMER } from './config';
import { getJson, postJson, store } from './api';
import { buildPages, isAnswered, toggleOption } from './pages';
import CareerLanding from './CareerLanding';
import PairQuestion from './PairQuestion';
import MatchResult from './MatchResult';
import WorkResult from './WorkResult';

/**
 * The quiz behind /test-biznis and /test-rabota (no login, everything free).
 * Fixed questions → (biznis only) five scenes chosen for this person → result. Scored on the server;
 * answers are kept in this browser only, so the person can stop and continue later.
 */
export default function CareerTest({ test }) {
  const T = TESTS[test];
  const PC = PAGE_CONTENT[T.path];
  const src = useMemo(() => new URLSearchParams(window.location.search).get('src') || '', []);
  const saved = useMemo(() => store.get(T.saveKey), [T]);
  const [lastResult, setLastResult] = useState(() => store.get(T.resultKey));
  const [phase, setPhase] = useState('intro'); // intro | quiz | check | result
  const [fixed, setFixed] = useState([]);
  const [sceneCount, setSceneCount] = useState(0);
  const [scenes, setScenes] = useState(saved?.scenes || []);
  const [answers, setAnswers] = useState(saved?.answers || {});
  const [pageNo, setPageNo] = useState(saved?.pageNo || 0);
  const [sid, setSid] = useState(saved?.sid || null); // anonymous usage id (started / completed only)
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const fixedPages = useMemo(() => buildPages(fixed), [fixed]);
  const pages = useMemo(() => [...fixedPages, ...buildPages(scenes)], [fixedPages, scenes]);
  const page = pages[Math.min(pageNo, pages.length - 1)] || [];
  const done = page.length > 0 && page.every((x) => isAnswered(x, answers[x.id]));
  const total = fixed.length + sceneCount;
  const before = pages.slice(0, pageNo).reduce((n, p) => n + p.length, 0);
  const hasSaved = !!(saved?.answers && Object.keys(saved.answers).length);

  useEffect(() => { trackTool(T.tool, 'view'); }, [T]);
  useEffect(() => {
    if (phase === 'quiz') trackTool(T.tool, 'start');
    if (phase === 'result') trackTool(T.tool, 'complete');
  }, [phase, T]);
  useEffect(() => {
    getJson(`/${test}/questions`).then((d) => { setFixed(d.questions); setSceneCount(d.sceneCount); })
      .catch(() => setError('Прашањата не може да се вчитаат. Обидете се повторно.'));
  }, [test]);
  useEffect(() => {
    if (phase === 'quiz' || phase === 'check') store.set(T.saveKey, { answers, scenes, pageNo, sid });
  }, [T, phase, answers, scenes, pageNo, sid]);
  useEffect(() => { if (phase !== 'intro') window.scrollTo({ top: 0, behavior: 'smooth' }); }, [pageNo, phase]);

  const start = (fresh) => {
    if (fresh) { setAnswers({}); setScenes([]); setPageNo(0); store.del(T.saveKey); }
    setResult(null); setError(null); setPhase('quiz');
    if (fresh || !sid) postJson(`/${test}/start`, { src }).then((d) => setSid(d.sid)).catch(() => setSid(null));
  };

  const setAnswer = (question, v) => {
    setError(null);
    setAnswers((a) => ({ ...a, [question.id]: v }));
    if (question.section !== 'scenes' && scenes.length) setScenes([]); // the scenes depend on the fixed answers
  };

  // The server names an unanswered question → take the person straight to it.
  const showError = (e) => {
    const i = e.missing ? pages.findIndex((p) => p.some((x) => x.id === e.missing)) : -1;
    if (i >= 0) { setPageNo(i); setPhase('quiz'); }
    setError(e.message);
  };

  const lock = useRef(false); // a double tap must not send twice
  const next = async () => {
    if (!done || lock.current) return;
    setError(null);
    if (pageNo < pages.length - 1) { setPageNo(pageNo + 1); return; }
    lock.current = true; setBusy(true);
    try {
      if (sceneCount && !scenes.length) {
        const d = await postJson(`/${test}/scenes`, { answers });
        setScenes(d.questions); setPreview(d.preview); setPageNo(fixedPages.length); setPhase('check');
      } else {
        const d = await postJson(`/${test}/submit`, { answers, sid });
        const payload = { ...d, sid, at: Date.now() };
        store.set(T.resultKey, payload); store.del(T.saveKey);
        setResult(payload); setLastResult(payload); setPhase('result');
      }
    } catch (e) { showError(e); } finally { lock.current = false; setBusy(false); }
  };

  // Keys 1–5 answer the next open pair on the page, Enter continues.
  useEffect(() => {
    if (phase !== 'quiz') return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      const open = page.find((x) => x.kind === 'pair' && answers[x.id] === undefined);
      if (open && n >= 1 && n <= 5) setAnswer(open, n - 1);
      if (e.key === 'Enter' && e.target?.tagName !== 'BUTTON') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // re-bound each render on purpose (uses the current page)

  const options = (x) => (
    <div className={`${s.options} ${s.optionsCompact} ${x.options.length > 6 ? s.optionsGrid : ''}`} role={x.kind === 'multi' ? 'group' : 'radiogroup'} aria-label={x.text}>
      {x.options.map((label, i) => {
        const multi = x.kind === 'multi';
        const on = multi ? (answers[x.id] || []).includes(i) : answers[x.id] === i;
        return (
          <button key={label} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} disabled={busy}
            className={`${s.option} ${on ? s.optionOn : ''}`}
            onClick={() => setAnswer(x, multi ? toggleOption(x, answers[x.id], i) : i)}>
            <span className={multi ? s.check : s.radio}>{multi && on ? '✓' : ''}</span>{label}
          </button>
        );
      })}
    </div>
  );

  const Result = test === 'biznis' ? MatchResult : WorkResult;
  const pct = total ? Math.round((before / total) * 100) : 0;

  return (
    <PublicLayout>
      <SEOHelmet title={T.seoTitle} description={T.seoDescription} canonical={T.path} locale="mk_MK" />

      {phase === 'intro' && (
        <>
          <CareerLanding
            T={T} ready={fixed.length > 0} hasSaved={hasSaved} hasResult={!!lastResult?.result} error={error}
            onStart={() => start(true)} onResume={() => start(false)}
            onOpenLast={() => { setResult(lastResult); setPhase('result'); }}
          />
          {PC && (
            <section className={pt.wrap}>
              <div className={pt.container}>
                <ToolBody aside={<PageAside c={PC} />}><PageSections c={PC} /></ToolBody>
              </div>
            </section>
          )}
        </>
      )}

      {phase !== 'intro' && (
        <section className={`nx-section ${q.wrap}`}>
          <div className="nexa-container">
            {phase === 'quiz' && page.length > 0 && (
              <div className={`${q.quiz} ${s.quizWide}`}>
                <div className={q.progressRow}>
                  <span className={q.progressLabel}>{T.sections[page[0].section]} · {before + 1}{page.length > 1 ? `–${before + page.length}` : ''} од {total}</span>
                  <progress className={c.progress} value={pct} max="100" aria-label="Напредок" />
                </div>
                {page[0].kind === 'pair' && <p className={s.pageAsk}>{page[0].section === 'scenes' ? 'Кој ден повеќе Ви личи на Вас?' : 'Која изјава подобро Ве опишува?'}</p>}
                {page.map((x) => (
                  <div key={x.id} className={`${q.card} ${s.qCard} ${s.pageItem} ${isAnswered(x, answers[x.id]) ? s.pageItemDone : ''}`}>
                    {x.kind === 'pair'
                      ? <PairQuestion question={x} value={answers[x.id]} onPick={(v) => setAnswer(x, v)} busy={busy} />
                      : (
                        <>
                          <h2 className={c.question}>{x.text}</h2>
                          {x.kind === 'multi' && <p className={s.qHint}>{x.max < x.options.length ? `Изберете до ${x.max}.` : 'Изберете сè што важи.'}</p>}
                          {options(x)}
                        </>
                      )}
                  </div>
                ))}
                {error && <p className={q.error} role="alert">{error}</p>}
                <button type="button" className={`nexa-btn nexa-btn-accent nexa-btn-lg ${s.pageNext}`} onClick={next} disabled={!done || busy}>
                  {busy ? 'Се пресметува…' : before + page.length >= total ? 'Прикажи го резултатот' : 'Следно'} <Icon name="arrowRight" size={18} />
                </button>
                <div className={s.quizFoot}>
                  {pageNo > 0 ? <button type="button" className={s.linkBtn} onClick={() => { setError(null); setPageNo(pageNo - 1); }} disabled={busy}>← Претходно</button> : <span />}
                  {page[0].kind === 'pair' && <span className={s.keysHint}>Совет: копчињата 1–5 и Enter</span>}
                </div>
              </div>
            )}

            {phase === 'check' && preview && (
              <div className={s.checkpoint}>
                <span className={s.eyebrow}>Досега гледаме</span>
                <h2 className={s.checkTitle}>{preview.type}</h2>
                <div className={s.chips}>{preview.likes.map((t) => <span key={t} className={s.chip}>{t}</span>)}</div>
                <p className={s.checkLead}>Останаа {sceneCount} прашања, избрани според Вашите одговори: кој работен ден навистина би сакале да го живеете?</p>
                <button type="button" className="nexa-btn nexa-btn-accent nexa-btn-lg" onClick={() => setPhase('quiz')}>
                  Продолжете <Icon name="arrowRight" size={18} />
                </button>
              </div>
            )}

            {phase === 'result' && result && <Result T={T} data={result} onRetake={() => start(true)} />}

            {phase !== 'result' && (
              <p className={s.quizNote}>{DISCLAIMER} Одговорите служат само за пресметка и не ги чуваме. <Link to="/privacy-policy">Приватност</Link></p>
            )}
          </div>
        </section>
      )}
    </PublicLayout>
  );
}
