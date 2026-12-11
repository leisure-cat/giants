// Quote checking for /api/chat answers.
const norm = s => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–]/g, '-').replace(/[—]/g, '--').replace(/\s+/g, ' ').trim().toLowerCase();

// Keep inferences as they are; keep a quote only if its English text is word for word in the passage it cites.
export function verify(out, hits, lang) {
  const byId = new Map(hits.map(h => [h.id, h]));
  const parts = [];
  let dropped = 0;
  for (const p of Array.isArray(out?.parts) ? out.parts : []) {
    if (p?.t === 'infer' && typeof p.text === 'string' && p.text.trim()) parts.push({ t: 'infer', text: p.text.trim() });
    else if (p?.t === 'quote') {
      const h = byId.get(p.id), en = typeof p.en === 'string' ? p.en.trim() : '';
      if (h && en.length >= 12 && norm(h.text).includes(norm(en))) {
        parts.push({ t: 'quote', en, zh: lang === 'zh' && typeof p.zh === 'string' ? p.zh.trim() : '', src: h.src, title: h.title, url: h.url, context: h.text });
      } else dropped++;
    }
  }
  if (!parts.length) throw new Error('answer had no usable parts');
  return { parts, dropped };
}
