/* Athenable — shared navigation, footer, embeds and front-end mocks.
   IMPORTANT FOR IMPLEMENTATION:
   - Login now calls the real server-side check (/api/client/login, single
     shared access code per client — see src/lib/clients.ts).
   - Account creation and academy progress below are still FRONT-END MOCKS.
     Account storage and progress tracking must be implemented server-side.
     Never check codes or store client data in this file.
*/
(function () {
  // ---- Links and embeds: edit here -------------------------------------
  var LINKS = {
    calendly: 'https://calendly.com/rachelashley-athenable/30min',
    linkedinProfile: 'https://www.linkedin.com/in/rachel-a-84b718253/',
    linkedinGroup: 'https://www.linkedin.com/groups/35150004/',
    instagram: 'https://www.instagram.com/a.thenable/',
    youtube: 'https://www.youtube.com/@athenable-v4r',
    // Stripe Payment Link or Checkout URL for the MedTech subscription (created in Stripe). Leave empty until ready.
    payment: ''
  };
  var EMBEDS = {
    // URL of the published Lovable prototype (Technology section). Leave empty until it is ready.
    lovableDemoUrl: '',
    // YouTube video ID of the 60-second Athenable SPP demo (In Action section).
    sppVideoId: ''
  };
  window.ATHENABLE_LINKS = LINKS;

  var body = document.body;
  var R = body.getAttribute('data-root') || '';          // '' on root pages, '../' in /blog and /academy
  var page = body.getAttribute('data-page') || '';
  var home = R + 'index.html';
  var onLanding = page === 'home';
  function anchor(id) { return onLanding ? '#' + id : home + '#' + id; }
  function cur(key) { return page === key ? ' aria-current="page"' : ''; }

  var flake = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M12 5.5l-2-2M12 5.5l2-2M12 18.5l-2 2M12 18.5l2 2M6 8.6l-2.7-.3M6 8.6l-.8-2.6M18 15.4l2.7.3M18 15.4l.8 2.6M6 15.4l-2.7.3M6 15.4l-.8 2.6M18 8.6l2.7-.3M18 8.6l.8-2.6"/></svg>';
  var lock = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';

  var nav =
    '<a class="skip" href="#main">Skip to content</a>' +
    '<header class="nav" id="nav"><div class="container">' +
      '<a class="brand" href="' + (onLanding ? '#top' : home + '#top') + '" aria-label="Athenable — back to top">' + flake + '<span>ATHENABLE</span></a>' +
      '<a class="nav__login" href="' + R + 'client-access.html" aria-label="Client Login"' + cur('login') + '>' + lock + '<span>Client Login</span></a>' +
      // Languages of the live site (next-intl: fr default, en, nl). The prototype is written in English only.
      '<div class="nav__lang" role="group" aria-label="Language">' + ['EN', 'FR', 'NL'].map(function (l) {
        return '<button type="button" lang="' + l.toLowerCase() + '" data-lang="' + l.toLowerCase() + '" aria-pressed="' + (l === 'EN') + '">' + l + '</button>';
      }).join('') + '</div>' +
      '<ul class="nav__links">' +
        '<li><a href="' + R + 'blog/index.html"' + cur('blog') + '>Blog</a></li>' +
        '<li><a href="' + R + 'academy/index.html"' + cur('academy') + '>Academy</a></li>' +
      '</ul>' +
    '</div></header>';

  // Language switcher (prototype): the choice is remembered; translations come from messages/{fr,en,nl}.json at launch.
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.nav__lang button'); if (!b) return;
    var lang = b.getAttribute('data-lang');
    document.querySelectorAll('.nav__lang button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    try { localStorage.setItem('athenable-lang', lang); } catch (err) {}
    var t = document.getElementById('lang-toast');
    if (!t) { t = document.createElement('div'); t.id = 'lang-toast'; t.className = 'lang-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = lang === 'en' ? 'English selected.' : (lang === 'fr' ? 'Version française' : 'Nederlandse versie') + ': available at launch on athenable.app' + (lang === 'fr' ? '' : '/' + lang) + '. This prototype is in English.';
    t.classList.add('is-on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('is-on'); }, 3800);
  });

  var footer =
    '<footer class="footer"><div class="container footer__row">' +
      '<span class="footer__legal">© Athenable · Brussels · <a href="/mentions-legales">Legal notice</a> · <a href="/confidentialite">Privacy</a> · <a href="/cgu">Terms</a></span>' +
      '<nav class="footer__social" aria-label="Social media">' +
        '<a data-link="linkedinProfile" href="#" aria-label="LinkedIn"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.32-1.96 2.69V21h-4z"/></svg></a>' +
        '<a data-link="instagram" href="#" aria-label="Instagram"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a>' +
        '<a data-link="youtube" href="#" aria-label="YouTube"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.6 2.6 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z"/></svg></a>' +
      '</nav>' +
    '</div></footer>';

  var h = document.getElementById('site-header'); if (h) h.outerHTML = nav;
  var f = document.getElementById('site-footer'); if (f) f.outerHTML = footer;

  document.querySelectorAll('[data-link]').forEach(function (a) {
    var key = a.getAttribute('data-link');
    if (LINKS[key]) a.setAttribute('href', LINKS[key]);
  });


  // Fit text to the full width of its container (hero banner)
  function fitAll() {
    document.querySelectorAll('.fit-text').forEach(function (el) {
      var box = el.parentElement, avail = box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft) - parseFloat(getComputedStyle(box).paddingRight);
      el.style.whiteSpace = 'nowrap'; el.style.fontSize = '100px';
      var size = Math.floor(100 * avail / el.scrollWidth), max = parseFloat(el.getAttribute('data-max')) || 999;
      if (size > max) size = max;
      if (size < 15) { el.style.whiteSpace = 'normal'; size = 15; }
      var min = parseFloat(el.getAttribute('data-min')) || (el.hasAttribute('data-max') ? Math.min(30, max) : 15);
      if (size < min) { el.style.whiteSpace = 'normal'; size = min; }
      el.style.fontSize = size + 'px';
    });
  }
  fitAll();
  addEventListener('resize', fitAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);

  // Payment button: only active once a real payment link exists
  var payLink = document.getElementById('pay-link');
  if (payLink) {
    if (LINKS.payment) { payLink.href = LINKS.payment; }
    else { payLink.setAttribute('aria-disabled', 'true'); payLink.addEventListener('click', function (e) { e.preventDefault(); }); payLink.title = 'Payment link coming soon'; }
  }
  // Lovable prototype link (Technology)
  var demoLink = document.getElementById('lovable-link');
  if (demoLink && EMBEDS.lovableDemoUrl) { demoLink.href = EMBEDS.lovableDemoUrl; demoLink.target = '_blank'; demoLink.rel = 'noopener'; }
  // Lovable prototype slot (Technology)
  var slot = document.getElementById('lovable-slot');
  if (slot && EMBEDS.lovableDemoUrl) {
    var ifr = document.createElement('iframe');
    ifr.src = EMBEDS.lovableDemoUrl; ifr.title = 'Athenable interactive demonstration'; ifr.loading = 'lazy';
    slot.innerHTML = ''; slot.classList.add('has-embed'); slot.appendChild(ifr);
    var st = document.getElementById('lovable-status'); if (st) st.hidden = true;
  }
  // SPP video (In Action)
  var vid = document.getElementById('spp-video');
  if (vid && EMBEDS.sppVideoId) {
    vid.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + EMBEDS.sppVideoId + '" title="Athenable SPP in 60 seconds" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
  }

  // Team (About) — data lives in assets/team.js. Click a face to bring that member to the front.
  var team = document.getElementById('team');
  if (team && window.ATHENABLE_TEAM && window.ATHENABLE_TEAM.length) {
    var T = window.ATHENABLE_TEAM, current = 0;
    var person = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="9" r="4"/><path d="M4.5 20c1.4-3.6 4.2-5.2 7.5-5.2s6.1 1.6 7.5 5.2"/></svg>';
    function face(m) {
      if (m.photo) return '<img src="' + m.photo + '" alt="">';
      if (m.todo && /^\[/.test(m.name)) return person;
      if (m.initials) return m.initials;
      var w = m.name.split(/\s+/); // first name + last name initials
      return (w[0].charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase();
    }
    function card(m) {
      var li = m.linkedin ? '<a class="team-link" href="' + m.linkedin + '" target="_blank" rel="noopener">LinkedIn profile</a>' : '<span class="team-link team-link--todo">LinkedIn: to add</span>';
      return '<div class="team-face team-face--lg">' + face(m) + '</div>' +
        '<h3 class="team-name"><span>' + (m.displayName || m.name) + '</span></h3>' +
        '<p class="team-role">' + m.role + '</p>' +
        '<p class="team-bio">' + m.bio + '</p>' + li;
    }
    team.innerHTML =
      '<div class="team-stage" id="team-stage" aria-live="polite">' + card(T[0]) + '</div>' +
      '<div class="team-picker">' +
        '<button class="team-arrow" type="button" data-dir="-1" aria-label="Previous member">‹</button>' +
        '<ul class="team-faces" role="tablist" aria-label="Team members">' +
          T.map(function (m, k) {
            return '<li><button type="button" role="tab" class="team-pick" data-i="' + k + '" aria-selected="' + (k === 0) + '" aria-controls="team-stage">' +
              '<span class="team-face">' + face(m) + '</span><span class="team-pick__label">' + (m.label || (m.todo && /^\[/.test(m.name) ? m.role : m.name.split(' ')[0])) + '</span></button></li>';
          }).join('') +
        '</ul>' +
        '<button class="team-arrow" type="button" data-dir="1" aria-label="Next member">›</button>' +
      '</div>';
    var stageEl = document.getElementById('team-stage');
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function show(k) {
      k = (k + T.length) % T.length;
      if (k === current) return;
      var dir = k > current ? 1 : -1; current = k;
      team.querySelectorAll('.team-pick').forEach(function (b) { b.setAttribute('aria-selected', String(+b.getAttribute('data-i') === k)); });
      if (still) { stageEl.innerHTML = card(T[k]); return; }
      stageEl.style.setProperty('--dir', dir);
      stageEl.classList.remove('is-in'); stageEl.classList.add('is-out');
      setTimeout(function () {
        stageEl.innerHTML = card(T[k]);
        stageEl.classList.remove('is-out'); void stageEl.offsetWidth; stageEl.classList.add('is-in');
      }, 260);
    }
    team.addEventListener('click', function (e) {
      var b = e.target.closest('.team-pick'), a = e.target.closest('.team-arrow');
      if (b) show(+b.getAttribute('data-i'));
      if (a) show(current + (+a.getAttribute('data-dir')));
    });
    team.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        show(current + (e.key === 'ArrowRight' ? 1 : -1));
        var b = team.querySelector('.team-pick[data-i="' + current + '"]'); if (b) b.focus();
      }
    });
  }

  // --- Client login ------------------------------------------------------
  // Real server-side check: a single shared access code identifies the
  // client (no separate per-user account). The username field is kept for
  // the UI but isn't verified.
  var login = document.getElementById('login-form');
  if (login) {
    login.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = (login.querySelector('[name="code"]').value || '').trim();
      var msg = document.getElementById('login-message');
      msg.hidden = true;
      if (!code) { msg.textContent = 'Please enter your access code.'; msg.hidden = false; return; }
      var btn = login.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      fetch('/api/client/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: code })
      }).then(function (r) {
        return r.json().then(function (data) { return { ok: r.ok, data: data }; });
      }).then(function (res) {
        if (!res.ok) {
          msg.textContent = 'Invalid access code.';
          msg.hidden = false;
          if (btn) btn.disabled = false;
          return;
        }
        window.location.href = res.data.redirect;
      }).catch(function () {
        msg.textContent = 'Connection error — please try again.';
        msg.hidden = false;
        if (btn) btn.disabled = false;
      });
    });
  }

  // --- MedTech "Create an account" (MOCK) --------------------------------
  var signup = document.getElementById('medtech-signup');
  if (signup) {
    signup.addEventListener('submit', function (e) {
      e.preventDefault();
      var next = document.getElementById('signup-next');
      signup.hidden = true; next.hidden = false;
      next.querySelector('a').focus();
    });
  }

  // Academy: see assets/academy.js

  // Background videos: the poster shows at once; the video fades in only when it really plays
  // (no visible buffering or stutter). Paused for reduced motion and when the tab is hidden.
  document.querySelectorAll('.page-video').forEach(function (v) {
    var reducedMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) { v.removeAttribute('autoplay'); v.pause(); return; }
    function show() { v.classList.add('is-playing'); }
    if (v.readyState >= 3 && !v.paused) show(); else v.addEventListener('playing', show, { once: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); else v.play().catch(function () {}); });
  });

  // Blog / Athenable Journal: see assets/journal.js
})();
