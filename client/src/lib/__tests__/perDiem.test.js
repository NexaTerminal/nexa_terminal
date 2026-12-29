import { countUnits, calculatePerDiem } from '../perDiem';

const trip = (departure, returnAt, stays, extra = {}) => calculatePerDiem({
  departure, returnAt, stays: stays.map((s) => ({ placeId: 'other', accommodation: 'hotel', ...s })), fx: {}, ...extra,
});
const D = '2027-01-11T08:00';
const at = (h) => new Date(Date.UTC(2027, 0, 11, 8 + h)).toISOString().slice(0, 16);
const de = (acc = 'hotel') => [{ countryId: 'DE', accommodation: acc }];

test.each([[0, 0], [8, 0], [8.5, 0.5], [12, 0.5], [13, 1], [24, 1], [32, 1], [33, 1.5], [40, 1.5], [48, 2]])('%s h', (h, u) => expect(countUnits(h)).toBe(u));
test('reading B', () => { expect(countUnits(40, 'full')).toBe(2); expect(countUnits(34, 'full')).toBe(1.5); });

test('Германија 40 h', () => {
  const r = trip(D, at(40), de());
  expect(r).toMatchObject({ errors: [], hours: 40, units: 1.5, unitsAlt: 2, totals: [{ currency: 'EUR', amount: 65.25 }], totalMkd: null });
  expect(trip(D, at(40), de('hostedFood')).totals[0].amount).toBe(26.1);
  expect(trip(D, at(40), de('none')).totals[0].amount).toBe(130.5);
});
test('denars and the part above the limit', () => {
  const r = trip(D, at(40), de(), { fx: { EUR: 61.485 }, paidMkd: 5000 });
  expect(r.totalMkd).toBe(4011.9);
  expect(r.excessMkd).toBe(988.1);
  expect(trip(D, at(40), de(), { fx: { EUR: 61.485 }, paidMkd: 4000 }).excessMkd).toBe(0);
});
test('short transit joins the next country', () => {
  const r = trip(D, at(72), [{ countryId: 'RS' }, { countryId: 'DE', arrival: at(5) }]);
  expect(r.lines.map((l) => [l.countryId, l.units])).toEqual([['DE', 3]]);
});
test('short last stay joins the previous one', () => {
  const r = trip(D, at(53), [{ countryId: 'DE' }, { countryId: 'RS', arrival: at(48) }]);
  expect(r.lines.map((l) => [l.countryId, l.units])).toEqual([['DE', 2]]);
});
test('every stay 12 h or less: the longest counts for all', () => {
  const r = trip(D, at(22), [{ countryId: 'RS' }, { countryId: 'HU', arrival: at(10) }]);
  expect(r.lines.map((l) => [l.countryId, l.units])).toEqual([['HU', 1]]);
});
test('two countries, 48 h each', () => {
  const r = trip(D, at(96), [{ countryId: 'AT' }, { countryId: 'DE', arrival: at(48) }]);
  expect(r.totals).toEqual([{ currency: 'EUR', amount: 181 }]);
});
test('several countries never give more units than the whole trip', () => {
  const r = trip(D, at(39), [{ countryId: 'AT' }, { countryId: 'DE', arrival: at(13) }, { countryId: 'CH', arrival: at(26) }]);
  expect(r.lines.reduce((s, l) => s + l.units, 0)).toBe(countUnits(39));
});
test('two currencies; one missing rate → no denar total', () => {
  const stays = [{ countryId: 'DE' }, { countryId: 'CH', arrival: at(24) }];
  const r = trip(D, at(48), stays, { fx: { EUR: 61.5 } });
  expect(r.totals.map((t) => t.currency)).toEqual(['EUR', 'CHF']);
  expect(r.totalMkd).toBeNull();
  expect(trip(D, at(48), stays, { fx: { EUR: 61.5, CHF: 66 } }).totalMkd).toBe(43.5 * 61.5 + 65 * 66);
});
test('8 h or less: nothing due, no error', () => {
  expect(trip(D, at(8), de())).toMatchObject({ errors: [], units: 0, lines: [], totals: [], totalMkd: 0 });
});

test('return before departure', () => {
  const r = trip(D, at(-2), de());
  expect(r.errors).toHaveLength(1); expect(r.lines).toEqual([]);
});
test('arrival outside the trip, out of order or missing', () => {
  [at(80), at(-1), ''].forEach((arrival) => {
    const r = trip(D, at(72), [{ countryId: 'RS' }, { countryId: 'DE', arrival }]);
    expect(r.errors.length).toBeGreaterThan(0); expect(r.lines).toEqual([]);
  });
  expect(trip(D, at(72), [{ countryId: 'RS' }, { countryId: 'DE', arrival: at(40) }, { countryId: 'AT', arrival: at(20) }]).errors.length).toBeGreaterThan(0);
});
test('clock change does not shift hours', () => {
  expect(trip('2027-03-27T12:00', '2027-03-28T12:00', de()).hours).toBe(24);
});
test('„над 30 дена" only over 30 days', () => {
  const short = trip(D, at(240), de('trainingLong'));
  expect(short.errors).toHaveLength(1); expect(short.lines).toEqual([]);
  expect(trip(D, at(720), de('trainingLong')).errors).toHaveLength(1);
  expect(trip(D, at(31 * 24), de('trainingLong')).totals[0].amount).toBe(134.85); // 31 × 87 × 5%
});
test('unfinished form: no errors, no result', () => {
  expect(trip('', '', de())).toMatchObject({ errors: [], incomplete: true, lines: [] });
  expect(trip(D, at(40), [{ countryId: '' }])).toMatchObject({ incomplete: true, lines: [] });
});
