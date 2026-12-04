import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalculatorShell, useCalculatorSurface } from './calculatorSurface';
import { PARAMS, fromGross, fromNet } from '../../../lib/salaryCalc';
import s from './SalaryCalculator.module.css';

/**
 * „Бруто – нето плата" calculator (/terminal/kalkulatori/plata; was public /kalkulator-plata). Calculated in the browser — nothing is sent
 * or stored. Pie chart shows where every denar of the gross salary goes.
 */
const COLORS = { net: '#1e4db7', pio: '#f59e0b', health: '#10b981', unemp: '#8b5cf6', injury: '#ec4899', tax: '#64748b' };
const den = (n) => `${Math.round(n).toLocaleString('de-DE')} ден.`;
const eur = (n) => `≈ €${Math.round(n / PARAMS.eurMkd).toLocaleString('de-DE')}`;
const pct = (part, whole) => (whole > 0 ? `${((part / whole) * 100).toFixed(1).replace('.', ',')}%` : '0%');

function Pie({ slices, center, sub }) {
  const total = slices.reduce((t, x) => t + x.value, 0);
  const R = 90; const r = 56; const C = 110;
  let angle = -Math.PI / 2;
  const arcs = total > 0 ? slices.filter((x) => x.value > 0).map((x) => {
    const a0 = angle; const a1 = angle + (x.value / total) * Math.PI * 2; angle = a1;
    if (a1 - a0 >= Math.PI * 2 - 1e-6) return { ...x, full: true };
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (rad, a) => `${C + rad * Math.cos(a)} ${C + rad * Math.sin(a)}`;
    return { ...x, d: `M ${p(R, a0)} A ${R} ${R} 0 ${large} 1 ${p(R, a1)} L ${p(r, a1)} A ${r} ${r} 0 ${large} 0 ${p(r, a0)} Z` };
  }) : [];
  return (
    <svg viewBox="0 0 220 220" className={s.pie} role="img" aria-label="Распределба на платата">
      {total === 0 && <circle cx={C} cy={C} r={(R + r) / 2} fill="none" stroke="#e2e8f0" strokeWidth={R - r} />}
      {arcs.map((x) => (x.full
        ? <circle key={x.key} cx={C} cy={C} r={(R + r) / 2} fill="none" stroke={x.color} strokeWidth={R - r}><title>{x.label}</title></circle>
        : <path key={x.key} d={x.d} fill={x.color}><title>{`${x.label}: ${den(x.value)} (${pct(x.value, total)})`}</title></path>))}
      <text x={C} y={C - 4} textAnchor="middle" className={s.pieCenter}>{center}</text>
      <text x={C} y={C + 16} textAnchor="middle" className={s.pieSub}>{sub}</text>
    </svg>
  );
}

export default function SalaryCalculator({ surface = 'terminal' }) {
  const [mode, setMode] = useState('gross'); // 'gross' → I know the gross; 'net' → I know the net
  const [value, setValue] = useState('60000');
  const [view, setView] = useState('all'); // pie: 'all' = whole gross, 'state' = only deductions
  const amount = Number(String(value).replace(/[^\d]/g, '')) || 0;
  const r = useMemo(() => (mode === 'gross' ? fromGross(amount) : fromNet(amount)), [mode, amount]);
  const ui = useCalculatorSurface({
    surface,
    toolId: 'neto-plata',
    version: 1,
    getInputs: () => ({ mode, value }),
    applyInputs: (x) => {
      if (x.mode === 'gross' || x.mode === 'net') setMode(x.mode);
      if (typeof x.value === 'string') setValue(x.value.replace(/[^\d]/g, '').slice(0, 9));
    },
    // The page opens with an example amount — count 'complete' only once the visitor changed it.
    hasInput: amount > 0 && (value !== '60000' || mode !== 'gross'),
  });
  const belowMin = amount > 0 && (mode === 'gross' ? amount < PARAMS.minGross : amount < PARAMS.minNet);

  const parts = [
    { key: 'net', label: 'Нето — на Вашата сметка', value: r.net, color: COLORS.net, to: 'Вашата плата' },
    ...r.items.map((c) => ({ key: c.key, label: c.short, value: c.amount, color: COLORS[c.key], to: c.to, rate: c.rate })),
    { key: 'tax', label: 'Данок на личен доход', value: r.tax, color: COLORS.tax, to: 'Буџет на државата — 10% над личното ослободување' },
  ];
  const slices = view === 'all' ? parts : parts.filter((x) => x.key !== 'net');
  const sliceTotal = slices.reduce((t, x) => t + x.value, 0);
  const per100 = r.gross > 0 ? Math.round((r.net / r.gross) * 100) : 0;

  return (
    <CalculatorShell surface={surface} toolId="neto-plata">
      <section className={s.wrap}>
        <div>
          {!ui.isPublic && (
            <header className={s.head}>
              <span className={s.eyebrow}>Калкулатори · стапки за {PARAMS.period}</span>
              <h1 className={s.title}>Бруто – нето плата</h1>
              <p className={s.lead}>Внесете бруто или нето плата и видете ги сите придонеси, данокот и каде оди секој денар.</p>
            </header>
          )}
          {ui.restored && <p className={s.restored}>Вашата пресметка е вратена од јавната страница — сега можете да ја испечатите или зачувате како PDF.</p>}

          <div className={s.layout}>
            <div className={s.card}>
              <div className={s.tabs} role="tablist">
                <button type="button" role="tab" aria-selected={mode === 'gross'} className={mode === 'gross' ? s.tabOn : s.tab} onClick={() => setMode('gross')}>Од бруто → нето</button>
                <button type="button" role="tab" aria-selected={mode === 'net'} className={mode === 'net' ? s.tabOn : s.tab} onClick={() => setMode('net')}>Од нето → бруто</button>
              </div>
              <label className={s.inputLabel} htmlFor="salary-amount">{mode === 'gross' ? 'Бруто плата (месечно)' : 'Нето плата што сакате да ја добиете (месечно)'}</label>
              <div className={s.inputRow}>
                <input id="salary-amount" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, '').slice(0, 9))} placeholder="на пр. 60000" />
                <span>денари</span>
              </div>
              <div className={s.quick}>
                {[PARAMS.minGross, 50000, 69141, 100000].map((v) => (
                  <button key={v} type="button" className={s.quickBtn} onClick={() => { setMode('gross'); setValue(String(v)); }}>
                    {v === PARAMS.minGross ? 'минимална' : v === 69141 ? 'просечна' : den(v)}
                  </button>
                ))}
              </div>
              {belowMin && <p className={s.warn}>Под минималната плата ({mode === 'gross' ? den(PARAMS.minGross) : den(PARAMS.minNet)}) — за полно работно време не е дозволено.</p>}

              <div className={s.big}>
                <div><span>Бруто</span><strong>{den(r.gross)}</strong><em>{eur(r.gross)}</em></div>
                <div className={s.bigNet}><span>Нето</span><strong>{den(r.net)}</strong><em>{eur(r.net)}</em></div>
              </div>

              <table className={s.table}>
                <tbody>
                  <tr className={s.rowBold}><td>Бруто плата</td><td /><td>{den(r.gross)}</td></tr>
                  {r.items.map((c) => <tr key={c.key}><td><i className={s[`c_${c.key}`]} />{c.label}</td><td>{(c.rate * 100).toFixed(1).replace('.', ',')}%</td><td>{den(c.amount)}</td></tr>)}
                  <tr className={s.rowBold}><td>Вкупно придонеси</td><td>28%</td><td>{den(r.contributions)}</td></tr>
                  <tr><td>Бруто намалена за придонеси</td><td /><td>{den(r.afterContrib)}</td></tr>
                  <tr><td>Лично ослободување</td><td /><td>− {den(PARAMS.exemption)}</td></tr>
                  <tr><td>Даночна основа</td><td /><td>{den(r.taxBase)}</td></tr>
                  <tr><td><i className={s.c_tax} />Данок на личен доход</td><td>10%</td><td>{den(r.tax)}</td></tr>
                  <tr className={s.rowBold}><td>Вкупно придонеси и данок</td><td>{pct(r.contributions + r.tax, r.gross)}</td><td>{den(r.contributions + r.tax)}</td></tr>
                  <tr className={s.rowNet}><td><i className={s.c_net} />Нето плата</td><td>{pct(r.net, r.gross)}</td><td>{den(r.net)}</td></tr>
                </tbody>
              </table>
              <div className={s.printRow}>
                <button type="button" className={s.printBtn} onClick={ui.onPrint}>{ui.printLabel}</button>
              </div>
              {r.capped && <p className={s.note}>Придонесите се пресметани на највисоката основица ({den(r.base)} = 16 просечни плати); над неа не се плаќаат придонеси.</p>}
            </div>

            <div className={s.card}>
              <div className={s.chartHead}>
                <h2>Каде одат парите</h2>
                <div className={s.toggle}>
                  <button type="button" className={view === 'all' ? s.toggleOn : ''} onClick={() => setView('all')}>Цела бруто плата</button>
                  <button type="button" className={view === 'state' ? s.toggleOn : ''} onClick={() => setView('state')}>Само давачките</button>
                </div>
              </div>
              <Pie slices={slices} center={view === 'all' ? den(r.gross) : den(sliceTotal)} sub={view === 'all' ? 'бруто' : 'придонеси и данок'} />
              <ul className={s.legend}>
                {slices.map((x) => (
                  <li key={x.key}>
                    <i className={s[`c_${x.key}`]} />
                    <div><strong>{x.label}</strong><span>{x.to}</span></div>
                    <b>{den(x.value)}<small>{pct(x.value, sliceTotal)}</small></b>
                  </li>
                ))}
              </ul>
              {r.gross > 0 && <p className={s.insight}>Од секои 100 денари бруто, <strong>{per100} денари</strong> стигнуваат на Вашата сметка, а <strong>{100 - per100}</strong> одат за пензија, здравство, осигурување и данок.</p>}
              <p className={s.note}>Работодавачот не плаќа ништо над бруто платата — бруто е вкупниот трошок за плата.</p>
            </div>
          </div>

          <aside className={s.footer}>
            <p>Пресметката е според Законот за придонеси од задолжително социјално осигурување и Законот за данок на личен доход, со стапките што ги објави УЈП за {PARAMS.period} (вкупно 28% придонеси, лично ослободување {den(PARAMS.exemption)}, просечна плата {den(PARAMS.avgSalary)}). Информативно — не е даночен совет. Ништо не се испраќа ниту зачувува.</p>
            <p>Вработувате? Договорот за вработување и другите документи за вработените се во <Link to="/terminal/documents?cat=labourLaw">Работни односи →</Link></p>
          </aside>
        </div>
      </section>
    </CalculatorShell>
  );
}
