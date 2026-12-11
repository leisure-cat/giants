import { initLang, t, esc } from '../assets/lang.js';
import { initChat } from './chat.js';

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
  const one = g ? g.points[0] : (l.note || (r ? { zh: `这一年每股市值 ${fmtPct(r.mkt)}，标普 500 ${fmtPct(r.sp)}。`, en: `Market value per share ${fmtPct(r.mkt)}; S&amp;P 500 ${fmtPct(r.sp)}.` } : null));
  $('desk').innerHTML = `
    <header><span class="yr-big">${l.extra ? '2025·11·10' : l.year}</span><h3>${g ? t(g.title.zh, g.title.en) : t(lab.zh, lab.en)}</h3></header>
    ${one ? `<p class="one">${t(one.zh, one.en)}</p>` : ''}
    <p class="actions">
      ${l.url ? `<a class="orig" href="${l.url}" target="_blank" rel="noopener">${t('读原信', 'Read the letter')}</a>` : ''}
      ${g || (r && !l.extra) ? `<button type="button" class="more-toggle" aria-expanded="false">${t('要点与摘录', 'Notes and excerpts')}</button>` : ''}
      ${l.author ? '' : askBtn(g?.ask || (l.url ? { zh: `${l.year} 年对伯克希尔来说是怎样的一年？`, en: `What kind of year was ${l.year} for Berkshire?` } : null))}
    </p>
    <div class="desk-more" hidden>
      ${r && !l.extra ? `<p class="stats"><span>${t('每股市值', 'Market value')} <b class="num">${fmtPct(r.mkt)}</b></span><span>${t('每股账面', 'Book value')} <b class="num">${fmtPct(r.book)}</b></span><span>${t('标普 500', 'S&amp;P 500')} <b class="num">${fmtPct(r.sp)}</b></span></p>` : ''}
      ${g ? `<ul class="points">${g.points.slice(1).map(p => `<li>${t(p.zh, p.en)}</li>`).join('')}</ul>
        ${g.excerpts.map(x => `<figure class="excerpt"><blockquote class="i18n" lang="en">${esc(x.en)}</blockquote><blockquote class="i18n" lang="zh-CN">${esc(x.zh)}</blockquote></figure>`).join('')}` : ''}
    </div>`;
  $('desk').querySelector('.more-toggle')?.addEventListener('click', e => {
    const m = $('desk').querySelector('.desk-more'); m.hidden = !m.hidden; e.currentTarget.setAttribute('aria-expanded', !m.hidden);
  });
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
      <button type="button" class="q-body" aria-expanded="false">
        <span class="q-en i18n" lang="en">${esc(x.en)}</span>
        <span class="q-zh i18n" lang="zh-CN">${esc(x.zh)}</span>
      </button>
      <footer><a href="${url}" target="_blank" rel="noopener" class="src">${t(lab.zh, lab.en)}</a></footer>
      <div class="q-more" hidden>
        ${x.note ? `<p class="qnote">${t(x.note.zh, x.note.en)}</p>` : ''}
        ${askBtn({ zh: `你说过：“${x.zh}”能再多讲讲吗？`, en: `You once wrote: "${x.en}" Can you say more?` })}
      </div>
    </article>`;
  };
  $('qlist').addEventListener('click', e => {
    const b = e.target.closest('.q-body'); if (!b) return;
    const m = b.parentElement.querySelector('.q-more'); m.hidden = !m.hidden; b.setAttribute('aria-expanded', !m.hidden);
  });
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
      <blockquote class="i18n" lang="en">${esc(d.en)}</blockquote>
      <blockquote class="i18n" lang="zh-CN">${esc(d.zh)}</blockquote>
      <p class="qnote">${t(d.note.zh, d.note.en)}</p>
      ${d.see ? `<a class="see" href="#q-${d.see}">${t('看信里的原话', 'See the actual line')}</a>` : ''}
    </article>`).join('');
  $('dlist').addEventListener('click', e => {
    const a = e.target.closest('.see'); if (!a) return;
    topic = ''; q = ''; all = true; $('qsearch').value = ''; [...$('topics').children].forEach((x, i) => x.setAttribute('aria-pressed', i === 0)); render();
  });
}

/* ---------- life as a comic: episodes of painted panels, one line each, real words in the bubbles ---------- */
{
  const COMIC = await fetch('data/comic.json').then(r => r.json());
  const ready = COMIC.episodes.filter(e => e.panels);
  let current = ready[0].id;
  const drawToc = () => {
    $('eps').innerHTML = COMIC.episodes.map(e => `<button type="button" class="ep${e.panels ? '' : ' wip'}" data-ep="${e.id}" aria-pressed="${e.id === current}" ${e.panels ? '' : 'aria-disabled="true"'}>
      <img src="${e.cover}" alt="" loading="lazy"><span class="no">${t(`第 ${e.no} 话`, `Part ${e.no}`)}</span><span class="tt">${t(e.title.zh, e.title.en)}</span>${e.panels ? '' : `<span class="soon">${t('绘制中', 'In progress')}</span>`}</button>`).join('');
  };
  const panel = (p, k, ep, [cols, rows]) => `<figure class="panel shape-${p.shape}" style="--d:${k};--c:${cols};--r:${rows}">
      <img src="${p.img}" alt="${esc(p.alt.zh)} / ${esc(p.alt.en)}" loading="${k < 2 ? 'eager' : 'lazy'}" decoding="async">
      <figcaption class="narr">${t(esc(p.caption.zh), esc(p.caption.en))}</figcaption>
      ${p.bubble ? `<button type="button" class="bubble" style="left:${p.bubble.at[0]}%;top:${p.bubble.at[1]}%" aria-expanded="false">
        ${p.bubble.who ? `<span class="b-who">${t(esc(p.bubble.who[0]), esc(p.bubble.who[1]))}</span>` : ''}<span class="b-en i18n" lang="en">${esc(p.bubble.en)}</span><span class="b-zh i18n" lang="zh-CN">${esc(p.bubble.zh)}</span></button>` : ''}
      ${p.bubble || p.more ? `<button type="button" class="more-btn" aria-expanded="false">${t('出处与细节', 'Source & more')}</button>
      <div class="pnote" hidden>${p.bubble ? (() => { const k = p.bubble.src || ep.source.key, l = srcLabel(k);
        return `<p class="src-line">${p.bubble.who ? t('他在信中转述，出自', 'Quoted in his letter:') : t('原话出自', 'His words, from')} <a href="${LETTER.get(k).url}" target="_blank" rel="noopener">${t(l.zh, l.en)}</a></p>`; })() : ''}${p.more ? `<p>${t(esc(p.more.zh), esc(p.more.en))}</p>` : ''}</div>` : ''}
    </figure>`;
  // pack panels into rows of 12 columns, keeping reading order: a spread takes a whole row; a tall panel
  // stands beside the next two stacked panels; others pair up (widths by shape); a panel left alone spans the row
  const pack = panels => {
    const out = [], n = panels.length, solo = s => s === 'spread';
    for (let i = 0; i < n;) {
      const p = panels[i], q = panels[i + 1], r = panels[i + 2];
      if (solo(p.shape)) { out.push([12, 7]); i++; }
      else if (p.shape === 'tall' && q && r && !solo(q.shape) && !solo(r.shape) && q.shape !== 'tall' && r.shape !== 'tall') { out.push([4, 10], [8, 5], [8, 5]); i += 3; }
      else if (q && !solo(q.shape)) {
        const tall = p.shape === 'tall' || q.shape === 'tall', rows = tall ? 7 : 5;
        const w = p.shape === 'tall' ? 4 : q.shape === 'tall' ? 8 : p.shape === 'b' ? 7 : q.shape === 'b' ? 5 : 6;
        out.push([w, rows], [12 - w, rows]); i += 2;
      } else { out.push([12, 6]); i++; }
    }
    return out;
  };
  const draw = () => {
    const ep = COMIC.episodes.find(e => e.id === current);
    $('comic').innerHTML = `<header class="ep-head"><span class="no">${t(`第 ${ep.no} 话`, `Part ${ep.no}`)}</span><h3>${t(ep.title.zh, ep.title.en)}</h3><span class="when">${ep.when}</span></header>
      <div class="page">${(() => { const L = pack(ep.panels); return ep.panels.map((p, k) => panel(p, k, ep, L[k])).join(''); })()}</div>
      <footer class="ep-foot"><a href="${LETTER.get(ep.source.key).url}" target="_blank" rel="noopener">${t(`依据：${ep.source.zh}`, `Source: ${ep.source.en}`)}</a>${askBtn({ zh: `讲讲${ep.title.zh}那段经历吧。`, en: `Tell me about ${ep.title.en.toLowerCase()}.` })}
        ${(() => { const nx = ready[ready.indexOf(ep) + 1]; return nx ? `<button type="button" class="next-ep" data-ep="${nx.id}">${t(`下一话：${nx.title.zh}`, `Next: ${nx.title.en}`)}</button>` : ''; })()}</footer>`;
    unclash();
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -12% 0px' });
    $('comic').querySelectorAll('.panel').forEach(f => io.observe(f));
  };
  // a speech bubble must never cover the caption box: if they meet, the bubble drops below the caption
  function unclash() {
    $('comic').querySelectorAll('.panel').forEach(f => {
      const n = f.querySelector('.narr'), b = f.querySelector('.bubble');
      if (!n || !b) return;
      b.style.top = b.dataset.top || (b.dataset.top = b.style.top);
      const nr = n.getBoundingClientRect(), br = b.getBoundingClientRect(), fr = f.getBoundingClientRect();
      const hit = br.left < nr.right && br.right > nr.left && br.top < nr.bottom && br.bottom > nr.top;
      if (hit) b.style.top = (nr.bottom - fr.top + 10) + 'px';
    });
  }
  addEventListener('resize', unclash);
  addEventListener('langchange', unclash);
  document.fonts?.ready.then(unclash);
  drawToc(); draw();
  $('comic').addEventListener('click', e => {
    const b = e.target.closest('.next-ep'); if (!b) return;
    current = b.dataset.ep; drawToc(); draw(); $('eps').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('eps').addEventListener('click', e => {
    const b = e.target.closest('.ep'); if (!b || b.classList.contains('wip')) return;
    current = b.dataset.ep; drawToc(); draw();
  });
  $('comic').addEventListener('click', e => {
    const b = e.target.closest('.bubble,.more-btn'); if (!b) return;
    const f = b.closest('.panel'), note = f.querySelector('.pnote'), open = note.hidden;
    note.hidden = !open; f.classList.toggle('open', open);
    f.querySelectorAll('.bubble,.more-btn').forEach(x => x.setAttribute('aria-expanded', open));
  });
}

/* ---------- the ticker tape under the masthead, as on the home page ---------- */
{
  const f = v => `<span class="${v < 0 ? 'dn' : 'up'}">${v < 0 ? '▼' : '▲'}${Math.abs(v).toFixed(1)}%</span>`;
  const row = PERF.years.map(y => `<em><b>${y.y}</b>BRK ${f(y.mkt)} · S&amp;P ${f(y.sp)}</em>`).join('');
  $('tape').innerHTML = row + row;
}

/* ---------- full chronology ---------- */
$('timeline').innerHTML = LIFE.events.map(ev => `<li>
  <time datetime="${ev.date}">${ev.date.replace(/-/g, '.')}</time>
  <div><p>${t(esc(ev.zh), esc(ev.en))}</p>
    <p class="tsrc"><a href="${ev.source.url}" target="_blank" rel="noopener">${t(esc(ev.source.zh), esc(ev.source.en))}</a>${askBtn(ev.ask)}</p></div>
</li>`).join('');

/* ---------- conversation (shared with the talk page) ---------- */
initChat();

/* ---------- Berkshire mode: the page as Berkshire's own plain-HTML site would show it ---------- */
$('brk').addEventListener('click', () => {
  const on = $('brkcss').disabled;
  $('brkcss').disabled = !on; $('hallcss').disabled = on;
  $('brk').setAttribute('aria-pressed', on);
  $('brk').innerHTML = on ? t('回到纪念馆', 'Back to the hall') : t('官网模式', 'Berkshire mode');
  document.documentElement.classList.toggle('brk', on);
});
