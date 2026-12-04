import { useMemo, useState } from 'react';
import { CalculatorShell, useCalculatorSurface } from './calculatorSurface';
import {
  calculateProfitTax,
  PROFIT_TAX_RATE,
  REPRESENTATION_SHARE,
  DONATIONS_CAP,
  SPONSORSHIP_CAP,
  TOTAL_INCOME_RATE,
} from '../../../lib/profitTax';
import { parseAmount, fmtMoney as fmt } from '../../../lib/moneyInput';
import styles from './Calculator.module.css';

/**
 * Калкулатор за данок на добивка (Закон за данокот на добивка, „Сл. весник" 199/2023).
 * Simple guided version: income statement totals + the common non-recognised
 * expenses (the calculator applies the 90% / 5% / 3% rules), optional base
 * reductions and advances. Everything runs in the browser; nothing is stored.
 */

const NON_RECOGNISED = [
  { key: 'representation', label: 'Репрезентација', hint: `Внесете го целиот износ — ${REPRESENTATION_SHARE}% се непризнаени (чл. 9 т. 8).` },
  { key: 'donations', label: 'Донации', hint: `Признаени до ${DONATIONS_CAP}% од вкупниот приход; разликата е непризнаена (чл. 9 т. 9).` },
  { key: 'sponsorships', label: 'Спонзорства', hint: `Признаени до ${SPONSORSHIP_CAP}% од вкупниот приход (чл. 9 т. 10).` },
  { key: 'fines', label: 'Казни, пенали, казнени камати', hint: 'Парични и даночни казни, пенали, казнени камати за доцнење со јавни давачки (чл. 9 т. 14).' },
  { key: 'unrelated', label: 'Лични / неповрзани трошоци', hint: 'Трошоци што не се поврзани со дејноста, вкл. лични трошоци на сопственикот (чл. 9 т. 1).' },
  { key: 'otherNonRecognised', label: 'Други непризнаени расходи', hint: 'Само непризнаениот дел: надоместоци над законските лимити, кусоци, кало над норматив, трајни отписи на побарувања, камати за патнички автомобили, помалку искажани приходи (чл. 8, 9).' },
];

const REDUCTIONS = [
  { key: 'dividends', label: 'Приходи од дивиденди', hint: 'Од учество во друга домашна фирма, веќе оданочени кај исплатувачот (чл. 18).' },
  { key: 'lossCarryForward', label: 'Пренесена даночна загуба', hint: 'Од последните 3 години, со одобрение од УЈП (чл. 19).' },
  { key: 'reinvested', label: 'Реинвестирана добивка', hint: 'Вложувања од лањската добивка во недвижности, опрема, софтвер, патенти — не во патнички автомобили, мебел и сл. (чл. 28).' },
  { key: 'taxCredit', label: 'Намалување на данокот', hint: 'Се одзема од самиот данок: фискални апарати (чл. 30), данок платен во странство (чл. 37).' },
  { key: 'advancesPaid', label: 'Платени месечни аконтации', hint: 'Збир на аконтациите платени во текот на годината.' },
];

const EMPTY = Object.fromEntries(
  ['income', 'expenses', ...NON_RECOGNISED.map((x) => x.key), ...REDUCTIONS.map((x) => x.key)].map((k) => [k, ''])
);

export default function ProfitTaxCalculator({ surface = 'terminal' }) {
  const [v, setV] = useState(EMPTY);
  const [copied, setCopied] = useState(false);
  const set = (key) => (e) => setV((cur) => ({ ...cur, [key]: e.target.value }));

  const r = useMemo(
    () => calculateProfitTax(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, parseAmount(x)]))),
    [v]
  );
  const hasInput = r.income > 0 || r.expenses > 0;
  const ui = useCalculatorSurface({
    surface,
    toolId: 'danok-na-dobivka',
    version: 1,
    getInputs: () => v,
    applyInputs: (x) => setV((cur) => ({ ...cur, ...Object.fromEntries(Object.entries(x).filter(([k]) => k in EMPTY)) })),
    hasInput,
  });
  const nrByKey = Object.fromEntries(r.nonRecognised.map((x) => [x.key === 'other' ? 'otherNonRecognised' : x.key, x]));

  const steps = [
    ['Вкупни приходи', r.income],
    ['− Вкупни расходи', r.expenses],
    ['= Финансиски резултат', r.result, true],
    ['+ Непризнаени расходи', r.nonRecognisedTotal],
    ['= Основа пред намалувања', r.baseBefore, true],
    ...r.reductions.filter((x) => x.used > 0).map((x) => [`− ${x.label}`, x.used]),
    ['= Даночна основа', r.base, true],
    [`Данок ${PROFIT_TAX_RATE}%`, r.taxComputed],
    ...(r.creditUsed > 0 ? [['− Намалување на данокот', r.creditUsed]] : []),
    ['= Данок на добивка', r.tax, true],
    ...(r.advancesPaid > 0 ? [['− Платени аконтации', r.advancesPaid], [r.balance >= 0 ? '= За доплата' : '= Повеќе платено', Math.abs(r.balance), true]] : []),
  ];

  const copySummary = async () => {
    const lines = ['Пресметка на данок на добивка (Закон за данокот на добивка, „Сл. весник на РСМ" 199/2023)', ''];
    steps.forEach(([label, amount]) => lines.push(`${label}: ${fmt(amount)} ден.`));
    const nr = r.nonRecognised.filter((x) => x.amount > 0);
    if (nr.length) {
      lines.push('', 'Непризнаени расходи:');
      nr.forEach((x) => lines.push(`  ${x.label} (${x.ref}): ${fmt(x.amount)} ден.`));
    }
    if (r.tax > 0) lines.push('', `Месечна аконтација за наредната година: околу ${fmt(r.monthlyAdvance)} ден.`);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked */ }
  };

  const unusedReductions = r.reductions.filter((x) => x.claimed > x.used + 0.005);

  return (
    <CalculatorShell surface={surface} toolId="danok-na-dobivka">
      <div className={styles.page}>
        {!ui.isPublic && (
          <div>
            <div className={styles.eyebrow}>Калкулатори</div>
            <h1 className={styles.title}>Данок на добивка</h1>
            <p className={styles.lead}>
              Годишна пресметка на данокот на добивка ({PROFIT_TAX_RATE}%) според Законот за данокот на добивка. Внесете ги
              приходите и расходите од Билансот на успех и трошоците што законот не ги признава — калкулаторот ги применува
              правилата за {REPRESENTATION_SHARE}% репрезентација, {DONATIONS_CAP}% донации и {SPONSORSHIP_CAP}% спонзорства.
            </p>
          </div>
        )}
        {ui.restored && <div className={styles.restored}>Вашата пресметка е вратена од јавната страница — сега можете да ја испечатите или зачувате како PDF.</div>}

        {/* ── Income statement ── */}
        <section className={styles.panel}>
          <h2 className={styles.panelHead}>Биланс на успех</h2>
          <div className={styles.row2}>
            <label className={styles.field}>
              <span className={styles.label}>Вкупни приходи (ден.)</span>
              <input className={styles.input} inputMode="decimal" placeholder="на пр. 12.500.000" value={v.income} onChange={set('income')} />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Вкупни расходи (ден.)</span>
              <input className={styles.input} inputMode="decimal" placeholder="на пр. 10.800.000" value={v.expenses} onChange={set('expenses')} />
            </label>
          </div>
          <span className={styles.hint}>Сите расходи како што се книжени, вклучително и непризнаените подолу.</span>
        </section>

        {/* ── Non-recognised expenses ── */}
        <section className={styles.panel}>
          <h2 className={styles.panelHead}>Непризнаени расходи <span className={styles.muted}>(ако има)</span></h2>
          {NON_RECOGNISED.map((f) => (
            <div key={f.key} className={styles.amountRow}>
              <div className={styles.field}>
                <span className={styles.label}>{f.label}</span>
                <span className={styles.hint}>{f.hint}</span>
              </div>
              <input className={styles.input} inputMode="decimal" placeholder="0" value={v[f.key]} onChange={set(f.key)} />
              <span className={styles.amountOut}>
                {nrByKey[f.key]?.booked > 0 ? `+ ${fmt(nrByKey[f.key].amount)}` : ''}
              </span>
            </div>
          ))}
        </section>

        {/* ── Reductions & advances ── */}
        <details className={`${styles.panel} ${styles.panelDetails}`}>
          <summary className={styles.detailsSummary}>Намалувања на основата и аконтации <span className={styles.muted}>(опционално)</span></summary>
          {REDUCTIONS.map((f) => (
            <div key={f.key} className={styles.amountRow}>
              <div className={styles.field}>
                <span className={styles.label}>{f.label}</span>
                <span className={styles.hint}>{f.hint}</span>
              </div>
              <input className={styles.input} inputMode="decimal" placeholder="0" value={v[f.key]} onChange={set(f.key)} />
              <span className={styles.amountOut} />
            </div>
          ))}
        </details>

        {/* ── Result ── */}
        {hasInput && (
          <section className={styles.panel}>
            <div className={styles.panelHeadRow}>
              <h2 className={styles.panelHead}>Резултат</h2>
              <div className={`${styles.actions} ${styles.noPrint}`}>
                <button type="button" className={styles.link} onClick={copySummary}>{copied ? 'Копирано ✓' : 'Копирај пресметка'}</button>
                <button type="button" className={styles.btnPrimary} onClick={ui.onPrint}>{ui.printLabel}</button>
              </div>
            </div>

            <div className={styles.stats}>
              <Stat label="Даночна основа" value={r.base} />
              <Stat label={`Данок на добивка (${PROFIT_TAX_RATE}%)`} value={r.tax} strong />
              {r.advancesPaid > 0
                ? <Stat label={r.balance >= 0 ? 'За доплата' : 'Повеќе платено'} value={Math.abs(r.balance)} />
                : <Stat label="Месечна аконтација (наредна год.)" value={r.monthlyAdvance} />}
            </div>

            <table className={styles.calc}>
              <tbody>
                {steps.map(([label, amount], idx) => (
                  <tr key={idx} className={steps[idx][2] ? styles.stepTotal : undefined}>
                    <td>{label}</td>
                    <td>{fmt(amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {r.taxLoss > 0 && (
              <div className={styles.warning}>
                Даночна загуба од {fmt(r.taxLoss)} ден. (загубата намалена за непризнаените расходи). Може да се пренесе на
                добивката во наредните најмногу 3 години, со одобрение од УЈП — барањето се поднесува до 31 март наредната година (чл. 19).
              </div>
            )}
            {unusedReductions.length > 0 && (
              <div className={styles.warning}>
                Дел од намалувањата не е искористен бидејќи основата падна на нула: {unusedReductions.map((x) => `${x.label} (${fmt(x.claimed - x.used)} ден.)`).join(', ')}.
              </div>
            )}
            {r.smallCompany?.regime === 'exempt' && (
              <div className={styles.warning}>
                Вкупниот приход е до 3.000.000 ден. Ако фирмата е микро или мал трговец (и не е банка, финансиска, осигурителна
                или фирма за игри на среќа), таа е ослободена од годишен данок на вкупен приход и поднесува образец ДБ-ВП (чл. 31–32).
              </div>
            )}
            {r.smallCompany?.regime === 'option' && (
              <div className={styles.warning}>
                Вкупниот приход е меѓу 3 и 6 милиони ден. Ако фирмата е микро или мал трговец, може да избере годишен данок на
                вкупен приход од {TOTAL_INCOME_RATE}% = <strong>{fmt(r.smallCompany.totalIncomeTax)} ден.</strong> наместо
                данок на добивка од <strong>{fmt(r.tax)} ден.</strong> Изборот важи 3 години (чл. 31, 33–34).
              </div>
            )}

            <ul className={styles.events}>
              <li>Данокот се утврдува со образецот „ДБ – даночен биланс" во рокот за поднесување на годишната сметка (чл. 39).</li>
              <li>Разликата меѓу платените аконтации и пресметаниот данок се уплаќа во рок од 30 дена по тој рок; повеќе платеното може да се бара назад (чл. 41).</li>
              {r.tax > 0 && (
                <li>
                  Месечна аконтација за наредната година: околу <strong>{fmt(r.monthlyAdvance)} ден.</strong> (1/12 од данокот, зголемена
                  за порастот на цените на мало), се плаќа до 15-ти во месецот за претходниот месец (чл. 40).
                </li>
              )}
            </ul>
          </section>
        )}

        <p className={styles.small}>
          Поедноставена пресметка според Законот за данокот на добивка („Сл. весник на РСМ" 199/2023 — последната верзија
          објавена од УЈП). Не ги опфаќа сите ставки од образецот ДБ (на пр. трансферни цени, задршка на данок за странски
          лица, технолошки индустриски развојни зони). Пресметката е информативна.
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
