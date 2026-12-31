import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import TerminalShell from '../../components/terminal/TerminalShell';
import { TESTS, DISCLAIMER } from '../website/careerTests/config';
import { store } from '../website/careerTests/api';
import { Traits } from '../website/careerTests/WorkResult';
import { readPending, clearPending, wantsResume } from '../../lib/pendingTool';
import { claimToolEvents } from '../../lib/toolEvents';
import t from '../website/BusinessTest.module.css';
import s from './CareerPlan.module.css';

/**
 * Result of a public test as a printable plan. It is restored from this browser (the draft kept by
 * „Земете го планот", or the last result) and never sent to the server.
 */
const weeksFor = (b) => [
  ['Недела 1: има ли кој да купи?', ['Разговарајте со десет можни купувачи што не Ви се роднини. Прашајте што користат сега и што им пречи.', b.first]],
  ['Недела 2: што велат бројките?', [`Запишете ги сите трошоци за почеток. За ваков бизнис нашата груба проценка е ${b.cost}.`, 'Одредете една цена и пресметајте колку продажби месечно Ви требаат за да ги покриете трошоците.']],
  ['Недела 3: прва наплата', ['Продајте на тројца, макар и во мал обем. Едно „ќе платам" вреди повеќе од десет „одлична идеја".', `Внимавајте на она што лесно се потценува: ${b.watch}`]],
  ['Недела 4: одлука', [b.permit || 'Проверете дали за дејноста Ви треба дозвола или посебен простор.', 'Со сметководител изберете форма за регистрација. Потоа одлучете: продолжувам, менувам нешто или пробувам друга идеја.']],
];

function MatchPlan({ r }) {
  const all = [...r.main, ...r.surprise];
  const [id, setId] = useState(all[0].id);
  const b = all.find((x) => x.id === id) || all[0];
  return (
    <>
      <label className={`${s.pick} ${s.noPrint}`}>План за
        <select value={b.id} onChange={(e) => setId(Number(e.target.value))}>{all.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
      </label>
      <h2>{b.title}</h2>
      <p>{b.what}</p>
      <p><strong>Зошто Вам:</strong> {b.why}</p>
      {weeksFor(b).map(([title, steps]) => (
        <section key={title} className={s.week}><h3>{title}</h3><ul>{steps.map((x) => <li key={x}>{x}</li>)}</ul><div className={s.notes}>Белешки</div></section>
      ))}
      <h3>Другите идеи од Вашиот резултат</h3>
      <ul>{[...all, ...r.more].filter((x) => x.id !== b.id).map((x) => <li key={x.id}>{x.title} ({x.fit}%)</li>)}</ul>
    </>
  );
}

function WorkPlan({ r }) {
  return (
    <>
      <h2>{r.main.label}</h2>
      <p>{r.main.text}</p>
      <p><strong>{r.timing.label}.</strong> {r.timing.text}</p>
      {r.main.plan.map((x, i) => <section key={x} className={s.week}><h3>{['Ден 1–30', 'Ден 31–60', 'Ден 61–90'][i]}</h3><p>{x}</p><div className={s.notes}>Белешки и рок</div></section>)}
      <div className={t.grid2}><Traits title="Три сили" items={r.strengths} /><Traits title="Три ризици" items={r.risks} /></div>
      <p>Вториот најдобар пат: <strong>{r.second.label}</strong> ({r.second.short}).</p>
    </>
  );
}

export default function CareerPlan() {
  const { test } = useParams();
  const T = Object.hasOwn(TESTS, test) ? TESTS[test] : null;
  const { token } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [result, setResult] = useState(() => (T && (readPending(T.tool, 1)?.result || store.get(T.resultKey)?.result)) || null);

  useEffect(() => {
    if (!T || !wantsResume(location.search)) return;
    const draft = readPending(T.tool, 1);
    if (draft?.result) { setResult(draft.result); claimToolEvents(T.tool, token); }
    clearPending();
    navigate(location.pathname, { replace: true }); // drop ?resume=1
  }, [T, token, location.pathname, location.search, navigate]);

  return (
    <TerminalShell>
      <article className={s.page}>
        {T && result ? (
          <>
            <header className={s.head}>
              <h1>{test === 'biznis' ? 'План за првите 30 дена' : 'План за првите 90 дена'}</h1>
              <button type="button" className={`${s.print} ${s.noPrint}`} onClick={() => window.print()}>Печати / зачувај PDF</button>
            </header>
            <p className={`${s.hint} ${s.noPrint}`}>Планот се чува само во овој прелистувач. Зачувајте го како PDF ако сакате да го имате и на друго место.</p>
            {test === 'biznis' ? <MatchPlan r={result} /> : <WorkPlan r={result} />}
            <p className={s.hint}>{DISCLAIMER}</p>
          </>
        ) : (
          <>
            <h1>Тука ќе биде Вашиот план</h1>
            <p>Во овој прелистувач нема зачуван резултат. Направете го тестот, трае неколку минути.</p>
            <p><Link to="/test-biznis">Кој бизнис да го отворам?</Link></p>
            <p><Link to="/test-rabota">Како да работам?</Link></p>
          </>
        )}
      </article>
    </TerminalShell>
  );
}
