import s from '../BusinessTest.module.css';
import c from './Career.module.css';
import { Meter, OtherTest, PlanCta, ShareRow } from './ResultParts';

export const Traits = ({ title, items }) => (
  <div className={s.panel}><h3>{title}</h3><ul className={c.traits}>{items.map((x) => <li key={x.key}><strong>{x.label}</strong> {x.text}</li>)}</ul></div>
);

export default function WorkResult({ T, data, onRetake }) {
  const r = data.result;
  return (
    <div className={s.result}>
      <header className={s.hero}>
        <span className="nx-pill">Вашиот пат</span>
        <h1 className={s.heroTitle}>{r.main.label}</h1>
        <p className={s.heroSub}>{r.main.short}</p>
        <p className={c.heroText}>{r.main.text}</p>
      </header>

      <section className={s.block}>
        <div className={c.timing}><span>Дали сега е моментот?</span><h2>{r.timing.label}</h2><p>{r.timing.text}</p></div>
        {r.later && <p className={c.lead}>Ако еден ден посакате нешто свое, најблиску Ви е: <strong>{r.later.label}</strong> ({r.later.short}).</p>}
      </section>

      <section className={s.block}>
        <h2 className={c.h2}>Од што го заклучивме тоа</h2>
        <ul className={c.traits}>{r.main.evidence.map((x) => <li key={x}>{x[0].toUpperCase() + x.slice(1)}.</li>)}</ul>
        <dl className={c.facts}>
          <div><dt>Како изгледа</dt><dd>{r.main.looks}</dd></div>
          <div><dt>На што да внимавате</dt><dd>{r.main.watch}</dd></div>
        </dl>
      </section>

      <section className={s.block}>
        <h2 className={c.h2}>Првите 90 дена</h2>
        <ol className={s.steps}>{r.main.plan.map((x) => <li key={x}>{x}</li>)}</ol>
      </section>

      <PlanCta T={T} data={data} title="Земете го планот со Вас" text="Резултатот и трите чекори на една страница, со место за Ваши белешки и рокови. Спремно за печатење." />

      <section className={s.block}>
        <h2 className={c.h2}>Вториот најдобар пат: {r.second.label}</h2>
        <p className={c.lead}>{r.second.text}</p>
      </section>

      <section className={s.block}>
        <div className={s.grid2}><Traits title="Три сили" items={r.strengths} /><Traits title="Три ризици" items={r.risks} /></div>
      </section>

      <section className={s.block}>
        <h2 className={c.h2}>Сите осум начини на работа</h2>
        <ul className={c.paths}>
          {r.paths.map((p) => (
            <li key={p.key} className={p.closed ? c.closed : ''}><span>{p.label}</span>{p.closed ? <em>{p.key === 'licensed' ? 'засега без квалификација' : 'засега нема таков бизнис'}</em> : <><Meter value={p.fit} label={p.label} /><b>{p.fit}%</b></>}</li>
          ))}
        </ul>
      </section>

      <OtherTest T={T} sid={data.sid} />
      <ShareRow T={T} data={data} onRetake={onRetake} />
    </div>
  );
}
