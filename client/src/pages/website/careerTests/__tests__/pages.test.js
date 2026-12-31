import { buildPages, isAnswered, toggleOption } from '../pages';

const pair = (id, section = 'style') => ({ id, kind: 'pair', section });
const single = (id, n = 4) => ({ id, kind: 'single', section: 'practical', options: Array(n).fill('x') });
const multi = { id: 'm', kind: 'multi', section: 'practical', options: Array(7).fill('x'), max: 2, exclusive: [6] };

test('at most 4 pairs or 2 short questions per page, spread evenly, sections never mix, multi stands alone', () => {
  const pages = buildPages([single('a'), single('b'), single('c'), multi, ...'12345'.split('').map((x) => pair(x)), pair('s', 'scenes')]);
  expect(pages.map((p) => p.map((x) => x.id).join(''))).toEqual(['ab', 'c', 'm', '123', '45', 's']);
});
test('multi-select: limit and „none" option', () => {
  expect(toggleOption(multi, undefined, 1)).toEqual([1]);
  expect(toggleOption(multi, [1, 2], 3)).toEqual([1, 2]);
  expect(toggleOption(multi, [1, 2], 6)).toEqual([6]);
  expect(toggleOption(multi, [6], 2)).toEqual([2]);
  expect(isAnswered(multi, [])).toBe(false);
  expect(isAnswered(pair('x'), 0)).toBe(true);
});
