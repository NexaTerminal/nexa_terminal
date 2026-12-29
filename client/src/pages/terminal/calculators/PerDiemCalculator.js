import { useEffect, useMemo, useState } from 'react';
import { CalculatorShell, useCalculatorSurface } from './calculatorSurface';
import { PER_DIEM_COUNTRIES, PER_DIEM_SOURCE, getCountry } from '../../../config/perDiemRates';
import { ACCOMMODATION, calculatePerDiem, getAccommodation } from '../../../lib/perDiem';
import { parseAmount, fmtMoney as fmt } from '../../../lib/moneyInput';
import { API_BASE } from '../../../lib/apiBase';
import styles from './Calculator.module.css';

/**
 * Дневници за службено патување во странство. The trip is calculated in the browser and
 * never sent; the only request is a parameterless one for the latest НБРМ middle rates.
 * Rules: lib/perDiem.js. Amounts per country: config/perDiemRates.js.
 */

const COUNTRIES = [...PER_DIEM_COUNTRIES].sort((a, b) => (a.id === 'OTHER') - (b.id === 'OTHER') || a.name.localeCompare(b.name, 'mk'));
const findCountry = (text) => PER_DIEM_COUNTRIES.find((c) => c.name.toLowerCase() === text.trim().toLowerCase());
const newStay = (accommodation = 'hotel') => ({ country: '', placeId: 'other', date: '', time: '', accommodation });
const EMPTY = { fromDate: '', fromTime: '', toDate: '', toTime: '', stays: [newStay()], fxTyped: {}, paid: '' };

const join = (date, time) => (date && time ? `${date}T${time}` : '');
const num = (n) => String(n).replace('.', ',');
/** „61,485" or „61.485" — always a decimal separator here, unlike the money fields. */
const parseRate = (s) => { const n = Number(String(s ?? '').trim().replace(',', '.')); return n > 0 ? n : 0; };
const fmtDate = (iso) => iso.slice(0, 10).split('-').reverse().join('.');
const unitsLabel = (n) => `${num(n)} ${n === 1 ? 'дневница' : 'дневници'}`;
const durationLabel = (h) => {
  const days = Math.floor(h / 24);
  const rest = Math.round((h - days * 24) * 100) / 100;
  return [days && `${days} ${days === 1 ? 'ден' : 'дена'}`, (rest || !days) && `${num(rest)} ч.`].filter(Boolean).join(' и ');
};

export default function PerDiemCalculator({ surface = 'terminal' }) {
  const [v, setV] = useState(EMPTY);
  const [nbrm, setNbrm] = useState({ status: 'loading', date: null, rates: {} });
  const [copied, setCopied] = useState(false);
  const set = (key) => (e) => { const { value } = e.target; setV((cur) => ({ ...cur, [key]: value })); };
  const setStay = (i, patch) => setV((cur) => ({ ...cur, stays: cur.stays.map((s, x) => (x === i ? { ...s, ...patch } : s)) }));

  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/public/exchange-rates`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((d) => { if (alive) setNbrm({ status: 'ok', date: d.date, rates: d.rates || {} }); })
      .catch(() => { if (alive) setNbrm({ status: 'failed', date: null, rates: {} }); });
    return () => { alive = false; };
  }, []);

  const currencies = [...new Set(v.stays.map((s) => findCountry(s.country)?.currency).filter(Boolean))];
  const paidMkd = parseAmount(v.paid);
  const r = useMemo(() => {
    const codes = Object.keys({ ...nbrm.rates, ...v.fxTyped });
    return calculatePerDiem({
      departure: join(v.fromDate, v.fromTime),
      returnAt: join(v.toDate, v.toTime),
      stays: v.stays.map((s) => ({ countryId: findCountry(s.country)?.id, placeId: s.placeId, arrival: join(s.date, s.time), accommodation: s.accommodation })),
      fx: Object.fromEntries(codes.map((c) => [c, v.fxTyped[c] !== undefined ? parseRate(v.fxTyped[c]) : nbrm.rates[c]])),
      paidMkd,
    });
  }, [v, nbrm.rates, paidMkd]);
  const hasResult = !r.incomplete && r.errors.length === 0;

  const ui = useCalculatorSurface({
    surface,
    toolId: 'dnevnici-stranstvo',
    version: 1,
    getInputs: () => v,
    applyInputs: (x) => setV({ ...EMPTY, ...Object.fromEntries(Object.entries(x).filter(([k]) => k in EMPTY)) }),
    hasInput: hasResult,
  });

  const total = r.totals.map((t) => `${fmt(t.amount)} ${t.currency}`).join(' + ') || '0';
  const rows = r.lines.map((l) => {
    const country = getCountry(l.countryId);
    const place = country.places.length > 1 ? country.places.find((p) => p.id === l.placeId).label : '';
    return { ...l, name: country.name, place, acc: getAccommodation(l.accommodation), formula: `${num(l.units)} × ${l.rate} ${l.currency} × ${l.percent}%` };
  });
  const missingTime = (v.fromDate && !v.fromTime) || (v.toDate && !v.toTime);
  const usesFx = r.totals.map((t) => t.currency);

  const copySummary = async () => {
    const lines = [
      'Дневници за службено патување во странство', '',
      `Поаѓање: ${fmtDate(v.fromDate)} ${v.fromTime}`, `Враќање: ${fmtDate(v.toDate)} ${v.toTime}`,
      `Траење: ${durationLabel(r.hours)}, ${unitsLabel(r.units)}`, '',
      ...rows.map((l) => `${l.name}${l.place ? ` (${l.place})` : ''}: ${l.formula} = ${fmt(l.amount)} ${l.currency} (${l.acc.label}, ${l.acc.ref})`),
      '', `Вкупно: ${total}`,
      ...(r.totalMkd !== null ? [`Во денари: ${fmt(r.totalMkd)} ден.`] : []),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked */ }
  };

  return (
    <CalculatorShell surface={surface} toolId="dnevnici-stranstvo">
      <div className={styles.page}>
        {!ui.isPublic && (
          <div>
            <div className={styles.eyebrow}>Калкулатори</div>
            <h1 className={styles.title}>Дневници за службено патување во странство</h1>
            <p className={styles.lead}>
              Внесете кога и каде се патува и кој го плаќа сместувањето. Калкулаторот го пресметува бројот на дневници и
              износот по држава, во девизи и во денари.
            </p>
          </div>
        )}
        {ui.restored && <div className={styles.restored}>Вашата пресметка е вратена од јавната страница. Сега можете да ја испечатите или зачувате како PDF.</div>}

        <section className={styles.panel}>
          <h2 className={styles.panelHead}>Патување</h2>
          <div className={styles.row2}>
            <DateTime label="Поаѓање" date={v.fromDate} time={v.fromTime} onDate={set('fromDate')} onTime={set('fromTime')} />
            <DateTime label="Враќање" date={v.toDate} time={v.toTime} onDate={set('toDate')} onTime={set('toTime')} />
          </div>
          <span className={styles.hint}>
            По македонско време: часот кога ја минувате македонската граница, а со авион часот на полетување од Македонија и на враќање во Македонија (чл. 13).
          </span>
          {missingTime && <div className={styles.warning}>Внесете и час. Бројот на дневници зависи од часовите.</div>}
        </section>

        <datalist id="perdiem-countries">
          {COUNTRIES.map((c) => <option key={c.id} value={c.name} />)}
        </datalist>
        {v.stays.map((s, i) => {
          const country = findCountry(s.country);
          const nth = v.stays.length > 1 ? ` ${i + 1}` : '';
          return (
            <section key={i} className={styles.panel}>
              <div className={styles.panelHeadRow}>
                <h2 className={styles.panelHead}>Држава{nth}</h2>
                {v.stays.length > 1 && (
                  <button type="button" className={styles.remove} aria-label={`Избриши држава${nth}`}
                    onClick={() => setV((cur) => ({ ...cur, stays: cur.stays.filter((_, x) => x !== i) }))}>×</button>
                )}
              </div>
              <div className={styles.row2}>
                <label className={styles.field}>
                  <span className={styles.label}>Во која држава се патува</span>
                  <input className={styles.input} list="perdiem-countries" placeholder="на пр. Германија" autoComplete="off" value={s.country}
                    onChange={(e) => setStay(i, { country: e.target.value, placeId: 'other' })} onFocus={(e) => e.target.select()} />
                </label>
                {country && country.places.length > 1 && (
                  <label className={styles.field}>
                    <span className={styles.label}>Место</span>
                    <select className={styles.input} value={s.placeId} onChange={(e) => setStay(i, { placeId: e.target.value })}>
                      {country.places.map((p) => <option key={p.id} value={p.id}>{p.label}: {p.amount} {country.currency}</option>)}
                    </select>
                  </label>
                )}
                {country && country.places.length === 1 && (
                  <div className={styles.field}>
                    <span className={styles.label}>Дневница</span>
                    <span className={styles.fixedValue}>{country.places[0].amount} {country.currency}</span>
                  </div>
                )}
              </div>
              {s.country && !country && (
                <span className={styles.hint}>Изберете држава од листата. Ако ја нема, изберете „{getCountry('OTHER').name}".</span>
              )}
              {i > 0 && (
                <DateTime label="Влегување во оваа држава (по македонско време)" date={s.date} time={s.time}
                  onDate={(e) => setStay(i, { date: e.target.value })} onTime={(e) => setStay(i, { time: e.target.value })} />
              )}
              <div className={styles.field}>
                <span className={styles.label}>Сместување и храна</span>
                <div className={styles.choice}>
                  {ACCOMMODATION.map((a) => (
                    <button key={a.key} type="button" aria-pressed={s.accommodation === a.key}
                      className={s.accommodation === a.key ? styles.choiceOn : styles.choiceOff}
                      onClick={() => setStay(i, { accommodation: a.key })}>
                      {a.label} <span className={styles.muted}>{a.percent}%</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
        <button type="button" className={`${styles.link} ${styles.noPrint}`}
          onClick={() => setV((cur) => ({ ...cur, stays: [...cur.stays, newStay(cur.stays[cur.stays.length - 1].accommodation)] }))}>
          + Додај држава
        </button>

        {currencies.length > 0 && (
          <section className={styles.panel}>
            <h2 className={styles.panelHead}>Курс и исплата</h2>
            <div className={styles.rateGrid}>
              {currencies.map((c) => (
                <label key={c} className={styles.field}>
                  <span className={styles.label}>1 {c} во денари</span>
                  <input className={styles.input} inputMode="decimal" placeholder={nbrm.status === 'loading' ? 'се вчитува…' : 'Внесете курс'}
                    value={v.fxTyped[c] ?? (nbrm.rates[c] ? num(nbrm.rates[c]) : '')}
                    onChange={(e) => { const { value } = e.target; setV((cur) => ({ ...cur, fxTyped: { ...cur.fxTyped, [c]: value } })); }} />
                </label>
              ))}
              <label className={styles.field}>
                <span className={styles.label}>Колку исплаќа фирмата (ден.) <span className={styles.muted}>опционално</span></span>
                <input className={styles.input} inputMode="decimal" placeholder="на пр. 5.000" value={v.paid} onChange={set('paid')} />
              </label>
            </div>
            <span className={styles.hint}>
              {nbrm.status === 'ok' && `Среден курс на НБРМ од ${fmtDate(nbrm.date)}. Може да го смените.`}
              {nbrm.status === 'failed' && 'Курсот на НБРМ моментално не е достапен. Внесете го рачно за износ во денари.'}
            </span>
          </section>
        )}

        {r.errors.map((e) => <div key={e} className={styles.error} role="alert">{e}</div>)}

        {hasResult && (
          <section className={styles.panel}>
            <div className={styles.panelHeadRow}>
              <h2 className={styles.panelHead}>Резултат</h2>
              <div className={`${styles.actions} ${styles.noPrint}`}>
                <button type="button" className={styles.link} onClick={copySummary}>{copied ? 'Копирано ✓' : 'Копирај пресметка'}</button>
                <button type="button" className={styles.btnPrimary} onClick={ui.onPrint}>{ui.printLabel}</button>
              </div>
            </div>

            <div className={styles.stats}>
              <Stat label={`Дневници (${durationLabel(r.hours)})`} value={num(r.units)} />
              <Stat label="Вкупно во девизи" value={total} strong />
              <Stat label="Вкупно во денари" value={r.totalMkd === null ? 'Внесете курс' : `${fmt(r.totalMkd)} ден.`} />
            </div>

            {r.units === 0 && (
              <div className={styles.warning}>За патување до 8 часа не се пресметува дневница (чл. 11).</div>
            )}

            {rows.length > 0 && (
              <div className={styles.scroll}>
                <table className={styles.calc}>
                  <thead><tr><th>Држава</th><th>Дневници × износ × процент</th><th>Износ</th></tr></thead>
                  <tbody>
                    {rows.map((l, i) => (
                      <tr key={i}>
                        <td className={styles.cellWrap}>{l.name}{l.place && <div className={styles.small}>{l.place}</div>}</td>
                        <td className={styles.cellWrap}>{l.formula}<div className={styles.small}>{l.acc.label} ({l.acc.ref})</div></td>
                        <td>{fmt(l.amount)} {l.currency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {r.unitsAlt > r.units && (
              <div className={styles.warning}>
                Последните часови ги броиме како половина дневница. Член 11 може да се толкува и така што остаток подолг од 12 часа
                носи цела дневница. Во тој случај бројот би бил {num(r.unitsAlt)} наместо {num(r.units)}.
              </div>
            )}
            {rows.some((l) => l.accommodation === 'none') && (
              <div className={styles.warning}>
                Член 10 ги набројува само намалените износи. Полната дневница (100%) кога нема сметка за хотел и никој друг не
                плаќа е наше толкување.
              </div>
            )}
            {r.excessMkd > 0 && (
              <div className={styles.warning}>
                Фирмата исплаќа <strong>{fmt(r.excessMkd)} ден.</strong> над неоданочивиот износ. Тој дел се оданочува како приход
                на вработениот (Закон за данокот на личен доход, чл. 12 т. 18).
              </div>
            )}
            {r.totalMkd !== null && paidMkd > 0 && paidMkd < r.totalMkd && (
              <div className={styles.warning}>
                Фирмата исплаќа {fmt(r.totalMkd - paidMkd)} ден. помалку од пресметаното. Според Општиот колективен договор за
                приватниот сектор (чл. 35), дневницата не може да биде пониска од износот според Уредбата.
              </div>
            )}

            <ul className={styles.events}>
              {v.stays.length > 1 && <li>Престој до 12 часа во една држава се засметува кон соседната (чл. 13). Секои 24 часа се пресметуваат според државата во која се поминати најмногу часови.</li>}
              {usesFx.length > 0 && <li>Трошоците за хотел и превоз се признаваат посебно, врз основа на сметки, и не се дел од овој износ.</li>}
              <li>Пресметката на патните трошоци се поднесува во рок од 7 дена од завршувањето на патувањето, со извештај и докази (чл. 24).</li>
            </ul>
          </section>
        )}

        <p className={styles.small}>
          Според Уредбата за издатоците за службени патувања и селидби во странство („Сл. весник" 50/2000 со измените до 46/2025) и
          износите од {PER_DIEM_SOURCE.decision}. Пресметката е информативна.
        </p>
      </div>
    </CalculatorShell>
  );
}

function DateTime({ label, date, time, onDate, onTime }) {
  return (
    <div className={styles.field} role="group" aria-label={label}>
      <span className={styles.label}>{label}</span>
      <div className={styles.dateTime}>
        <input type="date" aria-label={`${label}: датум`} className={styles.input} value={date} onChange={onDate} />
        <input type="time" aria-label={`${label}: час`} className={styles.input} value={time} onChange={onTime} />
      </div>
    </div>
  );
}

function Stat({ label, value, strong }) {
  return (
    <div className={strong ? `${styles.stat} ${styles.statStrong}` : styles.stat}>
      <div className={styles.statValue}>{value}</div>
      <div className={styles.statLabel}>{label}</div>
    </div>
  );
}
