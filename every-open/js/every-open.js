/* Every open · showcase page · one classic deferred script, no libraries, no fetch.
   Works from file://. Sections: reveal, top bar, sound, hero film, clips, shapes and builds in step,
   before-and-after (with one nudge), picture viewer. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var win = window;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  var mqReduce = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var conn = navigator.connection || {};
  // Motion is allowed unless the visitor asked for less, or asked to save data.
  function motionOK() { return !mqReduce.matches && !conn.saveData; }
  var hasIO = 'IntersectionObserver' in win;

  function fmt(t) {
    t = Math.max(0, Math.floor(t || 0));
    return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
  }

  /* ---------- 1. Reveal on scroll: one entrance per container, once ---------- */
  function initReveal() {
    var blocks = $$('.reveal');
    // the one stagger on the page: "The lines", first six items, 60 ms a step; the rest arrive together
    $$('.stagger').forEach(function (list) {
      var kids = $$('[data-r]', list).filter(function (el) { return el.parentNode === list || el.closest('.stagger') === list; });
      kids.forEach(function (el, i) {
        el.style.setProperty('--d', (200 + Math.min(i, 6) * 60) + 'ms');
      });
    });
    if (!hasIO) { return; }
    var vh = win.innerHeight;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -100px 0px', threshold: 0 });
    blocks.forEach(function (b) {
      // anything already on screen is left alone, so nothing is ever hidden after it was seen
      if (b.getBoundingClientRect().top < vh - 100) { return; }
      b.classList.add('is-armed');
      io.observe(b);
    });
  }

  /* ---------- 2. Top bar takes its material as soon as the page is scrolled ---------- */
  function initBar() {
    var bar = $('.bar');
    var hero = $('#hero');
    // the hero clears the bar's real height (the bar wraps to two lines at large text sizes)
    if (bar && win.ResizeObserver) {
      new ResizeObserver(function () { doc.documentElement.style.setProperty('--bar-real', bar.offsetHeight + 'px'); }).observe(bar);
    }
    if (!bar) { return; }
    // solid as soon as the page has moved at all (a few px), so the name never prints over the headline
    var ticking = false;
    function upd() { ticking = false; bar.classList.toggle('is-solid', (win.pageYOffset || root.scrollTop || 0) > 4); }
    win.addEventListener('scroll', function () { if (!ticking) { ticking = true; win.requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* ---------- 2b. Sound: the page never starts it. Two videos can carry it (the hero film and the 16:9
     clip in the three shapes); at most one is audible; every video starts and autoplays muted. ---------- */
  var voices = [];
  function audible(v) { return !v.muted && v.volume > 0; }
  function syncSound() {
    voices.forEach(function (o) {
      var on = audible(o.v) && !o.pending;   // never ahead of the sound: not "Mute" until play has really started
      o.btns.forEach(function (b) {
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-label', on ? (b.getAttribute('data-name-on') || 'Mute') : (b.getAttribute('data-name-off') || 'Turn on sound'));
      });
    });
  }
  function addVoice(v) {
    var o = { v: v, btns: [] };
    voices.push(o);
    // however the video was unmuted (a button, native controls, the console), no other video stays audible
    v.addEventListener('volumechange', function () {
      if (audible(v)) { voices.forEach(function (x) { if (x !== o && !x.v.muted) { x.v.muted = true; } }); }
      syncSound();
    });
    return o;
  }
  // o.start (optional) starts that video, or its group, and returns a promise that settles once it plays.
  // "Turn on sound" is the reader's request to hear the clip: it unmutes and starts playback. "Mute" only mutes.
  function bindSound(o, btn, host, start) {
    if (!btn) { return; }
    o.btns.push(btn);
    btn.hidden = false;
    if (host) { host.hidden = false; }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (o.pending) { return; }
      if (audible(o.v)) { o.v.muted = true; syncSound(); return; }
      voices.forEach(function (x) { if (x !== o) { x.v.muted = true; } });
      if (o.v.volume === 0) { o.v.volume = 1; }
      o.pending = true;
      o.v.muted = false;
      function done() { o.pending = false; syncSound(); }
      // after start settles the label must match the real state: if nothing is playing, mute again and keep "Turn on sound"
      (start ? start() : Promise.resolve()).then(function () { if (o.v.paused) { o.v.muted = true; } done(); }, function () { o.v.muted = true; done(); });
    });
    syncSound();
  }
  // Play a video. If the browser refuses to play it with sound, fall back to muted, keep playing, and let the button say "Turn on sound".
  function playSafe(v) {
    var p = v.play();
    if (!p || !p.catch) { return Promise.resolve(); }
    return p.catch(function (err) {
      if (err && err.name === 'NotAllowedError' && !v.muted) {
        v.muted = true;
        syncSound();
        return v.play();
      }
      throw err;
    });
  }
  function ignore() {}

  /* ---------- 3. The hero film ---------- */
  function initFilm() {
    var box = $('[data-film]');
    var v = $('#film-video');
    if (!box || !v) { return; }
    var picture = $('.film_box', box);
    var toggle = $('[data-film-toggle]', box);
    var mark = $('[data-film-mark]', box);
    var seek = $('[data-film-seek]', box);
    var seekWrap = $('.film_seek', box);
    var fill = $('.film_fill', box);
    var thumb = $('.film_thumb', box);
    var now = $('[data-film-now]', box);
    var total = $('[data-film-total]', box);
    var fullBtn = $('[data-film-full]', box);

    v.removeAttribute('controls');
    v.muted = true;
    bindSound(addVoice(v), $('[data-sound-btn]', box), null, function () {
      userPaused = false;
      autoPaused = false;
      if (!v.paused) { return Promise.resolve(); }
      return playSafe(v).catch(function () { setPoster(); box.classList.add('has-mark'); labelState(); });
    });
    v.autoplay = false;
    box.classList.add('is-ready');

    // `media` on <source> is honoured by some browsers only: drop the sources that do not fit.
    var removed = false;
    $$('source[media]', v).forEach(function (s) {
      if (win.matchMedia && !win.matchMedia(s.getAttribute('media')).matches) {
        s.parentNode.removeChild(s);
        removed = true;
      }
    });
    if (removed && v.currentSrc) {
      var keep = $$('source', v).some(function (s) { return s.src === v.currentSrc; });
      if (!keep) { v.load(); }
    }

    var userPaused = false;
    var autoPaused = false;
    var dragging = false;
    var heroVisible = true;
    var raf = 0;
    var seekW = 0;
    var started = false;

    function setPoster() {
      if (!v.getAttribute('poster')) {
        var wide = win.matchMedia('(min-width: 800px)').matches;
        v.setAttribute('poster', wide ? v.getAttribute('data-poster-1080') : v.getAttribute('data-poster-720'));
      }
    }
    function labelState() {
      var playing = !v.paused && !v.ended;
      box.classList.toggle('is-playing', playing);
      toggle.setAttribute('aria-label', playing ? 'Pause the film' : 'Play the film');
    }
    function setProgress() {
      var d = v.duration || 30;
      var p = Math.min(1, Math.max(0, v.currentTime / d));
      fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      thumb.style.transform = 'translateX(' + (seekW * p).toFixed(1) + 'px)';
    }
    function setTimeText() {
      var d = v.duration || 30;
      now.textContent = fmt(v.currentTime);
      total.textContent = fmt(d);
      seek.max = String(d);
      if (!dragging) { seek.value = String(v.currentTime); }
      seek.setAttribute('aria-valuetext', fmt(v.currentTime) + ' of ' + fmt(d));
    }
    function measure() { seekW = seekWrap.clientWidth; setProgress(); }

    function loop() {
      raf = 0;
      if (!v.paused && heroVisible) {
        setProgress();
        raf = win.requestAnimationFrame(loop);
      }
    }
    function startLoop() { if (!raf) { raf = win.requestAnimationFrame(loop); } }

    function play() {
      userPaused = false;
      playSafe(v).catch(function () { setPoster(); box.classList.add('has-mark'); labelState(); });
    }
    function pause() { userPaused = true; v.pause(); }
    // the film could not load: keep the poster, hide the controls
    function fail() {
      setPoster();
      box.classList.remove('has-mark', 'is-playing');
      box.classList.add('is-failed');
      labelState();
      box.classList.remove('is-playing');
    }
    function dead() { return v.networkState === 3 || !!v.error; }
    function checkDead() { if (dead() && !box.classList.contains('is-failed')) { fail(); } }

    v.addEventListener('play', function () { box.classList.remove('has-mark'); labelState(); startLoop(); });
    v.addEventListener('pause', function () { labelState(); setProgress(); });
    v.addEventListener('ended', labelState);
    v.addEventListener('timeupdate', setTimeText);
    v.addEventListener('loadedmetadata', function () { setTimeText(); measure(); });
    v.addEventListener('seeked', setProgress);
    v.addEventListener('error', fail);
    var srcs = $$('source', v);
    if (srcs.length) { srcs[srcs.length - 1].addEventListener('error', fail); }
    // an error that fired before this script ran is not seen by the listeners: look at the state itself
    checkDead();
    win.setTimeout(checkDead, 1500);

    toggle.addEventListener('click', function () { if (v.paused) { play(); } else { pause(); } });
    mark.addEventListener('click', play);
    v.addEventListener('click', function () { if (v.paused) { play(); } else { pause(); } });

    seek.addEventListener('input', function () {
      v.currentTime = parseFloat(seek.value) || 0;
      setProgress();
      setTimeText();
    });
    seek.addEventListener('pointerdown', function () { dragging = true; });
    ['pointerup', 'pointercancel', 'blur'].forEach(function (n) {
      seek.addEventListener(n, function () { dragging = false; });
    });

    // Full screen: the whole figure on desktop; the video itself where only that is allowed (iPhone)
    if (box.requestFullscreen || v.webkitEnterFullscreen) {
      fullBtn.addEventListener('click', function () {
        if (doc.fullscreenElement) { doc.exitFullscreen(); return; }
        if (box.requestFullscreen) { box.requestFullscreen(); } else { v.webkitEnterFullscreen(); }
      });
      doc.addEventListener('fullscreenchange', function () {
        var on = doc.fullscreenElement === box;
        box.classList.toggle('is-full', on);
        fullBtn.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
      });
    } else {
      fullBtn.hidden = true;
    }

    if (win.ResizeObserver) { new ResizeObserver(measure).observe(seekWrap); } else { win.addEventListener('resize', measure); }

    // Pause when the hero is off screen, resume when it returns (unless the visitor paused)
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        if (!heroVisible && !v.paused) { autoPaused = true; v.pause(); }
        else if (heroVisible && autoPaused && !userPaused && (motionOK() || audible(v))) { autoPaused = false; playSafe(v).catch(ignore); startLoop(); }
        else if (heroVisible) { startLoop(); }
      }, { threshold: 0.05 }).observe(box);
    }

    setTimeText();
    measure();
    labelState();

    if (motionOK()) {
      // start with the film box's entrance: 300 ms after its animation begins; 1.2 s at the latest
      var safety = win.setTimeout(begin, 1200);
      picture.addEventListener('animationstart', function () { win.clearTimeout(safety); win.setTimeout(begin, 300); }, { once: true });
    } else {
      // reduced motion or data saver: the poster and a play mark; nothing moves until asked
      setPoster();
      v.preload = 'metadata';
      userPaused = true;
      box.classList.add('has-mark');
      labelState();
    }
    function begin() {
      if (started) { return; }
      started = true;
      checkDead();
      if (!box.classList.contains('is-failed')) { play(); }
    }
  }

  /* ---------- 4. Clips, 5. the three shapes and the six builds in step ---------- */
  function initClips() {
    var els = $$('[data-clip]');
    if (!els.length) { return; }

    var states = els.map(function (el) {
      var v = $('video', el);
      var btn = $('.clip_toggle', el);
      var base = v.getAttribute('aria-label') || 'clip';
      v.removeAttribute('controls');
      v.muted = true;
      el.classList.add('is-ready', 'is-paused');
      // the play/pause control lives in the caption row, never over the picture
      var host = el.closest('.build, figure') || el.parentNode;
      var capEl = $('.cap_name, .cap, figcaption', host);
      if (capEl && host.contains(capEl)) {
        var bar = doc.createElement('div');
        bar.className = 'clip_bar';
        capEl.parentNode.insertBefore(bar, capEl);
        bar.appendChild(capEl);
        bar.appendChild(btn);
      } else if (host.nextElementSibling && host.nextElementSibling.classList.contains('cap')) {
        host.parentNode.insertBefore(btn, host.nextElementSibling.nextSibling);
      } else {
        host.appendChild(btn);
      }
      var p = el.getAttribute('data-poster');
      if (p) { el.style.backgroundImage = 'url("' + p + '")'; }
      var st = { el: el, v: v, btn: btn, base: base, visible: false, userPaused: false, userPlay: false, group: el.getAttribute('data-sync') };
      if (el.hasAttribute('data-sound')) {
        // the 16:9 clip of the three shapes carries the sound for the row; the others stay muted always
        var host = el.closest('.block');
        bindSound(addVoice(v), $('[data-sound-btn]', host), $('.sound_row', host), function () { return soundStart(st); });
      } else {
        v.addEventListener('volumechange', function () { if (!v.muted) { v.muted = true; } });
      }
      v.addEventListener('playing', function () { el.classList.add('is-live'); });
      v.addEventListener('play', function () { mark(st); });
      v.addEventListener('pause', function () { mark(st); });
      v.addEventListener('ended', function () { mark(st); });
      return st;
    });

    function mark(st) {
      var playing = !st.v.paused && !st.v.ended;
      st.el.classList.toggle('is-playing', playing);
      st.el.classList.toggle('is-paused', !playing);
      st.btn.classList.toggle('is-playing', playing);
      st.btn.setAttribute('aria-label', (playing ? 'Pause: ' : (st.el.hasAttribute('data-once') ? 'Replay: ' : 'Play: ')) + st.base);
    }
    function mayPlay(st) { return (motionOK() || st.userPlay) && !st.userPaused; }

    // single clips
    function updateSingle(st) {
      if (st.visible && mayPlay(st)) { playSafe(st.v).catch(ignore); }
      else { st.v.pause(); }
    }

    // groups: same currentTime on start, re-sync past 0.1 s of drift.
    // A group marked data-once (the six builds) starts together when half in view, plays once and rests on its last frame.
    var groups = {};
    states.forEach(function (st) {
      if (st.group) {
        (groups[st.group] = groups[st.group] || { items: [], visible: false, userPaused: false, userPlay: false, started: false, played: false, once: st.el.hasAttribute('data-once'), token: 0 }).items.push(st);
      }
    });
    function circ(a, b, d) {
      var x = a - b;
      if (x > d / 2) { x -= d; } else if (x < -d / 2) { x += d; }
      return x;
    }
    function groupMayPlay(g) { return (motionOK() || g.userPlay) && !g.userPaused; }
    function whenReady(v) {
      return new Promise(function (res) {
        if (v.readyState >= 3) { res(); return; }
        var done = function () { v.removeEventListener('canplay', done); res(); };
        v.addEventListener('canplay', done);
        win.setTimeout(done, 4000);
      });
    }
    function startGroup(g, fromStart) {
      var lead = g.items[0].v;
      var tok = ++g.token;
      if (!g.started) { g.items.forEach(function (it) { it.v.preload = 'auto'; it.v.load(); }); g.started = true; }
      g.played = true;
      var mine = Promise.all(g.items.map(function (it) { return whenReady(it.v); })).then(function () {
        // superseded (a newer start, or the row left the view): never hand back this same promise, which would reject
        if (tok !== g.token) { return g.ready !== mine ? g.ready : undefined; }
        var t = fromStart ? 0 : lead.currentTime;
        g.items.forEach(function (it) { try { it.v.currentTime = t; } catch (e) {} });
        var plays = g.items.map(function (it) { return playSafe(it.v).catch(ignore); });
        return plays[0];
      });
      g.ready = mine;
      return mine;
    }
    // "Turn on sound" on the row: bring the row into view (instant), then play the three clips in step
    function soundStart(st) {
      var g = groups[st.group];
      var row = st.el.closest('.shapes, .builds') || st.el;
      var r = row.getBoundingClientRect();
      var shown = Math.min(r.bottom, win.innerHeight) - Math.max(r.top, 0);
      if (shown < r.height * 0.5) { row.scrollIntoView({ block: 'center', behavior: 'instant' }); }
      if (!g) { st.userPaused = false; st.userPlay = true; st.visible = true; return st.v.paused ? playSafe(st.v) : Promise.resolve(); }
      g.userPaused = false; g.userPlay = true; g.visible = true;
      if (!g.items[0].v.paused) { return Promise.resolve(); }
      return startGroup(g, false);
    }
    function updateGroup(g) {
      if (g.visible && groupMayPlay(g)) {
        if (g.once && g.played) { return; }
        startGroup(g, g.once);
      } else if (!g.once) {
        g.token++;
        g.items.forEach(function (it) { it.v.pause(); });
      }
    }
    // On phones the builds sit in a swipe row: each clip starts by itself when 60% visible, plays once and rests on its last frame
    function startSolo(st) {
      st.played = true;
      st.v.preload = 'auto';
      if (st.v.readyState < 1) { st.v.load(); }
      whenReady(st.v).then(function () {
        try { st.v.currentTime = 0; } catch (e) {}
        playSafe(st.v).catch(ignore);
      });
    }
    var narrowMQ = win.matchMedia ? win.matchMedia('(max-width: 899px)') : null;
    Object.keys(groups).forEach(function (k) {
      var g = groups[k];
      if (g.once && narrowMQ && narrowMQ.matches) {
        g.solo = true;
        if (hasIO) {
          var soloIO = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
              var st = g.items.filter(function (it) { return it.el === en.target; })[0];
              if (st && en.intersectionRatio >= 0.6 && !st.played && groupMayPlay(g)) { startSolo(st); }
            });
          }, { threshold: [0, 0.6, 1] });
          g.items.forEach(function (it) { soloIO.observe(it.el); });
        }
        return;
      }
      var lead = g.items[0].v;
      lead.addEventListener('timeupdate', function () {
        if (lead.paused) { return; }
        var d = lead.duration || 30;
        g.items.forEach(function (it) {
          if (it.v === lead || it.v.paused) { return; }
          if (Math.abs(circ(it.v.currentTime, lead.currentTime, d)) > 0.1) { try { it.v.currentTime = lead.currentTime; } catch (e) {} }
        });
      });
      var row = g.items[0].el.closest('.shapes, .builds') || g.items[0].el;
      if (hasIO) {
        new IntersectionObserver(function (entries) { g.visible = entries[0].intersectionRatio >= 0.5; updateGroup(g); }, { threshold: [0, 0.35, 0.5, 1] }).observe(row);
      }
    });

    // single-clip visibility: play when at least half is visible, pause when off screen
    if (hasIO) {
      var viewIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var st = states.filter(function (s) { return s.el === en.target; })[0];
          if (!st || st.group) { return; }
          st.visible = en.intersectionRatio >= 0.5;
          updateSingle(st);
        });
      }, { threshold: [0, 0.5, 1] });
      states.forEach(function (st) { if (!st.group) { viewIO.observe(st.el); } });
    }

    // controls
    function press(st) {
      if (st.group) {
        var g = groups[st.group];
        if (g.solo) { g.userPlay = true; startSolo(st); return; }
        if (g.once) { g.userPaused = false; g.userPlay = true; g.visible = true; startGroup(g, true); return; }
        var playing = !g.items[0].v.paused;
        if (playing) { g.userPaused = true; g.userPlay = false; } else { g.userPaused = false; g.userPlay = true; g.visible = true; }
        updateGroup(g);
      } else {
        if (!st.v.paused) { st.userPaused = true; st.v.pause(); }
        else { st.userPaused = false; st.userPlay = true; st.visible = true; updateSingle(st); }
      }
    }
    states.forEach(function (st) {
      st.btn.addEventListener('click', function (e) { e.stopPropagation(); press(st); });
      st.el.addEventListener('click', function (e) { if (!e.target.closest('.clip_toggle')) { press(st); } });
    });
  }

  /* ---------- 6. Before and after, with one nudge the first time it is seen ---------- */
  function bezier(x1, y1, x2, y2) {
    function at(t, a, b) { return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t; }
    return function (x) {
      var lo = 0, hi = 1, t = x;
      for (var i = 0; i < 24; i++) { t = (lo + hi) / 2; if (at(t, x1, x2) < x) { lo = t; } else { hi = t; } }
      return at(t, y1, y2);
    };
  }
  function initCompare() {
    $$('[data-compare]').forEach(function (el) {
      var r = $('.compare_range', el);
      function set() {
        el.style.setProperty('--p', r.value + '%');
        r.setAttribute('aria-valuetext', r.value + '% 3D plate, ' + (100 - r.value) + '% finished frame');
      }
      r.addEventListener('input', set);
      set();

      // the nudge: once, 600 ms (50 to 38 and back, --ease-in-out), cancelled by any input; none with reduced motion
      if (!hasIO || !motionOK()) { return; }
      var ease = bezier(0.77, 0, 0.175, 1);
      var raf = 0, live = false;
      function stop() {
        if (!live) { return; }
        live = false;
        win.cancelAnimationFrame(raf);
        set();
        ['pointerdown', 'touchstart', 'keydown', 'input', 'focusin'].forEach(function (n) { el.removeEventListener(n, stop); });
      }
      function run() {
        live = true;
        ['pointerdown', 'touchstart', 'keydown', 'input', 'focusin'].forEach(function (n) { el.addEventListener(n, stop); });
        var t0 = null;
        function frame(t) {
          if (!live) { return; }
          if (t0 === null) { t0 = t; }
          var k = Math.min(1, (t - t0) / 600);
          var p = k < 0.5 ? 50 - 12 * ease(k * 2) : 38 + 12 * ease((k - 0.5) * 2);
          el.style.setProperty('--p', p.toFixed(2) + '%');
          if (k < 1) { raf = win.requestAnimationFrame(frame); } else { stop(); }
        }
        raf = win.requestAnimationFrame(frame);
      }
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting && entries[0].intersectionRatio >= 0.6) { io.disconnect(); run(); }
      }, { threshold: [0.6] });
      io.observe(el);
    });
  }

  /* ---------- 8. Picture viewer (dialog) ---------- */
  function initLightbox() {
    var dlg = $('#lightbox');
    if (!dlg || typeof dlg.showModal !== 'function') { return; } // the links then open the picture itself
    var img = $('.lightbox_img', dlg);
    var stage = $('.lightbox_stage', dlg);
    var capEl = $('.lightbox_cap', dlg);
    var countEl = $('.lightbox_count', dlg);
    var nav = $('.lightbox_nav', dlg);
    var prev = $('.lightbox_prev', dlg);
    var next = $('.lightbox_next', dlg);
    var closeBtn = $('.lightbox_close', dlg);
    var items = [];
    var idx = 0;
    var opener = null;
    var closeTimer = 0;

    function capFor(a) {
      if (a.getAttribute('data-cap')) { return a.getAttribute('data-cap'); }
      var fig = a.closest('figure');
      var fc = fig && $('figcaption', fig);
      if (!fc) { return ''; }
      var clone = fc.cloneNode(true);
      $$('.cap_note', clone).forEach(function (n) { n.parentNode.removeChild(n); });
      return clone.textContent.trim();
    }
    function show() {
      var a = items[idx];
      var w = parseInt(a.getAttribute('data-w'), 10) || 1200;
      var h = parseInt(a.getAttribute('data-h'), 10) || 675;
      var tall = h / w > 2.2;
      stage.classList.toggle('is-tall', tall);
      stage.style.setProperty('--page-w', w + 'px');
      // phones: desktop pages open at about 60% of their size and pan sideways, instead of shrinking to 25%
      var pan = win.innerWidth < 700 && (tall ? w >= 1000 : /^(boards|launch|making|email|event)$/.test(a.getAttribute('data-group') || ''));
      stage.classList.toggle('is-pan', pan);
      img.style.width = pan ? Math.round(Math.min(w * 0.6, 1400)) + 'px' : '';
      img.width = w;
      img.height = h;
      img.classList.toggle('is-round', a.hasAttribute('data-round'));
      img.alt = a.getAttribute('data-alt') || ($('img', a) ? $('img', a).alt : '');
      img.src = a.getAttribute('href');
      stage.scrollTop = 0;
      stage.scrollLeft = 0;
      capEl.textContent = capFor(a);
      countEl.textContent = items.length > 1 ? (idx + 1) + ' / ' + items.length : '';
      nav.hidden = items.length < 2;
      [idx - 1, idx + 1].forEach(function (i) { if (items[i]) { (new Image()).src = items[i].getAttribute('href'); } });
    }
    function open(a, from) {
      win.clearTimeout(closeTimer);
      opener = from || a;
      items = $$('a[data-group="' + a.getAttribute('data-group') + '"]');
      idx = Math.max(0, items.indexOf(a));
      show();
      if (!dlg.open) { dlg.showModal(); }
      win.requestAnimationFrame(function () { win.requestAnimationFrame(function () { dlg.classList.add('is-open'); }); });
    }
    function finish() {
      if (dlg.open) { dlg.close(); }
      if (opener && opener.focus) { opener.focus(); }
    }
    function close() {
      dlg.classList.remove('is-open');
      win.clearTimeout(closeTimer);
      closeTimer = win.setTimeout(finish, 200); // exits are faster than entrances
    }
    function step(n) {
      if (items.length < 2) { return; }
      idx = (idx + n + items.length) % items.length;
      show();
    }

    doc.addEventListener('click', function (e) {
      // a button that opens the viewer on the first picture of a group
      var b = e.target.closest ? e.target.closest('[data-open]') : null;
      if (b) {
        var first = $('a[data-group="' + b.getAttribute('data-open') + '"]');
        if (first) { e.preventDefault(); open(first, b); }
        return;
      }
      var a = e.target.closest ? e.target.closest('a[data-group]') : null;
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
      e.preventDefault();
      open(a);
    });
    closeBtn.addEventListener('click', close);
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.classList.contains('lightbox_panel') || e.target === stage) { close(); }
    });
    // the page behind stays put without hiding its scrollbar (so nothing shifts): wheel and touch scroll only inside the stage
    function keepStill(e) { if (!stage.contains(e.target)) { e.preventDefault(); } }
    dlg.addEventListener('wheel', keepStill, { passive: false });
    dlg.addEventListener('touchmove', keepStill, { passive: false });
  }

  function init() {
    initReveal();
    initBar();
    initFilm();
    initClips();
    initCompare();
    initLightbox();
  }
  init();
})();
