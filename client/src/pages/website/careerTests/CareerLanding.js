import Icon from '../../../components/website/Icon';
import s from './CareerLanding.module.css';
import { DISCLAIMER } from './config';

/** Sample results on the landing — illustrative, marked „Пример". */
const SAMPLE = {
  biznis: { kicker: 'Тип основач', title: 'Мајстор', sub: 'поправки · природа · прецизност', label: 'Што Ви одговара', rows: [['Сервис и продажба на велосипеди', 91], ['Автоматско наводнување', 86], ['Мебел по мерка од дрво', 82]], label2: 'Не би помислиле', chips: ['Острење ножеви и алат', 'Проверка на стан пред купување'] },
  rabota: { kicker: 'Вашиот пат', title: 'Услужна фирма со тим', sub: 'повеќе раце, ист квалитет', label: 'Колку Ви одговара', rows: [['Услужна фирма со тим', 88], ['Раководител во туѓа фирма', 79], ['Самостојна работа', 61]], label2: 'Моментот', chips: ['Почнете покрај работата'] },
};

export default function CareerLanding({ T, ready, hasSaved, hasResult, onStart, onResume, onOpenLast, error }) {
  const x = SAMPLE[T.id];
  const main = hasSaved ? { label: 'Продолжете каде што застанавте', onClick: onResume } : { label: 'Започнете го тестот', onClick: onStart };
  const button = (
    <button type="button" className={`nexa-btn nexa-btn-accent nexa-btn-lg ${s.cta}`} onClick={main.onClick} disabled={!ready}>
      {ready ? main.label : 'Се вчитува…'} <Icon name="arrowRight" size={18} />
    </button>
  );
  return (
    <div className={s.page}>
      <section className={s.hero}>
        <div className={`nexa-container ${s.heroGrid}`}>
          <div className={s.copy}>
            <span className={s.eyebrow}>{T.eyebrow}</span>
            <h1 className={s.title}>{T.title[0]} <span>{T.title[1]}</span></h1>
            <p className={s.lead}>{T.lead}</p>
            <div className={s.actions}>
              {button}
              {hasSaved && <button type="button" className={s.textBtn} onClick={onStart} disabled={!ready}>Почнете одново</button>}
              {!hasSaved && hasResult && <button type="button" className={s.textBtn} onClick={onOpenLast}>Мојот последен резултат</button>}
            </div>
            <p className={s.note}>Резултатот е веднаш и целосно бесплатен. Одговорите не ги чуваме.</p>
            {error && <p className={s.error} role="alert">{error}</p>}
          </div>
          <div className={s.visual} aria-hidden="true">
            <div className={s.cardBack} />
            <div className={s.card}>
              <div className={s.cardTop}><span className={s.sample}>Пример</span><span className={s.cardKicker}>{x.kicker}</span></div>
              <div className={s.cardTitle}>{x.title}</div>
              <div className={s.cardSub}>{x.sub}</div>
              <div className={s.cardLabel}>{x.label}</div>
              <ul className={s.models}>
                {x.rows.map(([label, v]) => <li key={label}><span>{label}</span><progress className={s.meter} value={v} max="100" /><b>{v}%</b></li>)}
              </ul>
              <div className={s.cardLabel}>{x.label2}</div>
              <div className={s.chips}>{x.chips.map((t) => <span key={t}>{t}</span>)}</div>
            </div>
          </div>
        </div>
      </section>

      <section className={s.learn}>
        <div className="nexa-container">
          <h2 className={s.h2}>{T.learnTitle}</h2>
          <div className={s.learnGrid}>
            {T.learn.map((l) => <div key={l.title} className={s.learnItem}><h3>{l.title}</h3><p>{l.text}</p></div>)}
          </div>
        </div>
      </section>

      <section className={s.how}>
        <div className={`nexa-container ${s.howGrid}`}>
          <div>
            <h2 className={s.h2}>Како изгледаат прашањата</h2>
            <p className={s.howText}>Две изјави, и двете добри. Изберете која повеќе личи на Вас и колку. Нема точен одговор, а ниту еден не одлучува сам.</p>
          </div>
          <div className={s.demo} aria-hidden="true">
            <div className={s.demoRow}>
              <div className={s.demoSt}><b>А</b>{T.demo[0]}</div>
              <div className={s.demoSt}><b>Б</b>{T.demo[1]}</div>
            </div>
            <div className={s.demoScale}><i className={s.dl} /><i className={s.dm} /><i className={s.ds} /><i className={`${s.dm} ${s.dOn}`} /><i className={s.dl} /></div>
          </div>
        </div>
      </section>

      <section className={s.bottom}>
        <div className="nexa-container">{button}<p className={s.disclaimer}>{DISCLAIMER}</p></div>
      </section>
    </div>
  );
}
