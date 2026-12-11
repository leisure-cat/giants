// Earlier answers go back to the model in the same JSON shape it is asked to produce. In JSON mode,
// plain-text assistant turns in the history made DeepSeek return empty content from the third turn on.
export function asJsonTurn(content) {
  try {
    const j = JSON.parse(content);
    if (Array.isArray(j?.parts)) return JSON.stringify({ parts: j.parts.slice(0, 8) }).slice(0, 2400);
  } catch {}
  return JSON.stringify({ parts: [{ t: 'infer', text: String(content).slice(0, 1200) }] });
}
