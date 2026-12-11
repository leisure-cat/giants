// Retrieval and quote checking, without calling the model.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { search } from '../src/search.js';
import { verify } from '../src/verify.js';
import { asJsonTurn } from '../src/history.js';

const corpus = JSON.parse(readFileSync(new URL('../src/corpus/buffett.json', import.meta.url)));
const top = (q, k = 6) => search(corpus, q, k).map(c => c.src);

assert.ok(top('Mr. Market fluctuations Graham serve guide').includes('1987'), 'Mr. Market -> 1987');
assert.ok(top('derivatives weapons mass destruction').includes('2002'), 'derivatives -> 2002');
assert.ok(top("See's Candies pricing power Blue Chip").some(s => ['1991', '2007', '1983', '2014', '2019'].includes(s)), "See's");
assert.ok(top('Charlie Munger died architect').includes('2023'), 'Charlie -> 2023');

const hits = search(corpus, 'Mr. Market serve guide', 6);
const h = hits.find(x => x.text.includes('Mr. Market is there to serve you'));
const out = verify({ parts: [
  { t: 'infer', text: '市场是拿来用的。' },
  { t: 'quote', id: h.id, en: 'Mr. Market is there to serve you, not to guide you.', zh: '市场先生是来为你服务的，不是来给你指路的。' },
  { t: 'quote', id: h.id, en: 'Mr. Market is always right and you should follow him.' },
  { t: 'quote', id: 'nope#1', en: 'Mr. Market is there to serve you, not to guide you.' }
] }, hits, 'zh');
assert.equal(out.parts.length, 2);
assert.equal(out.dropped, 2);
assert.equal(out.parts[1].url, 'https://www.berkshirehathaway.com/letters/1987.html');
assert.throws(() => verify({ parts: [] }, hits, 'zh'));
// earlier answers are always sent back as JSON turns
assert.deepEqual(JSON.parse(asJsonTurn('plain words')), { parts: [{ t: 'infer', text: 'plain words' }] });
assert.deepEqual(JSON.parse(asJsonTurn('{"parts":[{"t":"quote","id":"1987#46","en":"x"}]}')).parts[0].t, 'quote');
console.log('search + verify + history ok');
