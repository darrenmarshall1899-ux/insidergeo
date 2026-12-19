/* ============================================================
   GEOINSIDER — homepage scripts
   (theme, nav and menu live in js/site.js)
   ============================================================ */

/* === FRONT PAGE ===
   The lead package is built from the first cards of the case-study index,
   so a new article only needs a new card at the top of #case-grid. */
(function () {
  var host = document.getElementById('front-grid');
  var grid = document.getElementById('case-grid');
  if (!host || !grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('article.case-card'));
  if (!cards.length) return;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function data(card) {
    var a = card.querySelector('a.case-card__link');
    var img = card.querySelector('.case-card__media img');
    var type = card.querySelector('.case-card__media--type span');
    var tag = (card.querySelector('.case-tag') || {}).textContent || '';
    var p = card.querySelector('p');
    var date = (card.querySelector('.case-date') || {}).textContent || '';
    return {
      href: a ? a.getAttribute('href') : '#',
      title: a ? a.textContent.trim() : '',
      kicker: tag.split('·').slice(0, 2).map(function (s) { return s.trim(); }).join(' · '),
      dek: p ? p.textContent.trim() : '',
      date: date.split('·')[0].trim(),
      img: img ? img.getAttribute('src') : '',
      alt: img ? (img.getAttribute('alt') || '') : '',
      type: type ? type.textContent : ''
    };
  }
  function media(d) {
    if (d.img) return '<div class="story__media"><img src="' + esc(d.img) + '" alt="' + esc(d.alt) + '" /></div>';
    return '<div class="story__media case-card__media--type"><span>' + esc(d.type) + '</span></div>';
  }
  function story(d, cls, withMedia, withDek, tag) {
    return '<' + tag + ' class="story ' + cls + '">' +
      (withMedia ? media(d) : '') +
      '<span class="kicker">' + esc(d.kicker) + '</span>' +
      '<h3 class="story__title"><a class="story__link" href="' + esc(d.href) + '">' + esc(d.title) + '</a></h3>' +
      (withDek ? '<p class="story__dek">' + esc(d.dek) + '</p>' : '') +
      '<div class="byline"><strong>GeoInsider</strong> · ' + esc(d.date) + '</div>' +
      '</' + tag + '>';
  }
  var all = cards.map(data);
  var html = story(all[0], 'story--lead front__lead', true, true, 'article').replace('<h3 class="story__title">', '<h2 class="story__title">').replace('</a></h3>', '</a></h2>');
  html += '<div class="front__mid">' + all.slice(1, 3).map(function (d) { return story(d, 'story--secondary', true, true, 'article'); }).join('') + '</div>';
  html += '<aside class="front__latest front__live" id="live-x" aria-label="Live on X">' +
    '<h2 class="rail-title livex__title"><span class="livex__dot" aria-hidden="true"></span>Live on X</h2>' +
    '<ol class="livex__rail" id="live-x-list"></ol>' +
    '<a class="rail-more" href="https://x.com/InsiderGeo" target="_blank" rel="noopener">Follow @InsiderGeo →</a></aside>';
  host.innerHTML = html;

  /* EXPLORE BY REGION — tiles built from each card's data-region (keyword fallback for new cards).
     Europe & Russia first, then the others; a click filters the case studies grid. */
  var REGIONS = [
    { id: 'europe-russia', name: 'Europe & Russia', kw: /russia|nato|europe|\beu\b|baltic|ukrain|romania|moldova|poland|denmark|france|spain|germany|italy|balkan|black sea|kremlin/i },
    { id: 'middle-east',   name: 'Middle East',     kw: /iran|iraq|israel|gaza|lebanon|syria|yemen|houthi|hormuz|gulf|saudi|oman|middle east|red sea/i },
    { id: 'asia-pacific',  name: 'Asia & Pacific',  kw: /china|japan|taiwan|korea|india|pakistan|afghan|taliban|asia|pacific|cambodia|thailand|philippin/i },
    { id: 'africa',        name: 'Africa',          kw: /africa|sahel|mali|libya|sudan|niger|morocco|ceuta|somalia|ethiopia/i },
    { id: 'americas',      name: 'Americas',        kw: /venezuela|cuba|mexico|brazil|latin america|canada|panama|colombia/i },
    { id: 'arctic',        name: 'Arctic',          kw: /arctic|greenland|svalbard/i }
  ];
  function regionsOf(card) {
    var r = (card.getAttribute('data-region') || '').trim();
    if (r) return r.split(/\s+/);
    var tag = (card.querySelector('.case-tag') || {}).textContent || '';
    var found = REGIONS.filter(function (R) { return R.kw.test(tag); }).map(function (R) { return R.id; });
    card.setAttribute('data-region', found.join(' '));
    return found;
  }
  var regionHost = document.getElementById('regions-grid');
  if (regionHost) {
    var byRegion = {};
    cards.forEach(function (card, i) {
      regionsOf(card).forEach(function (id) { (byRegion[id] = byRegion[id] || []).push(all[i]); });
    });
    regionHost.innerHTML = REGIONS.filter(function (R) { return byRegion[R.id]; }).map(function (R) {
      var list = byRegion[R.id], top = list[0], n = list.length;
      var pic = list.filter(function (d) { return d.img; })[0] || top;
      return '<a class="region" href="#case-studies" data-region="' + R.id + '" data-name="' + esc(R.name) + '">' +
        (pic.img ? '<span class="region__media"><img src="' + esc(pic.img) + '" alt="" loading="lazy" /></span>'
                 : '<span class="region__media case-card__media--type"><span>' + esc(top.type || R.name) + '</span></span>') +
        '<span class="region__name">' + esc(R.name) + '</span>' +
        '<span class="region__count">' + n + (n === 1 ? ' analysis' : ' analyses') + '</span>' +
        '<span class="region__latest"><b>Latest</b> ' + esc(top.title) + '</span></a>';
    }).join('');

    var filterBar = document.getElementById('case-filter');
    var empty = document.getElementById('case-grid-empty');
    function clearRegion() {
      var chip = filterBar && filterBar.querySelector('.case-filter__region');
      if (chip) chip.remove();
    }
    function applyRegion(id, name) {
      var visible = 0;
      cards.forEach(function (card) {
        var on = regionsOf(card).indexOf(id) !== -1;
        card.classList.toggle('is-hidden', !on);
        if (on) visible++;
      });
      if (empty) empty.classList.toggle('is-visible', visible === 0);
      if (filterBar) {
        filterBar.querySelectorAll('.case-filter__btn').forEach(function (b) { b.classList.remove('is-active'); });
        clearRegion();
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'case-filter__btn case-filter__region is-active';
        chip.setAttribute('aria-label', 'Remove region filter: ' + name);
        chip.textContent = name + ' ×';
        chip.addEventListener('click', function () {
          var allBtn = filterBar.querySelector('.case-filter__btn[data-filter="all"]');
          if (allBtn) allBtn.click(); else clearRegion();
        });
        filterBar.appendChild(chip);
      }
    }
    regionHost.addEventListener('click', function (e) {
      var a = e.target.closest('a.region');
      if (!a) return;
      applyRegion(a.getAttribute('data-region'), a.getAttribute('data-name'));
    });
    if (filterBar) filterBar.addEventListener('click', function (e) {
      var b = e.target.closest('.case-filter__btn');
      if (b && !b.classList.contains('case-filter__region')) clearRegion();
    });
  }
})();

/* === ARCHIVE FILTER === */
(function () {
  const btns  = document.querySelectorAll('.filter-btn');
  const items = document.querySelectorAll('.archive-item');
  if (!btns.length) return;

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;

      items.forEach(item => {
        const match = filter === 'all' || item.dataset.category === filter;
        item.style.display = match ? '' : 'none';
        // re-trigger reveal animation
        if (match) {
          item.classList.remove('visible');
          setTimeout(() => item.classList.add('visible'), 30);
        }
      });
    });
  });
})();

/* === CONTACT FORM ===
   data-endpoint set (Web3Forms) → the message is POSTed there as JSON.
   data-endpoint empty → the visitor's email app opens with the message pre-filled.
   Success is shown only when the endpoint confirms delivery. */
(function () {
  const form = document.querySelector('#contact-form');
  if (!form) return;

  const btn      = form.querySelector('.form-submit');
  const status   = form.querySelector('.form-status');
  const endpoint = (form.dataset.endpoint || '').trim();
  const inbox    = form.dataset.fallbackEmail || 'info@insidergeo.com';
  const label    = btn.textContent;
  const field    = id => form.querySelector('#' + id);

  function setStatus(msg, kind) {
    if (!status) return;
    status.textContent = msg;
    status.className = 'form-status' + (kind ? ' form-status--' + kind : '');
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();

    const trap = form.querySelector('[name="botcheck"]');
    if (trap && (trap.type === 'checkbox' ? trap.checked : trap.value)) return;   // filled by a bot

    const name    = field('name').value.trim();
    const org     = field('org').value.trim();
    const email   = field('email').value.trim();
    const message = field('message').value.trim();
    const typeSel = field('type');
    const type    = typeSel.value ? typeSel.options[typeSel.selectedIndex].text : 'General';

    if (!name || !email || !message) {
      setStatus('Please fill in your name, email and message.', 'error');
      return;
    }
    if (!field('email').checkValidity()) {
      setStatus('That email address does not look right.', 'error');
      field('email').focus();
      return;
    }

    if (!endpoint) {
      const subject = '[GeoInsider] ' + type + ' — ' + name;
      const body = 'Name: ' + name + '\nOrganization: ' + (org || '—') + '\nEmail: ' + email +
                   '\nInquiry type: ' + type + '\n\n' + message;
      window.location.href = 'mailto:' + inbox + '?subject=' + encodeURIComponent(subject) +
                             '&body=' + encodeURIComponent(body);
      setStatus('Your email app should now open with the message ready to send. If nothing happens, write to ' + inbox + '.', 'info');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Sending…';
    setStatus('', '');
    try {
      const data = Object.fromEntries(new FormData(form));
      delete data.botcheck;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data)
      });
      const reply = await res.json().catch(() => ({}));
      if (!res.ok || reply.success === false) throw new Error(reply.message || 'HTTP ' + res.status);
      form.reset();
      btn.textContent = 'Message Sent ✓';
      setStatus('Thanks, your message has been delivered.', 'success');
      setTimeout(() => { btn.textContent = label; btn.disabled = false; }, 4000);
    } catch (err) {
      btn.textContent = label;
      btn.disabled = false;
      setStatus('The message could not be sent. Please email ' + inbox + ' directly.', 'error');
    }
  });
})();


/* ============================================================
   LIVE ON X — fills #live-x from /api/x-latest (Vercel function).
   The section stays hidden if the API is not configured or fails.
   ============================================================ */
(function () {
  const section = document.getElementById('live-x');
  const list = document.getElementById('live-x-list');
  if (!section || !list || !window.fetch) return;

  function ago(iso) {
    const d = new Date(iso); const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + 'm ago';
    if (s < 86400) return Math.round(s / 3600) + 'h ago';
    if (s < 7 * 86400) return Math.round(s / 86400) + 'd ago';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function render(posts) {
    list.textContent = '';
    posts.forEach(function (p) {
      const li = document.createElement('li'); li.className = 'livex__item';
      const time = document.createElement('time'); time.className = 'livex__time';
      time.dateTime = p.created_at; time.textContent = ago(p.created_at);
      const a = document.createElement('a'); a.className = 'livex__link';
      a.href = p.url; a.target = '_blank'; a.rel = 'noopener';
      const txt = document.createElement('p'); txt.className = 'livex__text'; txt.textContent = p.text;
      a.appendChild(txt); li.appendChild(time); li.appendChild(a); list.appendChild(li);
    });
  }

  function fallback() {
    list.innerHTML = '<li class="livex__item livex__item--empty"><p class="livex__text">Real-time updates, breaking news and threads from @InsiderGeo.</p></li>';
  }

  const src = section.getAttribute('data-src') || '/api/x-latest';
  fetch(src, { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : { posts: [] }; })
    .then(function (d) { var p = Array.isArray(d.posts) ? d.posts : []; if (p.length) render(p); else fallback(); })
    .catch(fallback);
})();
