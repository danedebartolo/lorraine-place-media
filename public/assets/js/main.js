/* =========================================================
   Lorraine Place Media — site interactions
   Plain JavaScript, no dependencies. Each feature is a small
   self-contained init function guarded by a DOM check.
   ========================================================= */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.add('js');

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, reduceMotion ? 0 : ms); }); };
  var clamp = function (n, a, b) { return Math.min(b, Math.max(a, n)); };

  /* ---------- Generic tabs (roving tabindex + arrow keys) ---------- */
  function initTabs(tablist, onSelect, opts) {
    opts = opts || {};
    var tabs = function () { return $$('[role="tab"]', tablist).filter(function (t) { return !t.hidden; }); };
    function select(tab, focus) {
      $$('[role="tab"]', tablist).forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      if (focus) tab.focus();
      onSelect(tab);
    }
    tablist.addEventListener('click', function (e) {
      var tab = e.target.closest('[role="tab"]');
      if (tab && tablist.contains(tab)) select(tab, false);
    });
    tablist.addEventListener('keydown', function (e) {
      var list = tabs();
      var i = list.indexOf(document.activeElement);
      if (i < 0) return;
      var next = null;
      var vertical = opts.vertical;
      if (e.key === 'ArrowRight' || (vertical && e.key === 'ArrowDown')) next = list[(i + 1) % list.length];
      else if (e.key === 'ArrowLeft' || (vertical && e.key === 'ArrowUp')) next = list[(i - 1 + list.length) % list.length];
      else if (e.key === 'Home') next = list[0];
      else if (e.key === 'End') next = list[list.length - 1];
      if (next) { e.preventDefault(); select(next, true); }
    });
    return { select: select, tabs: tabs };
  }

  /* ---------- Footer year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* ---------- Header: scrolled state + active section ---------- */
  var header = $('[data-header]');
  var navLinks = $$('.nav-primary a');
  var navMap = { services: 'services', work: 'work', transformation: 'work', automation: 'automation', journey: 'automation', process: 'process', faq: 'faq' };
  var trackedSections = Object.keys(navMap).concat(['home', 'problem', 'industries', 'why', 'contact']).map(function (id) { return document.getElementById(id); }).filter(Boolean)
    .sort(function (a, b) { return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; });

  function onScrollHeader() {
    var y = window.scrollY;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    var current = null;
    var line = (header ? header.offsetHeight : 70) + 120;
    trackedSections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s.id; });
    var key = navMap[current] || null;
    navLinks.forEach(function (a) { a.classList.toggle('is-active', key !== null && a.getAttribute('href') === '#' + key); });
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('[data-menu-toggle]');
  var menu = $('[data-mobile-menu]');
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    $('.sr-only', menuBtn).textContent = open ? 'Close menu' : 'Open menu';
    menu.hidden = !open;
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('is-locked', open);
    if (open) { var first = $('a', menu); if (first) first.focus(); }
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 980 && !menu.hidden) setMenu(false); });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$('.reveal, .mod-visual');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var siblings = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
        var idx = Math.max(0, siblings.indexOf(el));
        el.style.setProperty('--rd', Math.min(idx * 0.06, 0.36) + 's');
        el.classList.add('is-in');
        revealIO.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { revealIO.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Typing loops (hero + grow visual) ---------- */
  $$('[data-type-loop]').forEach(function (el) {
    var phrases;
    try { phrases = JSON.parse(el.getAttribute('data-type-loop')); } catch (e) { return; }
    if (reduceMotion || !phrases || !phrases.length) return;
    var p = 0, c = phrases[0].length, deleting = true;
    (function tick() {
      var word = phrases[p];
      if (deleting) {
        c--;
        if (c <= 0) { deleting = false; p = (p + 1) % phrases.length; }
      } else {
        c++;
        if (c >= phrases[p].length) { deleting = true; el.textContent = phrases[p]; return setTimeout(tick, 2600); }
      }
      el.textContent = phrases[p].slice(0, Math.max(0, c)) || '​';
      setTimeout(tick, deleting ? 35 : 70);
    })();
  });

  /* ---------- Manage thread (messages appear in sequence) ---------- */
  var thread = $('[data-thread]');
  if (thread) {
    var msgs = $$('.msg', thread);
    var showThread = function () {
      msgs.forEach(function (m, i) { setTimeout(function () { m.classList.add('is-shown'); }, reduceMotion ? 0 : 250 + i * 650); });
    };
    if ('IntersectionObserver' in window) {
      var tio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { showThread(); tio.disconnect(); } }, { threshold: 0.3 });
      tio.observe(thread);
    } else showThread();
  }

  /* ---------- Automate flow: travelling dot distance ---------- */
  var flow = $('.flow');
  function sizeFlow() { if (flow) flow.style.setProperty('--flow-h', Math.max(0, flow.offsetHeight - 56) + 'px'); }

  /* ---------- Showcase ---------- */
  var sc = $('[data-showcase]');
  if (sc) {
    var urls = { fern: 'fernhollowlandscape.example', halv: 'halvorsenplumbing.example', north: 'northfieldcomfortair.example', iron: 'ironworksauto.example', keel: 'keelandbeam.example', hald: 'haldenpryce.example', bright: 'brightwellclean.example' };
    var list = $('.sc-list', sc);
    var panel = $('#sc-panel');
    var viewport = $('[data-sc-viewport]', sc);
    var frame = $('[data-sc-frame]', sc);
    var nameEl = $('[data-sc-name]', sc);
    var urlEl = $('[data-sc-url]', sc);
    var scTabs = initTabs(list, function (tab) {
      var key = tab.getAttribute('data-concept');
      $$('.cx', viewport).forEach(function (cx) {
        var on = cx.getAttribute('data-cx') === key;
        cx.hidden = !on;
        if (on && !reduceMotion) { cx.classList.remove('is-entering'); void cx.offsetWidth; cx.classList.add('is-entering'); }
      });
      viewport.scrollTop = 0;
      panel.setAttribute('aria-labelledby', tab.id);
      nameEl.textContent = $('b', tab).textContent;
      urlEl.textContent = urls[key] || '';
      if (window.innerWidth <= 980) {
        list.scrollTo({ left: tab.offsetLeft - 20, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }, { vertical: true });

    $$('[data-filter]', sc).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        $$('[data-filter]', sc).forEach(function (b) { var on = b === btn; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        $$('[role="tab"]', list).forEach(function (t) { t.hidden = !(f === 'all' || t.getAttribute('data-cat') === f); });
        var selected = $('[role="tab"][aria-selected="true"]', list);
        if (!selected || selected.hidden) { var first = scTabs.tabs()[0]; if (first) scTabs.select(first, false); }
      });
    });

    $$('[data-device]', sc).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-device');
        $$('[data-device]', sc).forEach(function (b) { var on = b === btn; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        frame.setAttribute('data-device-mode', mode);
        viewport.scrollTop = 0;
      });
    });

    var expandBtn = $('[data-sc-expand]', sc);
    var closeBtn = $('[data-sc-close]', sc);
    var setExpanded = function (on) {
      frame.classList.toggle('is-expanded', on);
      document.body.classList.toggle('is-locked', on);
      expandBtn.setAttribute('aria-label', on ? 'Collapse preview' : 'Expand preview');
      if (on) closeBtn.focus(); else expandBtn.focus();
    };
    expandBtn.addEventListener('click', function () { setExpanded(!frame.classList.contains('is-expanded')); });
    closeBtn.addEventListener('click', function () { setExpanded(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && frame.classList.contains('is-expanded')) setExpanded(false); });
    frame.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !frame.classList.contains('is-expanded')) return;
      var f = [closeBtn, viewport];
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[1]) { e.preventDefault(); f[0].focus(); }
    });
  }

  /* ---------- Before / After slider ---------- */
  var ba = $('[data-ba]');
  if (ba) {
    var baFrame = $('.ba-frame', ba);
    var range = $('[data-ba-range]', ba);
    var setPos = function (v) { baFrame.style.setProperty('--pos', v + '%'); };
    range.addEventListener('input', function () { setPos(range.value); });
    setPos(range.value);
    if (!reduceMotion && 'IntersectionObserver' in window) {
      var touched = false;
      range.addEventListener('pointerdown', function () { touched = true; });
      range.addEventListener('keydown', function () { touched = true; });
      var baIO = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        baIO.disconnect();
        var frames = [50, 74, 26, 50], k = 0;
        (function step() {
          if (touched || k >= frames.length - 1) return;
          var from = frames[k], to = frames[k + 1], t0 = performance.now(), dur = 900;
          (function anim(now) {
            if (touched) return;
            var t = clamp((now - t0) / dur, 0, 1);
            var e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            var v = from + (to - from) * e;
            range.value = Math.round(v); setPos(v);
            if (t < 1) requestAnimationFrame(anim); else { k++; setTimeout(step, 250); }
          })(t0);
        })();
      }, { threshold: 0.5 });
      baIO.observe(baFrame);
    }
  }

  /* ---------- Automation simulations ---------- */
  var runTokens = {};
  function runSteps(panel, key, opts) {
    opts = opts || {};
    var token = {};
    runTokens[key] = token;
    var steps = $$('[data-s]', panel).filter(function (li) { return getComputedStyle(li).display !== 'none'; });
    steps.forEach(function (li) { li.classList.remove('is-done', 'is-active', 'is-skipped'); li.classList.add('is-pending'); });
    var chain = Promise.resolve();
    steps.forEach(function (li) {
      chain = chain.then(function () {
        if (runTokens[key] !== token) return;
        li.classList.remove('is-pending');
        if (opts.skip && opts.skip(li)) { li.classList.add('is-skipped'); return wait(350); }
        li.classList.add('is-active');
        return wait(opts.delay || 850).then(function () {
          if (runTokens[key] !== token) return;
          li.classList.remove('is-active'); li.classList.add('is-done');
        });
      });
    });
    return chain;
  }

  var wf = $('[data-wf]');
  if (wf) {
    var runners = {};

    // WF1: customer inquiry
    var demoForm = $('[data-demo-inquiry]', wf);
    var p1 = $('[data-wf-panel="inquiry"]', wf);
    var assignees = { 'Patio installation': 'Estimates team · Sam', 'Lawn maintenance': 'Maintenance crew lead · Rae', 'Garden design': 'Design team · Alex', 'Fall cleanup': 'Scheduling · Jamie' };
    runners.inquiry = function () {
      var v = function (id, fallback) { var el = $('#' + id); var s = el ? el.value.trim() : ''; return (s || fallback).slice(0, 160); };
      var name = v('d-name', 'Jordan Ellis');
      var service = v('d-service', 'Patio installation');
      var data = {
        name: name, first: name.split(/\s+/)[0], email: v('d-email', 'jordan@example.com'), phone: v('d-phone', '(555) 010-0187'),
        town: v('d-town', 'Maple Ridge'), msg: v('d-msg', 'No message provided.'), service: service, 'service-lc': service.toLowerCase(),
        assignee: assignees[service] || 'Office team · Jamie',
        date: new Date().toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
      };
      $$('[data-o]', p1).forEach(function (el) { var k = el.getAttribute('data-o'); if (data[k] != null) el.textContent = data[k]; });
      return runSteps(p1, 'inquiry');
    };
    demoForm.addEventListener('submit', function (e) { e.preventDefault(); runners.inquiry(); });

    // WF2: routing
    var routes = [
      { label: 'Emergency repair', msg: '"We received your emergency request. Dispatch has been notified."' },
      { label: 'New installation estimate', msg: '"Thanks for your interest. Our estimating team will reach out to schedule a visit."' },
      { label: 'Maintenance plan', msg: '"Thanks! Customer care will follow up with plan options."' },
      { label: 'Billing question', msg: '"We received your billing question. Our accounts team will respond shortly."' }
    ];
    var routeBtns = $$('[data-route]', wf);
    var router = $('.router', wf);
    function setRoute(i, focus) {
      routeBtns.forEach(function (b, j) { b.setAttribute('aria-checked', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; });
      if (focus) routeBtns[i].focus();
      $('[data-route-label]', wf).textContent = routes[i].label;
      $('[data-route-msg]', wf).textContent = routes[i].msg;
      $$('[data-dest]', wf).forEach(function (d) { d.classList.remove('is-hit'); });
      router.classList.remove('is-switching'); void router.offsetWidth; router.classList.add('is-switching');
      setTimeout(function () { var d = $('[data-dest="' + i + '"]', wf); if (d) d.classList.add('is-hit'); }, reduceMotion ? 0 : 280);
    }
    routeBtns.forEach(function (b, i) {
      b.addEventListener('click', function () { setRoute(i, false); });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % routeBtns.length;
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + routeBtns.length) % routeBtns.length;
        if (n !== null) { e.preventDefault(); setRoute(n, true); }
      });
    });
    setRoute(0, false);
    runners.routing = function () { var cur = routeBtns.findIndex(function (b) { return b.getAttribute('aria-checked') === 'true'; }); setRoute(Math.max(0, cur), false); };

    // WF3: appointments
    var p3 = $('[data-wf-panel="appt"]', wf);
    runners.appt = function () {
      var r = $('input[name="remind"]:checked', p3);
      $('[data-remind]', p3).textContent = r ? r.value : '1 day';
      return runSteps(p3, 'appt', { delay: 800 });
    };
    $('[data-run="appt"]', wf).addEventListener('click', runners.appt);
    $$('input[name="remind"]', p3).forEach(function (r) { r.addEventListener('change', function () { $('[data-remind]', p3).textContent = r.value; }); });

    // WF4: lead board
    var board = $('[data-board]', wf);
    var boardCount = $('[data-board-count]', wf);
    var initialBoard = board.innerHTML;
    var leadPool = [
      ['Jordan Ellis', 'Patio installation', 'Website form', 'Sam', 'new'],
      ['Priya Nair', 'Lawn maintenance', 'Google Ads', 'Rae', 'new'],
      ['Devon Brooks', 'Garden design', 'Website form', 'Alex', 'new'],
      ['Sofia Marin', 'Fall cleanup', 'Google Ads', 'Jamie', 'new'],
      ['Ken Watanabe', 'Patio installation', 'Website form', 'Sam', 'new']
    ];
    var statusInfo = { 'new': ['s-new', 'New'], contacted: ['s-call', 'Contacted'], scheduled: ['s-done', 'Scheduled'] };
    var leadFilter = 'all';
    var leadIdx = 0;
    function applyLeadFilter() {
      var rows = $$('.bt-row', board);
      rows.forEach(function (r) { r.hidden = !(leadFilter === 'all' || r.getAttribute('data-status') === leadFilter); });
      boardCount.textContent = String(rows.length);
    }
    function addLead(l) {
      var row = document.createElement('div');
      row.className = 'bt-row is-new'; row.setAttribute('role', 'row'); row.setAttribute('data-status', l[4]);
      l.slice(0, 4).forEach(function (txt) { var c = document.createElement('span'); c.setAttribute('role', 'cell'); c.textContent = txt; row.appendChild(c); });
      var sc2 = document.createElement('span'); sc2.setAttribute('role', 'cell');
      var badge = document.createElement('span'); badge.className = 'status ' + statusInfo[l[4]][0]; badge.textContent = statusInfo[l[4]][1];
      sc2.appendChild(badge); row.appendChild(sc2);
      board.insertBefore(row, board.firstChild);
      applyLeadFilter();
    }
    var leadsRunning = false;
    runners.leads = function () {
      if (leadsRunning) return;
      leadsRunning = true;
      var batch = [0, 1, 2].map(function () { var l = leadPool[leadIdx % leadPool.length]; leadIdx++; return l; });
      var chain = Promise.resolve();
      batch.forEach(function (l) { chain = chain.then(function () { addLead(l); return wait(700); }); });
      chain.then(function () { leadsRunning = false; });
    };
    $('[data-run="leads"]', wf).addEventListener('click', runners.leads);
    $('[data-reset="leads"]', wf).addEventListener('click', function () { board.innerHTML = initialBoard; leadIdx = 0; applyLeadFilter(); });
    $$('[data-lf]', wf).forEach(function (b) {
      b.addEventListener('click', function () {
        leadFilter = b.getAttribute('data-lf');
        $$('[data-lf]', wf).forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        applyLeadFilter();
      });
    });

    // WF5: follow-up
    var p5 = $('[data-wf-panel="follow"]', wf);
    var replyToggle = $('[data-follow-reply]', p5);
    var timeline = $('.timeline', p5);
    replyToggle.addEventListener('change', function () { timeline.classList.toggle('reply-mode', replyToggle.checked); runners.follow(); });
    runners.follow = function () {
      var reply = replyToggle.checked;
      return runSteps(p5, 'follow', { delay: 750, skip: function (li) { return reply && li.hasAttribute('data-skip-on-reply'); } });
    };
    $('[data-run="follow"]', wf).addEventListener('click', runners.follow);

    // Tabs
    var panelKey = { 'wfp-1': 'inquiry', 'wfp-2': 'routing', 'wfp-3': 'appt', 'wfp-4': null, 'wfp-5': 'follow' };
    initTabs($('.wf-tabs', wf), function (tab) {
      var id = tab.getAttribute('aria-controls');
      $$('.wf-panel', wf).forEach(function (p) { p.hidden = p.id !== id; });
      var k = panelKey[id];
      if (k && runners[k]) runners[k]();
    });

    // Autoplay the first example once when the section is reached
    if ('IntersectionObserver' in window) {
      var wio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { wio.disconnect(); runners.inquiry(); } }, { threshold: 0.35 });
      wio.observe(wf);
    }
  }

  /* ---------- Journey player ---------- */
  var jr = $('[data-journey]');
  if (jr) {
    var jrList = $('.jr-steps', jr);
    var jrStage = $('#jr-stage');
    var scenes = $$('.jr-scene', jr);
    var bar = $('[data-jr-bar]', jr);
    var playBtn = $('[data-jr-play]', jr);
    var playLabel = $('[data-jr-play-label]', jr);
    var jIndex = 0, timer = null, playing = !reduceMotion, inView = false, typeTimers = [];
    var durations = [3400, 3000, 3000, 4200, 3200, 3200, 3400, 3600];

    function typeInto(el, text, delay) {
      if (reduceMotion) { el.textContent = text; return 0; }
      el.textContent = '';
      for (var i = 1; i <= text.length; i++) {
        (function (n) { typeTimers.push(setTimeout(function () { el.textContent = text.slice(0, n); }, delay + n * 45)); })(i);
      }
      return delay + text.length * 45;
    }
    function showScene(i) {
      typeTimers.forEach(clearTimeout); typeTimers = [];
      jIndex = i;
      scenes.forEach(function (s) { s.hidden = Number(s.getAttribute('data-scene')) !== i; });
      var scene = scenes[i];
      var t = 200;
      var form = $('.js-form', scene);
      if (form) form.classList.remove('is-sent');
      $$('[data-typed]', scene).forEach(function (el) { t = typeInto(el, el.getAttribute('data-typed'), t) + 250; });
      if (form) typeTimers.push(setTimeout(function () { form.classList.add('is-sent'); }, reduceMotion ? 0 : t + 200));
      bar.style.width = ((i + 1) / scenes.length * 100) + '%';
      $$('[role="tab"]', jrList).forEach(function (b, j) { b.classList.toggle('is-past', j < i); });
      var tab = $('#jrt-' + i);
      jrStage.setAttribute('aria-labelledby', 'jrt-' + i);
      if (window.innerWidth <= 980 && tab) jrList.scrollTo({ left: tab.parentElement.offsetLeft - 20, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    var jTabs = initTabs(jrList, function (tab) {
      showScene(Number(tab.getAttribute('data-j')));
      schedule();
    }, { vertical: true });
    function go(i, fromUser) {
      var tab = $('#jrt-' + ((i + scenes.length) % scenes.length));
      if (fromUser) setPlaying(false);
      jTabs.select(tab, false);
    }
    function schedule() {
      clearTimeout(timer);
      if (playing && inView) timer = setTimeout(function () { go(jIndex + 1); }, durations[jIndex] || 3200);
    }
    function setPlaying(p) {
      playing = p;
      playBtn.setAttribute('aria-pressed', p ? 'true' : 'false');
      playLabel.textContent = p ? 'Pause' : 'Play';
      schedule();
    }
    playBtn.addEventListener('click', function () { setPlaying(!playing); });
    $('[data-jr-prev]', jr).addEventListener('click', function () { go(jIndex - 1, true); });
    $('[data-jr-next]', jr).addEventListener('click', function () { go(jIndex + 1, true); });
    jrList.addEventListener('click', function (e) { if (e.target.closest('[role="tab"]')) setPlaying(false); });
    jrList.addEventListener('keydown', function (e) { if (/Arrow|Home|End/.test(e.key)) setPlaying(false); });
    setPlaying(playing);
    if ('IntersectionObserver' in window) {
      var jio = new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        if (inView && jIndex === 0) showScene(0);
        schedule();
      }, { threshold: 0.4 });
      jio.observe(jrStage);
    } else { inView = true; showScene(0); }
  }

  /* ---------- Process line progress ---------- */
  var stepsEl = $('[data-steps]');
  function onScrollSteps() {
    if (!stepsEl) return;
    var r = stepsEl.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = clamp((vh * 0.85 - r.top) / (vh * 0.6), 0, 1);
    stepsEl.style.setProperty('--p', p.toFixed(3));
  }

  /* ---------- FAQ: tabs, accordion, search ---------- */
  var faq = $('[data-faq]');
  if (faq) {
    var faqPanels = $$('.faq-panel', faq);
    var faqTabsEl = $('.faq-tabs', faq);
    var searchInput = $('[data-faq-search]');
    var statusEl = $('[data-faq-status]');
    var emptyEl = $('[data-faq-empty]', faq);
    var selectedPanelId = 'fqp-general';

    faqPanels.forEach(function (p) {
      var label = document.createElement('p');
      label.className = 'faq-panel-label'; label.hidden = true; label.textContent = p.getAttribute('data-cat-label');
      p.insertBefore(label, p.firstChild);
      $$('.acc', p).forEach(function (acc, i) {
        var btn = $('button', acc), body = $('.acc-p', acc);
        var id = p.id + '-a' + i;
        body.id = id; btn.setAttribute('aria-controls', id);
        btn.id = id + '-btn'; body.setAttribute('role', 'region'); body.setAttribute('aria-labelledby', btn.id);
        acc.setAttribute('data-text', (btn.textContent + ' ' + body.textContent).toLowerCase());
      });
    });

    faq.addEventListener('click', function (e) {
      var btn = e.target.closest('.acc button');
      if (!btn) return;
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      document.getElementById(btn.getAttribute('aria-controls')).hidden = open;
    });

    initTabs(faqTabsEl, function (tab) {
      selectedPanelId = tab.getAttribute('aria-controls');
      faqPanels.forEach(function (p) { p.hidden = p.id !== selectedPanelId; });
    });

    var runSearch = function () {
      var q = searchInput.value.trim().toLowerCase();
      var words = q.split(/\s+/).filter(function (w) { return w.length > 1; });
      if (!words.length) {
        faq.classList.remove('is-searching');
        faqPanels.forEach(function (p) {
          p.hidden = p.id !== selectedPanelId;
          $('.faq-panel-label', p).hidden = true;
          $$('.acc', p).forEach(function (a) { a.hidden = false; });
        });
        emptyEl.hidden = true; statusEl.textContent = '';
        return;
      }
      faq.classList.add('is-searching');
      var total = 0;
      faqPanels.forEach(function (p) {
        var n = 0;
        $$('.acc', p).forEach(function (a) {
          var hit = words.every(function (w) { return a.getAttribute('data-text').indexOf(w) !== -1; });
          a.hidden = !hit; if (hit) n++;
        });
        p.hidden = n === 0;
        $('.faq-panel-label', p).hidden = n === 0;
        total += n;
      });
      emptyEl.hidden = total !== 0;
      statusEl.textContent = total === 1 ? '1 matching question' : total + ' matching questions';
    };
    var st;
    searchInput.addEventListener('input', function () { clearTimeout(st); st = setTimeout(runSearch, 120); });
    searchInput.addEventListener('keydown', function (e) { if (e.key === 'Escape') { searchInput.value = ''; runSearch(); } });
  }

  /* ---------- Lead form ---------- */
  var form = $('[data-lead-form]');
  var formCard = form ? form.closest('.form-card') : null;
  var contactTitle = $('#contact-title');

  // Service-specific CTAs preselect a service and move to the form.
  $$('[data-service]').forEach(function (cta) {
    cta.addEventListener('click', function (e) {
      if (!form) return;
      e.preventDefault();
      var key = cta.getAttribute('data-service');
      var box = $('input[data-svc="' + key + '"]', form);
      var target = document.getElementById('contact');
      if (box) { box.checked = true; clearFieldError('svc'); }
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', '#contact');
      setTimeout(function () {
        if (contactTitle) contactTitle.focus({ preventScroll: true });
        if (box) { var chip = box.closest('.chip-check'); chip.classList.remove('is-pulse'); void chip.offsetWidth; chip.classList.add('is-pulse'); }
        if (formCard) { formCard.classList.remove('is-flash'); void formCard.offsetWidth; formCard.classList.add('is-flash'); }
      }, reduceMotion ? 50 : 700);
    });
  });

  var errorsShown = false;
  function setFieldError(key, input, msg) {
    var err = document.getElementById('e-' + key);
    if (err) err.textContent = msg;
    if (input) input.setAttribute('aria-invalid', 'true');
  }
  function clearFieldError(key, input) {
    var err = document.getElementById('e-' + key);
    if (err) err.textContent = '';
    if (input) input.removeAttribute('aria-invalid');
  }

  if (form) {
    var fields = {
      name: { el: $('#f-name'), test: function (v) { return v.length >= 2 ? '' : 'Please enter your full name.'; } },
      biz: { el: $('#f-biz'), test: function (v) { return v.length >= 2 ? '' : 'Please enter your business name.'; } },
      email: { el: $('#f-email'), test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : (v ? 'Please enter a valid email address.' : 'Please enter your email address.'); } },
      phone: { el: $('#f-phone'), test: function (v) { var d = v.replace(/\D/g, ''); return d.length >= 7 && d.length <= 15 ? '' : (v ? 'Please enter a valid phone number.' : 'Please enter your phone number.'); } },
      url: { el: $('#f-url'), test: function (v) { return !v || /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(v) ? '' : 'Please enter a website address like yourbusiness.com, or leave this blank.'; } }
    };
    var svcBoxes = $$('input[name="services"]', form);
    var validateField = function (key) {
      var f = fields[key];
      var msg = f.test(f.el.value.trim());
      if (msg) setFieldError(key, f.el, msg); else clearFieldError(key, f.el);
      return !msg;
    };
    var validateServices = function () {
      var ok = svcBoxes.some(function (b) { return b.checked; });
      if (!ok) setFieldError('svc', null, 'Please choose at least one service, or select "Not sure yet."'); else clearFieldError('svc');
      return ok;
    };
    Object.keys(fields).forEach(function (k) {
      var el = fields[k].el;
      el.addEventListener('blur', function () { if (errorsShown || el.value.trim()) validateField(k); });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') validateField(k); });
    });
    svcBoxes.forEach(function (b) { b.addEventListener('change', function () { if (errorsShown) validateServices(); }); });

    var submitBtn = $('[data-submit]', form);
    var errorBox = $('[data-form-error]', form);
    var successBox = $('[data-form-success]');
    var host = location.hostname;
    var formsAvailable = /(^|\.)lorraineplacemedia\.com$/.test(host) || /\.netlify\.app$/.test(host) || host === 'localhost' || host === '127.0.0.1';

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errorsShown = true;
      errorBox.hidden = true;
      var ok = true, firstBad = null;
      Object.keys(fields).forEach(function (k) { if (!validateField(k)) { ok = false; firstBad = firstBad || fields[k].el; } });
      if (!validateServices()) { ok = false; firstBad = firstBad || svcBoxes[0]; }
      if (!ok) { firstBad.focus(); return; }

      if (!formsAvailable) {
        errorBox.textContent = 'This is a preview copy of the website, so inquiries can\'t be sent from here. The form becomes active once the site is deployed on Netlify.';
        errorBox.hidden = false;
        return;
      }

      $('[data-services-summary]', form).value = svcBoxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; }).join(', ');
      var body = new URLSearchParams(new FormData(form)).toString();
      submitBtn.disabled = true; submitBtn.classList.add('is-loading');
      $('.btn-label', submitBtn).textContent = 'Sending…';
      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);

      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body, signal: ctrl ? ctrl.signal : undefined })
        .then(function (res) {
          clearTimeout(to);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          form.hidden = true;
          successBox.hidden = false;
          successBox.focus({ preventScroll: true });
          // The form collapses into the shorter thank-you, so bring it back into view.
          requestAnimationFrame(function () {
            (formCard || successBox).scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          });
        })
        .catch(function () {
          clearTimeout(to);
          errorBox.textContent = 'Something went wrong and your request wasn\'t sent. Please check your connection and try again in a moment.';
          errorBox.hidden = false;
        })
        .then(function () {
          submitBtn.disabled = false; submitBtn.classList.remove('is-loading');
          $('.btn-label', submitBtn).textContent = 'Request Information';
        });
    });
  }

  /* ---------- Mobile sticky CTA ---------- */
  var mobileCta = $('[data-mobile-cta]');
  var heroEl = $('#home');
  var contactEl = $('#contact');
  var footerEl = $('.site-footer');
  function onScrollCta() {
    if (!mobileCta) return;
    var vh = window.innerHeight;
    var pastHero = heroEl.getBoundingClientRect().bottom < vh * 0.4;
    var c = contactEl.getBoundingClientRect();
    var f = footerEl.getBoundingClientRect();
    var nearForm = c.top < vh && c.bottom > 0;
    var nearFooter = f.top < vh;
    var show = pastHero && !nearForm && !nearFooter;
    mobileCta.classList.toggle('is-visible', show);
    mobileCta.setAttribute('aria-hidden', show ? 'false' : 'true');
    $('a', mobileCta).tabIndex = show ? 0 : -1;
  }

  /* ---------- Privacy dialog ---------- */
  var privacy = $('[data-privacy]');
  if (privacy) {
    var lastOpener = null;
    $$('[data-privacy-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        lastOpener = b;
        if (typeof privacy.showModal === 'function') privacy.showModal(); else privacy.setAttribute('open', '');
      });
    });
    var closePrivacy = function () { if (privacy.open) privacy.close ? privacy.close() : privacy.removeAttribute('open'); };
    $('[data-privacy-close]', privacy).addEventListener('click', closePrivacy);
    privacy.addEventListener('click', function (e) { if (e.target === privacy) closePrivacy(); });
    privacy.addEventListener('close', function () { if (lastOpener) lastOpener.focus(); });
  }

  /* ---------- Scroll / resize loop ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { onScrollHeader(); onScrollSteps(); onScrollCta(); ticking = false; });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { sizeFlow(); onScroll(); });
  sizeFlow(); onScrollHeader(); onScrollSteps(); onScrollCta();
})();
