// The conversation with him, used by the hall's chat section and by /buffett/talk/.
// Before the API key is configured the box says the conversation is coming, instead of failing.
import { t, esc } from '../assets/lang.js';
const $ = id => document.getElementById(id);

// the passage with the quoted words highlighted (exact match only)
function markQuote(ctx, q) {
  const i = ctx.indexOf(q);
  return i < 0 ? esc(ctx) : esc(ctx.slice(0, i)) + '<mark>' + esc(q) + '</mark>' + esc(ctx.slice(i + q.length));
}

export async function initChat() {
  const STARTERS = [
    { zh: '普通人该怎么开始投资？', en: 'How should an ordinary person start investing?' },
    { zh: '你怎么看待自己犯过的错？', en: 'How do you think about your mistakes?' },
    { zh: '现在 AI 股这么热，你会买吗？', en: 'AI stocks are hot right now. Would you buy?' }
  ];
  $('starters').innerHTML = STARTERS.map(s => `<button type="button" class="starter" data-ask-zh="${esc(s.zh)}" data-ask-en="${esc(s.en)}">${t(esc(s.zh), esc(s.en))}</button>`).join('');
  const history = [];
  const lang = () => document.documentElement.dataset.lang;

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ask-zh]');
    if (!b) return;
    $('question').value = b.dataset[lang() === 'en' ? 'askEn' : 'askZh'];
    $('chat').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => $('question').focus({ preventScroll: true }), 450);
  });

  function bubbleMe(text) {
    const d = document.createElement('div');
    d.className = 'msg me'; d.textContent = text;
    $('log').appendChild(d);
  }
  function renderAnswer(res) {
    const d = document.createElement('div');
    d.className = 'msg him';
    d.innerHTML = res.parts.map(p => p.t === 'quote'
      ? `<figure class="said">${p.zh ? `<blockquote class="i18n" lang="en">${esc(p.en)}</blockquote><blockquote class="i18n" lang="zh-CN">${esc(p.zh)}</blockquote>` : `<blockquote lang="en">${esc(p.en)}</blockquote>`}
          <details><summary>${t('原话', 'His words')} · ${esc(p.title.split(' / ')[lang() === 'en' ? 1 : 0] || p.title)} <span class="open">${t('', 'show context')}</span></summary>
            <p class="ctx i18n" lang="en">${markQuote(p.context, p.en)}</p>
            <a href="${p.url}" target="_blank" rel="noopener">${t('在伯克希尔官网打开原信', 'Open the original on berkshirehathaway.com')}</a></details></figure>`
      : `<p class="infer">${esc(p.text)}</p>`).join('') +
      `<p class="legend-mini">${t('虚线部分为按他思路的推断，不是原话', 'Dashed text is inference, not his words')}</p>` +
      (res.dropped ? `<p class="dropped">${t(`有 ${res.dropped} 条引文没能在原信里逐字找到，已经删去。`, `${res.dropped} quotation(s) could not be found word for word in the letters and were removed.`)}</p>` : '');
    // opening the context scrolls it to the quoted words
    d.querySelectorAll('.said details').forEach(det => det.addEventListener('toggle', () => {
      const m = det.querySelector('mark'), box = det.querySelector('.ctx');
      if (det.open && m) box.scrollTop = m.offsetTop - box.offsetTop - 24;
    }));
    $('log').appendChild(d);
    return d;
  }
  $('ask').addEventListener('submit', async e => {
    e.preventDefault();
    const text = $('question').value.trim();
    if (!text || $('send').disabled) return;
    bubbleMe(text);
    history.push({ role: 'user', content: text });
    $('question').value = '';
    $('send').disabled = true;
    const wait = document.createElement('div');
    wait.className = 'msg him wait'; wait.innerHTML = t('他在翻信……', 'Leafing through the letters…');
    $('log').appendChild(wait);
    wait.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ person: 'buffett', lang: lang(), messages: history.slice(-8) }) });
      const res = await r.json();
      wait.remove();
      if (!r.ok) throw res.error || { zh: '出了点问题，请稍后再试。', en: 'Something went wrong. Please try again.' };
      const el = renderAnswer(res);
      history.push({ role: 'assistant', content: JSON.stringify({ parts: res.parts.map(p => p.t === 'quote' ? { t: 'quote', id: `${p.src}`, en: p.en } : { t: 'infer', text: p.text }) }) });
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (err) {
      wait.remove();
      history.pop();
      const d = document.createElement('div');
      d.className = 'msg error'; d.setAttribute('role', 'alert');
      d.innerHTML = err?.zh ? t(esc(err.zh), esc(err.en)) : t('连不上服务器，请检查网络后再试。', 'Could not reach the server. Check your connection and try again.');
      $('log').appendChild(d);
      $('question').value = text;
    } finally {
      $('send').disabled = false;
    }
  });
  $('question').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('ask').requestSubmit(); } });

  // is the conversation connected yet?
  let ready = false;
  try { ready = (await fetch('/api/status').then(r => r.json())).chat === true; } catch {}
  if (!ready) {
    $('ask').classList.add('pending');
    $('question').disabled = true; $('send').disabled = true;
    $('ask').insertAdjacentHTML('beforebegin', `<p class="pending-note" role="status">${t('对话即将接入。现在可以先读他的信和语录，接入后这里就能直接问他。', 'The conversation is being connected. Read his letters and quotes for now; you will be able to ask him here soon.')}</p>`);
  }
  return ready;
}
