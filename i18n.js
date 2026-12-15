// Shared FR/EN switch. Each page calls initI18n(dict, renderPage).
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getPath = (o, path) => path.split('.').reduce((a, k) => a && a[k], o);

function initI18n(dict, renderPage) {
  function render(lang) {
    const t = dict[lang];
    document.documentElement.lang = lang;
    document.title = t.title;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = getPath(t, el.dataset.i18n); });
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    if (renderPage) renderPage(t, lang);
    try { localStorage.setItem('lang', lang); } catch (e) {}
  }
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => render(b.dataset.lang)));
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  let start = 'fr';
  try { start = localStorage.getItem('lang') || ((navigator.language || '').startsWith('fr') ? 'fr' : 'en'); } catch (e) {}
  render(dict[start] ? start : 'fr');
}
