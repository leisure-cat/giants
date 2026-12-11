// Giants · 巨人肩上：静态页面 + 一个接口
//   POST /api/chat  和馆里的人物对话（DeepSeek）。先在他的原文里检索，再生成回答；
//   回答里的“原话”必须能在检索到的原文段落里逐字找到，找不到的删掉并告诉读者。
import BUFFETT from './corpus/buffett.json';
import { search } from './search.js';
import { PERSONAS } from './personas.js';
import { verify } from './verify.js';
import { asJsonTurn } from './history.js';

const CORPORA = { buffett: BUFFETT };
const MODEL = 'deepseek-flash';          // same model and endpoint as the tabletop site's /api/pick
const TOP_K = 6;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/chat' && req.method === 'POST') return chat(req, env);
    // whether the conversation is connected, so pages can say "coming soon" instead of failing
    if (url.pathname === '/api/status') return Response.json({ chat: !!env.DEEPSEEK_API_KEY }, { headers: { 'cache-control': 'no-store' } });
    return Response.json({ error: 'Not found' }, { status: 404 });
  }
};

const fail = (status, zh, en) => Response.json({ error: { zh, en } }, { status });

async function chat(req, env) {
  const { success } = await env.CHAT_LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'local' });
  if (!success) return fail(429, '问得有点快，请过一分钟再问。', 'Too many questions. Please wait a minute.');
  let body;
  try { body = await req.json(); } catch { return fail(400, '请求格式不对。', 'Bad request.'); }
  const persona = PERSONAS[body?.person], corpus = CORPORA[body?.person];
  if (!persona || !corpus) return fail(400, '这座馆还没有开放对话。', 'This hall has no conversation yet.');
  const lang = body.lang === 'en' ? 'en' : 'zh';
  const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-8)
    .filter(m => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.role === 'assistant' ? asJsonTurn(m.content) : m.content.slice(0, 1200) }));
  const question = msgs.at(-1);
  if (!question || question.role !== 'user' || !question.content.trim() || question.content.length > 600)
    return fail(400, '先写下你的问题（600 字以内）。', 'Write your question first (600 characters max).');
  if (!env.DEEPSEEK_API_KEY) {
    console.log('chat: DEEPSEEK_API_KEY is not set');
    return fail(503, '对话服务还没有配置好密钥。', 'The conversation service has no API key configured.');
  }

  try {
    // 1) the question (often Chinese) -> English keywords, because the letters are in English
    const recent = msgs.filter(m => m.role === 'user').slice(-2).map(m => m.content).join('\n');
    const kw = await deepseek(env, [
      { role: 'system', content: persona.keywordPrompt },
      { role: 'user', content: recent }
    ], 200, 20000);
    const keywords = Array.isArray(kw.keywords) ? kw.keywords.filter(k => typeof k === 'string').slice(0, 14) : [];
    const hits = search(corpus, keywords.join(' ') + ' ' + recent, TOP_K);

    // 2) the answer, citing only the retrieved passages
    const sources = hits.map(h => `[${h.id}] (${h.title})\n${h.text}`).join('\n\n');
    const out = await deepseek(env, [
      { role: 'system', content: persona.answerPrompt(lang, sources) },
      ...msgs
    ], 1100, 40000);
    return Response.json(verify(out, hits, lang));
  } catch (e) {
    console.log('chat: failed', String(e).slice(0, 300));
    return fail(502, '他暂时没法回答，请稍后再试。', 'He cannot answer right now. Please try again shortly.');
  }
}

async function deepseek(env, messages, maxTokens, timeoutMs) {
  const r = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'content-type': 'application/json', authorization: `Bearer ${env.DEEPSEEK_API_KEY}` },
    body: JSON.stringify({ model: MODEL, messages, max_tokens: maxTokens, temperature: 0.5, thinking: { type: 'disabled' }, response_format: { type: 'json_object' } })
  });
  if (!r.ok) throw new Error(`DeepSeek HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
  const choice = (await r.json()).choices?.[0];
  const text = choice?.message?.content || '';
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error(`DeepSeek returned no JSON (finish_reason ${choice?.finish_reason}): ${text.slice(0, 200)}`);
  return JSON.parse(m[0]);
}
