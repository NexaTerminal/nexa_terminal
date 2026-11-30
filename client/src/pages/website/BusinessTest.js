import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/website/PublicLayout';
import SEOHelmet from '../../components/seo/SEOHelmet';
import Icon from '../../components/website/Icon';
import BusinessTestLanding from './BusinessTestLanding';
import BusinessTestResult from './BusinessTestResult';
import q from './Proverka.module.css';
import s from './BusinessTest.module.css';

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

function PairQuestion({ question, value, onPick, busy }) {
  const [hover, setHover] = useState(null);
  const lean = hover ?? value;
  const side = lean === undefined || lean === null || lean === 2 ? null : lean < 2 ? 'a' : 'b';
  return (
    <div className={s.pair}>
      <p className={s.pairAsk}>Што Ве опишува подобро?</p>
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
  const [bank, setBank] = useState([]);
  const [seed, setSeed] = useState(saved?.seed || newSeed());
  const core = useMemo(() => buildSession(bank, seed), [bank, seed]);
  const [meta, setMeta] = useState({ branchCount: 8, midCheckAt: null });
  const [branch, setBranch] = useState(saved?.branch || []);
  const [answers, setAnswers] = useState(saved?.answers || {});
  const [step, setStep] = useState(saved?.step || 0);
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
  const cur = questions[step];
  // Position among the questions this person actually sees
  const position = step < core.length ? visibleCore.findIndex((x) => x.id === cur?.id) + 1 : visibleCore.length + (step - core.length) + 1;
  // Next question in the fixed part that applies and has no answer yet (-1 if none)
  const nextUnanswered = (from, ans) => {
    for (let i = from + 1; i < core.length; i++) if (applies(core[i], ans) && ans[core[i].id] === undefined) return i;
    for (let i = 0; i <= from && i < core.length; i++) if (applies(core[i], ans) && ans[core[i].id] === undefined) return i; // a gap earlier on
    return -1;
  };
  const prevIndex = (from) => {
    for (let i = from - 1; i >= 0; i--) if (i >= core.length || applies(core[i], answers)) return i;
    return 0;
  };
  const hasSaved = !!(saved?.answers && Object.keys(saved.answers).length);

  useEffect(() => {
    fetch(`${API}/questions`).then((r) => r.json())
      .then((d) => { setBank(d.data?.questions || []); setMeta({ branchCount: d.data?.branchCount || 8, midCheckAt: d.data?.midCheckAt }); })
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

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [step, phase]);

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
  const advance = async (next, hasBranch) => {
    if ((cur.slot || cur.id) === meta.midCheckAt && !midShown) { // halfway „what we see so far"
      setMidShown(true);
      try {
        const preview = await post('/preview', { answers: next });
        const n = nextUnanswered(step, next);
        setCheck({ preview, next: () => setStep(n !== -1 ? n : step + 1) });
        setPhase('check');
        return;
      } catch (_) { /* the guess is optional */ }
    }
    // Always go to the next UNANSWERED question that applies — never make anyone re-click answered ones.
    if (step < core.length) {
      const n = nextUnanswered(step, next);
      if (n !== -1) {
        if (n < step) setError('Едно прашање остана без одговор — одговорете го за да продолжите.'); // a gap earlier on
        setStep(n); return;
      }
    }
    if (hasBranch) {
      const from = Math.max(step, core.length - 1);
      const nb = questions.findIndex((x, i) => i > from && next[x.id] === undefined);
      if (nb !== -1) { setStep(nb); return; }
      // All fixed questions answered: give the AI questions a moment to arrive, then continue or finish.
      if (!aiQs.length && aiPromise.current) {
        setBusy(true);
        const extra = await Promise.race([aiPromise.current, new Promise((res) => setTimeout(() => res([]), AI_WAIT_MS))]);
        setBusy(false);
        if (extra.length) { setStep(core.length + branch.length); return; }
      }
    }
    if (!hasBranch) { // end of core → the adaptive duels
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

  const commit = useCallback((value) => {
    setError(null); // a hint belongs to the question it was shown on
    let next = { ...answers, [cur.id]: value };
    let hasBranch = branch.length > 0;
    const changedCore = step < core.length && JSON.stringify(answers[cur.id]) !== JSON.stringify(value);
    if (hasBranch && changedCore) { // re-ask the adaptive part, it may differ now
      next = Object.fromEntries(Object.entries(next).filter(([k]) => !branch.some((b) => b.id === k)));
      setBranch([]); hasBranch = false;
    }
    setAnswers(next);
    advance(next, hasBranch);
  }, [answers, cur, branch, step, core.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pairs: brief highlight, then the next question. Keys 1–5 work too.
  const lock = useRef(false); // one pick per question, even on a double click
  const pickPair = useCallback((v) => {
    if (busy || lock.current) return;
    lock.current = true;
    setAnswers((a) => ({ ...a, [cur.id]: v }));
    setTimeout(() => { commit(v); lock.current = false; }, 160);
  }, [busy, cur, commit]);

  useEffect(() => {
    if (phase !== 'quiz' || cur?.kind !== 'pair') return undefined;
    const onKey = (e) => { const n = Number(e.key); if (n >= 1 && n <= 5) pickPair(n - 1); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, cur, pickPair]);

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

  const answeredCount = Object.keys(answers).length;
  const progressPct = total ? Math.min(100, Math.round(((position - 1) / total) * 100)) : 0;
  // The nudge for this point of the test, if any (one question long, once per threshold)
  const base = visibleCore.length + (branch.length || meta.branchCount); // fixed questions only (AI ones arrive later)
  const nudge = base > 20 ? NUDGES.find((n) => position === Math.round(base * n.at)) : null;
  const section = cur ? cur.group || SECTION_LABEL[cur.section] || '' : '';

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

      {phase !== 'intro' && (
        <section className={`nx-section ${q.wrap}`}>
          <div className="nexa-container">
            {phase === 'quiz' && cur && (
              <div className={`${q.quiz} ${s.quizWide}`}>
                <div className={q.progressRow}>
                  <span className={q.progressLabel}>{section} · {position} од {total}</span>
                  <div className={q.progressTrack}><div className={q.progressFill} style={{ width: `${progressPct}%` }} /></div>
                </div>
                {nudge && <div className={s.nudge} role="status">{nudge.text}</div>}
                <div className={`${q.card} ${s.qCard}`}>
                  {cur.kind === 'pair' ? (
                    <PairQuestion key={cur.id} question={cur} value={answers[cur.id]} onPick={pickPair} busy={busy} />
                  ) : (
                    <>
                      <h2 className={s.qText}>{cur.text}</h2>
                      {cur.multi && <p className={s.qHint}>{cur.max && cur.max < cur.options.length ? `Изберете до ${cur.max} — сите избрани се земаат предвид.` : 'Изберете сè што важи.'}</p>}
                      <div className={`${s.options} ${cur.options.length > 8 ? s.optionsGrid : ''}`}>
                        {cur.options.map((label, i) => {
                          const on = cur.multi ? multi.includes(i) : answers[cur.id] === i;
                          return (
                            <button key={i} type="button" className={`${s.option} ${on ? s.optionOn : ''}`} disabled={busy}
                              onClick={() => (cur.multi ? toggleMulti(i) : commit(i))}>
                              <span className={cur.multi ? s.check : s.radio}>{cur.multi && on ? '✓' : ''}</span>{label}
                            </button>
                          );
                        })}
                      </div>
                      {cur.multi && (
                        <button type="button" className={`nexa-btn nexa-btn-accent ${s.multiNext}`} onClick={() => commit(multi)} disabled={!multi.length || busy}>
                          Продолжете <Icon name="arrowRight" size={16} />
                        </button>
                      )}
                    </>
                  )}
                </div>
                <div className={s.quizFoot}>
                  {step > 0 ? <button type="button" className={s.linkBtn} onClick={() => setStep(prevIndex(step))} disabled={busy}>← Претходно</button> : <span />}
                  {cur.section === 'ai' ? <span className={s.keysHint}>Прашања составени според Вашите претходни одговори (AI)</span>
                    : cur.kind === 'pair' && <span className={s.keysHint}>Совет: користете ги копчињата 1–5</span>}
                </div>
                {busy && <p className={q.hint}>{step === core.length + branch.length - 1 && !aiQs.length ? 'Подготвуваме неколку прашања само за Вас…' : answeredCount >= total - 1 ? 'Ја подготвуваме Вашата проценка…' : 'Се вчитува…'}</p>}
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
