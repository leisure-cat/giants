import { initLang, t, esc } from '../assets/lang.js';

initLang(document.getElementById('lang'));
const $ = id => document.getElementById(id);
const [PERF, LETTERS, QUOTES, LIFE] = await Promise.all(
  ['performance', 'letters', 'quotes', 'timeline'].map(n => fetch(`data/${n}.json`).then(r => r.json())));
const LETTER = new Map(LETTERS.letters.map(l => [l.key, l]));
const fmtPct = v => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%';
const srcLabel = key => {
  const l = LETTER.get(key);
  if (l?.extra) return { zh: `${key} ${l.title.zh}`, en: `${l.title.en}, ${key}` };
  return { zh: `${key} 致股东信`, en: `${key} letter` };
};
const askBtn = q => q ? `<button class="askbtn" type="button" data-ask-zh="${esc(q.zh)}" data-ask-en="${esc(q.en)}">${t('问问他', 'Ask him')}</button>` : '';

/* ---------- the compounding scroll ---------- */
// Annual figures from Berkshire's own table; $1 at the end of 1964 compounded year by year.
const ACQ = [
  { y: 1967, zh: '国民保险', en: 'National Indemnity' },
  { y: 1972, zh: '喜诗糖果', en: "See's Candies" },
  { y: 1973, zh: '华盛顿邮报', en: 'Washington Post' },
  { y: 1976, zh: 'GEICO', en: 'GEICO' },
  { y: 1983, zh: '内布拉斯加家具城', en: 'Nebraska Furniture Mart' },
  { y: 1988, zh: '可口可乐', en: 'Coca-Cola' },
  { y: 2009, zh: 'BNSF 铁路', en: 'BNSF' },
  { y: 2016, zh: '苹果', en: 'Apple' }
];
const MARK = [
  { y: 1965, zh: '接手伯克希尔', en: 'Takes control' },
  { y: 2008, zh: '金融危机', en: 'Financial crisis' },
  { y: 2023, zh: '芒格去世', en: 'Munger dies' }
];
{
  const Y = PERF.years;
  let m = 1, b = 1, s = 1;
  const pts = [{ y: 1964, m, b, s }];
  for (const r of Y) { m *= 1 + r.mkt / 100; s *= 1 + r.sp / 100; if (r.book != null) b *= 1 + r.book / 100; pts.push({ y: r.y, m, s, b: r.book != null ? b : null }); }
  const narrow = innerWidth < 640;
  const COL = narrow ? 34 : 44, H = narrow ? 300 : 380, TOP = 64, BOT = 34, LEFT = 18, RIGHT = 90;
  const W = LEFT + (pts.length - 1) * COL + RIGHT;
  const MAXL = 5;   // log10 of $100,000
  const x = yr => LEFT + (yr - 1964) * COL;
  const y = v => TOP + (H - TOP - BOT) * (1 - Math.log10(v) / MAXL);
  const path = key => pts.filter(p => p[key] != null).map((p, i) => `${i ? 'L' : 'M'}${x(p.y).toFixed(1)},${y(p[key]).toFixed(1)}`).join('');
  const grid = [1, 10, 100, 1000, 10000, 100000];
  const last = pts.at(-1);
  const usd = pct => '$' + Math.round(1 + pct / 100).toLocaleString('en-US');
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="chartDesc">
    <desc id="chartDesc">Value of $1 invested at the end of 1964 in Berkshire Hathaway stock and in the S&amp;P 500, 1965 to 2025, log scale.</desc>
    ${grid.map(g => `<line x1="0" x2="${W}" y1="${y(g)}" y2="${y(g)}" stroke="#cbbd9c" stroke-width="1" ${g === 1 ? '' : 'stroke-dasharray="2 4"'}/>`).join('')}
    ${[1970, 1980, 1990, 2000, 2010, 2020].map(d => `<line x1="${x(d)}" x2="${x(d)}" y1="${TOP - 10}" y2="${H - BOT}" stroke="#cbbd9c" stroke-width="1"/>`).join('')}
    <g class="cols">${Y.map(r => `<rect data-y="${r.y}" x="${x(r.y) - COL / 2}" y="0" width="${COL}" height="${H - BOT}" fill="transparent"/>`).join('')}</g>
    <rect class="hl" x="0" y="0" width="${COL}" height="${H - BOT}" fill="#1b2a4a" opacity="0"/>
    <path d="${path('s')}" fill="none" stroke="#8b8676" stroke-width="1.6"/>
    <path d="${path('b')}" fill="none" stroke="#1b2a4a" stroke-width="1.4" stroke-dasharray="1 3.5" stroke-linecap="round"/>
    <path class="mline" d="${path('m')}" fill="none" stroke="#1b2a4a" stroke-width="2.6" stroke-linejoin="round"/>
    ${MARK.map(a => { const p = pts.find(q => q.y === a.y); return `<g class="mark"><line x1="${x(a.y)}" x2="${x(a.y)}" y1="${y(p.m) + 8}" y2="${H - BOT}" stroke="#1b2a4a" stroke-width="1" stroke-dasharray="1 2"/></g>`; }).join('')}
    ${ACQ.map((a, i) => { const p = pts.find(q => q.y === a.y), ly = y(p.m) - 18 - (i % 2) * 18; return `<g class="acq"><line x1="${x(a.y)}" x2="${x(a.y)}" y1="${ly + 4}" y2="${y(p.m) - 5}" stroke="#c4161c" stroke-width="1"/><circle cx="${x(a.y)}" cy="${y(p.m)}" r="4.5" fill="#c4161c" stroke="#f3ecdc" stroke-width="1.5"/></g>`; }).join('')}
    <circle cx="${x(last.y)}" cy="${y(last.m)}" r="5" fill="#1b2a4a"/>
  </svg>`;
  // labels are HTML so they follow the language switch
  const labels = ACQ.map((a, i) => { const p = pts.find(q => q.y === a.y); return `<span class="alab" style="left:${x(a.y)}px;top:${y(p.m) - 30 - (i % 2) * 18}px">${t(a.zh, a.en)}</span>`; }).join('') +
    MARK.map(a => `<span class="mlab" style="left:${x(a.y)}px;top:${H - BOT - 18}px">${t(a.zh, a.en)}</span>`).join('') +
    // endpoint labels use Berkshire's published overall gains, the same figures as the text above
    `<span class="endlab" style="left:${x(last.y) + 10}px;top:${y(last.m) - 10}px">${usd(PERF.official.market_overall_pct)}</span>` +
    `<span class="endlab sp" style="left:${x(last.y) + 10}px;top:${y(last.s) - 10}px">${usd(PERF.official.sp_overall_pct)}</span>`;
  const years = `<div class="years" style="width:${W}px">${Y.map(r => `<button type="button" class="yr${r.y % 5 === 0 ? ' five' : ''}" style="left:${x(r.y) - COL / 2}px;width:${COL}px" data-year="${r.y}" aria-label="${r.y}">${r.y % 5 === 0 ? r.y : "'" + String(r.y).slice(2)}</button>`).join('')}</div>`;
  $('chart').innerHTML = `<div class="plot" style="width:${W}px;height:${H}px">${svg}${labels}</div>${years}`;
  $('yaxis').innerHTML = grid.map(g => `<span style="top:${y(g)}px">$${g.toLocaleString('en-US')}</span>`).join('');

  $('scrollLede').innerHTML = t(
    `1964 年底投进伯克希尔股票的 1 美元，到 2025 年底约值 <b class="num">${usd(PERF.official.market_overall_pct)}</b>；同样 1 美元投进标普 500，约值 <b class="num">${usd(PERF.official.sp_overall_pct)}</b>。横向拖动长卷，点任意年份，打开那一年的信。`,
    `A dollar put into Berkshire stock at the end of 1964 was worth about <b class="num">${usd(PERF.official.market_overall_pct)}</b> by the end of 2025; the same dollar in the S&amp;P 500, about <b class="num">${usd(PERF.official.sp_overall_pct)}</b>. Drag the scroll sideways and tap any year to open that year's letter.`);
  $('perfNote').innerHTML = t(
    `数据：伯克希尔 2025 年股东信与 2018 年股东信中的“伯克希尔与标普 500 表现对比”表。官方公布的 1964–2025 年累计涨幅为每股市值 6,099,294%、标普 500 46,061%，文中和曲线末端的金额由此换算。曲线按每年四舍五入后的百分比逐年连乘，末端与官方数字略有出入。1965、1966 年为截至 9 月 30 日的财年，1967 年为 15 个月。伯克希尔为税后，标普 500 为税前。`,
    `Data: the "Berkshire's Performance vs. the S&amp;P 500" tables in the 2025 and 2018 letters. Berkshire reports overall gains for 1964–2025 of 6,099,294% (market value per share) and 46,061% (S&amp;P 500); the dollar figures come from those. The curves compound the rounded yearly percentages, so their endpoints differ slightly. 1965 and 1966 are years ended 9/30; 1967 is 15 months. Berkshire figures are after tax, the S&amp;P 500's before tax.`) +
    ` <a href="${PERF.source.market}">2025</a> · <a href="${PERF.source.book}">2018</a>`;

  const byYear = new Map(Y.map(r => [r.y, r]));
  const hl = $('chart').querySelector('.hl');
  function readout(yr) {
    const r = byYear.get(yr);
    hl.setAttribute('x', x(yr) - COL / 2); hl.setAttribute('opacity', '.07');
    $('readout').innerHTML = `<span class="ry">${yr}</span>
      <span>${t('每股市值', 'Market value')} <b class="num">${fmtPct(r.mkt)}</b></span>
      <span>${t('账面价值', 'Book value')} <b class="num">${fmtPct(r.book)}</b></span>
      <span>${t('标普 500', 'S&amp;P 500')} <b class="num">${fmtPct(r.sp)}</b></span>`;
  }
  readout(2025);
  const chart = $('chart');
  chart.addEventListener('pointerover', e => { const yr = +(e.target.dataset?.y || e.target.dataset?.year); if (yr) readout(yr); });
  chart.addEventListener('focusin', e => { const yr = +e.target.dataset?.year; if (yr) readout(yr); });
  chart.addEventListener('click', e => { const yr = +(e.target.closest('[data-year]')?.dataset.year || e.target.dataset?.y); if (yr) openLetter(String(yr), true); });
  // the one orchestrated moment: the line draws itself as the scroll unrolls
  const line = chart.querySelector('.mline'), len = line.getTotalLength();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
    requestAnimationFrame(() => { line.style.transition = 'stroke-dashoffset 2.4s cubic-bezier(.4,0,.2,1)'; line.style.strokeDashoffset = 0; });
    // the scroll unrolls with the line, until the reader takes over
    const t0 = performance.now(), max = chart.scrollWidth - chart.clientWidth;
    let stop = max <= 0;
    for (const ev of ['pointerdown', 'wheel', 'touchstart', 'keydown']) chart.addEventListener(ev, () => { stop = true; }, { once: true, passive: true });
    const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    const roll = now => {
      if (stop) return;
      const k = Math.min(1, (now - t0 - 300) / 2600);
      if (k > 0) chart.scrollLeft = ease(k) * max;
      if (k < 1) requestAnimationFrame(roll);
    };
    requestAnimationFrame(roll);
  }
  // drag to scroll with a mouse (touch scrolls natively)
  let dx = null;
  chart.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.target.closest('button')) dx = { x: e.clientX, s: chart.scrollLeft }; });
  addEventListener('pointermove', e => { if (dx) chart.scrollLeft = dx.s - (e.clientX - dx.x); });
  addEventListener('pointerup', () => { dx = null; });
}

/* ---------- the letter drawer ---------- */
{
  const decades = new Map();
  for (const l of LETTERS.letters) {
    const d = l.extra ? 'extra' : Math.floor(l.year / 10) * 10;
    if (!decades.has(d)) decades.set(d, []);
    decades.get(d).push(l);
  }
  $('drawer').innerHTML = [...decades].map(([d, ls]) => `
    <div class="row"><span class="dec">${d === 'extra' ? t('另附', 'Also') : d + 's'}</span>
      <div class="env-row">${ls.map(l => `<button type="button" class="env${l.guide ? ' sealed' : ''}${l.url ? '' : ' missing'}${l.author ? ' other' : ''}" data-key="${l.key}" aria-pressed="false">
        <span class="ey">${l.extra ? '11·10' : "'" + String(l.year).slice(2)}</span>
        <span class="sr">${l.key}${l.guide ? ' ' + t('有导读', 'with notes') : ''}${l.url ? '' : ' ' + t('官网未收录', 'not online')}</span></button>`).join('')}</div></div>`).join('');
  $('drawer').addEventListener('click', e => { const b = e.target.closest('.env'); if (b) openLetter(b.dataset.key, true); });
}

function openLetter(key, scroll) {
  const l = LETTER.get(key);
  if (!l) return;
  document.querySelectorAll('.env').forEach(b => b.setAttribute('aria-pressed', b.dataset.key === key));
  const r = PERF.years.find(p => p.y === l.year);
  const lab = srcLabel(key);
  const g = l.guide;
  $('desk').innerHTML = `
    <header>
      <p class="kicker">${l.extra ? t('2025 年 11 月 10 日', 'November 10, 2025') : t(`${l.year} 年致股东信`, `Letter for ${l.year}`)}${l.author ? ` · ${t('格雷格·阿贝尔署名', 'signed by Greg Abel')}` : ''}</p>
      <h3>${g ? t(g.title.zh, g.title.en) : t(lab.zh, lab.en)}</h3>
      ${r && !l.extra ? `<p class="stats"><span>${t('每股市值', 'Market value')} <b class="num">${fmtPct(r.mkt)}</b></span><span>${t('每股账面', 'Book value')} <b class="num">${fmtPct(r.book)}</b></span><span>${t('标普 500', 'S&amp;P 500')} <b class="num">${fmtPct(r.sp)}</b></span></p>` : ''}
    </header>
    ${l.note ? `<p class="note">${t(l.note.zh, l.note.en)}</p>` : ''}
    ${g ? `<ul class="points">${g.points.map(p => `<li>${t(p.zh, p.en)}</li>`).join('')}</ul>
      ${g.excerpts.map(x => `<figure class="excerpt"><blockquote lang="en">${esc(x.en)}</blockquote><p class="tr">${esc(x.zh)}</p></figure>`).join('')}` :
      (l.url && !l.author ? `<p class="note">${t('这一年还没有写导读。可以直接读原信，或者问问他这一年发生了什么。', 'No reading notes for this year yet. Read the original, or ask him about it.')}</p>` : '')}
    <p class="actions">
      ${l.url ? `<a class="orig" href="${l.url}" target="_blank" rel="noopener">${t('在伯克希尔官网读原信', 'Read the original on berkshirehathaway.com')}</a>` : ''}
      ${l.author ? '' : askBtn(g?.ask || (l.url ? { zh: `${l.year} 年对伯克希尔来说是怎样的一年？`, en: `What kind of year was ${l.year} for Berkshire?` } : null))}
    </p>`;
  if (scroll) $('desk').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
openLetter('2024', false);

/* ---------- quotes ---------- */
{
  const topics = QUOTES.topics;
  let topic = '', q = '';
  $('topics').innerHTML = [['', { zh: '全部', en: 'All' }], ...Object.entries(topics)].map(([k, v]) =>
    `<button type="button" data-topic="${k}" aria-pressed="${k === ''}">${t(v.zh, v.en)}</button>`).join('');
  const card = x => {
    const lab = srcLabel(x.src), url = LETTER.get(x.src)?.url;
    return `<article class="quote" id="q-${x.id}">
      <blockquote lang="en">${esc(x.en)}</blockquote>
      <p class="tr">${esc(x.zh)}</p>
      ${x.note ? `<p class="qnote">${t(x.note.zh, x.note.en)}</p>` : ''}
      <footer><a href="${url}" target="_blank" rel="noopener" class="src">${t(lab.zh, lab.en)}</a>
        <span class="badge">${t('一手 · 已逐字核对', 'Primary · verified')}</span>
        ${askBtn({ zh: `你说过：“${x.zh}”能再多讲讲吗？`, en: `You once wrote: "${x.en}" Can you say more?` })}</footer>
    </article>`;
  };
  let all = false;
  function render() {
    const s = q.toLowerCase();
    const list = QUOTES.quotes.filter(x => (!topic || x.topics.includes(topic)) && (!s || (x.en + x.zh + x.src).toLowerCase().includes(s)));
    const shown = all || topic || s ? list : list.slice(0, 12);
    $('qlist').innerHTML = shown.map(card).join('') || `<p class="empty">${t('没有找到。换个关键词试试，或者直接问问他。', 'Nothing found. Try another word, or ask him directly.')}</p>`;
    $('qcount').innerHTML = t(`${list.length} 条`, `${list.length} quotes`);
    $('qmore').hidden = shown.length === list.length;
    $('qmore').innerHTML = t(`显示全部 ${list.length} 条`, `Show all ${list.length}`);
  }
  $('qlist').insertAdjacentHTML('afterend', '<button type="button" class="more" id="qmore"></button>');
  $('qmore').onclick = () => { all = true; render(); };
  $('topics').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    topic = b.dataset.topic;
    [...$('topics').children].forEach(x => x.setAttribute('aria-pressed', x === b));
    render();
  });
  $('qsearch').addEventListener('input', e => { q = e.target.value.trim(); render(); });
  render();
  $('dlist').innerHTML = QUOTES.disputed.map(d => `<article class="dq">
      <p class="status">${d.status === 'misdated' ? t('年份误传', 'Misdated') : t('存疑', 'Doubtful')}</p>
      <blockquote lang="en">${esc(d.en)}</blockquote>
      <p class="tr">${esc(d.zh)}</p>
      <p class="qnote">${t(d.note.zh, d.note.en)}</p>
      ${d.see ? `<a class="see" href="#q-${d.see}">${t('看信里的原话', 'See the actual line')}</a>` : ''}
    </article>`).join('');
  $('dlist').addEventListener('click', e => {
    const a = e.target.closest('.see'); if (!a) return;
    topic = ''; q = ''; all = true; $('qsearch').value = ''; [...$('topics').children].forEach((x, i) => x.setAttribute('aria-pressed', i === 0)); render();
  });
}

/* ---------- life ---------- */
$('timeline').innerHTML = LIFE.events.map(ev => `<li>
  <time datetime="${ev.date}">${ev.date.replace(/-/g, '.')}</time>
  <div><p>${t(esc(ev.zh), esc(ev.en))}</p>
    <p class="tsrc"><a href="${ev.source.url}" target="_blank" rel="noopener">${t(esc(ev.source.zh), esc(ev.source.en))}</a>${askBtn(ev.ask)}</p></div>
</li>`).join('');

/* ---------- conversation ---------- */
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
    ? `<figure class="said"><blockquote lang="en">${esc(p.en)}</blockquote>${p.zh ? `<p class="tr">${esc(p.zh)}</p>` : ''}
        <details><summary>${t('原话', 'His words')} · ${esc(p.title.split(' / ')[lang() === 'en' ? 1 : 0] || p.title)} <span class="open">${t('查看上下文', 'show context')}</span></summary>
          <p class="ctx" lang="en">${esc(p.context)}</p>
          <a href="${p.url}" target="_blank" rel="noopener">${t('在伯克希尔官网打开原信', 'Open the original on berkshirehathaway.com')}</a></details></figure>`
    : `<p class="infer">${esc(p.text)}</p>`).join('') +
    `<p class="legend-mini">${t('虚线部分为按他思路的推断，不是原话', 'Dashed text is inference, not his words')}</p>` +
    (res.dropped ? `<p class="dropped">${t(`有 ${res.dropped} 条引文没能在原信里逐字找到，已经删去。`, `${res.dropped} quotation(s) could not be found word for word in the letters and were removed.`)}</p>` : '');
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
    history.push({ role: 'assistant', content: res.parts.map(p => p.t === 'quote' ? `"${p.en}"` : p.text).join('\n') });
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

/* ---------- Berkshire mode: the page as Berkshire's own plain-HTML site would show it ---------- */
$('brk').addEventListener('click', () => {
  const on = $('brkcss').disabled;
  $('brkcss').disabled = !on; $('hallcss').disabled = on;
  $('brk').setAttribute('aria-pressed', on);
  $('brk').innerHTML = on ? t('回到纪念馆', 'Back to the hall') : t('官网模式', 'Berkshire mode');
  document.documentElement.classList.toggle('brk', on);
});
