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

  /* LATEST strip: the next five case studies after the three on the front page, newest first (by card date). */
  var strip = document.getElementById('latest-strip');
  if (strip) {
    var dated = all.map(function (d, i) { var t = Date.parse(d.date); return { d: d, t: isNaN(t) ? -Infinity : t, i: i }; });
    dated.sort(function (a, b) { return (b.t - a.t) || (a.i - b.i); });
    strip.innerHTML = dated.slice(3, 8).map(function (x) { return story(x.d, 'story--compact', false, false, 'li').replace('<strong>GeoInsider</strong> · ', ''); }).join('');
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
