/* ============================================================
   GEOINSIDER — shared site chrome (homepage + articles)
   theme toggle · date line · sticky section nav · mobile menu
   ============================================================ */
(function () {
  var root = document.documentElement;

  /* --- Theme --- */
  var btn = document.querySelector('[data-theme-toggle]');
  var stored = null;
  try { stored = localStorage.getItem('gi-theme'); } catch (e) {}
  var theme = stored || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.setAttribute('data-theme', theme);
  var MOON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  var SUN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>';
  function paint() {
    if (!btn) return;
    btn.innerHTML = theme === 'dark' ? SUN : MOON;
    btn.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode');
  }
  paint();
  if (btn) btn.addEventListener('click', function () {
    theme = theme === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem('gi-theme', theme); } catch (e) {}
    paint();
  });

  /* --- Date line --- */
  document.querySelectorAll('[data-today]').forEach(function (el) {
    el.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  });

  /* --- Sticky section nav: show compact brand once the masthead scrolls away --- */
  var nav = document.querySelector('.sitenav');
  var masthead = document.querySelector('.masthead');
  if (nav && masthead && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      nav.classList.toggle('is-stuck', !entries[0].isIntersecting);
    }, { threshold: 0 }).observe(masthead);
  }

  /* --- Mobile menu --- */
  var ham = document.querySelector('.nav__hamburger');
  var menu = document.querySelector('.nav__mobile');
  function setMenu(open) {
    if (!ham || !menu) return;
    menu.classList.toggle('open', open);
    ham.setAttribute('aria-expanded', String(open));
  }
  if (ham && menu) {
    ham.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  }

  /* --- Active section link (homepage only) --- */
  var links = document.querySelectorAll('.sitenav__links a[href^="#"]');
  if (links.length) {
    var sections = Array.prototype.map.call(links, function (l) { return document.querySelector(l.getAttribute('href')); }).filter(Boolean);
    var onScroll = function () {
      var y = window.scrollY + 120, current = '';
      sections.forEach(function (s) { if (s.offsetTop <= y) current = s.id; });
      links.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + current); });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* --- Copyright year --- */
  document.querySelectorAll('.js-year').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
