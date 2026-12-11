// Interface language for every page: 中文 / English, remembered across pages.
// Toggled strings are written twice: <span class="i18n" lang="zh-CN">…</span><span class="i18n" lang="en">…</span>.
// Bilingual content (original + translation) is not marked .i18n and always shows both.
const KEY = 'giants-lang';
export function getLang() {
  let v = '';
  try { v = localStorage.getItem(KEY) || ''; } catch {}
  if (v === 'zh' || v === 'en') return v;
  return /^zh/i.test(navigator.language || '') ? 'zh' : 'en';
}
export function setLang(lang) {
  const root = document.documentElement;
  root.dataset.lang = lang;
  root.lang = lang === 'zh' ? 'zh-CN' : 'en';
  try { localStorage.setItem(KEY, lang); } catch {}
  // attributes that cannot hold two spans
  for (const el of document.querySelectorAll('[data-zh-placeholder]')) el.placeholder = el.dataset[lang + 'Placeholder'];
  for (const el of document.querySelectorAll('[data-zh-label]')) el.setAttribute('aria-label', el.dataset[lang + 'Label']);
  for (const el of document.querySelectorAll('[data-zh-title]')) el.title = el.dataset[lang + 'Title'];
  if (document.body.dataset.zhDoc) document.title = document.body.dataset[lang + 'Doc'];
  dispatchEvent(new CustomEvent('langchange', { detail: lang }));
}
// two spans for a {zh, en} pair (or two strings)
export const t = (zh, en) => {
  if (typeof zh === 'object' && zh) ({ zh, en } = zh);
  return `<span class="i18n" lang="zh-CN">${zh}</span><span class="i18n" lang="en">${en}</span>`;
};
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function initLang(button) {
  setLang(getLang());
  button?.addEventListener('click', () => setLang(document.documentElement.dataset.lang === 'zh' ? 'en' : 'zh'));
}
