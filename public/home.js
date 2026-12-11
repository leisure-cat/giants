// Home: a building of giants. Up/down changes floor (field), left/right changes person,
// and the person in the centre takes over the room.
import { initLang, t, esc } from './assets/lang.js';
import { createRig } from './assets/rig.js';

initLang(document.getElementById('lang'));
const $ = id => document.getElementById(id);
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DATA = await fetch('/people.json').then(r => r.json());
const PEOPLE = new Map(DATA.people.map(p => [p.id, p]));
const SILHOUETTES = 3;
// each floor's row: real people, or silhouettes on a floor that is not open yet
const FLOORS = DATA.floors.map(f => ({ ...f, row: f.soon ? Array.from({ length: SILHOUETTES }, (_, k) => ({ silhouette: true, k })) : f.people.map(id => PEOPLE.get(id)) }));
const THEME_COLOR = { buffett: '#efe7d4', munger: '#17302a', jobs: '#000000', dark: '#1d1d20' };

let floor = 0, idx = [], current = null, busy = false, chatReady = false;
FLOORS.forEach(f => idx.push(f.soon ? 1 : 0));
try {
  const s = JSON.parse(localStorage.getItem('giants-pos') || 'null');
  if (s && FLOORS[s.f]) { floor = s.f; idx[s.f] = Math.min(s.i, FLOORS[s.f].row.length - 1); }
} catch {}

/* ---------- the lift ---------- */
$('lift').innerHTML = FLOORS.map((f, k) => `<button type="button" data-f="${k}"><span class="n">${k + 1}F</span><span class="f">${t(f.zh, f.en)}${f.soon ? `<small>${t('即将开放', 'Opening soon')}</small>` : ''}</span></button>`).join('');
$('lift').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goFloor(+b.dataset.f); });

/* ---------- Buffett's ticker tape: Berkshire's real yearly figures ---------- */
fetch('/buffett/data/performance.json').then(r => r.json()).then(d => {
  const f = v => `<span class="${v < 0 ? 'dn' : 'up'}">${v < 0 ? '▼' : '▲'}${Math.abs(v).toFixed(1)}%</span>`;
  const row = d.years.map(y => `<em><b>${y.y}</b>BRK ${f(y.mkt)} · S&amp;P ${f(y.sp)}</em>`).join('');
  $('tape').innerHTML = row + row;
}).catch(() => {});

/* ---------- rooms ---------- */
const rooms = new Map([...document.querySelectorAll('.room')].map(r => [r.dataset.room, r]));
let roomNow = null;
function setRoom(theme, markText) {
  if (theme === 'dark') $('darkMark').textContent = markText;
  root.dataset.room = theme;
  document.querySelector('meta[name="theme-color"]').content = THEME_COLOR[theme];
  if (roomNow === theme) return;
  const prev = rooms.get(roomNow), next = rooms.get(theme);
  rooms.forEach(r => { if (r !== prev && r !== next) r.classList.remove('on', 'under'); });
  if (prev) { prev.classList.remove('on'); prev.classList.add('under'); }
  next.classList.remove('under', 'on');
  next.getBoundingClientRect();
  next.classList.add('on');
  roomNow = theme;
  setTimeout(() => { if (prev && roomNow !== prev.dataset.room) prev.classList.remove('under'); }, reduce ? 0 : 1050);
}

/* ---------- a floor of giants ---------- */
function buildFloor(k) {
  const el = document.createElement('div');
  el.className = 'floor';
  el.innerHTML = FLOORS[k].row.map((p, i) => p.silhouette
    ? `<div class="giant silhouette soon" data-i="${i}"><div class="fig"><img src="/img/people/silhouette.svg" alt=""></div></div>`
    : `<div class="giant${p.status === 'open' ? '' : ' soon'}" data-i="${i}" data-id="${p.id}"><div class="fig"><img src="${p.portrait}" alt="${esc(p.name.zh)} / ${esc(p.name.en)}" ${i === idx[k] ? '' : 'loading="lazy"'}></div>
        ${p.status === 'open' ? '' : `<span class="tag">${t('即将开放', 'Opening soon')}</span>`}</div>`).join('');
  return el;
}
function layout() {
  const gw = current.querySelector('.giant')?.offsetWidth || 300;
  const spread = Math.min(innerWidth * (innerWidth < 640 ? .52 : .34), gw * 1.25);
  current.querySelectorAll('.giant').forEach(g => {
    const d = +g.dataset.i - idx[floor], a = Math.abs(d);
    g.classList.toggle('center', d === 0); g.classList.toggle('side', a === 1); g.classList.toggle('far', a > 1);
    g.style.transform = d === 0 ? 'none' : `translateX(${d * spread}px) translateZ(-280px) rotateY(${-d * 24}deg) scale(.68)`;
    g.style.zIndex = 10 - a;
  });
  const row = FLOORS[floor].row;
  $('prev').disabled = idx[floor] === 0; $('next').disabled = idx[floor] >= row.length - 1;
}

// the giant stands just above the caption and as tall as the room allows
function fit() {
  const r = $('cap').getBoundingClientRect();
  const floorline = innerHeight - r.top + 26;
  const top = innerWidth < 640 ? 128 : 124;   // keep the figure below the masthead and the hint
  const gh = Math.max(220, Math.min(780, innerHeight - floorline - top));
  root.style.setProperty('--floorline', floorline + 'px');
  root.style.setProperty('--gh', gh + 'px');
  layout();
}
function caption() {
  const f = FLOORS[floor], p = f.row[idx[floor]];
  let html;
  if (p.silhouette) {
    html = `<h1 class="who">${t(`${f.zh}馆`, `The ${f.en} floor`)}</h1>
      <p class="meta">${t('这一层还在布展，巨人们即将入驻', 'This floor is still being installed')}</p>
      <div class="acts"><span class="act primary off">${t('即将开放', 'Opening soon')}</span></div>`;
  } else {
    html = `<h1 class="who">${t(esc(p.name.zh), esc(p.name.en))}</h1>
      <p class="meta"><b>${p.years}</b>${t(esc(p.role.zh), esc(p.role.en))}</p>
      ${p.quote ? `<blockquote><p class="i18n" lang="en">“${esc(p.quote.en)}”</p><p class="i18n zhq" lang="zh-CN">“${esc(p.quote.zh)}”</p><cite>${t(esc(p.quote.src.zh), esc(p.quote.src.en))}</cite></blockquote>` : ''}
      <div class="acts">${p.status === 'open'
        ? `<button class="act primary" id="enter">${t('查看生平', 'His life and letters')}</button>` +
          (chatReady ? `<a class="act secondary" href="${p.talk}">${t('和他对话', 'Talk with him')}</a>`
            : `<a class="act secondary pending" href="${p.talk}" title="">${t('对话即将接入', 'Conversation coming soon')}</a>`)
        : `<span class="act primary off">${t('生平 · 即将开放', 'Life · opening soon')}</span><span class="act secondary off">${t('对话 · 即将开放', 'Talk · opening soon')}</span>`}</div>`;
  }
  return html;
}
let capTimer;
function show(first) {
  const f = FLOORS[floor], p = f.row[idx[floor]];
  setRoom(p.silhouette ? 'dark' : p.theme, f.en.toUpperCase());
  layout();
  const cap = $('cap');
  const paint = () => { $('capInner').innerHTML = caption(); cap.classList.remove('swap'); $('enter')?.addEventListener('click', () => enter(p)); fit(); };
  clearTimeout(capTimer);
  if (first || reduce) paint(); else { cap.classList.add('swap'); capTimer = setTimeout(paint, 260); }
  [...$('lift').children].forEach((b, k) => b.setAttribute('aria-current', k === floor));
  try { localStorage.setItem('giants-pos', JSON.stringify({ f: floor, i: idx[floor] })); } catch {}
  wakeRig();
}

function goPerson(i) {
  const n = FLOORS[floor].row.length;
  i = Math.max(0, Math.min(n - 1, i));
  if (i === idx[floor]) return;
  idx[floor] = i; show();
}
function goFloor(k, then) {
  if (busy || k === floor || k < 0 || k >= FLOORS.length) { then?.(); return; }
  const up = k > floor;            // going up a floor: the old floor leaves upward, the new one rises from below (content follows the finger)
  const old = current, next = buildFloor(k);
  floor = k; current = next;
  if (reduce) { old.remove(); $('stage').appendChild(next); show(); then?.(); return; }
  busy = true;
  next.classList.add(up ? 'in-up' : 'in-down');
  $('stage').appendChild(next);
  show();
  old.classList.add(up ? 'out-up' : 'out-down');
  next.getBoundingClientRect();
  next.classList.remove('in-up', 'in-down');
  setTimeout(() => { old.remove(); busy = false; then?.(); }, 760);
}

/* ---------- the centre giant comes alive ---------- */
// pointer / gyro parallax: the figure leans one way, the wall-sized name drifts the other
function parallax(x, y) {     // x, y in -1..1
  if (reduce) return;
  rigs.get(current?.querySelector('.giant.center')?.dataset.id)?.look(x, y);
  const fig = current?.querySelector('.giant.center .fig');
  if (fig) { fig.style.setProperty('--px', (x * 10).toFixed(1) + 'px'); fig.style.setProperty('--py', (y * 6).toFixed(1) + 'px'); }
  const mark = rooms.get(roomNow)?.querySelector('.mark');
  if (mark) mark.style.transform = `translate(${(-x * 26).toFixed(1)}px,${(-y * 14).toFixed(1)}px)`;
}
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || drag) parallax(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') parallax(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });   // on phones he looks toward your finger
addEventListener('deviceorientation', e => { if (e.gamma != null) parallax(Math.max(-1, Math.min(1, e.gamma / 25)), Math.max(-1, Math.min(1, (e.beta - 45) / 30))); });
// the centre giant becomes a living portrait (rig in people.json); everyone else holds still
const rigs = new Map(), rigging = new Set();
function wakeRig() {
  rigs.forEach(r => r.pause(true));
  if (reduce) return;
  const g = current?.querySelector('.giant.center'), p = g && PEOPLE.get(g.dataset.id);
  if (!p?.rig) return;
  const key = p.id;
  if (rigs.has(key) && g.querySelector('canvas.rig')) { rigs.get(key).pause(false); return; }
  if (rigging.has(key)) return;
  rigs.get(key)?.destroy(); rigs.delete(key);   // the floor was rebuilt: the old canvas went with it
  rigging.add(key);
  createRig(g.querySelector('.fig'), p.portrait, p.rig, { imgW: p.rig.size[0], imgH: p.rig.size[1] })
    .then(r => { rigs.set(key, r); if (!g.classList.contains('center')) r.pause(true); })
    .catch(e => console.warn('living portrait unavailable, keeping the still', e))
    .finally(() => rigging.delete(key));
}

/* ---------- input: wheel, drag/swipe, keys, taps ---------- */
const hint = () => $('hint').classList.add('gone');
let wheel = { x: 0, y: 0, at: 0 };
$('stage').addEventListener('wheel', e => {
  e.preventDefault();
  const dx = e.shiftKey ? e.deltaY : e.deltaX, dy = e.shiftKey ? 0 : e.deltaY;
  wheel.x += dx; wheel.y += dy;
  if (e.timeStamp - wheel.at < 520) return;
  if (Math.abs(wheel.x) > 40 && Math.abs(wheel.x) > Math.abs(wheel.y)) { goPerson(idx[floor] + Math.sign(wheel.x)); wheel = { x: 0, y: 0, at: e.timeStamp }; hint(); }
  else if (Math.abs(wheel.y) > 50) { goFloor(floor + (wheel.y > 0 ? 1 : -1)); wheel = { x: 0, y: 0, at: e.timeStamp }; hint(); }
}, { passive: false });

let drag = null;
$('stage').addEventListener('pointerdown', e => { if (e.button > 0) return; drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, moved: false }; });
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) > 8) { drag.moved = true; $('stage').classList.add('drag'); }
  if (drag.moved && current && Math.abs(dx) > Math.abs(dy)) current.style.transform = `translateX(${dx * .25}px)`;
});
function release(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null; $('stage').classList.remove('drag');
  if (current) current.style.transform = '';
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (d.moved) {
    const fast = Math.hypot(dx, dy) / Math.max(1, e.timeStamp - d.t) > .45;
    if (Math.abs(dx) >= Math.abs(dy) && (Math.abs(dx) > 60 || (fast && Math.abs(dx) > 24))) { goPerson(idx[floor] + (dx < 0 ? 1 : -1)); hint(); }
    else if (Math.abs(dy) > 60 || (fast && Math.abs(dy) > 24)) { goFloor(floor + (dy < 0 ? 1 : -1)); hint(); }
    return;
  }
  const g = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList?.contains('giant'));
  if (!g) return;
  const i = +g.dataset.i;
  if (i !== idx[floor]) goPerson(i);
  else { const p = FLOORS[floor].row[i]; if (!p.silhouette && p.status === 'open') enter(p); }
}
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
addEventListener('keydown', e => {
  if ($('list').open || e.target.closest('input,textarea')) return;
  const k = { ArrowLeft: () => goPerson(idx[floor] - 1), ArrowRight: () => goPerson(idx[floor] + 1), ArrowUp: () => goFloor(floor + 1), ArrowDown: () => goFloor(floor - 1),
    PageUp: () => goFloor(floor + 1), PageDown: () => goFloor(floor - 1) }[e.key];
  if (k) { e.preventDefault(); k(); hint(); }
});
$('prev').onclick = () => goPerson(idx[floor] - 1);
$('next').onclick = () => goPerson(idx[floor] + 1);

function enter(p) {
  if (reduce) { location.href = p.href; return; }
  $('flood').classList.add('go');
  setTimeout(() => { location.href = p.href; }, 760);
}
addEventListener('pageshow', e => { if (e.persisted) $('flood').classList.remove('go'); });

/* ---------- random and the list ---------- */
function bring(id) {
  const k = FLOORS.findIndex(f => f.people?.includes(id)), i = FLOORS[k].people.indexOf(id);
  if (k === floor) goPerson(i);
  else { idx[k] = i; goFloor(k); }
}
$('random').onclick = () => {
  const here = FLOORS[floor].row[idx[floor]]?.id;
  const pool = DATA.people.filter(p => p.id !== here);
  bring(pool[Math.floor(Math.random() * pool.length)].id); hint();
};
const dlg = $('list');
function renderList() {
  const q = $('q').value.trim().toLowerCase();
  const rows = [];
  for (const f of FLOORS) {
    if (f.soon) { if (!q || (f.zh + f.en).toLowerCase().includes(q)) rows.push(`<li><button data-floor="${FLOORS.indexOf(f)}"><span class="n">${t(`${f.zh}馆`, `${f.en} floor`)}</span><span class="y">${FLOORS.indexOf(f) + 1}F</span><span class="s">${t('即将开放', 'Opening soon')}</span></button></li>`); continue; }
    for (const p of f.row) {
      if (q && ![p.name.zh, p.name.en, f.zh, f.en].join(' ').toLowerCase().includes(q)) continue;
      const inner = `<span class="n">${t(esc(p.name.zh), esc(p.name.en))}</span><span class="y">${p.years}</span><span class="s">${t(f.zh, f.en)} · ${p.status === 'open' ? t('已开放', 'Open') : t('即将开放', 'Opening soon')}</span>`;
      rows.push(`<li>${p.status === 'open' ? `<a href="${p.href}">${inner}</a>` : `<button data-id="${p.id}">${inner}</button>`}</li>`);
    }
  }
  $('results').innerHTML = rows.join('') || `<li class="empty">${t('没有找到这个名字', 'No one by that name yet')}</li>`;
}
$('listBtn').onclick = () => { renderList(); dlg.showModal(); $('q').focus(); };
$('listClose').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
$('q').addEventListener('input', renderList);
$('results').addEventListener('click', e => {
  const b = e.target.closest('button[data-id],button[data-floor]');
  if (!b) return;
  dlg.close();
  if (b.dataset.id) bring(b.dataset.id); else goFloor(+b.dataset.floor);
});

/* ---------- start ---------- */
fetch('/api/status').then(r => r.json()).then(j => { chatReady = j.chat === true; if (chatReady) { $('capInner').innerHTML = caption(); $('enter')?.addEventListener('click', () => enter(FLOORS[floor].row[idx[floor]])); } }).catch(() => {});
current = buildFloor(floor);
$('stage').appendChild(current);
show(true);
addEventListener('resize', fit);
addEventListener('langchange', () => { $('capInner').innerHTML = caption(); $('enter')?.addEventListener('click', () => enter(FLOORS[floor].row[idx[floor]])); fit(); });
document.fonts?.ready.then(fit);
