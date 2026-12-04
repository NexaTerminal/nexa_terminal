import { useMemo, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { CalculatorShell, useCalculatorSurface } from './calculatorSurface';
import {
  calculatePenaltyInterest,
  resolveSegments,
  fmtDate,
  halfYearLabel,
} from '../../../lib/penaltyInterest';
import { PENALTY_SPREADS } from '../../../config/penaltyInterestRates';
import { parseAmount, fmtMoney as fmt } from '../../../lib/moneyInput';
import styles from './Calculator.module.css';

/**
 * Калкулатор за казнена камата (чл. 266-а, 266-б, 266-в ЗОО) — MKD.
 * Everything runs in the browser; nothing is sent or stored on the server.
 * Rates live in config/penaltyInterestRates.js. When a half-year is still a
 * placeholder, the admin can enter it here — kept only in this browser.
 */

const OVERRIDES_KEY = 'nexa.penaltyRates.overrides';
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
let seq = 0;
const uid = () => `r${Date.now().toString(36)}${(seq++).toString(36)}`;

const pct = (n) => `${String(n).replace('.', ',')}%`;

/** Find a date in free text: dd.mm.yyyy (or d.m.yy) / yyyy-mm-dd → ISO. */
function findDate(text) {
  let m = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = text.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})/);
  if (!m) return null;
  const y = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}

/**
 * One row per line, e.g. pasted from Excel: „Фактура 12/2025 ⇥ 10.000 ⇥ 15.01.2025".
 * Cells split on tab / ; / | / 2+ spaces (single spaces if that gives one cell).
 * The date cell is the date, the last purely numeric cell is the amount, and the
 * remaining text is the description.
 */
function parseLines(text) {
  const DATE_ONLY = /^(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[./]\d{1,2}[./]\d{2,4})\.?$/;
  const NUM_ONLY = /^\d[\d.,\s\u00a0]*(ден\.?|мкд|mkd)?$/i;
  return text.split(/\r?\n/).map((line) => {
    let cells = line.split(/\t|;|\||\s{2,}/).map((c) => c.trim()).filter(Boolean);
    if (cells.length < 2) cells = line.trim().split(/\s+/);
    const dateIdx = cells.findIndex((c) => DATE_ONLY.test(c));
    if (dateIdx < 0) return null;
    const date = findDate(cells[dateIdx]);
    let amtIdx = -1;
    cells.forEach((c, i) => { if (i !== dateIdx && NUM_ONLY.test(c) && parseAmount(c) > 0) amtIdx = i; });
    if (amtIdx < 0) return null;
    const label = cells.filter((_, i) => i !== dateIdx && i !== amtIdx).join(' ');
    return { label, amount: String(parseAmount(cells[amtIdx])), date };
  }).filter(Boolean);
}

function readOverrides() {
  try { return JSON.parse(localStorage.getItem(OVERRIDES_KEY)) || {}; } catch { return {}; }
}

export default function PenaltyInterestCalculator({ surface = 'terminal' }) {
  const { currentUser } = useAuth();
  // Rate overrides are a Terminal admin tool — never on the public page.
  const isAdmin = surface === 'terminal' && currentUser?.role === 'admin';

  const [party, setParty] = useState('merchant');
  const [endDate, setEndDate] = useState(todayIso());
  const [allocation, setAllocation] = useState('principalFirst');
  const [debts, setDebts] = useState([{ id: uid(), label: '', amount: '', from: '' }]);
  const [payments, setPayments] = useState([]);
  const [paste, setPaste] = useState(null); // 'debts' | 'payments' | null
  const [pasteText, setPasteText] = useState('');
  const [overrides, setOverrides] = useState(readOverrides);
  const [copied, setCopied] = useState(false);

  // Admin-entered rates apply only for the admin (and only in this browser).
  const effectiveOverrides = useMemo(() => (isAdmin ? overrides : {}), [isAdmin, overrides]);

  const result = useMemo(() => calculatePenaltyInterest({
    debts: debts.map((d) => ({ ...d, amount: parseAmount(d.amount) })),
    payments: payments.map((p) => ({ ...p, amount: parseAmount(p.amount) })),
    endDate,
    party,
    allocation,
    overrides: effectiveOverrides,
  }), [debts, payments, endDate, party, allocation, effectiveOverrides]);

  const hasInput = debts.some((d) => parseAmount(d.amount) > 0 && d.from);
  const ui = useCalculatorSurface({
    surface,
    toolId: 'kaznena-kamata',
    version: 1,
    getInputs: () => ({ party, endDate, allocation, debts, payments }),
    applyInputs: (x) => {
      if (x.party) setParty(x.party);
      if (x.endDate) setEndDate(x.endDate);
      if (x.allocation) setAllocation(x.allocation);
      if (Array.isArray(x.debts) && x.debts.length) setDebts(x.debts);
      if (Array.isArray(x.payments)) setPayments(x.payments);
    },
    hasInput,
  });

  // ── list editing ──
  const update = (setter) => (id, key, value) =>
    setter((rows) => rows.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
  const updateDebt = update(setDebts);
  const updatePayment = update(setPayments);
  const removeDebt = (id) => {
    setDebts((rows) => (rows.length > 1 ? rows.filter((r) => r.id !== id) : rows));
    setPayments((rows) => rows.map((p) => (p.debtId === id ? { ...p, debtId: '' } : p)));
  };

  const applyPaste = () => {
    const rows = parseLines(pasteText);
    if (!rows.length) return;
    if (paste === 'debts') {
      setDebts((cur) => [
        ...cur.filter((d) => d.amount || d.from || d.label),
        ...rows.map((r) => ({ id: uid(), label: r.label, amount: r.amount, from: r.date })),
      ]);
    } else {
      setPayments((cur) => [...cur, ...rows.map((r) => ({ id: uid(), amount: r.amount, date: r.date, debtId: '' }))]);
    }
    setPaste(null); setPasteText('');
  };

  // ── admin rate overrides (browser only) ──
  const segments = useMemo(() => resolveSegments(effectiveOverrides), [effectiveOverrides]);
  const lastKnown = [...segments].reverse().find((s) => s.ref != null && !s.fromOverride);
  const placeholders = segments.filter((s) => s.ref == null || s.fromOverride).slice(0, 4);
  const setOverride = (from, value) => {
    const next = { ...overrides };
    const n = Number(String(value).replace(',', '.'));
    if (value === '' || !Number.isFinite(n)) delete next[from]; else next[from] = n;
    setOverrides(next);
    try { localStorage.setItem(OVERRIDES_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  };

  const copySummary = async () => {
    if (!result.debts) return;
    const lines = [
      `Пресметка на законска казнена камата (чл. 266-а ЗОО) — ${party === 'merchant' ? 'референтна стапка + 10 п.п.' : 'референтна стапка + 8 п.п.'}`,
      `Пресметано до: ${fmtDate(endDate)}`,
      '',
    ];
    result.debts.forEach((d) => {
      lines.push(`${d.label}: ${fmt(d.amount)} ден., камата тече од ${fmtDate(d.from)}`);
      d.rows.forEach((r) => lines.push(
        `  ${fmtDate(r.from)} – ${fmtDate(r.to)}  ${r.days} дена × ${pct(r.rate)} на ${fmt(r.base)} = ${fmt(r.interest)} ден.`));
      d.events.forEach((e) => lines.push(
        `  Уплата ${fmtDate(e.date)}: ${fmt(e.toPrincipal)} за главнина, ${fmt(e.toInterest)} за камата`));
      lines.push(`  Пресметана камата: ${fmt(d.interestAccrued)} ден.; неплатена главнина ${fmt(d.principalRemaining)}; неплатена камата ${fmt(d.interestRemaining)}`);
      lines.push('');
    });
    const t = result.totals;
    lines.push(`ВКУПНО: главнина ${fmt(t.principalRemaining)} + камата ${fmt(t.interestRemaining)} = ${fmt(t.totalOwed)} ден.`);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked */ }
  };

  const t = result.totals;

  return (
    <CalculatorShell surface={surface} toolId="kaznena-kamata">
      <div className={styles.page}>
        {!ui.isPublic && (
          <div>
            <div className={styles.eyebrow}>Калкулатори</div>
            <h1 className={styles.title}>Казнена камата</h1>
            <p className={styles.lead}>
              Законска казнена камата на долг во денари (чл. 266-а, 266-б и 266-в од Законот за облигационите
              односи), по полугодишните референтни стапки на НБРМ. Внесете ги долговите и уплатите — пресметката е веднаш.
            </p>
          </div>
        )}
        {ui.restored && <div className={styles.restored}>Вашата пресметка е вратена од јавната страница — сега можете да ја испечатите или зачувате како PDF.</div>}

        {/* ── Parameters ── */}
        <section className={styles.panel}>
          <div className={styles.field}>
            <span className={styles.label}>Страни во договорот</span>
            <div className={styles.choice}>
              <button type="button" className={party === 'merchant' ? styles.choiceOn : styles.choiceOff} onClick={() => setParty('merchant')}>
                Трговец — трговец <span className={styles.muted}>(реф. + {PENALTY_SPREADS.merchant.standard} п.п.)</span>
              </button>
              <button type="button" className={party === 'nonMerchant' ? styles.choiceOn : styles.choiceOff} onClick={() => setParty('nonMerchant')}>
                Барем една страна не е трговец <span className={styles.muted}>(реф. + {PENALTY_SPREADS.nonMerchant.standard} п.п.)</span>
              </button>
            </div>
            <span className={styles.hint}>
              Трговец — трговец важи и за договори меѓу трговци и лица на јавното право. Сите други облигациони односи (на пр. надомест на штета) → „не е трговец" (чл. 266-б).
            </span>
          </div>
          <div className={styles.row2}>
            <label className={styles.field}>
              <span className={styles.label}>Пресметај до</span>
              <input type="date" className={styles.input} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Уплатите се засметуваат</span>
              <select className={styles.input} value={allocation} onChange={(e) => setAllocation(e.target.value)}>
                <option value="principalFirst">Прво на главнината (фактурите)</option>
                <option value="interestFirst">Прво на каматата, па на главнината</option>
              </select>
            </label>
          </div>
        </section>

        {/* ── Debts ── */}
        <section className={styles.panel}>
          <div className={styles.panelHeadRow}>
            <h2 className={styles.panelHead}>Долгови</h2>
            <button type="button" className={styles.link} onClick={() => { setPaste(paste === 'debts' ? null : 'debts'); setPasteText(''); }}>
              Залепи листа
            </button>
          </div>
          {paste === 'debts' && <PasteBox text={pasteText} setText={setPasteText} onApply={applyPaste} onCancel={() => setPaste(null)} kind="debts" />}
          <div className={styles.table}>
            <div className={`${styles.tr} ${styles.th} ${styles.debtCols}`}>
              <span>Опис (опционално)</span><span>Износ (ден.)</span><span>Камата тече од</span><span />
            </div>
            {debts.map((d, i) => (
              <div key={d.id} className={`${styles.tr} ${styles.debtCols}`}>
                <input className={styles.input} placeholder={`Фактура ${i + 1}`} value={d.label} onChange={(e) => updateDebt(d.id, 'label', e.target.value)} />
                <input className={styles.input} inputMode="decimal" placeholder="10.000" value={d.amount} onChange={(e) => updateDebt(d.id, 'amount', e.target.value)} />
                <input type="date" className={styles.input} value={d.from} onChange={(e) => updateDebt(d.id, 'from', e.target.value)} />
                <button type="button" className={styles.remove} onClick={() => removeDebt(d.id)} disabled={debts.length === 1} aria-label="Отстрани">×</button>
              </div>
            ))}
          </div>
          <button type="button" className={styles.link} onClick={() => setDebts((r) => [...r, { id: uid(), label: '', amount: '', from: '' }])}>
            + Додади долг / фактура
          </button>
          <span className={styles.hint}>„Камата тече од" е денот од кој должникот е во доцнење (обично денот по рокот за плаќање).</span>
        </section>

        {/* ── Payments ── */}
        <section className={styles.panel}>
          <div className={styles.panelHeadRow}>
            <h2 className={styles.panelHead}>Уплати <span className={styles.muted}>(ако има)</span></h2>
            <button type="button" className={styles.link} onClick={() => { setPaste(paste === 'payments' ? null : 'payments'); setPasteText(''); }}>
              Залепи листа
            </button>
          </div>
          {paste === 'payments' && <PasteBox text={pasteText} setText={setPasteText} onApply={applyPaste} onCancel={() => setPaste(null)} kind="payments" />}
          {payments.length > 0 && (
            <div className={styles.table}>
              <div className={`${styles.tr} ${styles.th} ${styles.payCols}`}>
                <span>Датум на уплата</span><span>Износ (ден.)</span><span>Се однесува на</span><span />
              </div>
              {payments.map((p) => (
                <div key={p.id} className={`${styles.tr} ${styles.payCols}`}>
                  <input type="date" className={styles.input} value={p.date} onChange={(e) => updatePayment(p.id, 'date', e.target.value)} />
                  <input className={styles.input} inputMode="decimal" placeholder="3.000" value={p.amount} onChange={(e) => updatePayment(p.id, 'amount', e.target.value)} />
                  <select className={styles.input} value={p.debtId} onChange={(e) => updatePayment(p.id, 'debtId', e.target.value)}>
                    <option value="">Автоматски — најстариот долг</option>
                    {debts.map((d, i) => <option key={d.id} value={d.id}>{d.label || `Фактура ${i + 1}`}</option>)}
                  </select>
                  <button type="button" className={styles.remove} onClick={() => setPayments((r) => r.filter((x) => x.id !== p.id))} aria-label="Отстрани">×</button>
                </div>
              ))}
            </div>
          )}
          <button type="button" className={styles.link} onClick={() => setPayments((r) => [...r, { id: uid(), amount: '', date: '', debtId: '' }])}>
            + Додади уплата
          </button>
        </section>

        {/* ── Admin: placeholder rates ── */}
        {isAdmin && (
          <section className={`${styles.panel} ${styles.adminPanel}`}>
            <h2 className={styles.panelHead}>Референтни стапки — само за админ</h2>
            <p className={styles.small}>
              Последна стапка во кодот: <strong>{lastKnown ? `${pct(lastKnown.ref)} (${halfYearLabel(lastKnown.from)})` : '—'}</strong>.
              Новата стапка ја објавува НБРМ на 2 јануари и 1 јули. Внесеното тука се чува само во овој прелистувач —
              за сите корисници внесете ја во <code>client/src/config/penaltyInterestRates.js</code>.
            </p>
            <div className={styles.rateGrid}>
              {placeholders.map((s) => (
                <label key={s.from} className={`${styles.field} ${result.missing?.includes(s.from) ? styles.rateMissing : ''}`}>
                  <span className={styles.label}>{halfYearLabel(s.from)}</span>
                  <input
                    className={styles.input}
                    inputMode="decimal"
                    placeholder="на пр. 4,25"
                    defaultValue={overrides[s.from] ?? ''}
                    onBlur={(e) => setOverride(s.from, e.target.value.trim())}
                  />
                </label>
              ))}
            </div>
          </section>
        )}

        {/* ── Results ── */}
        {hasInput && (
          <section className={styles.panel}>
            <div className={styles.panelHeadRow}>
              <h2 className={styles.panelHead}>Резултат</h2>
              {result.debts && (
                <div className={`${styles.actions} ${styles.noPrint}`}>
                  <button type="button" className={styles.link} onClick={copySummary}>{copied ? 'Копирано ✓' : 'Копирај пресметка'}</button>
                  <button type="button" className={styles.btnPrimary} onClick={ui.onPrint}>{ui.printLabel}</button>
                </div>
              )}
            </div>

            {result.errors.map((e) => <div key={e} className={styles.error}>{e}</div>)}
            {result.missing?.length > 0 && (
              <div className={styles.error}>
                Референтната стапка за {result.missing.map(halfYearLabel).join(', ')} уште не е внесена, па каматата за тој период
                не е пресметана. {isAdmin ? 'Внесете ја стапката погоре.' : 'Изберете порано „Пресметај до" или обидете се повторно откако стапката ќе биде објавена.'}
              </div>
            )}
            {result.warnings.map((w) => <div key={w} className={styles.warning}>{w}</div>)}

            {t && (
              <>
                <div className={styles.stats}>
                  <Stat label="Главнина (вкупно)" value={t.principal} />
                  <Stat label="Платено" value={t.paid} />
                  <Stat label="Пресметана камата" value={t.interestAccrued} />
                  <Stat label="Неплатена главнина" value={t.principalRemaining} />
                  <Stat label="Неплатена камата" value={t.interestRemaining} />
                  <Stat label="Вкупно за наплата" value={t.totalOwed} strong />
                </div>
                {t.overpayment > 0.005 && (
                  <div className={styles.warning}>Уплатите се поголеми од долгот за {fmt(t.overpayment)} ден. (преплата).</div>
                )}

                {result.debts.map((d) => (
                  <details key={d.id} className={styles.debt} open={result.debts.length === 1}>
                    <summary className={styles.debtSummary}>
                      <span className={styles.debtName}>{d.label}</span>
                      <span className={styles.muted}>{fmt(d.amount)} ден. од {fmtDate(d.from)}</span>
                      <span className={styles.debtInterest}>камата {fmt(d.interestAccrued)}</span>
                    </summary>
                    {d.rows.length === 0 ? (
                      <p className={styles.small}>Нема период на доцнење до {fmtDate(endDate)}.</p>
                    ) : (
                      <div className={styles.scroll}>
                        <table className={styles.calc}>
                          <thead>
                            <tr><th>Од</th><th>До</th><th>Дена</th><th>Основа</th><th>Реф.</th><th>Стапка</th><th>Камата</th></tr>
                          </thead>
                          <tbody>
                            {d.rows.map((r) => (
                              <tr key={r.from}>
                                <td>{fmtDate(r.from)}</td>
                                <td>{fmtDate(r.to)}</td>
                                <td>{r.days}<span className={styles.muted}>/{r.yearDays}</span></td>
                                <td>{fmt(r.base)}</td>
                                <td>{pct(r.ref)}{r.override && <span title="Внесено од админ, само во овој прелистувач"> *</span>}</td>
                                <td>{pct(r.rate)}{r.covid && <span title="Уредба за вонредна состојба (03.04–30.06.2020)"> †</span>}</td>
                                <td>{fmt(r.interest)}{r.capped && <span title="Каматата го достигна износот на главнината (чл. 266-а ст. 8)"> ⊘</span>}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {d.events.length > 0 && (
                      <ul className={styles.events}>
                        {d.events.map((e, i) => (
                          <li key={i}>Уплата {fmtDate(e.date)}: {fmt(e.toPrincipal)} за главнина{e.toInterest > 0.005 ? `, ${fmt(e.toInterest)} за камата` : ''}</li>
                        ))}
                      </ul>
                    )}
                    <div className={styles.debtFoot}>
                      Неплатена главнина <strong>{fmt(d.principalRemaining)}</strong> · неплатена камата <strong>{fmt(d.interestRemaining)}</strong>
                      {d.capped && <> · каматата престанала да тече на {fmtDate(d.capped)} (го достигна износот на главнината, чл. 266-а ст. 8)</>}
                    </div>
                  </details>
                ))}
              </>
            )}
          </section>
        )}

        <p className={styles.small}>
          Каматата се пресметува по простата декурзивна метода, без камата на камата: главнина × стапка × денови / 36.500
          (36.600 во престапна година). Денот на уплатата и денот „Пресметај до" не се сметаат. За 03.04–30.06.2020 се применува
          Уредбата за вонредна состојба (реф. + 5 / + 4 п.п.). Пресметката е само за долгови во денари; за долг во странска валута
          стапката е EURIBOR + 10 / + 8 п.п. (чл. 266-а ст. 2). Пресметката е информативна.
        </p>
      </div>
    </CalculatorShell>
  );
}

function Stat({ label, value, strong }) {
  return (
    <div className={strong ? `${styles.stat} ${styles.statStrong}` : styles.stat}>
      <div className={styles.statValue}>{fmt(value)}</div>
      <div className={styles.statLabel}>{label}</div>
    </div>
  );
}

function PasteBox({ text, setText, onApply, onCancel, kind }) {
  return (
    <div className={styles.paste}>
      <textarea
        className={styles.textarea}
        rows={5}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={kind === 'debts'
          ? 'Еден ред = една фактура, на пр. копирано од Excel:\nФактура 12/2025    10.000    15.01.2025\nФактура 31/2025    4.500,50  01.03.2025'
          : 'Еден ред = една уплата:\n31.12.2025    3.000\n15.02.2026    1.500'}
      />
      <div className={styles.pasteActions}>
        <button type="button" className={styles.btnPrimary} onClick={onApply} disabled={!text.trim()}>Додади</button>
        <button type="button" className={styles.link} onClick={onCancel}>Откажи</button>
      </div>
    </div>
  );
}
