import Icon from '../../components/website/Icon';
import s from './BusinessTestLanding.module.css';

/**
 * Landing for /test-biznis: promise on the left, a sample result on the right, then what you
 * learn and what the questions look like. The sample card is illustrative (marked as „Пример").
 */
const LEARN = [
  { n: '01', title: 'Претприемач или вработен', text: 'Процент и јасна проценка: свој бизнис, самостојна работа или водечка улога во фирма.' },
  { n: '02', title: 'Вашите топ 5 таленти', text: 'Од 18 таленти во пет области — дисциплина и резултат, продажба и иницијатива, луѓе и доверба, идеи и бројки, ризик и сигурност.' },
  { n: '03', title: 'Три типа бизнис', text: 'Кои модели Ви одговараат, колку се ризични и колку почетен капитал бараат кај нас.' },
  { n: '04', title: 'Лична проценка', text: 'Текст од 200–250 зборови: силни страни, слабости и на што да внимавате.' },
];

export default function BusinessTestLanding({ ready, hasSaved, lastResult, onStart, onResume, onOpenLast, error }) {
  const primary = hasSaved
    ? { label: 'Продолжете каде што застанавте', onClick: onResume }
    : { label: ready ? 'Започнете го тестот' : 'Се вчитува…', onClick: onStart };

  return (
    <div className={s.page}>
      <section className={s.hero}>
        <div className={`nexa-container ${s.heroGrid}`}>
          <div className={s.copy}>
            <span className={s.eyebrow}>Бесплатен тест · околу 12 минути · без регистрација</span>
            <h1 className={s.title}>Каков бизнис <span>ми одговара?</span></h1>
            <p className={s.lead}>
              Дознајте колку сте претприемач, а колку вработен, кои се Вашите најсилни таленти и кој тип бизнис
              најмногу Ви одговара — со проценка прилагодена за македонскиот пазар.
            </p>
            <div className={s.actions}>
              <button type="button" className={`nexa-btn nexa-btn-accent nexa-btn-lg ${s.cta}`} onClick={primary.onClick} disabled={!ready}>
                {primary.label} <Icon name="arrowRight" size={18} />
              </button>
              {hasSaved && <button type="button" className={s.textBtn} onClick={onStart} disabled={!ready}>Почнете одново</button>}
              {!hasSaved && lastResult && <button type="button" className={s.textBtn} onClick={onOpenLast}>Мојот последен резултат</button>}
            </div>
            <p className={s.note}>Резултатот го добивате веднаш. Одговорите не се зачувуваат. Последните прашања ги прилагодува AI според Вашите одговори.</p>
            {error && <p className={s.error}>{error}</p>}
          </div>

          <div className={s.visual} aria-hidden="true">
            <div className={s.cardBack} />
            <div className={s.card}>
              <div className={s.cardTop}>
                <span className={s.sample}>Пример резултат</span>
                <span className={s.cardKicker}>Тип основач</span>
              </div>
              <div className={s.cardTitle}>Организатор</div>
              <div className={s.cardSub}>И планира и извршува · Балансиран</div>
              <div className={s.split}><i className={s.splitA} /><i className={s.splitB} /></div>
              <div className={s.splitLegend}><span><b>64%</b> претприемач</span><span><b>36%</b> вработен</span></div>
              <div className={s.cardLabel}>Топ 5 таленти</div>
              <div className={s.chips}>
                <span>Водење луѓе</span><span>Ред и планирање</span><span>Одговорност</span><span>Чувство за пари</span><span>Упорност</span>
              </div>
              <div className={s.cardLabel}>Три типа бизнис</div>
              <ul className={s.models}>
                <li><span>Услужен бизнис со вработени</span><i className={s.m1} /><b>84%</b></li>
                <li><span>Производство</span><i className={s.m2} /><b>71%</b></li>
                <li><span>Трговија</span><i className={s.m3} /><b>58%</b></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className={s.learn}>
        <div className="nexa-container">
          <h2 className={s.h2}>Што ќе дознаете</h2>
          <div className={s.learnGrid}>
            {LEARN.map((x) => (
              <div key={x.n} className={s.learnItem}>
                <span className={s.num}>{x.n}</span>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={s.how}>
        <div className={`nexa-container ${s.howGrid}`}>
          <div>
            <h2 className={s.h2}>Како изгледаат прашањата</h2>
            <p className={s.howText}>
              Две изјави — двете се добри. Изберете која подобро Ве опишува и колку. Нема точни и погрешни
              одговори: резултатот произлегува од целината, а не од едно прашање.
            </p>
          </div>
          <div className={s.demo} aria-hidden="true">
            <div className={s.demoRow}>
              <div className={s.demoSt}><b>А</b>Пред да почнам, правам јасен план со чекори и рокови.</div>
              <div className={s.demoSt}><b>Б</b>Кога ќе ми текне идеја, веднаш почнувам.</div>
            </div>
            <div className={s.demoScale}><i className={s.dl} /><i className={s.dm} /><i className={s.ds} /><i className={`${s.dm} ${s.dOn}`} /><i className={s.dl} /></div>
          </div>
        </div>
      </section>

      <section className={s.bottom}>
        <div className="nexa-container">
          <button type="button" className={`nexa-btn nexa-btn-accent nexa-btn-lg ${s.cta}`} onClick={primary.onClick} disabled={!ready}>
            {primary.label} <Icon name="arrowRight" size={18} />
          </button>
          <p className={s.disclaimer}>
            Самопроценка за размислување — не е психолошки тест, совет или гаранција за успех.
          </p>
        </div>
      </section>
    </div>
  );
}
