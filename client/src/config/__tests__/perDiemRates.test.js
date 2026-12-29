import { PER_DIEM_COUNTRIES, getCountry } from '../perDiemRates';

const amounts = (id) => getCountry(id).places.map((p) => p.amount);

test('155 rows, numbered without gaps, unique ids', () => {
  expect(PER_DIEM_COUNTRIES.map((c) => c.no)).toEqual(Array.from({ length: 155 }, (_, i) => i + 1));
  expect(new Set(PER_DIEM_COUNTRIES.map((c) => c.id)).size).toBe(155);
});

test('every row is well formed, „други/сите места" is last', () => {
  PER_DIEM_COUNTRIES.forEach((c) => {
    expect(['EUR', 'USD', 'GBP', 'CHF', 'AUD', 'CAD']).toContain(c.currency);
    expect(c.places[c.places.length - 1].id).toBe('other');
    expect(new Set(c.places.map((p) => p.id)).size).toBe(c.places.length);
    c.places.forEach((p) => { expect(Number.isInteger(p.amount) && p.amount > 0).toBe(true); expect(p.label).toBeTruthy(); });
  });
});

test.each([
  ['DE', 'EUR', [87]], ['RS', 'EUR', [82, 48]], ['IT', 'EUR', [93, 76]], ['GB', 'GBP', [81, 71]],
  ['CH', 'CHF', [130]], ['CA', 'CAD', [136, 98]], ['NZ', 'AUD', [141]], ['US', 'USD', [118, 123, 106]],
  ['XK', 'EUR', [45]], ['ME', 'EUR', [78]], ['FR', 'EUR', [95, 85]], ['OTHER', 'USD', [90]],
])('%s', (id, currency, list) => {
  expect(getCountry(id).currency).toBe(currency);
  expect(amounts(id)).toEqual(list);
});
