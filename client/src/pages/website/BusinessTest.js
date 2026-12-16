import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/website/PublicLayout';
import SEOHelmet from '../../components/seo/SEOHelmet';
import Icon from '../../components/website/Icon';
import BusinessTestLanding from './BusinessTestLanding';
import BusinessTestResult from './BusinessTestResult';
import q from './Proverka.module.css';
import s from './BusinessTest.module.css';
import { trackTool } from '../../lib/toolEvents';
import { PAGE_CONTENT } from '../../data/pageContent';
import { ToolBody } from './tools/ToolHero';
import { PageSections, PageAside } from './tools/PageSections';
import pt from './tools/PublicTools.module.css';

const PC = PAGE_CONTENT['/test-biznis'];

/**
 * „Каков бизнис ми одговара?" — public founder self-assessment (no login, everything free).
 * Strengths-style: facts → statement pairs on a 5-step scale → money & risk → 6 adaptive duels
 * between the leading business types → full result. Scored server-side; nothing is stored
 * except anonymous usage (started / completed). Answers autosave in this browser only.
 */

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5002/api';
const API = `${API_BASE}/public/business-test`;
const SAVE_KEY = 'nexa_business_test_v4'; // bump when questions change, so old progress is not reused
export const RESULT_KEY = 'nexa_business_test_result_v2';

const SECTION_LABEL = { facts: 'За Вас', style: 'Што Ве радува', pairs: 'Како размислувате', money: 'Пари и ризик', duel: 'Последни прашања', ai: 'Само за Вас' };
const AI_WAIT_MS = 15000;
// Three playful nudges to keep going (shown once each, above the question, never blocking)
const NUDGES = [
  { at: 0.3, text: 'Мислите да застанете тука? Досега дознавме за Вас повеќе отколку што мислите — продолжете уште малку.' },
  { at: 0.6, text: 'Ќе се откажете сега, без да дознаете кој бизнис навистина Ви одговара? Останаа само неколку минути.' },
  { at: 0.85, text: 'Скоро сте на крајот. Не ја оставајте проценката недовршена — најинтересниот дел допрва следува.' },
]; // at the end, wait this long for the AI questions, then finish without them
// Five steps: strongly A · A · neutral · B · strongly B
const SCALE = [
  { v: 0, label: 'Многу А', size: 'lg' },
  { v: 1, label: 'А', size: 'md' },
  { v: 2, label: 'Неутрално', size: 'sm' },
  { v: 3, label: 'Б', size: 'md' },
  { v: 4, label: 'Многу Б', size: 'lg' },
];

const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* private mode */ } },
  del: (k) => { try { localStorage.removeItem(k); } catch (_) { /* private mode */ } },
};

/** Does a question apply, given the answers so far? (profession follow-ups use `showIf`) */
const applies = (q, answers) => !q.showIf || Object.entries(q.showIf).every(([id, ok]) => {
  const a = answers[id] !== undefined ? answers[id] : answers[`${id}b`]; // either version of that question
  return Array.isArray(a) ? a.some((v) => ok.includes(v)) : ok.includes(a); // multi-select: any selected option
});

// Small seeded random generator: the same seed gives the same test (for resuming).
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/**
 * This person's test: one of the two versions of every question (same scoring, different words),
 * and the statement pairs in a shuffled order — every run is different, the result comparable.
 */
function buildSession(bank, seed) {
  const rand = rng(seed);
  const bySlot = {};
  for (const q of bank) (bySlot[q.slot || q.id] ||= []).push(q);
  const seen = new Set();
  const out = [];
  for (const q of bank) {
    const slot = q.slot || q.id;
    if (seen.has(slot)) continue;
    seen.add(slot);
    const versions = bySlot[slot];
    out.push(versions[Math.floor(rand() * versions.length)]);
  }
  const idx = out.map((q, i) => (q.section === 'pairs' ? i : -1)).filter((i) => i >= 0);
  const shuffled = idx.map((i) => out[i]);
  for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
  idx.forEach((pos, k) => { out[pos] = shuffled[k]; });
  return out;
}

async function post(path, body) {
  const res = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    const err = new Error(data.message || 'Грешка. Обидете се повторно.');
    err.missing = data.missing || null; // id of an unanswered question, if that was the problem
    err.missingSlot = data.missingSlot || null;
    throw err;
  }
  return data.data;
}

function PairQuestion({ question, value, onPick, busy, compact = false }) {
  const [hover, setHover] = useState(null);
  const lean = hover ?? value;
  const side = lean === undefined || lean === null || lean === 2 ? null : lean < 2 ? 'a' : 'b';
  return (
    <div className={`${s.pair} ${compact ? s.pairCompact : ''}`}>
      {!compact && <p className={s.pairAsk}>Што Ве опишува подобро?</p>}
      <div className={s.statements}>
        <div className={`${s.statement} ${side === 'a' ? s.statementOn : ''}`}><span className={s.badge}>А</span><p>{question.a}</p></div>
        <div className={s.or}>или</div>
        <div className={`${s.statement} ${side === 'b' ? s.statementOn : ''}`}><span className={s.badge}>Б</span><p>{question.b}</p></div>
      </div>
      <div className={s.scale} role="radiogroup" aria-label="Изберете колку Ве опишува">
        {SCALE.map((o) => (
          <button
            key={o.v} type="button" role="radio" aria-checked={value === o.v} disabled={busy}
            className={`${s.dot} ${s[`dot_${o.size}`]} ${value === o.v ? s.dotOn : ''}`}
            onMouseEnter={() => setHover(o.v)} onMouseLeave={() => setHover(null)}
            onClick={() => onPick(o.v)}
          >
            <span className={s.dotMark} />
            <span className={s.dotLabel}>{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function BusinessTest() {
  const src = useMemo(() => new URLSearchParams(window.location.search).get('src') || '', []);
  const saved = useMemo(() => store.get(SAVE_KEY), []);
  const [phase, setPhase] = useState('intro'); // intro | quiz | check | result
  // Јавни алатки funnel (step names only).
  useEffect(() => { trackTool('test-biznis', 'view'); }, []);
  useEffect(() => {
    if (phase === 'quiz') trackTool('test-biznis', 'start');
    if (phase === 'result') trackTool('test-biznis', 'complete');
  }, [phase]);
  const [bank, setBank] = useState([]);
  const [seed, setSeed] = useState(saved?.seed || newSeed());
  const core = useMemo(() => buildSession(bank, seed), [bank, seed]);
  const [meta, setMeta] = useState({ branchCount: 3, midCheckAt: null });
  const [branch, setBranch] = useState(saved?.branch || []);
  const [answers, setAnswers] = useState(saved?.answers || {});
  const [step, setStep] = useState(saved?.step || 0); // index of a question on the current page
  const [multi, setMulti] = useState([]);
  const [check, setCheck] = useState(null);
  const [midShown, setMidShown] = useState(!!saved?.midShown);
  const [sid, setSid] = useState(saved?.sid || null); // anonymous usage id (started/completed only)
  // AI-adapted questions: written for this combination of answers, scored with a signed token
  const [aiQs, setAiQs] = useState(saved?.aiQs || []);
  const [aiToken, setAiToken] = useState(saved?.aiToken || null);
  const aiPromise = useRef(null);
  const [lastResult] = useState(() => { const r = store.get(RESULT_KEY); return r?.result && r.share ? r : null; });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const questions = useMemo(() => [...core, ...branch, ...aiQs], [core, branch, aiQs]);
  const visibleCore = useMemo(() => core.filter((x) => applies(x, answers)), [core, answers]);
  const total = visibleCore.length + (branch.length || meta.branchCount) + aiQs.length;

  // ── Pages: up to 4 statement pairs (3 scenes / AI pairs) or 3 short questions per page.
  // Long lists, multi-selects and questions that open others always stand alone.
  const openers = useMemo(() => { const o = new Set(); for (const x of bank) for (const id of Object.keys(x.showIf || {})) o.add(id); return o; }, [bank]);
  const pages = useMemo(() => {
    const solo = (x) => x.kind !== 'pair' && (x.multi || x.options.length > 6 || openers.has(x.slot || x.id));
    const cap = (x) => (x.kind === 'pair' ? (['duel', 'ai'].includes(x.section) ? 3 : 4) : 3);
    const out = [];
    let pg = null;
    questions.forEach((x, i) => {
      if (i < core.length && !applies(x, answers)) return;
      const first = pg && questions[pg[0]];
      const join = first && !solo(x) && !solo(first) && first.section === x.section && first.kind === 'pair' === (x.kind === 'pair')
        && pg.length < cap(x) && (pg[0] < core.length) === (i < core.length);
      if (join) pg.push(i); else { pg = [i]; out.push(pg); }
    });
    return out;
  }, [questions, answers, core.length, openers]);
  const pageIdx = Math.max(0, pages.findIndex((pg) => pg.includes(step)));
  const page = pages[pageIdx] || [];
  const pageQs = page.map((i) => questions[i]);
  const cur = pageQs[0];
  const lastIdx = page.length ? page[page.length - 1] : step;
  const grouped = page.length > 1;
  const posStart = pages.slice(0, pageIdx).reduce((a, pg) => a + pg.length, 0) + 1;
  const pageDone = pageQs.every((x) => answers[x.id] !== undefined);
  const snapRef = useRef({}); // answers when the page was opened (to notice changed answers)
  useEffect(() => { snapRef.current = answers; }, [pageIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  // Next question in the fixed part that applies and has no answer yet (-1 if none)
  const nextUnanswered = (from, ans) => {
    for (let i = from + 1; i < core.length; i++) if (applies(core[i], ans) && ans[core[i].id] === undefined) return i;
    for (let i = 0; i <= from && i < core.length; i++) if (applies(core[i], ans) && ans[core[i].id] === undefined) return i; // a gap earlier on
    return -1;
  };
  const hasSaved = !!(saved?.answers && Object.keys(saved.answers).length);

  useEffect(() => {
    fetch(`${API}/questions`).then((r) => r.json())
      .then((d) => { setBank(d.data?.questions || []); setMeta({ branchCount: d.data?.branchCount || 3, midCheckAt: d.data?.midCheckAt }); })
      .catch(() => setError('Прашањата не може да се вчитаат. Обидете се повторно.'));
  }, []);

  useEffect(() => {
    if (phase === 'quiz') store.set(SAVE_KEY, { answers, step, branch, midShown, sid, aiQs, aiToken, seed });
  }, [phase, answers, step, branch, midShown, sid, aiQs, aiToken, seed]);

  // Ask for the AI questions in the background after the halfway pause (enough answers by then, and
  // plenty of time for them to arrive before the end).
  useEffect(() => {
    if (phase !== 'quiz' || !(midShown || cur?.section === 'money') || aiPromise.current || aiQs.length) return;
    const known = Object.fromEntries(core.filter((x) => applies(x, answers) && answers[x.id] !== undefined).map((x) => [x.id, answers[x.id]]));
    aiPromise.current = post('/ai-questions', { answers: known })
      .then((d) => { if (d.questions?.length && d.token) { setAiQs(d.questions); setAiToken(d.token); return d.questions; } return []; })
      .catch(() => []);
  }, [phase, cur, core, answers, aiQs.length, midShown]);

  useEffect(() => { // restore the pending multi-select when stepping back to it
    if (cur?.multi) setMulti(Array.isArray(answers[cur.id]) ? answers[cur.id] : []);
  }, [cur, answers]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [pageIdx, phase]);

  const start = (fresh) => {
    if (fresh) { setAnswers({}); setStep(0); setBranch([]); setMidShown(false); setAiQs([]); setAiToken(null); aiPromise.current = null; setSeed(newSeed()); store.del(SAVE_KEY); }
    setResult(null); setError(null); setPhase('quiz');
    if (fresh || !sid) post('/start', { src }).then((d) => setSid(d.sid)).catch(() => setSid(null));
  };

  const submit = async (finalAnswers) => {
    setBusy(true); setError(null);
    try {
      const d = await post('/submit', { answers: finalAnswers, sid, ai: aiToken });
      const payload = { share: d.share, sid, result: d.result }; // kept only in this browser
      store.set(RESULT_KEY, payload);
      store.del(SAVE_KEY);
      setResult(payload);
      setPhase('result');
    } catch (e) { goToMissing(e); } finally { setBusy(false); }
  };

  // An unanswered question (e.g. added after the test was started): take the person straight to it.
  function goToMissing(e) {
    const i = e.missing ? questions.findIndex((x) => x.id === e.missing || (e.missingSlot && x.slot === e.missingSlot)) : -1;
    if (i >= 0) { setStep(i); setPhase('quiz'); }
    setError(e.message);
  }

  // `hasBranch` is passed explicitly: changing a core answer invalidates the adaptive questions.
  const advance = async (next, hasBranch, from, onPage) => {
    if (onPage.some((x) => (x.slot || x.id) === meta.midCheckAt) && !midShown) { // halfway „what we see so far"
      setMidShown(true);
      try {
        const preview = await post('/preview', { answers: next });
        const n = nextUnanswered(from, next);
        setCheck({ preview, next: () => setStep(n !== -1 ? n : from + 1) });
        setPhase('check');
        return;
      } catch (_) { /* the guess is optional */ }
    }
    // Always go to the next UNANSWERED question that applies — never make anyone re-click answered ones.
    if (from < core.length) {
      const n = nextUnanswered(from, next);
      if (n !== -1) {
        if (n < from) setError('Едно прашање остана без одговор — одговорете го за да продолжите.'); // a gap earlier on
        setStep(n); return;
      }
    }
    if (hasBranch) {
      const after = Math.max(from, core.length - 1);
      const nb = questions.findIndex((x, i) => i > after && next[x.id] === undefined);
      if (nb !== -1) { setStep(nb); return; }
      // All fixed questions answered: give the AI questions a moment to arrive, then continue or finish.
      if (!aiQs.length && aiPromise.current) {
        setBusy(true);
        const extra = await Promise.race([aiPromise.current, new Promise((res) => setTimeout(() => res([]), AI_WAIT_MS))]);
        setBusy(false);
        if (extra.length) { setStep(core.length + branch.length); return; }
      }
    }
    if (!hasBranch) { // end of core → the „day in the life" duels
      setBusy(true); setError(null);
      try {
        const coreAnswers = Object.fromEntries(core.filter((x) => applies(x, next)).map((x) => [x.id, next[x.id]]));
        const d = await post('/branch', { answers: coreAnswers });
        setBranch(d.questions);
        const firstOpen = d.questions.findIndex((x) => next[x.id] === undefined);
        setCheck({ preview: d.preview, models: d.models, next: () => setStep(core.length + Math.max(0, firstOpen)) });
        setPhase('check');
      } catch (e) { goToMissing(e); } finally { setBusy(false); }
      return;
    }
    submit(next);
  };

  // Same answer on many pairs in a row → one quiet check (the second click goes on).
  const run = useRef({ v: null, n: 0 });
  const warned = useRef(false);

  const commitPage = (nextAnswers) => {
    setError(null);
    let next = nextAnswers;
    for (const x of pageQs) {
      if (x.kind !== 'pair' || next[x.id] === undefined) continue;
      run.current = next[x.id] === run.current.v ? { v: run.current.v, n: run.current.n + 1 } : { v: next[x.id], n: 1 };
    }
    if (grouped && run.current.n >= 8 && !warned.current) {
      warned.current = true;
      setAnswers(next);
      setError('Сигурни сте? Изјавите се различни — изберете го она што навистина Ве опишува. Ако е така, продолжете.');
      return;
    }
    let hasBranch = branch.length > 0;
    const changedCore = page.some((i) => i < core.length && snapRef.current[questions[i].id] !== undefined
      && JSON.stringify(snapRef.current[questions[i].id]) !== JSON.stringify(next[questions[i].id]));
    if (hasBranch && changedCore) { // re-ask the adaptive part, it may differ now
      next = Object.fromEntries(Object.entries(next).filter(([k]) => !branch.some((b) => b.id === k)));
      setBranch([]); hasBranch = false;
    }
    setAnswers(next);
    advance(next, hasBranch, lastIdx, pageQs);
  };

  const setAnswer = (id, v) => { setError(null); setAnswers((a) => ({ ...a, [id]: v })); };

  // A page with a single pair: brief highlight, then onward (keys 1–5 work too).
  const lock = useRef(false);
  const pickPair = useCallback((id, v) => {
    if (busy || lock.current) return;
    if (grouped) { setAnswer(id, v); return; }
    lock.current = true;
    const next = { ...answers, [id]: v };
    setAnswers(next);
    setTimeout(() => { commitPage(next); lock.current = false; }, 160);
  }, [busy, grouped, answers, page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== 'quiz' || !pageQs.some((x) => x.kind === 'pair')) return undefined;
    const onKey = (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 5) { const target = pageQs.find((x) => x.kind === 'pair' && answers[x.id] === undefined) || pageQs[0]; pickPair(target.id, n - 1); }
      if (e.key === 'Enter' && grouped && pageDone && !busy) commitPage(answers);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // re-bound each render on purpose (uses the current page)

  // Multi-select: up to `max`; „none"-type options are exclusive. F4 (roles) keeps its last option exclusive.
  const toggleMulti = (i) => {
    const excl = cur.exclusive?.length ? cur.exclusive : [cur.options.length - 1];
    const max = cur.max || cur.options.length;
    setMulti((m) => {
      if (m.includes(i)) return m.filter((x) => x !== i);
      if (excl.includes(i)) return [i];
      const kept = m.filter((x) => !excl.includes(x));
      return kept.length >= max ? kept : [...kept, i];
    });
  };

  const pct = total ? Math.min(99, Math.round(((posStart - 1) / total) * 100)) : 0;
  // A nudge if one of the thresholds falls on this page (fixed questions only — AI ones arrive later)
  const base = visibleCore.length + (branch.length || meta.branchCount);
  const nudge = base > 20 ? NUDGES.find((n) => { const t = Math.round(base * n.at); return t >= posStart && t < posStart + page.length; }) : null;
  const section = cur ? cur.group || SECTION_LABEL[cur.section] || '' : '';

  const renderOptions = (x, solo) => (
    <div className={`${s.options} ${x.options.length > 8 ? s.optionsGrid : ''} ${solo ? '' : s.optionsCompact}`}>
      {x.options.map((label, i) => {
        const on = x.multi ? multi.includes(i) : answers[x.id] === i;
        return (
          <button key={i} type="button" className={`${s.option} ${on ? s.optionOn : ''}`} disabled={busy}
            onClick={() => (x.multi ? toggleMulti(i) : solo ? commitPage({ ...answers, [x.id]: i }) : setAnswer(x.id, i))}>
            <span className={x.multi ? s.check : s.radio}>{x.multi && on ? '✓' : ''}</span>{label}
          </button>
        );
      })}
    </div>
  );

  return (
    <PublicLayout>
      <SEOHelmet
        title="Каков бизнис ми одговара? Бесплатен тест · Nexa"
        description="Бесплатен тест за идни сопственици: колку сте претприемач, а колку вработен, Вашите топ 5 таленти, однос кон ризик и три типа бизнис што Ви одговараат — прилагодено за Македонија."
        canonical="/test-biznis"
        locale="mk_MK"
      />

      {phase === 'intro' && (
        <BusinessTestLanding
          ready={!!core.length}
          hasSaved={hasSaved}
          lastResult={lastResult}
          onStart={() => start(true)}
          onResume={() => start(false)}
          onOpenLast={() => { setResult(lastResult); setPhase('result'); }}
          error={error}
        />
      )}

      {phase === 'intro' && PC && (
        <section className={pt.wrap}>
          <div className={pt.container}>
            <ToolBody aside={<PageAside c={PC} />}>
              <PageSections c={PC} />
            </ToolBody>
          </div>
        </section>
      )}

      {phase !== 'intro' && (
        <section className={`nx-section ${q.wrap}`}>
          <div className="nexa-container">
            {phase === 'quiz' && cur && (
              <div className={`${q.quiz} ${s.quizWide}`}>
                <div className={q.progressRow}>
                  <span className={q.progressLabel}>{section} · {pct}%</span>
                  <div className={q.progressTrack}><div className={q.progressFill} style={{ width: `${pct}%` }} /></div>
                </div>
                {nudge && <div className={s.nudge} role="status">{nudge.text}</div>}

                {!grouped ? (
                  <div className={`${q.card} ${s.qCard}`}>
                    {cur.kind === 'pair' ? (
                      <PairQuestion key={cur.id} question={cur} value={answers[cur.id]} onPick={(v) => pickPair(cur.id, v)} busy={busy} />
                    ) : (
                      <>
                        <h2 className={s.qText}>{cur.text}</h2>
                        {cur.multi && <p className={s.qHint}>{cur.max && cur.max < cur.options.length ? `Изберете до ${cur.max} — сите избрани се земаат предвид.` : 'Изберете сè што важи.'}</p>}
                        {renderOptions(cur, true)}
                        {cur.multi && (
                          <button type="button" className={`nexa-btn nexa-btn-accent ${s.multiNext}`} onClick={() => commitPage({ ...answers, [cur.id]: multi })} disabled={!multi.length || busy}>
                            Продолжете <Icon name="arrowRight" size={16} />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    {cur.kind === 'pair' && <p className={s.pageAsk}>За секој пар: која изјава подобро Ве опишува?</p>}
                    {pageQs.map((x) => (
                      <div key={x.id} className={`${q.card} ${s.qCard} ${s.pageItem} ${answers[x.id] !== undefined ? s.pageItemDone : ''}`}>
                        {x.kind === 'pair'
                          ? <PairQuestion question={x} value={answers[x.id]} onPick={(v) => pickPair(x.id, v)} busy={busy} compact />
                          : <><h3 className={s.qTextSmall}>{x.text}</h3>{renderOptions(x, false)}</>}
                      </div>
                    ))}
                    <button type="button" className={`nexa-btn nexa-btn-accent nexa-btn-lg ${s.pageNext}`} onClick={() => commitPage(answers)} disabled={!pageDone || busy}>
                      {pageDone ? 'Следно' : `Одговорете на сите ${page.length}`} <Icon name="arrowRight" size={18} />
                    </button>
                  </>
                )}

                <div className={s.quizFoot}>
                  {pageIdx > 0 ? <button type="button" className={s.linkBtn} onClick={() => setStep(pages[pageIdx - 1][0])} disabled={busy}>← Претходно</button> : <span />}
                  {cur.section === 'ai' ? <span className={s.keysHint}>Прашања составени според Вашите претходни одговори (AI)</span>
                    : cur.kind === 'pair' && <span className={s.keysHint}>Совет: копчињата 1–5 и Enter</span>}
                </div>
                {busy && <p className={q.hint}>{lastIdx === core.length + branch.length - 1 && !aiQs.length ? 'Подготвуваме неколку прашања само за Вас…' : 'Се вчитува…'}</p>}
                {error && <p className={q.error}>{error}</p>}
              </div>
            )}

            {phase === 'check' && check && (
              <div className={s.checkpoint}>
                <span className={s.eyebrow}>Досега гледаме</span>
                <h2 className={s.checkTitle}>{check.preview.archetype}</h2>
                <p className={s.checkSub}>{check.preview.exec} · {check.preview.spec}</p>
                <div className={s.chips}>{check.preview.talents.map((t) => <span key={t} className={s.chip}>{t}</span>)}</div>
                <p className={s.checkLead}>
                  {check.models
                    ? <>Уште неколку кратки прашања за тоа каков работен ден Ви прија — потоа следува целосната проценка со насоки за бизнис.</>
                    : <>Продолжете — следуваат изјави за тоа како размислувате, а потоа пари и ризик. Насоките за бизнис ќе ги видите на крајот.</>}
                </p>
                <button type="button" className="nexa-btn nexa-btn-accent nexa-btn-lg" onClick={() => { check.next(); setCheck(null); setPhase('quiz'); }}>
                  Продолжете <Icon name="arrowRight" size={18} />
                </button>
              </div>
            )}

            {phase === 'result' && result && (
              <BusinessTestResult share={result.share} sid={result.sid} result={result.result} apiBase={API} onRetake={() => start(true)} />
            )}

            {phase !== 'result' && (
              <p className={s.quizNote}>
                Самопроценка за размислување — не е психолошки тест, совет или гаранција за успех. Одговорите се користат само за
                пресметка на резултатот и не се зачувуваат; за последните прашања дел од нив анонимно ги обработува AI.{' '}
                <Link to="/privacy-policy">Приватност</Link>
              </p>
            )}
          </div>
        </section>
      )}
    </PublicLayout>
  );
}
