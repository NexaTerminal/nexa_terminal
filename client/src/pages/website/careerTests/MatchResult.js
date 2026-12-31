import { Link } from 'react-router-dom';
import s from '../BusinessTest.module.css';
import c from './Career.module.css';
import { Meter, OtherTest, PlanCta, ShareRow } from './ResultParts';

const BLOG = '/blog/17-lokalni-biznisi-shto-mozhat-da-uspeat-vo-makedonija-vo-2027';
const KIND = { local: 'Проверено кај нас', modern: 'Познато, на нов начин', new: 'Ретко се нуди' };

export function BusinessCard({ b, rank, hideBlog }) {
  return (
    <article className={c.card}>
      <header className={c.cardHead}>
        {rank && <span className={s.rank}>{rank}</span>}
        <div>
          <h3>{b.title}</h3>
          <p className={c.tags}><span>{b.direction}</span><span>{KIND[b.kind]}</span><span>почеток {b.cost}</span></p>
        </div>
        <span className={c.fit}>{b.fit}%</span>
      </header>
      <p className={c.what}>{b.what}</p>
      <div className={c.why}>
        <h4>Зошто токму Вам</h4>
        {b.evidence.length > 0 && <p>Рековте дека {b.evidence.join(', и дека ')}.</p>}
        <p>{b.why}</p>
      </div>
      <dl className={c.facts}>
        <div><dt>Обичен ден</dt><dd>{b.day}</dd></div>
        <div><dt>Прв чекор</dt><dd>{b.first}</dd></div>
        <div><dt>Лесно се потценува</dt><dd>{b.watch}</dd></div>
      </dl>
      {b.permit && <p className={c.permit}>{b.permit}</p>}
      {b.blog && !hideBlog && <Link className={c.blog} to={BLOG}>Повеќе за ова во „17 локални бизниси за 2027" →</Link>}
    </article>
  );
}

export default function MatchResult({ T, data, onRetake }) {
  const r = data.result;
  return (
    <div className={s.result}>
      <header className={s.hero}>
        <span className="nx-pill">Вашиот тип основач</span>
        <h1 className={s.heroTitle}>{r.portrait.type.label}</h1>
        <p className={c.heroText}>{r.portrait.type.text}</p>
        <div className={s.chips}>{[...r.portrait.likes, ...r.portrait.style].map((x) => <span key={x} className={s.chip}>{x}</span>)}</div>
        <p className={c.considered}>Според буџетот, местото и времето за Вас беа можни {r.considered} бизниси. Овие најмногу се совпаѓаат со Вас.</p>
      </header>

      <section className={s.block}>
        <h2 className={c.h2}>Три бизниси што Ви одговараат</h2>
        <div className={c.cards}>{r.main.map((b, i) => <BusinessCard key={b.id} b={b} rank={i + 1} />)}</div>
      </section>

      <section className={s.block}>
        <h2 className={c.h2}>На ова веројатно не сте помислиле</h2>
        <p className={c.lead}>Поретки идеи, во кои Вашиот карактер е предност.</p>
        <div className={c.cards}>{r.surprise.map((b) => <BusinessCard key={b.id} b={b} />)}</div>
      </section>

      <PlanCta T={T} data={data} title="Првите 30 дена, недела по недела" text={`План за „${r.main[0].title}" и за уште четири идеи: што да проверите пред да потрошите сериозни пари. Спремен за печатење.`} />

      <section className={s.block}>
        <h2 className={c.h2}>Уште пет вредни за размислување</h2>
        <ul className={c.more}>
          {r.more.map((b) => (
            <li key={b.id}><div><strong>{b.title}</strong><p>{b.what}</p></div><span>{b.fit}%<small>{b.cost}</small></span></li>
          ))}
        </ul>
      </section>

      <section className={s.block}>
        <h2 className={c.h2}>Како работите</h2>
        <div className={c.scales}>
          {r.portrait.scales.map((x) => <div key={x.key}><span>{x.left}</span><Meter value={x.value} label={`${x.left} – ${x.right}`} /><span>{x.right}</span></div>)}
        </div>
        <p className={c.watch}><strong>На што да внимавате:</strong> {r.portrait.type.watch}</p>
      </section>

      <p className={c.licence}>Не вклучивме дејности за кои треба лиценца или посебна стручна квалификација (аптека, ординација, адвокатура, сметководство…). Ако веќе ја имате, и тоа е добар пат. Почетниот влог е наша груба проценка, а условите за дозволи проверете ги пред да почнете.</p>
      <OtherTest T={T} sid={data.sid} />
      <ShareRow T={T} data={data} onRetake={onRetake} />
    </div>
  );
}
