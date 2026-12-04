import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/website/Icon';
import s from './BusinessTest.module.css';
import { trackTool } from '../../lib/toolEvents';

/**
 * Full result of „Каков бизнис ми одговара?" — everything free, no login.
 * Entrepreneur/employee split → personal portrait → 3 business types → strengths/weaknesses →
 * profile details → risks and next steps → share → soft signup suggestion.
 */

const RISK_FIT = { within: 'во рамки на Вашиот профил', above: 'над Вашиот профил на ризик' };

const event = (apiBase, sid, type) => {
  fetch(`${apiBase}/event`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, sid }) }).catch(() => {});
};

function Bar({ value, tone = 'brand' }) {
  return <div className={s.bar}><div className={`${s.barFill} ${s[`tone_${tone}`]}`} style={{ width: `${Math.max(2, value)}%` }} /></div>;
}

function Careers({ c }) {
  return (
    <section className={s.block}>
      <h2 className={s.h2}>{c.primary ? 'Вашиот најдобар пат: кариера во струката' : 'Ако изберете вработување'}</h2>
      <p>{c.intro}</p>
      <ul className={s.careerList}>{c.roles.map((x) => <li key={x}>{x}</li>)}</ul>
    </section>
  );
}

export default function BusinessTestResult({ share, sid, result: r, apiBase, onRetake }) {
  const [copied, setCopied] = useState(false);
  const [allModels, setAllModels] = useState(false);
  const shareUrl = `${window.location.origin}/test-biznis/r/${share}`;
  const shareText = `Мојот резултат: ${r.archetype.label} · ${r.fit.entrepreneur}% претприемач. Каков бизнис Ви одговара Вам?`;

  const copy = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch (_) { /* no clipboard */ }
    event(apiBase, sid, 'share');
  };
  const signup = () => {
    event(apiBase, sid, 'cta_click');
    trackTool('test-biznis', 'gate');
    window.location.href = '/login?mode=register&redirect=/terminal';
  };

  return (
    <div className={s.result}>
      {/* 1. Own business or a job */}
      <header className={s.hero}>
        <span className="nx-pill">Вашата проценка</span>
        <h1 className={s.heroTitle}>{r.verdict.label}</h1>
        <div className={s.split} aria-label={`Претприемач ${r.fit.entrepreneur}%, вработен ${r.fit.employee}%`}>
          <div className={s.splitEnt} style={{ width: `${r.fit.entrepreneur}%` }} />
          <div className={s.splitEmp} style={{ width: `${r.fit.employee}%` }} />
        </div>
        <div className={s.splitLegend}>
          <span><strong>{r.fit.entrepreneur}%</strong> претприемач</span>
          <span><strong>{r.fit.employee}%</strong> вработен</span>
        </div>
        <div className={s.chips}>
          <span className={s.chip}>Тип: <strong>{r.archetype.label}</strong></span>
          <span className={s.chip}><strong>{r.spec.label}</strong></span>
          <span className={s.chip}><strong>{r.exec.label}</strong></span>
          <span className={s.chip}>Подготвеност: <strong>{r.readiness.score}/100</strong></span>
          <span className={s.chip}>Ризик: <strong>{r.riskProfile.label}</strong></span>
        </div>
      </header>

      {/* 2. Personal portrait */}
      <section className={s.block}>
        <h2 className={s.h2}>Вашата слика</h2>
        <div className={s.portrait}>
          {r.narrative.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          <p className={s.legal}>{r.narrative.legal}</p>
        </div>
      </section>

      {/* 3a. Career directions first when the result leans to a job */}
      {r.careers?.primary && <Careers c={r.careers} />}

      {/* 3b. Directions (grouped businesses) with examples matched to the person */}
      {r.groups?.length > 0 && (
        <section className={s.block}>
          <h2 className={s.h2}>{r.careers?.primary ? 'Ако сепак сакате бизнис: насоки за Вас' : 'Насоки за бизнис за Вас'}</h2>
          <p className={s.muted}>Според тоа што Ве радува, Вашите таленти, искуството, капиталот и профилот на ризик.</p>
          <div className={s.ideas}>
            {r.groups.map((g, i) => (
              <article key={g.key} className={`${s.idea} ${i === 0 ? s.ideaTop : ''}`}>
                <div className={s.ideaHead}>
                  <span className={s.rank}>{i + 1}</span>
                  <div className={s.ideaTitle}><h3>{g.title}</h3></div>
                  <span className={s.fit}>{g.fit}%</span>
                </div>
                <p className={s.examples}>на пр. {g.examples.join(', ')}</p>
                {g.reasons.length > 0 && (
                  <ul className={s.reasons}>{g.reasons.map((t) => <li key={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</li>)}</ul>
                )}
                <p>{g.why}</p>
                {g.watch.length > 0 && <p className={`${s.small} ${s.warnText}`}>Внимание: {g.watch.join('; ')}.</p>}
                <p className={s.small}><strong>Почетно вложување:</strong> од {g.capital} · <strong>Ризик:</strong> {g.risk}</p>
                <p className={s.tip}><Icon name="check" size={14} /> Прв чекор: {g.first}</p>
                <details className={s.groupIdeas}>
                  <summary>Конкретни бизниси во оваа насока</summary>
                  <ul>{g.ideas.map((x) => <li key={x.key}><span>{x.title}</span><strong>{x.fit}%</strong></li>)}</ul>
                </details>
              </article>
            ))}
          </div>
        </section>
      )}

      {r.careers && !r.careers.primary && <Careers c={r.careers} />}

      {/* 3. Three business types */}
      <section className={s.block}>
        <h2 className={s.h2}>Три типа бизнис што Ви одговараат</h2>
        <div className={s.models}>
          {r.models.map((m, i) => (
            <article key={m.key} className={s.model}>
              <div className={s.modelHead}>
                <span className={s.rank}>{i + 1}</span>
                <h3>{m.label}</h3>
                <span className={s.fit}>{m.fit}%</span>
              </div>
              <Bar value={m.fit} />
              <p className={s.muted}>пр. {m.examples}</p>
              <p>{m.context}</p>
              <p className={s.small}><strong>Ризик:</strong> {m.risk} — <span className={m.riskFit === 'above' ? s.warnText : s.okText}>{RISK_FIT[m.riskFit]}</span> · <strong>Почетен капитал:</strong> {m.capital}</p>
              <p className={s.small}><strong>Најчеста замка:</strong> {m.pitfall}</p>
            </article>
          ))}
        </div>
        <button type="button" className={s.linkBtn} onClick={() => setAllModels((v) => !v)}>
          {allModels ? 'Сокријте ги другите типови' : `Погледнете ги сите ${r.allModels.length} типа бизнис`}
        </button>
        {allModels && (
          <ul className={s.rankList}>
            {r.allModels.map((m) => (
              <li key={m.key}><span>{m.label}</span><Bar value={m.fit} tone="muted" /><strong>{m.fit}%</strong></li>
            ))}
          </ul>
        )}
      </section>

      {/* 4. Top 5 talents, weaknesses, domains */}
      <section className={s.block}>
        <h2 className={s.h2}>Вашите топ 5 таленти</h2>
        <ol className={s.top5}>
          {r.strengths.map((x, i) => (
            <li key={x.key}>
              <span className={s.top5Rank}>{i + 1}</span>
              <div>
                <div className={s.top5Head}><strong>{x.label}</strong><span className={`${s.domainTag} ${s[`dom_${x.domain}`]}`}>{x.domainLabel}</span></div>
                <p>{x.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <h3 className={s.h3}>Слаби страни за водење бизнис</h3>
        <div className={s.weakGrid}>
          {r.weaknesses.map((x) => <div key={x.key} className={s.swItem}><strong>{x.label}</strong><p>{x.text}</p></div>)}
        </div>
        <h3 className={s.h3}>Пет области</h3>
        <ul className={s.rankList}>
          {r.domains.map((d) => (
            <li key={d.key} title={d.desc}><span>{d.label}</span><Bar value={d.score} /><strong>{d.score}</strong></li>
          ))}
        </ul>
        <details className={s.allTalents}>
          <summary>Сите 18 таленти</summary>
          <ul className={s.rankList}>
            {r.talents.map((t) => (
              <li key={t.key} title={t.desc}><span>{t.label}</span><Bar value={t.score} tone="muted" /><strong>{t.score}</strong></li>
            ))}
          </ul>
        </details>
      </section>

      {/* 5. Profile details */}
      <section className={s.block}>
        <h2 className={s.h2}>Детали од профилот</h2>
        <div className={s.grid2}>
          <div className={s.panel}>
            <h3>Подготвеност: {r.readiness.score}/100 — {r.readiness.label}</h3>
            <Bar value={r.readiness.score} />
            <p>{r.readiness.text}</p>
          </div>
          <div className={s.panel}>
            <h3>Планирање и извршување: {r.exec.label}</h3>
            <div className={s.kv}><span>Планирање</span><Bar value={r.exec.plan} tone="muted" /><strong>{r.exec.plan}</strong></div>
            <div className={s.kv}><span>Извршување</span><Bar value={r.exec.exec} tone="muted" /><strong>{r.exec.exec}</strong></div>
            <p>{r.exec.text}</p>
          </div>
          <div className={s.panel}>
            <h3>Тип основач: {r.archetype.label}</h3>
            <p>{r.archetype.text}</p>
            <p className={s.small}><strong>Внимавајте:</strong> {r.archetype.watch}</p>
          </div>
          <div className={s.panel}>
            <h3>{r.spec.label}</h3>
            <div className={s.axis}><span>Специјалист</span><div className={s.axisTrack}><i style={{ left: `${r.spec.position}%` }} /></div><span>Генералист</span></div>
            <p>{r.spec.text}</p>
          </div>
          <div className={s.panel}>
            <h3>Однос кон ризик: {r.riskProfile.label}</h3>
            <div className={s.kv}><span>Подготвеност за ризик</span><Bar value={r.riskProfile.tolerance} tone="muted" /><strong>{r.riskProfile.tolerance}%</strong></div>
            <div className={s.kv}><span>Финансиска можност</span><Bar value={r.riskProfile.capacity} tone="muted" /><strong>{r.riskProfile.capacity}%</strong></div>
            <p>{r.riskProfile.text}</p>
          </div>
        </div>
      </section>

      {/* 6. Risks and next steps */}
      <section className={s.block}>
        <h2 className={s.h2}>Што ќе Ве мачи — и што да направите</h2>
        <div className={s.models}>
          {r.risks.map((x) => (
            <article key={x.key} className={s.model}>
              <h3>{x.title}</h3>
              <p>{x.text}</p>
              <p className={s.tip}><Icon name="check" size={14} /> {x.tip}</p>
            </article>
          ))}
        </div>
        <h3 className={s.h3}>Следни чекори</h3>
        <ol className={s.steps}>{r.steps.map((x) => <li key={x.key}>{x.text}</li>)}</ol>
      </section>

      {/* 7. Share */}
      <section className={`${s.block} ${s.share}`}>
        <h2 className={s.h2}>Споделете го резултатот</h2>
        <p className={s.muted}>Линкот ги покажува само типот, процентот, трите типа бизнис и силните страни — не и личната слика. Ништо од Вашите одговори не се зачувува кај нас.</p>
        <div className={s.shareRow}>
          <button type="button" className="nexa-btn nexa-btn-accent" onClick={copy}>{copied ? 'Линкот е копиран ✓' : 'Копирајте линк'}</button>
          <a className={s.shareLink} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" onClick={() => event(apiBase, sid, 'share')}>Facebook</a>
          <a className={s.shareLink} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" onClick={() => event(apiBase, sid, 'share')}>LinkedIn</a>
          <a className={s.shareLink} href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" onClick={() => event(apiBase, sid, 'share')}>WhatsApp</a>
          <a className={s.shareLink} href={`viber://forward?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`} onClick={() => event(apiBase, sid, 'share')}>Viber</a>
        </div>
      </section>

      {/* 8. Soft signup suggestion — never blocks anything */}
      <aside className={s.ad}>
        <span className={s.adTag}>Nexa</span>
        <p>{r.cta}</p>
        <button type="button" className={s.adBtn} onClick={signup}>Отворете бесплатна сметка →</button>
      </aside>

      <div className={s.footerRow}>
        <button type="button" className={s.linkBtn} onClick={() => { event(apiBase, sid, 'retake'); onRetake(); }}>Направете го тестот повторно</button>
        <button type="button" className={s.linkBtn} onClick={() => window.print()}>Печатете / зачувајте PDF</button>
        <Link to="/" className={s.linkBtn}>Што е Nexa?</Link>
      </div>
      <p className={s.disclaimer}>{r.disclaimer}</p>
    </div>
  );
}
