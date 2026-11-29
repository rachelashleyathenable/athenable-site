/* Athenable Journal — front-end behaviour (prototype).
   Port to React components in the Next.js repo; data from Sanity (sanity-schema/queries.ts).
   Data: window.JOURNAL (assets/journal-data.js). In production the same shapes come from Sanity.
   - Crystalline emblem (inline SVG, reusable via [data-emblem])
   - Generative crystalline covers (used when an article has no cover image)
   - Featured insight, latest insights grid, topic capsule with travelling light,
     search (title, excerpt, tags), sort (newest, oldest, featured first)
   - Article page (blog/article.html?slug=...) */
(function () {
  var J = window.JOURNAL; if (!J) return;
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cats = {}; J.categories.forEach(function (c) { cats[c.slug] = c; });
  var uid = 0;

  // ---------- emblem ----------
  // Minimal flake, same drawing as the Athenable logo (6 axes, one chevron near each tip)
  function emblem(size) {
    var id = 'em' + (++uid), arms = '';
    for (var k = 0; k < 6; k++) {
      arms += '<g transform="rotate(' + (k * 60) + ' 50 50)"><path d="M50 50 L50 8"/><path d="M50 20 L42 12 M50 20 L58 12"/></g>';
    }
    return '<svg class="emblem" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + 's" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<mask id="' + id + 'm"><g stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none">' + arms + '</g></mask></defs>' +
      '<g class="emblem__body"><g class="emblem__lines" fill="none" stroke-linecap="round" stroke-linejoin="round">' + arms + '</g>' +
      '<g mask="url(#' + id + 'm)"><rect class="emblem__sheen" x="-60" y="0" width="40" height="100" fill="url(#' + id + 's)" transform="skewX(-20)"/></g></g></svg>';
  }
  document.querySelectorAll('[data-emblem]').forEach(function (el) { el.innerHTML = emblem(el.getAttribute('data-emblem') || 48); });

  // Hero flake moves like the home-page crystal: slow turn on itself (0.15 rad/s),
  // and the mouse turns it in 3D (one screen width or height = one full 360° turn), with easing.
  (function () {
    var host = document.querySelector('.j-hero__emblem'); if (!host || reduced) return;
    var svg = host.querySelector('.emblem'); host.classList.add('is-3d');
    var spinT = 0, spin = 0, tipT = 0, tip = 0, lx = null, ly = null, last = 0;
    addEventListener('pointermove', function (e) {
      if (lx !== null && e.pointerType !== 'touch') { spinT += (e.clientX - lx) / innerWidth * 360; tipT += (e.clientY - ly) / innerHeight * 360; }
      lx = e.clientX; ly = e.clientY;
    }, { passive: true });
    document.addEventListener('pointerleave', function () { lx = ly = null; });
    function frame(now) {
      var dt = Math.min((now - last) / 1000 || 0.016, 0.05); last = now;
      var k = 1 - Math.pow(0.004, dt);
      spin += (spinT - spin) * k; tip += (tipT - tip) * k;
      var auto = now / 1000 * 0.15 * 180 / Math.PI;
      svg.style.transform = 'rotateX(' + (tip + 7) + 'deg) rotateY(' + (spin + auto) + 'deg)';
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  // ---------- icons ----------
  var ICONS = {
    all: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><circle cx="12" cy="12" r="2.2"/>',
    capsule: '<rect x="3.5" y="8.5" width="17" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M12 8.2l-2.6 7.4" transform="rotate(-35 12 12)"/>',
    network: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M12 7v4M12 11l-6 5.3M12 11l6 5.3M7 18h10"/>',
    pulse: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    neural: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'
  };
  function icon(key, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 22) + '" height="' + (s || 22) + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[key] + '</svg>'; }

  // ---------- generative cover (until a cover image is set in Sanity) ----------
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function cover(post) {
    var c = cats[post.category] || J.categories[0], h = hash(post.slug), rnd = function () { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    var cx = 30 + rnd() * 40, cy = 30 + rnd() * 40, rot = rnd() * 60, lines = '', dots = '';
    for (var k = 0; k < 6; k++) {
      var a = (rot + k * 60) * Math.PI / 180, L = 28 + rnd() * 14;
      lines += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(a) * L).toFixed(1) + '" y2="' + (cy + Math.sin(a) * L).toFixed(1) + '"/>';
      for (var b = 1; b <= 2; b++) {
        var bx = cx + Math.cos(a) * L * b / 3, by = cy + Math.sin(a) * L * b / 3, bl = 6 + rnd() * 6;
        [-1, 1].forEach(function (sg) { var ba = a + sg * Math.PI / 3; lines += '<line x1="' + bx.toFixed(1) + '" y1="' + by.toFixed(1) + '" x2="' + (bx + Math.cos(ba) * bl).toFixed(1) + '" y2="' + (by + Math.sin(ba) * bl).toFixed(1) + '"/>'; });
      }
    }
    for (var d = 0; d < 40; d++) dots += '<circle cx="' + (rnd() * 160).toFixed(1) + '" cy="' + (rnd() * 100).toFixed(1) + '" r="' + (0.2 + rnd() * 0.6).toFixed(2) + '"/>';
    return '<svg class="cover-art" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><radialGradient id="cg' + (++uid) + '" cx="' + (cx / 160) + '" cy="' + (cy / 100) + '" r=".8"><stop offset="0" stop-color="' + c.accent + '" stop-opacity=".55"/><stop offset="1" stop-color="#0D1830" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="160" height="100" fill="#0F1D3A"/><rect width="160" height="100" fill="url(#cg' + uid + ')"/>' +
      '<g fill="#BFD3FF" opacity=".6">' + dots + '</g>' +
      '<g stroke="' + c.accent + '" stroke-width=".7" stroke-linecap="round" opacity=".95" transform="translate(' + (cx < 80 ? 40 : -10) + ' 0)">' + lines + '</g></svg>';
  }

  // ---------- helpers ----------
  var fmts = {}; (J.formats || []).forEach(function (f) { fmts[f.slug] = f; });
  var seriesBy = {}; (J.series || []).forEach(function (s) { seriesBy[s.slug] = s; });
  function author(p) { return (J.authors && J.authors[p.author]) || { name: p.author || 'Athenable' }; }
  function fmtDate(iso) { var d = new Date(iso + 'T00:00:00'); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function catLabel(slug) { var c = cats[slug]; return c ? '<span class="j-cat" style="--accent:' + c.accent + '">' + icon(c.icon, 14) + esc(c.title) + '</span>' : ''; }
  function fmtLabel(slug) { var f = fmts[slug]; return f ? '<span class="j-format">' + esc(f.title) + '</span>' : ''; }
  function sampleBadge(p) { return p.sample ? '<span class="j-sample">Sample</span>' : ''; }
  function top(p) { return '<div class="j-card__top">' + catLabel(p.category) + fmtLabel(p.format) + sampleBadge(p) + '</div>'; }
  function meta(p) { return '<p class="j-meta"><span class="j-meta__author">' + esc(author(p).name) + '</span><span>' + fmtDate(p.publishedAt) + '</span><span>' + p.readingTime + ' min read</span></p>'; }
  function url(p) { return 'article.html?slug=' + encodeURIComponent(p.slug); }
  function mediaFor(p) { return p.coverImage ? '<img src="' + esc(p.coverImage) + '" alt="' + esc(p.coverAlt || '') + '" loading="lazy">' : cover(p); }
  function card(p, h) {
    h = h || 'h3';
    return '<article class="j-card">' +
      '<a class="j-card__media" href="' + url(p) + '" tabindex="-1" aria-hidden="true">' + mediaFor(p) + '</a>' + top(p) +
      '<' + h + '><a href="' + url(p) + '">' + esc(p.title) + '</a></' + h + '>' +
      '<p class="j-excerpt">' + esc(p.excerpt) + '</p>' + meta(p) +
      '<a class="j-read" href="' + url(p) + '">Read article</a></article>';
  }
  function byDate(a, b) { return a.publishedAt < b.publishedAt ? 1 : -1; }

  // ---------- newsletter (prototype: no data is sent; production → /api/newsletter, HubSpot-ready) ----------
  document.querySelectorAll('.j-news form').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      f.hidden = true; f.parentNode.querySelector('.j-news__done').hidden = false;
    });
  });

  // ---------- Journal home ----------
  var feat = document.getElementById('j-featured');
  if (document.getElementById('j-grid') && !document.getElementById('j-article')) {
    var featured = J.posts.filter(function (p) { return p.slug === J.featuredSlug; })[0] || J.posts[0];
    if (feat) feat.innerHTML =
      '<a class="j-feature__media" href="' + url(featured) + '" tabindex="-1" aria-hidden="true">' + mediaFor(featured) + '</a>' +
      '<div class="j-feature__body">' + top(featured) +
        '<h3><a href="' + url(featured) + '">' + esc(featured.title) + '</a></h3>' +
        '<p class="j-excerpt">' + esc(featured.excerpt) + '</p>' + meta(featured) +
        '<a class="j-read" href="' + url(featured) + '">Read article</a>' +
      '</div>';

    var state = { cat: '', fmt: '', q: '', sort: 'newest' }, lastX = null;

    // pillars
    var pil = document.getElementById('j-pillars');
    if (pil) {
      pil.innerHTML = J.categories.slice().sort(function (a, b) { return a.order - b.order; }).map(function (c) {
        var n = J.posts.filter(function (p) { return p.category === c.slug; }).length;
        return '<button type="button" class="j-pillar' + (c.primary ? ' j-pillar--primary' : '') + '" data-cat="' + c.slug + '" style="--accent:' + c.accent + '">' +
          '<span class="j-pillar__num">' + c.number + '</span>' +
          '<span class="j-pillar__icon">' + icon(c.icon, c.primary ? 30 : 22) + '</span>' +
          (c.primary ? '<span class="j-pillar__tag">Primary pillar</span>' : '') +
          '<span class="j-pillar__title">' + esc(c.title) + '</span>' +
          '<span class="j-pillar__desc">' + esc(c.description) + '</span>' +
          (c.primary ? '<span class="j-pillar__topics">' + c.topics.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</span>' : '') +
          '<span class="j-pillar__count">' + n + (n === 1 ? ' article' : ' articles') + '</span>' +
        '</button>';
      }).join('');
      pil.querySelectorAll('.j-pillar').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = track.querySelector('.j-tab[data-cat="' + b.getAttribute('data-cat') + '"]'); if (t) t.click();
          document.getElementById('j-latest').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        });
      });
    }

    // topic capsule
    var bar = document.getElementById('j-topics'), track = bar.querySelector('.j-topics__track'), lamp = bar.querySelector('.j-lamp');
    var tabs = [{ slug: '', title: 'All topics', icon: 'all', accent: '#BFD3FF' }].concat(J.categories.slice().sort(function (a, b) { return a.order - b.order; }));
    track.insertAdjacentHTML('beforeend', tabs.map(function (c, i) {
      return '<button class="j-tab" type="button" data-cat="' + c.slug + '" aria-pressed="' + (i === 0) + '" style="--accent:' + c.accent + '">' + icon(c.icon, 20) + '<span>' + esc(c.title) + '</span></button>';
    }).join(''));
    var desc = document.getElementById('j-topic-desc') || {};
    function active() { return track.querySelector('[aria-pressed="true"]'); }
    function moveLamp(el, instant) {
      if (!el) return;
      var x = el.offsetLeft, w = el.offsetWidth;
      if (!instant && !reduced && lastX !== null && Math.abs(x - lastX) > 2) {
        lamp.classList.remove('is-travel'); void lamp.offsetWidth; lamp.classList.add('is-travel');
        lamp.style.setProperty('--dir', x > lastX ? 1 : -1);
      }
      lamp.style.width = w + 'px'; lamp.style.transform = 'translateX(' + x + 'px)';
      lamp.style.setProperty('--accent', el.style.getPropertyValue('--accent'));
      lastX = x;
    }
    lamp.addEventListener('animationend', function () { lamp.classList.remove('is-travel'); });
    track.querySelectorAll('.j-tab').forEach(function (b) {
      b.addEventListener('mouseenter', function () { moveLamp(b); });
      b.addEventListener('focus', function () { moveLamp(b); });
      b.addEventListener('click', function () {
        track.querySelectorAll('.j-tab').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true'); moveLamp(b);
        var tl = track.scrollLeft + b.offsetLeft - (track.clientWidth - b.offsetWidth) / 2;
        track.scrollTo({ left: tl, behavior: reduced ? 'auto' : 'smooth' });
        state.cat = b.getAttribute('data-cat');
        var c = cats[state.cat];
        desc.innerHTML = c ? esc(c.description) : 'Every publication, across the five editorial pillars.';
        render();
      });
    });
    track.addEventListener('mouseleave', function () { moveLamp(active()); });
    addEventListener('resize', function () { moveLamp(active(), true); });
    requestAnimationFrame(function () { moveLamp(active(), true); bar.classList.add('is-ready'); });

    var fsel = document.getElementById('j-format');
    fsel.insertAdjacentHTML('beforeend', J.formats.map(function (f) { return '<option value="' + f.slug + '">' + esc(f.title) + '</option>'; }).join(''));
    fsel.addEventListener('change', function (e) { state.fmt = e.target.value; render(); });
    document.getElementById('j-search').addEventListener('input', function (e) { state.q = e.target.value.trim().toLowerCase(); render(); });
    document.getElementById('j-sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });

    var grid = document.getElementById('j-grid'), count = document.getElementById('j-count'), none = document.getElementById('j-none');
    function render() {
      var list = J.posts.filter(function (p) {
        if (state.cat && p.category !== state.cat) return false;
        if (state.fmt && p.format !== state.fmt) return false;
        if (!state.q) return true;
        return (p.title + ' ' + p.excerpt + ' ' + (p.tags || []).join(' ')).toLowerCase().indexOf(state.q) !== -1;
      });
      list.sort(function (a, b) {
        if (state.sort === 'oldest') return a.publishedAt < b.publishedAt ? -1 : 1;
        if (state.sort === 'featured' && !!a.featured !== !!b.featured) return a.featured ? -1 : 1;
        return byDate(a, b);
      });
      var LIMIT = 4; // the Journal home shows the 4 most recent matches
      grid.innerHTML = list.slice(0, LIMIT).map(function (p) { return card(p); }).join('');
      count.textContent = list.length > LIMIT ? LIMIT + ' of ' + list.length + ' articles' : list.length + (list.length === 1 ? ' article' : ' articles');
      none.hidden = list.length > 0;
    }
    render();

    // editorial series
    var ser = document.getElementById('j-series');
    if (ser) ser.innerHTML = J.series.map(function (s, i) {
      var items = J.posts.filter(function (p) { return p.series === s.slug; }).sort(function (a, b) { return a.publishedAt < b.publishedAt ? -1 : 1; });
      return '<article class="j-serie">' +
        '<div class="j-serie__head"><span class="j-serie__num">Series ' + ('0' + (i + 1)).slice(-2) + '</span><span class="j-serie__count">' + items.length + (items.length === 1 ? ' part' : ' parts') + '</span></div>' +
        '<h3>' + esc(s.title) + '</h3><p class="j-excerpt">' + esc(s.description) + '</p>' +
        (items.length ? '<ol class="j-serie__list">' + items.map(function (p) { return '<li><a href="' + url(p) + '">' + esc(p.title) + '</a></li>'; }).join('') + '</ol>' : '<p class="j-meta">First article in preparation.</p>') +
      '</article>';
    }).join('');
  }

  // ---------- article page ----------
  var art = document.getElementById('j-article');
  if (art) {
    var slug = new URLSearchParams(location.search).get('slug'), p = J.posts.filter(function (x) { return x.slug === slug; })[0];
    if (!p) { art.innerHTML = '<p class="j-excerpt">Article not found. <a class="j-read" href="index.html">Back to the Journal</a></p>'; return; }
    var a = author(p), c = cats[p.category] || {}, s = seriesBy[p.series], f = fmts[p.format] || {};
    document.title = p.title + ' — Athenable Journal';
    var pageUrl = location.href.split('#')[0];
    var share = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(pageUrl);
    var STATUSES = [['proposed', 'Proposed legislation'], ['adopted', 'Adopted'], ['in-force', 'Entered into force'], ['applicable', 'Applicable provisions'], ['guidance', 'Guidance & recommendations']];
    function section(id, title, hint) {
      return '<section class="j-sec" id="' + id + '"><h2>' + title + '</h2><p class="j-placeholder">' + hint + '</p></section>';
    }
    var related = J.posts.filter(function (x) { return x.slug !== p.slug && (x.category === p.category || (p.series && x.series === p.series)); }).sort(byDate).slice(0, 3);
    if (related.length < 3) related = related.concat(J.posts.filter(function (x) { return x.slug !== p.slug && related.indexOf(x) < 0; }).sort(byDate).slice(0, 3 - related.length));

    art.innerHTML =
      '<header class="j-art-head">' +
        '<a class="j-back" href="index.html">Athenable Journal</a>' + top(p) +
        '<h1>' + esc(p.title) + '</h1>' +
        (p.subtitle ? '<p class="j-lede">' + esc(p.subtitle) + '</p>' : '') +
        '<div class="j-byline"><span class="j-avatar" data-emblem="30"></span><div><strong>' + esc(a.name) + '</strong><span>' + esc(a.title || '') + '</span></div>' +
          '<p class="j-meta"><span>Published ' + fmtDate(p.publishedAt) + '</span>' + (p.lastReviewed ? '<span>Last reviewed ' + fmtDate(p.lastReviewed) + '</span>' : '') + '<span>' + p.readingTime + ' min read</span></p></div>' +
      '</header>' +
      '<div class="j-article__media">' + mediaFor(p) + '</div>' +
      '<div class="j-art-layout">' +
        '<aside class="j-art-side">' +
          (s ? '<div class="j-side-block"><p class="j-side-label">Editorial series</p><p class="j-side-title">' + esc(s.title) + '</p></div>' : '') +
          '<div class="j-side-block"><p class="j-side-label">Format</p><p class="j-side-title">' + esc(f.title || '') + '</p><p class="j-meta">' + esc(f.description || '') + '</p></div>' +
          '<nav class="j-side-block j-toc" aria-label="Contents"><p class="j-side-label">Contents</p><a href="#summary">Executive summary</a><a href="#context">' + (p.regulatory ? 'Regulatory context' : 'Industry context') + '</a><a href="#implications">Industry implications</a><a href="#strategic">Strategic considerations</a><a href="#perspective">Athenable perspective</a><a href="#sources">References &amp; sources</a></nav>' +
          '<a class="j-share" href="' + share + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.6 8.65 22 11.2 22 14.5V21h-4v-5.8c0-1.4 0-3.2-1.95-3.2s-2.25 1.5-2.25 3.1V21h-4z"/></svg>Share on LinkedIn</a>' +
        '</aside>' +
        '<div class="j-art-main">' +
          (p.regulatory ?
            '<div class="j-reg"><div class="j-reg__head"><span class="j-side-label">Regulatory status</span><span class="j-meta">' + esc(p.jurisdiction || '') + (p.lastReviewed ? ' · Reviewed ' + fmtDate(p.lastReviewed) : '') + '</span></div>' +
            '<ol class="j-reg__steps">' + STATUSES.map(function (st) { return '<li' + (p.regulatoryStatus === st[0] ? ' class="is-current"' : '') + '>' + st[1] + '</li>'; }).join('') + '</ol>' +
            '<p class="j-reg__note">' + (p.regulatoryStatus ? '' : 'Sample: the editor selects the status of each referenced text in Sanity. ') + 'This article is an editorial analysis. It is not legal advice and does not replace the official texts referenced below.</p></div>' : '') +
          section('summary', 'Executive summary', 'Three to five sentences: what has changed, who is concerned and why it matters.') +
          section('context', p.regulatory ? 'Regulatory context' : 'Industry context', p.regulatory ? 'The legal basis and its stage (proposed, adopted, in force, applicable), quoted from official sources only.' : 'The structural background: actors, dependencies and market dynamics.') +
          section('implications', 'Industry implications', 'Concrete consequences for manufacturers, marketing authorisation holders, distributors or MedTech companies.') +
          section('strategic', 'Strategic considerations', 'Questions and options for decision-makers. Editorial interpretation is clearly identified as such.') +
          '<section class="j-sec j-sec--perspective" id="perspective"><h2><span data-emblem="22"></span>Athenable perspective</h2><p class="j-placeholder">Optional. Athenable’s point of view, kept separate from the factual analysis.</p></section>' +
          '<section class="j-sec" id="sources"><h2>References &amp; sources</h2><ol class="j-refs">' +
            [1, 2].map(function (n) { return '<li><span class="j-ref__type">Source type</span><strong>Official source title ' + n + '</strong><span class="j-meta">Issuing institution · Publication date · Official URL</span></li>'; }).join('') +
          '</ol><p class="j-meta">Sample references. Each source is a reusable document in Sanity (title, institution, official URL, date, type).</p></section>' +
          '<ul class="j-tags">' + (p.tags || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
          '<div class="j-author-card"><span class="j-avatar" data-emblem="44"></span><div><strong>' + esc(a.name) + '</strong><span class="j-meta">' + esc(a.title || '') + '</span><p class="j-excerpt">' + esc(a.bio || '') + '</p></div></div>' +
        '</div>' +
      '</div>';
    art.querySelectorAll('[data-emblem]').forEach(function (el) { el.innerHTML = emblem(el.getAttribute('data-emblem')); });

    var rel = document.getElementById('j-related');
    if (rel) rel.innerHTML = related.map(function (x) { return card(x); }).join('');

    // SEO: metadata + Article schema (production: generateMetadata + JSON-LD in the Next.js page)
    var md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', p.seoDescription || p.excerpt);
    [['og:title', p.seoTitle || p.title], ['og:description', p.seoDescription || p.excerpt], ['og:type', 'article'], ['article:published_time', p.publishedAt], ['article:section', c.title || '']].forEach(function (m) {
      var el = document.createElement('meta'); el.setAttribute('property', m[0]); el.setAttribute('content', m[1]); document.head.appendChild(el);
    });
    var ld = document.createElement('script'); ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.excerpt, datePublished: p.publishedAt, dateModified: p.lastReviewed || p.publishedAt,
      author: { '@type': a.name === 'Athenable Editorial' ? 'Organization' : 'Person', name: a.name }, publisher: { '@type': 'Organization', name: 'Athenable' }, articleSection: c.title, keywords: (p.tags || []).join(', ') });
    document.head.appendChild(ld);
  }
})();
