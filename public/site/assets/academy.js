/* Athenable Academy — adaptive learning prototype.
   PROTOTYPE ONLY: account, profile, assessment results and progress are stored in this browser
   (LS). No password is stored. In production: learner accounts reuse the existing
   Athenable session mechanism (signed cookie, src/lib/clients.ts) + Neon Postgres, content from Sanity.
   See README-for-Claude-Code.md → Academy. */
(function () {
  var A = window.ACADEMY, app = document.getElementById('ac-app'); if (!A || !app) return;
  var KEY_ACCOUNTS = 'athenable-academy-accounts', KEY_SESSION = 'athenable-academy-session';
  var dims = {}; A.dimensions.forEach(function (d) { dims[d.id] = d; });

  // ---------- state ----------
  // Each account keeps its own profile, results and progress (by email). No password is ever stored here.
  // Storage can be blocked (private mode, sandboxed viewers): fall back to memory so the page always renders.
  function memStore() { var m = {}; return { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } }; }
  function safeStore(name) { try { var st = window[name]; st.setItem('__t', '1'); st.removeItem('__t'); return st; } catch (e) { return memStore(); } }
  var LS = safeStore('localStorage'), SS = safeStore('sessionStorage');
  function read(store, k) { try { return JSON.parse(store.getItem(k)); } catch (e) { return null; } }
  function write(store, k, v) { try { if (v === null) store.removeItem(k); else store.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var accounts = read(LS, KEY_ACCOUNTS) || {};
  var legacy = read(LS, 'athenable-academy-v1');           // earlier prototype format
  if (legacy && legacy.account && !accounts[legacy.account.email]) { accounts[legacy.account.email.toLowerCase()] = legacy; write(LS, KEY_ACCOUNTS, accounts); }
  function blank() { return { attempts: [], done: {}, saved: [] }; }
  var session = read(LS, KEY_SESSION) || read(SS, KEY_SESSION);
  var S = (session && accounts[session.email]) || blank();
  function norm(r) { r.attempts = r.attempts || []; r.done = r.done || {}; r.saved = r.saved || []; return r; }
  norm(S);
  function save() { if (S.account) { accounts[S.account.email] = S; write(LS, KEY_ACCOUNTS, accounts); } }
  function openSession(email, remember) {
    S = norm(accounts[email]);
    write(LS, KEY_SESSION, null); write(SS, KEY_SESSION, null);
    write(remember ? LS : SS, KEY_SESSION, { email: email });
  }
  function closeSession() { write(LS, KEY_SESSION, null); write(SS, KEY_SESSION, null); S = blank(); }
  // Offer to save the login in the browser password manager (Google Password Manager in Chrome).
  function storeCredential(form, name) {
    try {
      if (!window.PasswordCredential || !navigator.credentials) return;
      navigator.credentials.store(new PasswordCredential({ id: form.email.value.trim(), password: form.pw.value, name: name || '' })).catch(function () {});
    } catch (e) {}
  }
  function nextView() { return !S.profile ? 'profile' : latest() ? 'dashboard' : 'assessment'; }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmtDate(t) { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  var flake = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M12 5.5l-2-2M12 5.5l2-2M12 18.5l-2 2M12 18.5l2 2M6 8.6l-2.7-.3M6 8.6l-.8-2.6M18 15.4l2.7.3M18 15.4l.8 2.6M6 15.4l-2.7.3M6 15.4l-.8 2.6M18 8.6l2.7-.3M18 8.6l.8-2.6"/></svg>';
  var PROFILE_ICONS = {
    student: '<path d="M3 9l9-5 9 5-9 5-9-5z"/><path d="M7 11.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5"/>',
    professional: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5v2M3.5 13h17"/>',
    entrepreneur: '<path d="M12 3c3.5 2.5 5 6 5 9.5L14.5 15h-5L7 12.5C7 9 8.5 5.5 12 3z"/><circle cx="12" cy="9.5" r="1.6"/><path d="M9.5 15L8 19l2.5-1M14.5 15l1.5 4-2.5-1"/>'
  };
  function picon(id, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 28) + '" height="' + (s || 28) + '" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + PROFILE_ICONS[id] + '</svg>'; }

  // ---------- scoring ----------
  function questionsFor(profile) { return A.questions.shared.concat(A.questions[profile] || []); }
  function scoreItem(q, chosen) {
    if (q.type === 'single') return chosen.length === 1 && q.answer.indexOf(chosen[0]) !== -1 ? 1 : 0;
    // multi: +1 per correct option chosen, -1 per wrong option chosen, scaled 0..1
    var good = 0, bad = 0; chosen.forEach(function (c) { if (q.answer.indexOf(c) !== -1) good++; else bad++; });
    return Math.max(0, (good - bad) / q.answer.length);
  }
  function computeScores(profile, answers, self) {
    var obj = {}, cnt = {};
    questionsFor(profile).forEach(function (q) { obj[q.dim] = (obj[q.dim] || 0) + scoreItem(q, answers[q.id] || []); cnt[q.dim] = (cnt[q.dim] || 0) + 1; });
    var out = {};
    A.dimensions.forEach(function (d) {
      var o = cnt[d.id] ? obj[d.id] / cnt[d.id] : 0, s = (self[d.id] || 0) / 4;
      out[d.id] = Math.round((o * 0.75 + s * 0.25) * 100); // tested understanding weighs 3× more than self-assessment
    });
    return out;
  }
  // Level is not a single average: each level requires specific skills.
  function levelOf(sc) {
    var avg = A.dimensions.reduce(function (t, d) { return t + sc[d.id]; }, 0) / A.dimensions.length;
    if (sc.strategy >= 70 && sc.agents >= 60 && avg >= 75) return 5;
    if (sc.agents >= 60 && sc.workflow >= 55 && avg >= 60) return 4;
    if (sc.workflow >= 55 && sc.tools >= 50 && avg >= 45) return 3;
    if (sc.literacy >= 50 && sc.tools >= 40) return 2;
    return 1;
  }
  function latest() { return S.attempts[S.attempts.length - 1]; }
  function moduleStatus(m, sc) {
    var min = Math.min.apply(null, m.dims.map(function (d) { return sc[d]; }));
    return min >= 80 ? 'strong' : 'focus';
  }
  function plan() {
    var p = A.pathways[S.profile], at = latest(); if (!p || !at) return null;
    var mods = p.modules.map(function (m) { return { m: m, status: moduleStatus(m, at.scores) }; });
    var rec = mods.filter(function (x) { return x.status === 'focus'; })
      .sort(function (a, b) { return Math.min.apply(null, a.m.dims.map(function (d) { return at.scores[d]; })) - Math.min.apply(null, b.m.dims.map(function (d) { return at.scores[d]; })) || a.m.level - b.m.level; })[0]
      || mods.slice().sort(function (a, b) { return b.m.level - a.m.level; })[0]; // all strong: go to the most advanced module
    var next = null;
    [rec].concat(mods).some(function (x) { return x.m.lessons.some(function (l, i) { var id = x.m.id + '-' + (i + 1); if (!S.done[id]) { next = { mod: x.m, i: i, id: id, title: l }; return true; } }); });
    return { p: p, mods: mods, rec: rec, next: next };
  }

  // ---------- views ----------
  var V = {};
  V.home = function () {
    if (S.account && S.profile && latest()) return go('dashboard');
    return '<section class="ac-hero">' +
      '<div class="ac-hero__flake">' + flake.replace(/width="26" height="26"/, 'width="84" height="84"') + '</div>' +
      '<p class="ac-eyebrow">Athenable Academy</p>' +
      '<h1>Learn AI. Build your future.</h1>' +
      '<p class="ac-lead">An adaptive learning experience designed around your ambitions, your skills and the way you work.</p>' +
      '<div class="ac-actions"><a class="btn btn--light" href="#/signup">Create an account</a><a class="btn btn--ghost-light" href="#/signin">Sign in</a></div>' +
    '</section>' +
    '<section class="ac-how">' +
      step('01', 'Choose your profile', 'Student, professional or entrepreneur.') +
      step('02', 'Take the diagnostic', 'Six skill dimensions, tested through scenarios and exercises.') +
      step('03', 'Follow your pathway', 'Modules recommended from your results, at your pace.') +
    '</section>';
    function step(n, t, d) { return '<div class="ac-how__step"><span>' + n + '</span><h3>' + t + '</h3><p>' + d + '</p></div>'; }
  };
  V.signup = function () {
    if (S.account) return go(nextView());
    return panel('Create your account', 'Save your profile, your assessment results and your progress.',
      '<form class="ac-form" id="ac-signup" method="post" action="#" autocomplete="on">' +
        '<label>First name<input id="ac-first" name="first" required autocomplete="given-name"></label>' +
        '<label>Email<input id="ac-email" type="email" name="email" required autocomplete="username email" inputmode="email"></label>' +
        '<label>Password<input id="ac-new-pw" type="password" name="pw" required minlength="8" autocomplete="new-password"><span class="ac-field-hint">At least 8 characters.</span></label>' +
        savePrefs() +
        '<p class="form-message" id="ac-msg" role="alert" hidden></p>' +
        '<button class="btn btn--light" type="submit">Create my account</button>' +
        '<p class="ac-hint">Already registered? <a href="#/signin">Sign in</a></p>' +
        '<p class="ac-proto">Prototype: your account is kept in this browser; your password is never stored by Athenable here.</p>' +
      '</form>');
  };
  V.signin = function () {
    if (S.account) return go(nextView());
    return panel('Sign in', 'Resume your pathway where you left it.',
      '<form class="ac-form" id="ac-signin" method="post" action="#" autocomplete="on">' +
        (window.PasswordCredential ? '<button class="btn btn--ghost-light ac-saved-login" type="button" data-act="saved-login">' + keyIcon + 'Use a saved password</button><p class="ac-or"><span>or</span></p>' : '') +
        '<label>Email<input id="ac-email" type="email" name="email" required autocomplete="username email" inputmode="email"></label>' +
        '<label>Password<input id="ac-pw" type="password" name="pw" required autocomplete="current-password"></label>' +
        '<a class="ac-forgot" href="#/forgot">Forgot password?</a>' +
        savePrefs() +
        '<p class="form-message" id="ac-msg" role="alert" hidden></p>' +
        '<button class="btn btn--light" type="submit">Sign in</button>' +
        '<p class="ac-hint">No account yet? <a href="#/signup">Create an account</a></p>' +
        '<p class="ac-proto">Prototype: the password is not checked here. At launch it is verified by the server.</p>' +
      '</form>');
  };
  var keyIcon = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/></svg>';
  function savePrefs() {
    return '<label class="ac-check"><input type="checkbox" name="remember" checked> Keep me signed in on this device</label>' +
      '<label class="ac-check"><input type="checkbox" name="savepw" checked> Save my email and password in my browser (Google Password Manager)</label>';
  }
  function msg(text) { var m = document.getElementById('ac-msg'); if (m) { m.textContent = text; m.hidden = false; } }
  // ---------- forgot password: email → 6-digit code → new password ----------
  var F = null;
  function newCode() { var a = new Uint32Array(1); (window.crypto || window.msCrypto).getRandomValues(a); return String(a[0] % 1000000).padStart(6, '0'); }
  V.forgot = function () {
    if (!F) F = { step: 1 };
    var head = function (t, l) { return '<section class="ac-panel">' + back(F.step === 2 ? '#/forgot-restart' : '#/signin', F.step === 2 ? 'Use another email' : 'Back to sign in') +
      '<div class="ac-panel__head"><span class="ac-panel__flake">' + flake + '</span><h1>' + t + '</h1><p class="ac-lead">' + l + '</p></div>'; };
    if (F.step === 1) return head('Forgot your password?', 'Enter your email. We will send you a 6-digit code to choose a new password.') +
      '<form class="ac-form" id="ac-forgot" method="post" action="#">' +
        '<label>Email<input id="ac-email" type="email" name="email" required autocomplete="username email" inputmode="email"></label>' +
        '<p class="form-message" id="ac-msg" role="alert" hidden></p>' +
        '<button class="btn btn--light" type="submit">Send the code</button>' +
      '</form></section>';
    if (F.step === 2) return head('Check your inbox', 'If an account exists for <strong>' + esc(F.email) + '</strong>, a 6-digit code has been sent. It is valid for 15 minutes.') +
      (F.code ? '<p class="ac-proto ac-proto--block">Prototype: no email is sent. At launch this code arrives by email. Demo code: <strong class="ac-democode">' + F.code + '</strong></p>' : '') +
      '<form class="ac-form" id="ac-reset" method="post" action="#">' +
        '<input type="email" name="email" value="' + esc(F.email) + '" autocomplete="username" hidden readonly>' +
        '<label>6-digit code<input id="ac-code" name="code" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" class="ac-code"></label>' +
        '<label>New password<input id="ac-new-pw" type="password" name="pw" required minlength="8" autocomplete="new-password"><span class="ac-field-hint">At least 8 characters.</span></label>' +
        '<label>Confirm new password<input id="ac-new-pw2" type="password" name="pw2" required minlength="8" autocomplete="new-password"></label>' +
        '<label class="ac-check"><input type="checkbox" name="savepw" checked> Update the password saved in my browser (Google Password Manager)</label>' +
        '<p class="form-message" id="ac-msg" role="alert" hidden></p>' +
        '<button class="btn btn--light" type="submit">Set my new password</button>' +
        '<p class="ac-hint">No code received? Check your spam folder or <button type="button" class="ac-linkbtn" data-act="resend">send a new code</button>.</p>' +
      '</form></section>';
    return head('Password updated', 'You can now sign in with your new password.') +
      '<div class="ac-actions"><a class="btn btn--light" href="#/signin">Sign in</a></div></section>';
  };
  function sendCode(email) {
    F = { step: 2, email: email, tries: 0, exp: Date.now() + 15 * 60 * 1000 };
    if (accounts[email]) F.code = newCode();   // same message whether or not the account exists
  }

  function back(href, label) { return '<a class="ac-back ac-back--top" href="' + href + '">' + (label || 'Back') + '</a>'; }
  function panel(title, lead, body) {
    return '<section class="ac-panel">' + back('#/home', 'Back to Academy') + '<div class="ac-panel__head"><span class="ac-panel__flake">' + flake + '</span><h1>' + title + '</h1><p class="ac-lead">' + lead + '</p></div>' + body + '</section>';
  }
  V.profile = function () {
    if (!S.account) return go('signup');
    return '<section class="ac-panel ac-panel--wide">' + (latest() ? back('#/dashboard', 'Back to dashboard') : back('#/home', 'Back to Academy')) + '<div class="ac-panel__head"><p class="ac-eyebrow">Step 1 of 2</p><h1>Which profile describes you best?</h1><p class="ac-lead">Your assessment and your pathway adapt to it. You can change it later.</p></div>' +
      '<div class="ac-profiles">' + A.profiles.map(function (p) {
        return '<button type="button" class="ac-profile' + (S.profile === p.id ? ' is-current' : '') + '" data-profile="' + p.id + '">' +
          '<span class="ac-profile__icon">' + picon(p.id) + '</span><strong>' + p.title + '</strong><span>' + p.text + '</span>' +
          '<em>' + A.pathways[p.id].title + '</em></button>';
      }).join('') + '</div></section>';
  };

  // assessment
  var T = null; // current test run
  V.assessment = function () {
    if (!S.profile) return go('profile');
    if (!T) T = { qs: questionsFor(S.profile), i: 0, answers: {}, self: {}, checked: false };
    var total = T.qs.length + 1, n = T.i + 1;
    var bar = '<div class="ac-progress"><span style="width:' + Math.round(T.i / total * 100) + '%"></span></div>' +
      '<p class="ac-step">Question ' + n + ' of ' + total + '</p>';
    if (T.i < T.qs.length) {
      var q = T.qs[T.i], chosen = T.answers[q.id] || [];
      return '<section class="ac-panel ac-panel--q">' + (T.i === 0 ? back('#/profile', 'Change profile') : '<button type="button" class="ac-back ac-back--top" data-act="prev">Previous question</button>') + '<p class="ac-eyebrow">Step 2 of 2 · AI skills assessment</p>' + bar +
        '<div class="ac-q"><p class="ac-q__meta"><span>' + esc(dims[q.dim].title) + '</span><span>' + esc(q.kind) + '</span></p>' +
        '<h2>' + esc(q.q) + '</h2>' + (q.type === 'multi' ? '<p class="ac-hint">Select all that apply.</p>' : '') +
        '<div class="ac-options" role="' + (q.type === 'multi' ? 'group' : 'radiogroup') + '">' + q.options.map(function (o, k) {
          var on = chosen.indexOf(k) !== -1, cls = '';
          if (T.checked) cls = q.answer.indexOf(k) !== -1 ? ' is-right' : (on ? ' is-wrong' : '');
          return '<button type="button" class="ac-option' + (on ? ' is-on' : '') + cls + '" data-opt="' + k + '" aria-pressed="' + on + '"' + (T.checked ? ' disabled' : '') + '><span class="ac-option__mark"></span>' + esc(o) + '</button>';
        }).join('') + '</div>' +
        (T.checked ? '<div class="ac-why"><strong>' + (scoreItem(q, chosen) === 1 ? 'Correct.' : 'Not quite.') + '</strong> ' + esc(q.why) + '</div>' : '') +
        '<div class="ac-nav">' + (T.checked ? '<button class="btn btn--light" type="button" data-act="next">Continue</button>' : '<button class="btn btn--light" type="button" data-act="check"' + (chosen.length ? '' : ' disabled') + '>Confirm my answer</button>') + '</div></div></section>';
    }
    // self-assessment (weighs 25%)
    return '<section class="ac-panel ac-panel--q"><button type="button" class="ac-back ac-back--top" data-act="prev">Previous question</button><p class="ac-eyebrow">Step 2 of 2 · AI skills assessment</p>' + bar +
      '<div class="ac-q"><p class="ac-q__meta"><span>Self-assessment</span></p><h2>How much do these statements describe you today?</h2>' +
      '<p class="ac-hint">Your answers complement the tested questions. They count for a quarter of each score.</p>' +
      '<div class="ac-self">' + A.selfAssessment.map(function (s) {
        var v = T.self[s.dim];
        return '<div class="ac-self__row"><p>' + esc(s.q) + '</p><div class="ac-scale" role="radiogroup" aria-label="' + esc(s.q) + '">' +
          ['Not at all', 'A little', 'Partly', 'Mostly', 'Fully'].map(function (l, k) { return '<button type="button" data-self="' + s.dim + '" data-v="' + k + '" aria-pressed="' + (v === k) + '" class="' + (v === k ? 'is-on' : '') + '">' + l + '</button>'; }).join('') +
        '</div></div>';
      }).join('') + '</div>' +
      '<div class="ac-nav"><button class="btn btn--light" type="button" data-act="finish"' + (Object.keys(T.self).length === A.selfAssessment.length ? '' : ' disabled') + '>See my results</button></div></div></section>';
  };

  function skillBars(sc, prev, short) {
    return '<ul class="ac-skills">' + A.dimensions.map(function (d) {
      var delta = prev ? sc[d.id] - prev[d.id] : 0;
      return '<li><span class="ac-skills__name">' + (short ? d.short : d.title) + '</span><span class="ac-skills__bar"><span style="width:' + sc[d.id] + '%"></span></span><span class="ac-skills__val">' + sc[d.id] +
        (prev && delta ? '<em class="' + (delta > 0 ? 'up' : 'down') + '">' + (delta > 0 ? '+' : '') + delta + '</em>' : '') + '</span></li>';
    }).join('') + '</ul>';
  }
  function levelLadder(n) {
    return '<ol class="ac-levels">' + A.levels.map(function (l) { return '<li class="' + (l.n === n ? 'is-current' : l.n < n ? 'is-past' : '') + '"><span>Level ' + l.n + '</span>' + l.title + '</li>'; }).join('') + '</ol>';
  }
  V.results = function () {
    var at = latest(); if (!at) return go('assessment');
    var prev = S.attempts[S.attempts.length - 2], sc = at.scores, P = plan();
    var sorted = A.dimensions.slice().sort(function (a, b) { return sc[b.id] - sc[a.id]; });
    var strengths = sorted.filter(function (d) { return sc[d.id] >= 60; }).slice(0, 2);
    var gaps = sorted.slice().reverse().filter(function (d) { return sc[d.id] < 70; }).slice(0, 2);
    var lv = A.levels[at.level - 1];
    return '<section class="ac-panel ac-panel--wide ac-results">' + back('#/dashboard', 'Back to dashboard') +
      '<div class="ac-panel__head"><p class="ac-eyebrow">Your results · ' + fmtDate(at.date) + '</p><h1>Level ' + lv.n + ' — ' + lv.title + '</h1>' +
      '<p class="ac-lead">Your level reflects the skills each stage requires, not a single average. Every module remains open to you, including foundations.</p></div>' +
      levelLadder(at.level) +
      '<div class="ac-cols"><div><h2 class="ac-h">Skill scores</h2>' + skillBars(sc, prev && prev.scores) + '</div>' +
      '<div class="ac-results__side"><h2 class="ac-h">Strengths</h2><p>' + (strengths.length ? strengths.map(function (d) { return d.title; }).join(', ') : 'Your strengths will appear as your scores grow.') + '</p>' +
      '<h2 class="ac-h">Knowledge gaps</h2><p>' + (gaps.length ? gaps.map(function (d) { return d.title; }).join(', ') : 'No major gap identified.') + '</p>' +
      '<h2 class="ac-h">Recommended pathway</h2><p>' + esc(P.p.title) + ', starting with <strong>' + esc(P.rec.m.title) + '</strong>.</p>' +
      '<h2 class="ac-h">Next steps</h2><ol class="ac-next"><li>Start ' + esc(P.rec.m.title) + '.</li><li>Complete the practical project: ' + esc(P.p.project.title.toLowerCase()) + '.</li><li>Retake the assessment to measure your progress.</li></ol></div></div>' +
      '<div class="ac-nav"><a class="btn btn--light" href="#/dashboard">Go to my dashboard</a></div></section>';
  };

  V.dashboard = function () {
    if (!S.account) return go('home');
    if (!S.profile) return go('profile');
    if (!latest()) return go('assessment');
    var at = latest(), P = plan(), prof = A.profiles.filter(function (p) { return p.id === S.profile; })[0];
    var all = P.p.modules.reduce(function (t, m) { return t + m.lessons.length; }, 0);
    var doneN = Object.keys(S.done).filter(function (k) { return P.p.modules.some(function (m) { return k.indexOf(m.id + '-') === 0; }); }).length;
    var pct = Math.round(doneN / all * 100);
    var savedList = S.saved.map(function (id) { return findLesson(id); }).filter(Boolean);
    return '<section class="ac-dash">' +
      '<header class="ac-dash__head"><div><p class="ac-eyebrow">' + esc(prof.title) + ' · Level ' + at.level + ' — ' + esc(A.levels[at.level - 1].title) + '</p>' +
        '<h1>Welcome, ' + esc(S.account.first) + '.</h1><p class="ac-lead">' + esc(P.p.title) + '</p></div>' +
        '<div class="ac-dash__ring" style="--p:' + pct + '"><span>' + pct + '%</span><small>' + doneN + ' of ' + all + ' lessons</small></div></header>' +

      (P.next ? '<a class="ac-continue" href="#/lesson/' + P.next.id + '"><span class="ac-eyebrow">Recommended next lesson</span><strong>' + esc(P.next.title) + '</strong><span>' + esc(P.next.mod.title) + ' · Lesson ' + (P.next.i + 1) + '</span><span class="ac-continue__go">Start →</span></a>' : '') +

      '<div class="ac-dash__grid">' +
        '<div class="ac-block"><h2 class="ac-h">Your pathway</h2><ol class="ac-path">' + P.mods.map(function (x, mi) {
          var m = x.m, d = m.lessons.filter(function (l, i) { return S.done[m.id + '-' + (i + 1)]; }).length;
          var tag = x === P.rec ? '<span class="ac-tag ac-tag--rec">Recommended start</span>' : x.status === 'strong' ? '<span class="ac-tag">Strong area · optional review</span>' : '';
          return '<li class="ac-mod' + (x === P.rec ? ' is-rec' : '') + '"><details' + (x === P.rec ? ' open' : '') + '><summary><span class="ac-mod__num">' + ('0' + (mi + 1)).slice(-2) + '</span><span class="ac-mod__title">' + esc(m.title) + tag + '</span><span class="ac-mod__count">' + d + '/' + m.lessons.length + '</span></summary>' +
            (m.note ? '<p class="ac-note">' + esc(m.note) + '</p>' : '') +
            '<ul class="ac-lessons">' + m.lessons.map(function (l, i) { var id = m.id + '-' + (i + 1); return '<li class="' + (S.done[id] ? 'is-done' : '') + '"><a href="#/lesson/' + id + '">' + esc(l) + '</a><span>' + (S.done[id] ? 'Completed' : 'In preparation') + '</span></li>'; }).join('') + '</ul></details></li>';
        }).join('') + '</ol></div>' +

        '<aside class="ac-side">' +
          '<div class="ac-block"><h2 class="ac-h">Skills</h2>' + skillBars(at.scores, S.attempts.length > 1 ? S.attempts[S.attempts.length - 2].scores : null, true) +
            '<p class="ac-meta">Assessed ' + fmtDate(at.date) + (S.attempts.length > 1 ? ' · ' + S.attempts.length + ' assessments' : '') + '</p>' +
            '<div class="ac-links"><a href="#/retake">Retake the assessment</a><a href="#/results">View results</a></div></div>' +
          '<div class="ac-block"><h2 class="ac-h">Practical project</h2><p class="ac-strong">' + esc(P.p.project.title) + '</p><p class="ac-meta">' + esc(P.p.project.text) + '</p></div>' +
          '<div class="ac-block"><h2 class="ac-h">Saved lessons</h2>' + (savedList.length ? '<ul class="ac-saved">' + savedList.map(function (x) { return '<li><a href="#/lesson/' + x.id + '">' + esc(x.title) + '</a></li>'; }).join('') + '</ul>' : '<p class="ac-meta">Save a lesson to find it here.</p>') + '</div>' +
          '<div class="ac-block ac-block--quiet"><p class="ac-meta">Profile: ' + esc(prof.title) + ' · <a href="#/profile">Change</a> · <a href="#/signout">Sign out</a></p></div>' +
        '</aside>' +
      '</div></section>';
  };

  function findLesson(id) {
    var out = null; Object.keys(A.pathways).forEach(function (k) { A.pathways[k].modules.forEach(function (m) { m.lessons.forEach(function (l, i) { if (m.id + '-' + (i + 1) === id) out = { id: id, title: l, mod: m, i: i, path: A.pathways[k] }; }); }); });
    return out;
  }
  V.lesson = function (id) {
    var L = findLesson(id); if (!L || !S.account) return go('dashboard');
    var m = L.mod, nextId = m.lessons[L.i + 1] ? m.id + '-' + (L.i + 2) : null, isSaved = S.saved.indexOf(id) !== -1;
    var parts = [['Learning objectives', 'What you will be able to do after this lesson.'], ['Explanation', 'Concise explanation of the concept.'], ['Practical example', 'A real situation from your profile.'], ['Tools & resources', 'Relevant tools and references.'], ['Exercise', 'An interactive exercise, when appropriate.'], ['Knowledge check', 'Two or three questions to confirm understanding.'], ['Conclusion', 'Key takeaways and what comes next.']];
    return '<section class="ac-lesson"><a class="ac-back" href="#/dashboard">Dashboard</a>' +
      '<p class="ac-eyebrow">' + esc(m.title) + ' · Lesson ' + (L.i + 1) + ' of ' + m.lessons.length + '</p><h1>' + esc(L.title) + '</h1>' +
      '<p class="ac-proto ac-proto--block">This lesson is in preparation. Its content will be written and published in Sanity; below is the structure every lesson follows.</p>' +
      (m.note ? '<p class="ac-note">' + esc(m.note) + '</p>' : '') +
      '<ol class="ac-structure">' + parts.map(function (p) { return '<li><strong>' + p[0] + '</strong><span>' + p[1] + '</span></li>'; }).join('') + '</ol>' +
      '<div class="ac-nav ac-nav--split"><button class="btn btn--ghost-light" type="button" data-act="save" data-id="' + id + '">' + (isSaved ? 'Saved ✓' : 'Save lesson') + '</button>' +
      '<div class="ac-actions">' + (S.done[id] ? '<span class="ac-meta">Completed</span>' : '<button class="btn btn--ghost-light" type="button" data-act="complete" data-id="' + id + '">Mark as completed</button>') +
      (nextId ? '<a class="btn btn--light" href="#/lesson/' + nextId + '">Next lesson</a>' : '<a class="btn btn--light" href="#/dashboard">Back to pathway</a>') + '</div></div></section>';
  };

  function accountBar(v) {
    if (S.account) return '<div class="ac-bar"><span class="ac-bar__who">' + flake.replace(/width="26" height="26"/, 'width="16" height="16"') + esc(S.account.first) + '</span>' +
      (v !== 'dashboard' && S.profile && latest() ? '<a href="#/dashboard">My dashboard</a>' : '') + '<a href="#/signout">Sign out</a></div>';
    if (v === 'signin' || v === 'signup' || v === 'forgot') return '';
    return '<div class="ac-bar"><a class="btn btn--ghost-light ac-bar__btn" href="#/signin">Sign in</a></div>';
  }

  // ---------- router ----------
  function go(v) { location.hash = '#/' + v; return ''; }
  function route() {
    var h = location.hash.replace(/^#\/?/, ''), parts = h.split('/'), v = parts[0] || 'home';
    if (v === 'retake') { T = null; return go('assessment'); }
    if (v === 'forgot-restart') { F = null; return go('forgot'); }
    if (v !== 'forgot') F = null;
    if (v === 'signout') { closeSession(); if (navigator.credentials && navigator.credentials.preventSilentAccess) navigator.credentials.preventSilentAccess().catch(function () {}); return go('home'); }
    if (v !== 'assessment') T = v === 'results' ? T : null;
    var html = (V[v] || V.home)(parts[1]);
    if (html === '') return;
    app.innerHTML = accountBar(v) + html; app.setAttribute('data-view', v);
    window.scrollTo(0, 0);
    var h1 = app.querySelector('h1, h2'); if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }
  addEventListener('hashchange', route);

  app.addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target; if (!f.reportValidity()) return;
    var email = f.email.value.trim().toLowerCase();
    if (f.id === 'ac-forgot') { sendCode(email); route(); return; }
    if (f.id === 'ac-reset') {
      if (Date.now() > F.exp) return msg('This code has expired. Send a new code.');
      if (++F.tries > 5) return msg('Too many attempts. Send a new code.');
      if (!F.code || f.code.value.trim() !== F.code) return msg('This code is not valid. Check the email and try again.');
      if (f.pw.value !== f.pw2.value) return msg('The two passwords do not match.');
      if (f.savepw.checked) storeCredential(f, accounts[email] && accounts[email].account.first);
      F = { step: 3 }; route(); return;
    }
    if (f.id === 'ac-signup') {
      if (accounts[email]) return msg('An account already exists with this email. Sign in instead.');
      accounts[email] = norm({ account: { first: f.first.value.trim(), email: email, created: Date.now() } });
      write(LS, KEY_ACCOUNTS, accounts);
      if (f.savepw.checked) storeCredential(f, f.first.value.trim());
      openSession(email, f.remember.checked); go(nextView());
    }
    if (f.id === 'ac-signin') {
      if (!accounts[email]) return msg('No account found with this email. Check it, or create an account.');
      if (f.savepw.checked) storeCredential(f, accounts[email].account.first);
      openSession(email, f.remember.checked); go(nextView());
    }
  });
  app.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.profile) { var changed = S.profile && S.profile !== b.dataset.profile; S.profile = b.dataset.profile; save(); T = null; go(latest() && !changed ? 'dashboard' : 'assessment'); return; }
    if (b.dataset.opt !== undefined && T) {
      var q = T.qs[T.i], k = +b.dataset.opt, cur = T.answers[q.id] || [];
      T.answers[q.id] = q.type === 'single' ? [k] : (cur.indexOf(k) !== -1 ? cur.filter(function (x) { return x !== k; }) : cur.concat(k));
      route(); return;
    }
    if (b.dataset.self) { T.self[b.dataset.self] = +b.dataset.v; route(); return; }
    var act = b.dataset.act;
    if (act === 'resend' && F) { sendCode(F.email); route(); msg('A new code has been sent.'); return; }
    if (act === 'saved-login') {
      navigator.credentials.get({ password: true, mediation: 'optional' }).then(function (c) {
        if (!c) return msg('No saved password found in this browser.');
        var f = document.getElementById('ac-signin'); f.email.value = c.id; f.pw.value = c.password || '';
        f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }).catch(function () { msg('Your browser did not share a saved password.'); });
      return;
    }
    if (act === 'check') { T.checked = true; route(); }
    if (act === 'next') { T.i++; T.checked = false; route(); }
    if (act === 'prev') { T.i = Math.max(0, T.i - 1); T.checked = !!T.answers[T.qs[T.i].id]; route(); }
    if (act === 'finish') {
      var sc = computeScores(S.profile, T.answers, T.self);
      S.attempts.push({ date: Date.now(), profile: S.profile, scores: sc, level: levelOf(sc) }); save(); T = null; go('results');
    }
    if (act === 'save') { var i = S.saved.indexOf(b.dataset.id); if (i === -1) S.saved.push(b.dataset.id); else S.saved.splice(i, 1); save(); route(); }
    if (act === 'complete') { S.done[b.dataset.id] = Date.now(); save(); route(); }
  });
  route();
})();
