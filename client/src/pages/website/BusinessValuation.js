import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../components/website/PublicLayout';
import SEOHelmet from '../../components/seo/SEOHelmet';
import Icon from '../../components/website/Icon';
import q from './Proverka.module.css';
import s from './BusinessTest.module.css';
import v from './BusinessValuation.module.css';
import { trackTool } from '../../lib/toolEvents';
import { PAGE_CONTENT } from '../../data/pageContent';
import { toolImage } from '../../data/toolImages';
import ToolHero, { ToolBody, Checks } from './tools/ToolHero';
import { PageSections, PageAside } from './tools/PageSections';
import pt from './tools/PublicTools.module.css';

const PC = PAGE_CONTENT['/procenka-biznis'];
const IMAGE = toolImage('page:/procenka-biznis');

/**
 * „Колку вреди мојот бизнис?" — free indicative valuation (no login). Questions in pages
 * (industry → industry module; answers open deeper questions), numbers as brackets or exact
 * figures, result as a range €X–€Y with methods, value drivers and risks. Calculated
 * server-side; financial answers are never stored (kept only in this browser).
 */
const API = `${process.env.REACT_APP_API_URL || 'http://localhost:5002/api'}/public/valuation`;
const SAVE_KEY = 'nexa_valuation_v1';
const RESULT_KEY = 'nexa_valuation_result_v1';
const SECTION = { basics: 'Основни податоци', industry: 'Вашата дејност', finance: 'Финансии', customers: 'Клиенти и приход', margins: 'Маржи и добавувачи', market: 'Пазар', ops: 'Работа и луѓе', assets: 'Средства и заштита', growth: 'Раст', risk: 'Ризици' };
const OPENERS = new Set(['V01', 'A02', 'C02', 'C05', 'M04']); // their answers open other questions → own page

const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } },
  set: (k, x) => { try { localStorage.setItem(k, JSON.stringify(x)); } catch (_) { /* private mode */ } },
  del: (k) => { try { localStorage.removeItem(k); } catch (_) { /* private mode */ } },
};
const applies = (x, ans) => !x.showIf || Object.entries(x.showIf).every(([id, ok]) => {
  const a = ans[id];
  return Array.isArray(a) ? a.some((y) => ok.includes(y)) : ok.includes(a);
});
const answered = (x, a) => (x.kind === 'number' ? !!a && (Number.isFinite(a.x) || Number.isInteger(a.b) || a.u === true) : x.multi ? Array.isArray(a) && a.length > 0 : Number.isInteger(a));
const eur = (n) => `€${Math.round(n).toLocaleString('de-DE')}`;
const mkd = (n) => `${Math.round(n).toLocaleString('de-DE')} ден.`;

async function post(path, body) {
  const res = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) { const e = new Error(data.message || 'Грешка. Обидете се повторно.'); e.missing = data.missing || null; throw e; }
  return data.data;
}

function NumberQuestion({ x, value, onChange }) {
  const [exact, setExact] = useState(Number.isFinite(value?.x) ? String(value.x) : '');
  return (
    <div>
      <div className={`${s.options} ${s.optionsCompact}`}>
        {x.brackets.map((t, i) => (
          <button key={i} type="button" className={`${s.option} ${value?.b === i ? s.optionOn : ''}`} onClick={() => { setExact(''); onChange({ b: i }); }}>
            <span className={s.radio} />{t}
          </button>
        ))}
      </div>
      <div className={v.exactRow}>
        <span>или точно:</span>
        <input type="number" inputMode="decimal" placeholder="износ во €" value={exact}
          onChange={(e) => { setExact(e.target.value); const n = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(n) && (x.negative || n >= 0)) onChange({ x: n }); }} />
        {!x.required && <button type="button" className={`${v.unknown} ${value?.u ? v.unknownOn : ''}`} onClick={() => { setExact(''); onChange({ u: true }); }}>Не знам</button>}
      </div>
    </div>
  );
}

function Result({ r, onRetake }) {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${window.location.origin}/procenka-biznis`;
  const shareText = 'Проверив колку вреди мојот бизнис — бесплатна индикативна проценка за македонски фирми.';
  const bar = (val) => <div className={s.bar}><div className={`${s.barFill} ${s.tone_brand}`} style={{ width: `${Math.max(3, val)}%` }} /></div>;
  return (
    <div className={s.result}>
      <header className={s.hero}>
        <span className="nx-pill">Индикативна вредност · {r.industry.label}</span>
        <h1 className={`${s.heroTitle} ${v.range}`}>{eur(r.low)} – {eur(r.high)}</h1>
        <p className={s.heroSub}>{mkd(r.mkd.low)} – {mkd(r.mkd.high)} · средна вредност околу {eur(r.mid)}</p>
        <div className={s.chips}>
          <span className={s.chip}>Точност на податоците: <strong>{r.confidence}</strong></span>
          {r.nonOp > 0 && <span className={s.chip}>вклучен имот на фирмата: <strong>{eur(r.nonOp)}</strong></span>}
          <span className={s.chip}>Вредност на работењето (без долгови и пари): <strong>{eur(r.ev)}</strong></span>
        </div>
      </header>

      {r.notes.length > 0 && <div className={s.nudge}>{r.notes.join(' ')}</div>}

      <section className={s.block}>
        <h2 className={s.h2}>Што значи ова</h2>
        <div className={s.portrait}>{r.narrative.map((p) => <p key={p}>{p}</p>)}<p className={s.legal}>{r.legal}</p></div>
      </section>

      <section className={s.block}>
        <h2 className={s.h2}>Три показатели на вредноста</h2>
        <ul className={s.rankList}>
          <li><span>Квалитет на приходот — колку е сигурен</span>{bar(r.scores.rq)}<strong>{r.scores.rq}</strong></li>
          <li><span>Отпорност на маржите</span>{bar(r.scores.md)}<strong>{r.scores.md}</strong></li>
          <li><span>Преносливост — работи ли без Вас</span>{bar(r.scores.ops)}<strong>{r.scores.ops}</strong></li>
        </ul>
      </section>

      {r.levers.length > 0 && (
        <section className={s.block}>
          <h2 className={s.h2}>Што би ја зголемило вредноста</h2>
          <ol className={v.levers}>{r.levers.map((l) => <li key={l.id}><span>{l.text}</span><strong>+{eur(l.from)} – {eur(l.to)}</strong></li>)}</ol>
        </section>
      )}

      {r.risks.length > 0 && (
        <section className={s.block}>
          <h2 className={s.h2}>Што ја намалува вредноста</h2>
          <ul className={v.risks}>{r.risks.map((x) => <li key={x.key}>{x.text}</li>)}</ul>
        </section>
      )}

      <section className={s.block}>
        <h2 className={s.h2}>Како е пресметано</h2>
        <div className={s.grid2}>
          {r.approaches.map((a) => (
            <div key={a.key} className={s.panel}>
              <h3>{a.label}</h3>
              <p className={v.approachValue}>{a.value === null ? '—' : eur(a.value)} <span>· тежина {Math.round(a.weight * 100)}%</span></p>
              <p className={s.small}>{a.note}</p>
            </div>
          ))}
          <div className={s.panel}>
            <h3>Клучни бројки</h3>
            <p className={s.small}>Нормализирана добивка (SDE): <strong>{eur(r.numbers.sde)}</strong><br />
              Оперативна добивка по пазарна плата за управител (EBITDA): <strong>{eur(r.numbers.ebitda)}</strong><br />
              Мултипликатор: <strong>{r.numbers.multiple}×</strong> · Дисконтна стапка: <strong>{r.numbers.discount}%</strong><br />
              {r.numbers.histGrowth !== null && <>Раст во последните 2 години: <strong>{r.numbers.histGrowth}% годишно</strong><br /></>}
              Изгледи за дејноста: {r.industry.outlookText}</p>
          </div>
        </div>
      </section>

      <section className={`${s.block} ${s.share}`}>
        <h2 className={s.h2}>Споделете ја алатката</h2>
        <p className={s.muted}>Без Вашите бројки — само врска до бесплатната проценка.</p>
        <div className={s.shareRow}>
          <button type="button" className="nexa-btn nexa-btn-accent" onClick={async () => { try { await navigator.clipboard.writeText(shareUrl); setCopied(true); } catch (_) { /* no clipboard */ } }}>{copied ? 'Копирано ✓' : 'Копирајте линк'}</button>
          <a className={s.shareLink} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
          <a className={s.shareLink} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a className={s.shareLink} href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      </section>

      <aside className={s.ad}>
        <span className={s.adTag}>Nexa</span>
        <p>Подготвувате продажба, партнер или кредит? Во Nexa ги имате договорите и документите за фирмата, а Борис, нашиот AI бизнис-советник, ќе Ви помогне со планот за раст — бесплатно.</p>
        <a className={s.adBtn} href="/login?mode=register&redirect=/terminal" onClick={() => trackTool('procenka-biznis', 'gate')}>Отворете бесплатна сметка →</a>
      </aside>
      <div className={s.footerRow}>
        <button type="button" className={s.linkBtn} onClick={onRetake}>Нова проценка</button>
        <button type="button" className={s.linkBtn} onClick={() => window.print()}>Печатете / зачувајте PDF</button>
        <Link to="/test-biznis" className={s.linkBtn}>Каков бизнис ми одговара? →</Link>
      </div>
    </div>
  );
}

export default function BusinessValuation() {
  const src = useMemo(() => new URLSearchParams(window.location.search).get('src') || '', []);
  const saved = useMemo(() => store.get(SAVE_KEY), []);
  const [phase, setPhase] = useState('intro');
  // Јавни алатки funnel (step names only).
  useEffect(() => { trackTool('procenka-biznis', 'view'); }, []);
  useEffect(() => {
    if (phase === 'quiz') trackTool('procenka-biznis', 'start');
    if (phase === 'result') trackTool('procenka-biznis', 'complete');
  }, [phase]);
  const [bank, setBank] = useState([]);
  const [answers, setAnswers] = useState(saved?.answers || {});
  const [step, setStep] = useState(saved?.step || 0);
  const [sid, setSid] = useState(saved?.sid || null);
  const [result, setResult] = useState(() => store.get(RESULT_KEY));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`${API}/questions`).then((r) => r.json()).then((d) => setBank(d.data?.questions || [])).catch(() => setError('Прашањата не може да се вчитаат.'));
  }, []);
  useEffect(() => { if (phase === 'quiz') store.set(SAVE_KEY, { answers, step, sid }); }, [phase, answers, step, sid]);

  // Pages: up to 3 short questions (2 when there are amounts); multi-selects, long lists and
  // questions that open others stand alone.
  const pages = useMemo(() => {
    const solo = (x) => OPENERS.has(x.id) || (x.kind === 'choice' && (x.multi || x.options.length > 6));
    const out = []; let pg = null;
    bank.forEach((x, i) => {
      if (!applies(x, answers)) return;
      const first = pg && bank[pg[0]];
      const hasNum = pg && pg.some((k) => bank[k].kind === 'number');
      const cap = (x.kind === 'number' || hasNum) ? 2 : 3;
      if (first && !solo(x) && !solo(first) && first.section === x.section && pg.length < cap) pg.push(i); else { pg = [i]; out.push(pg); }
    });
    return out;
  }, [bank, answers]);
  const pageIdx = Math.max(0, pages.findIndex((p) => p.includes(step)));
  const page = pages[pageIdx] || [];
  const items = page.map((i) => bank[i]);
  const done = items.every((x) => answered(x, answers[x.id]));
  const pct = pages.length ? Math.min(99, Math.round((pageIdx / pages.length) * 100)) : 0;

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [pageIdx, phase]);

  const start = (fresh) => {
    if (fresh) { setAnswers({}); setStep(0); store.del(SAVE_KEY); }
    setError(null); setPhase('quiz');
    if (fresh || !sid) post('/start', { src }).then((d) => setSid(d.sid)).catch(() => setSid(null));
  };
  const setA = (id, val) => { setError(null); setAnswers((a) => ({ ...a, [id]: val })); };
  const toggle = (x, i) => {
    const cur = Array.isArray(answers[x.id]) ? answers[x.id] : [];
    const excl = x.exclusive || [];
    let next;
    if (cur.includes(i)) next = cur.filter((k) => k !== i);
    else if (excl.includes(i)) next = [i];
    else { next = cur.filter((k) => !excl.includes(k)); if (next.length < (x.max || x.options.length)) next = [...next, i]; }
    setA(x.id, next);
  };

  const submit = async (ans) => {
    setBusy(true); setError(null);
    try {
      const d = await post('/submit', { answers: ans, sid });
      store.set(RESULT_KEY, d.result); store.del(SAVE_KEY);
      setResult(d.result); setPhase('result');
    } catch (e) {
      const i = e.missing ? bank.findIndex((x) => x.id === e.missing) : -1;
      if (i >= 0) { setStep(i); setPhase('quiz'); }
      setError(e.message);
    } finally { setBusy(false); }
  };

  const next = (ans = answers) => {
    // recompute pages with the latest answers (an answer may open questions)
    const visible = bank.map((x, i) => (applies(x, ans) ? i : -1)).filter((i) => i >= 0);
    const after = visible.find((i) => i > page[page.length - 1] && !answered(bank[i], ans[bank[i].id]));
    const gap = visible.find((i) => !answered(bank[i], ans[bank[i].id]));
    if (after !== undefined) setStep(after);
    else if (gap !== undefined) { setStep(gap); setError('Едно прашање остана без одговор.'); }
    else submit(ans);
  };
  const pickSolo = (x, i) => { const ans = { ...answers, [x.id]: i }; setAnswers(ans); setTimeout(() => next(ans), 120); };

  return (
    <PublicLayout>
      <SEOHelmet
        title="Колку вреди мојот бизнис? Бесплатна проценка · Nexa"
        description="Бесплатна индикативна проценка на вредноста на Вашиот бизнис — опсег од X до Y €, според мултипликатори, идни парични текови и средства, прилагодено за Македонија."
        canonical="/procenka-biznis"
        locale="mk_MK"
      />
      {phase === 'intro' ? (
        <section className={pt.wrap}>
          <div className={pt.container}>
            <ToolHero
              crumbs={[['Nexa', '/'], ['Алатки', '/alatki'], ['Проценка на бизнис']]}
              eyebrow={PC?.eyebrow || 'Проценка'}
              title="Колку вреди мојот бизнис?"
              lead="Индикативна проценка во опсег од X до Y €, според методите што ги користат проценителите — пазарни мултипликатори, идни парични текови и нето средства — прилагодени за македонскиот пазар."
              meta={['Бесплатно', 'Без регистрација', 'Околу 15 минути']}
              note="Финансиските податоци не се зачувуваат — пресметката се прави и резултатот останува само во Вашиот прелистувач."
              actions={
                <>
                  {saved?.answers && Object.keys(saved.answers).length > 0 ? (
                    <>
                      <button type="button" className={pt.cta} disabled={!bank.length} onClick={() => start(false)}>Продолжете каде што застанавте →</button>
                      <button type="button" className={s.linkBtn} onClick={() => start(true)}>Почнете одново</button>
                    </>
                  ) : (
                    <button type="button" className={pt.cta} disabled={!bank.length} onClick={() => start(true)}>{bank.length ? 'Започнете ја проценката →' : 'Се вчитува…'}</button>
                  )}
                  {result && <button type="button" className={s.linkBtn} onClick={() => setPhase('result')}>Мојата последна проценка</button>}
                  {error && <p className={q.error}>{error}</p>}
                </>
              }
              image={IMAGE}
            />
            <ToolBody aside={
              <PageAside c={PC}>
                <Checks items={[
                  'Квалитет на приходот — колку се сигурни продажбите и дали клиентите остануваат без Вас.',
                  'Отпорност на маржите — добавувачи, трошоци, конкуренција.',
                  'Што да подобрите — конкретни чекори со проценето влијание во евра.',
                ]} />
              </PageAside>
            }>
              <PageSections c={PC} />
            </ToolBody>
          </div>
        </section>
      ) : (
      <section className={`nx-section ${q.wrap}`}>
        <div className="nexa-container">
          {phase === 'quiz' && items.length > 0 && (
            <div className={`${q.quiz} ${s.quizWide}`}>
              <div className={q.progressRow}>
                <span className={q.progressLabel}>{SECTION[items[0].section] || ''} · {pct}%</span>
                <div className={q.progressTrack}><div className={q.progressFill} style={{ width: `${pct}%` }} /></div>
              </div>
              {pct >= 45 && pct <= 55 && <div className={s.nudge}>Половина е готово. Уште малку до проценката на Вашиот бизнис.</div>}
              {items.map((x) => {
                const solo = items.length === 1 && x.kind === 'choice' && !x.multi;
                return (
                  <div key={x.id} className={`${q.card} ${s.qCard} ${s.pageItem}`}>
                    <h3 className={items.length === 1 ? s.qText : s.qTextSmall}>{x.text}</h3>
                    {x.multi && <p className={s.qHint}>Изберете сè што важи.</p>}
                    {x.kind === 'number' ? (
                      <NumberQuestion key={x.id} x={x} value={answers[x.id]} onChange={(val) => setA(x.id, val)} />
                    ) : (
                      <div className={`${s.options} ${x.options.length > 8 ? s.optionsGrid : ''} ${items.length > 1 ? s.optionsCompact : ''}`}>
                        {x.options.map((t, i) => {
                          const on = x.multi ? (answers[x.id] || []).includes(i) : answers[x.id] === i;
                          return (
                            <button key={i} type="button" className={`${s.option} ${on ? s.optionOn : ''}`} disabled={busy}
                              onClick={() => (x.multi ? toggle(x, i) : solo ? pickSolo(x, i) : setA(x.id, i))}>
                              <span className={x.multi ? s.check : s.radio}>{x.multi && on ? '✓' : ''}</span>{t}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
              {!(items.length === 1 && items[0].kind === 'choice' && !items[0].multi) && (
                <button type="button" className={`nexa-btn nexa-btn-accent nexa-btn-lg ${s.pageNext}`} disabled={!done || busy} onClick={() => next()}>
                  {done ? 'Следно' : 'Одговорете на сите'} <Icon name="arrowRight" size={18} />
                </button>
              )}
              <div className={s.quizFoot}>
                {pageIdx > 0 ? <button type="button" className={s.linkBtn} onClick={() => setStep(pages[pageIdx - 1][0])} disabled={busy}>← Претходно</button> : <span />}
              </div>
              {busy && <p className={q.hint}>Ја пресметуваме проценката…</p>}
              {error && <p className={q.error}>{error}</p>}
              <p className={s.quizNote}>Индикативна проценка — не е овластена проценка, правен, даночен ниту инвестициски совет. Податоците не се зачувуваат. <Link to="/privacy-policy">Приватност</Link></p>
            </div>
          )}

          {phase === 'result' && result && <Result r={result} onRetake={() => { store.del(RESULT_KEY); setResult(null); start(true); }} />}
        </div>
      </section>
      )}
    </PublicLayout>
  );
}
