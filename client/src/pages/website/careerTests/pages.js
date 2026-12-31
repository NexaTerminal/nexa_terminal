/** Which questions share a page: up to 4 pairs or 2 short questions of one section, spread evenly; long lists stand alone. */
export function buildPages(questions) {
  const solo = (x) => x.kind === 'multi' || (x.options && x.options.length > 5);
  const runs = [];
  for (const q of questions) {
    const run = runs[runs.length - 1];
    if (run && !solo(q) && !solo(run[0]) && run[0].section === q.section && run[0].kind === q.kind) run.push(q);
    else runs.push([q]);
  }
  return runs.flatMap((run) => {
    const count = Math.ceil(run.length / (run[0].kind === 'pair' ? 4 : 2));
    const pages = []; let at = 0;
    for (let i = 0; i < count; i++) { const n = Math.ceil((run.length - at) / (count - i)); pages.push(run.slice(at, at + n)); at += n; }
    return pages;
  });
}

/** Multi-select: „none of these" stands alone, otherwise up to `max`. */
export function toggleOption(q, current = [], i) {
  if (current.includes(i)) return current.filter((x) => x !== i);
  if (q.exclusive.includes(i)) return [i];
  const kept = current.filter((x) => !q.exclusive.includes(x));
  return kept.length >= q.max ? kept : [...kept, i];
}

export const isAnswered = (q, v) => (q.kind === 'multi' ? Array.isArray(v) && v.length > 0 : v !== undefined);
