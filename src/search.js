// Plain keyword retrieval (BM25) over paragraph chunks. The index is built once per corpus per isolate.
const STOP = new Set('a an the and or but if of to in on at by for with from as is are was were be been being it its this that these those i we you he she they me us our your his her their my not no do does did have has had will would can could should may might than then so such there here what which who whom how why when where all any some more most very just also into over about out up down only own same too s t'.split(' '));
export const tokens = s => (String(s).toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) || [])
  .map(w => w.replace(/'s$/, '')).filter(w => w.length > 1 && !STOP.has(w)).map(stem);
// a very light stemmer: enough for invest/investing/investments to meet
function stem(w) {
  if (w.length > 5 && w.endsWith('ments')) return w.slice(0, -5);
  if (w.length > 4 && w.endsWith('ment')) return w.slice(0, -4);
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

const INDEX = new WeakMap();
function index(corpus) {
  let ix = INDEX.get(corpus);
  if (ix) return ix;
  const df = new Map(), docs = corpus.map(c => {
    const tf = new Map();
    for (const t of tokens(c.text)) tf.set(t, (tf.get(t) || 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) || 0) + 1);
    let len = 0; for (const n of tf.values()) len += n;
    return { tf, len };
  });
  const avg = docs.reduce((s, d) => s + d.len, 0) / docs.length;
  ix = { df, docs, avg, N: docs.length };
  INDEX.set(corpus, ix);
  return ix;
}

export function search(corpus, query, k = 6) {
  const { df, docs, avg, N } = index(corpus);
  const q = [...new Set(tokens(query))].filter(t => df.has(t));
  const K1 = 1.4, B = 0.75;
  const scored = [];
  docs.forEach((d, i) => {
    let s = 0;
    for (const t of q) {
      const f = d.tf.get(t);
      if (!f) continue;
      const idf = Math.log(1 + (N - df.get(t) + 0.5) / (df.get(t) + 0.5));
      s += idf * f * (K1 + 1) / (f + K1 * (1 - B + B * d.len / avg));
    }
    if (s > 0) scored.push([s, i]);
  });
  scored.sort((a, b) => b[0] - a[0]);
  return scored.slice(0, k).map(([, i]) => corpus[i]);
}
