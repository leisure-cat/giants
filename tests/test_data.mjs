// Data checks: every quote marked as coming from a letter must appear word for word in that letter,
// and the performance table must match the figures Berkshire published.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url)));
const corpus = read('src/corpus/buffett.json');
const { quotes, disputed } = read('public/buffett/data/quotes.json');
const letters = read('public/buffett/data/letters.json');
const perf = read('public/buffett/data/performance.json');
const timeline = read('public/buffett/data/timeline.json');
const people = read('public/people.json');

const norm = s => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const bySrc = new Map();
for (const c of corpus) bySrc.set(c.src, (bySrc.get(c.src) || '') + ' ' + c.text);

let n = 0;
for (const q of quotes) {
  const text = bySrc.get(q.src);
  assert.ok(text, `${q.id}: source ${q.src} is not in the corpus`);
  assert.ok(norm(text).includes(norm(q.en)), `${q.id}: not found word for word in ${q.src}`);
  assert.ok(q.zh && q.topics.length, `${q.id}: needs zh and topics`);
  n++;
}
for (const d of disputed) {
  assert.ok(['doubtful', 'misdated'].includes(d.status) && d.note.zh && d.note.en, d.id);
  if (d.see) assert.ok(quotes.some(q => q.id === d.see), `${d.id}: see ${d.see}`);
}
assert.ok(n + disputed.length >= 30, 'at least 30 quotes');

// letter guide excerpts are verbatim too
for (const l of letters.letters) for (const ex of l.guide?.excerpts || []) {
  assert.ok(norm(bySrc.get(l.key) || '').includes(norm(ex.en)), `guide ${l.key}: excerpt not verbatim: ${ex.en.slice(0, 60)}`);
}
// every quote / timeline source key resolves to a letter entry with a link
const keys = new Map(letters.letters.map(l => [l.key, l]));
for (const q of quotes) assert.ok(keys.get(q.src)?.url, `${q.id}: no letter link for ${q.src}`);
for (const t of timeline.events) assert.ok(t.source?.url && t.zh && t.en, `timeline ${t.date}`);
// comic speech bubbles are his real words, word for word
const comic = read('public/buffett/data/comic.json');
for (const ep of comic.episodes) for (const pn of ep.panels || []) {
  if (pn.bubble) assert.ok(norm(bySrc.get(pn.bubble.src || ep.source.key) || '').includes(norm(pn.bubble.en)), `comic ${ep.id}: bubble not verbatim: ${pn.bubble.en}`);
  if (pn.bubble) assert.ok(keys.get(pn.bubble.src || ep.source.key)?.url, `comic ${ep.id}: no letter link`);
  assert.ok([...pn.caption.zh].length <= 25, `comic ${ep.id}: caption over 25 characters: ${pn.caption.zh}`);
}

// performance: 61 years, compounded result within 0.5% of Berkshire's published overall gain (rounding of yearly figures)
assert.equal(perf.years.length, 61);
const total = perf.years.reduce((m, y) => m * (1 + y.mkt / 100), 1);
assert.ok(Math.abs((total - 1) * 100 / 6099294 - 1) < 0.005, 'market overall gain');
assert.ok(people.people.some(p => p.id === 'buffett' && p.status === 'open'));
for (const f of people.floors) for (const id of f.people || []) assert.ok(people.people.some(p => p.id === id), `floor ${f.id}: unknown person ${id}`);
console.log(`data ok: ${n} verified quotes, ${disputed.length} disputed, ${letters.letters.length} letters, ${timeline.events.length} events`);
