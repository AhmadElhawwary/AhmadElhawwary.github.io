/* Ahmad Elhawwary — portfolio interactions.
   Plain script (no build step). Uses GSAP (+ScrollTrigger, SplitText, ScrambleText) and Lenis when they load;
   the page stays fully usable without them. */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var mq = function (q) { return window.matchMedia(q); };
  // Wide and tall enough for the pinned horizontal rail; everything else gets the stacked layout (matches the CSS).
  var DESKTOP = '(min-width: 860.99px) and (min-height: 539.99px)';
  var STACKED = '(max-width: 860.98px), (max-height: 539.98px)';
  var onMq = function (list, fn) { if (list.addEventListener) list.addEventListener('change', fn); else list.addListener(fn); };

  var reduced = mq('(prefers-reduced-motion: reduce)').matches;
  var finePointer = mq('(hover: hover) and (pointer: fine)').matches;
  var coarse = mq('(pointer: coarse)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  // If the head script already gave up waiting (slow network), stay on the static layout.
  var motion = !reduced && hasGsap && !root.classList.contains('fallback');

  window.__portfolioReady = true;

  var lenis = null;
  var cleanups = []; // timers and tickers made outside the gsap context, undone by bail()

  // Things that work without any animation library.
  setupClock();
  setupYear();
  setupCopy();
  setupMenu();

  if (!hasGsap) {
    try { setupViz(false); setupSphere(false); } catch (err) { console.error(err); }
    staticMode();
    return;
  }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var SplitText = window.SplitText;
  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) gsap.registerPlugin(SplitText);
  if (window.ScrambleTextPlugin) gsap.registerPlugin(window.ScrambleTextPlugin);

  if (!motion) {
    // Reduced motion (or fallback): everything visible, nothing moves on its own.
    try {
      if (window.HeroShader) window.HeroShader.drawStill();
      setupNav();
      setupAnchors();
      setupViz(false);
      setupSphere(false);
    } catch (err) { console.error(err); }
    return;
  }

  var ctx;
  try {
    if (window.Lenis) {
      lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(lenisRaf);
      gsap.ticker.lagSmoothing(0);
      lenis.stop();
    }
    document.body.classList.add('is-loading');

    var heroIntro;
    ctx = gsap.context(function () {
      setupNav();
      setupAnchors();
      if (finePointer) { setupCursor(); setupMagnetic(); setupTilt(); }
      setupScrambleHover();
      setupMarquee();
      setupTitles();
      setupStatement();
      setupCounters();
      setupReveals();
      setupDecode();
      setupWork();
      setupTimeline();
      setupViz(true);
      setupSphere(true);
      setupContact();
      setupProgress();
      setupPauseOffscreen();
      heroIntro = buildHero();
    });

    runLoader(function () {
      try {
        document.body.classList.remove('is-loading');
        if (lenis) lenis.start();
        if (window.HeroShader) window.HeroShader.start();
        heroIntro.play();
        ScrollTrigger.refresh();
        goToHash();
      } catch (err) { bail(err); }
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    }
  } catch (err) { bail(err); }

  console.log('%cHi there 👋%c Built by hand with GSAP, Lenis and a little WebGL. github.com/AhmadElhawwary',
    'font:600 14px sans-serif;color:#b6ff3b', 'font:12px monospace;color:#8b97a8');

  /* ========================================================================
     Safety
     ======================================================================== */

  function lenisRaf(time) { if (lenis) lenis.raf(time * 1000); }

  // Something threw: undo the animated setup and show the plain page.
  function bail(err) {
    console.error(err);
    cleanups.forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } });
    cleanups = [];
    try { if (ctx) ctx.revert(); } catch (e) { /* ignore */ }
    if (lenis) { gsap.ticker.remove(lenisRaf); lenis.destroy(); lenis = null; }
    root.classList.remove('motion', 'has-cursor', 'on-lime');
    var m = $('#main'); if (m) m.inert = false;
    root.classList.add('fallback');
    document.body.classList.remove('is-loading');
    var l = $('.loader'); if (l) l.remove();
    if (window.HeroShader) window.HeroShader.drawStill();
  }

  function staticMode() {
    root.classList.remove('motion');
    root.classList.add('fallback');
    if (window.HeroShader) window.HeroShader.drawStill();
  }

  function goToHash() {
    var id = location.hash;
    if (!id || id.length < 2) return;
    var target;
    try { target = $(id); } catch (e) { return; }
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
    else target.scrollIntoView();
  }

  /* ========================================================================
     Loader + hero
     ======================================================================== */

  function runLoader(done) {
    var loader = $('.loader');
    if (!loader) { done(); return; }
    var main = $('#main');
    if (main) main.inert = true;
    var finish = function () { if (main) main.inert = false; done(); };
    var num = $('.loader__num', loader);
    var counter = { v: 0 };
    var seen = false;
    try { seen = sessionStorage.getItem('ae-seen') === '1'; sessionStorage.setItem('ae-seen', '1'); } catch (e) { /* private mode */ }
    var minMs = seen ? 300 : 900;
    var minTime = new Promise(function (r) { setTimeout(r, minMs); });
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var loaded = new Promise(function (r) {
      if (document.readyState === 'complete') r(); else window.addEventListener('load', r, { once: true });
    });
    var capped = Promise.race([Promise.all([fonts, loaded]), new Promise(function (r) { setTimeout(r, 4000); })]);
    var dur = minMs / 1000;

    gsap.to('.loader__path', { strokeDashoffset: 0, duration: dur * 0.7, ease: 'power2.inOut', stagger: dur * 0.08 });
    var tick = gsap.to(counter, { v: 86, duration: dur, ease: 'power1.out', onUpdate: function () { num.textContent = Math.round(counter.v); } });
    gsap.to('.loader__bar span', { scaleX: 0.86, duration: dur, ease: 'power1.out' });

    Promise.all([minTime, capped]).then(function () {
      tick.kill();
      var q = seen ? 0.6 : 0.75;
      var tl = gsap.timeline({ onComplete: function () { loader.remove(); } });
      tl.to(counter, { v: 100, duration: 0.45 * q, ease: 'power2.out', onUpdate: function () { num.textContent = Math.round(counter.v); } })
        .to('.loader__bar span', { scaleX: 1, duration: 0.45 * q, ease: 'power2.out' }, '<')
        .to('.loader__inner', { yPercent: -40, opacity: 0, duration: 0.6 * q, ease: 'power3.in' }, '+=0.1')
        .to('.loader__panels span', { scaleY: 0, transformOrigin: 'top', duration: 0.9 * q, ease: 'expo.inOut', stagger: 0.07 * q }, '-=0.25')
        .add(finish, '-=' + (0.55 * q));
    });
  }

  function buildHero() {
    var tl = gsap.timeline({ paused: true });
    var sets = [];
    if (SplitText) {
      $$('[data-split]').forEach(function (w) {
        var split = SplitText.create(w, { type: 'chars', tag: 'span', charsClass: 'char', aria: 'none' });
        split.chars.forEach(function (c, k) { c.style.transitionDelay = (k * 0.03).toFixed(2) + 's'; });
        sets.push(split.chars);
      });
    }
    sets.forEach(function (set, i) {
      tl.from(set, {
        yPercent: 120, rotateX: -80, rotateZ: i ? -6 : 6, opacity: 0,
        transformOrigin: '50% 100%', transformPerspective: 700,
        duration: 1.3, ease: 'expo.out', stagger: 0.035
      }, i * 0.12);
    });
    tl.to('[data-hero-fade]', { opacity: 1, duration: 1, stagger: 0.1, ease: 'power2.out' }, 0.45)
      .from('[data-hero-fade]', { y: 24, duration: 1.1, stagger: 0.1, ease: 'expo.out', clearProps: 'transform' }, 0.45)
      .from('.nav', {
        yPercent: -100, opacity: 0, duration: 1, ease: 'expo.out', clearProps: 'transform,opacity',
        onComplete: function () { var n = $('.nav'); if (n) n.classList.add('is-ready'); }
      }, 0.3)
      .add(function () { $$('.hero__line').forEach(function (l) { l.style.overflow = 'visible'; }); })
      .add(startRoles, 1.2)
      .add(function () { if (finePointer && sets.length) setupWeightField(sets); }, 1.6);

    // Scroll away: the two lines slide apart and the content lifts and fades.
    var st = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.hero__content', { yPercent: -18, opacity: 0.15, ease: 'none', scrollTrigger: st });
    gsap.to('.hero__line--outline .hero__word', { xPercent: 8, ease: 'none', scrollTrigger: st });
    gsap.to('.hero__line:first-child .hero__word', { xPercent: -5, ease: 'none', scrollTrigger: st });
    return tl;
  }

  // Letters of the name get thinner as the pointer comes near (Space Grotesk has a 300–700 weight axis).
  function setupWeightField(sets) {
    var hero = $('.hero');
    var chars = [].concat.apply([], sets);
    var lock = function () {
      chars.forEach(function (c) { c.style.width = ''; c.style.fontWeight = ''; });
      var ws = chars.map(function (c) { return c.offsetWidth; }); // full weight, ignores the intro transforms
      chars.forEach(function (c, i) { c.style.width = ws[i] + 'px'; c.style.textAlign = 'center'; });
    };
    lock();
    var setters = chars.map(function (c) { return gsap.quickTo(c, 'fontWeight', { duration: 0.5, ease: 'power3' }); });
    var centers = [];
    var measure = function () {
      centers = chars.map(function (c) { var r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    };
    measure();
    var raf = 0, px = -9999, py = -9999, dirty = false;
    var apply = function () {
      raf = 0;
      if (dirty) { measure(); dirty = false; }
      for (var i = 0; i < chars.length; i++) {
        var dx = centers[i].x - px, dy = centers[i].y - py;
        var d = Math.sqrt(dx * dx + dy * dy);
        setters[i](gsap.utils.mapRange(0, 240, 300, 700, Math.min(240, d)));
      }
    };
    hero.addEventListener('pointerenter', measure);
    hero.addEventListener('pointermove', function (e) {
      px = e.clientX; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    hero.addEventListener('pointerleave', function () { px = py = -9999; if (!raf) raf = requestAnimationFrame(apply); });
    window.addEventListener('resize', function () { lock(); dirty = true; }, { passive: true });
    window.addEventListener('scroll', function () { dirty = true; }, { passive: true });
  }

  function startRoles() {
    var el = $('.hero__role-text');
    if (!el || !window.ScrambleTextPlugin) return;
    var roles;
    try { roles = JSON.parse(el.getAttribute('data-roles')); } catch (e) { return; }
    var loop = gsap.timeline({ repeat: -1 });
    cleanups.push(function () { loop.kill(); });
    roles.forEach(function (_, idx) {
      loop.to(el, {
        duration: 1.1, ease: 'none',
        scrambleText: { text: roles[(idx + 1) % roles.length], chars: '01<>/{}#_=+*', speed: 0.6, revealDelay: 0.2 }
      }, '+=2.2');
    });
    ScrollTrigger.create({
      trigger: '.hero', start: 'top top', end: 'bottom top',
      onLeave: function () { loop.pause(); }, onEnterBack: function () { loop.resume(); }
    });
  }

  /* ========================================================================
     Navigation
     ======================================================================== */

  function setupNav() {
    var nav = $('[data-nav]');
    if (!nav) return;
    var burger = $('.nav__burger');
    var lastY = window.scrollY;
    var onScroll = function () {
      var y = window.scrollY;
      nav.classList.toggle('is-scrolled', y > 40);
      var menuOpen = burger && burger.getAttribute('aria-expanded') === 'true';
      if (!menuOpen && y > 300 && y > lastY + 4 && !nav.contains(document.activeElement)) nav.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 300) nav.classList.remove('is-hidden');
      lastY = y;
    };
    if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
    nav.addEventListener('focusin', function () { nav.classList.remove('is-hidden'); });

    $$('.nav__links a').forEach(function (a) {
      var target = $(a.getAttribute('href'));
      if (!target) return;
      ScrollTrigger.create({
        trigger: target, start: 'top 55%', end: 'bottom 55%',
        onToggle: function (self) {
          a.classList.toggle('is-active', self.isActive);
          if (self.isActive) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        }
      });
    });
  }

  function setupAnchors() {
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        var toTop = id === '#' || id === '#top';
        var target = toTop ? null : $(id);
        if (!toTop && !target) return;
        e.preventDefault();
        closeMenu();
        if (lenis) lenis.scrollTo(toTop ? 0 : target, { duration: 1.4 });
        else if (toTop) window.scrollTo(0, 0); else target.scrollIntoView();
        // Move focus for keyboard and screen reader users.
        var focusTarget = toTop ? $('#main') : target;
        if (focusTarget) {
          if (!focusTarget.hasAttribute('tabindex')) focusTarget.setAttribute('tabindex', '-1');
          focusTarget.focus({ preventScroll: true });
        }
        if (history.replaceState) history.replaceState(null, '', toTop ? location.pathname : id);
      });
    });
  }

  function setupMenu() {
    var btn = $('.nav__burger');
    var menu = $('#menu');
    if (!btn || !menu) return;
    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-expanded') === 'true') closeMenu(); else openMenu();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
    onMq(mq(DESKTOP), function (e) { if (e.matches) closeMenu(); });
    // Every link closes the menu; same-page links also scroll (setupAnchors, when motion is on).
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { closeMenu(); }); });
  }
  function setInert(on) {
    var els = [$('#main'), $('.footer'), $('.skip-link')].concat($$('.nav > :not(.nav__burger)'));
    els.forEach(function (el) { if (el) el.inert = on; });
  }
  function openMenu() {
    var btn = $('.nav__burger'), menu = $('#menu');
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close menu');
    document.body.style.overflow = 'hidden';
    setInert(true);
    if (lenis) lenis.stop();
    requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.add('is-open'); }); });
    var first = $('a', menu); if (first) setTimeout(function () { first.focus(); }, 300);
  }
  function closeMenu(returnFocus) {
    var btn = $('.nav__burger'), menu = $('#menu');
    if (!btn || btn.getAttribute('aria-expanded') !== 'true') return;
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
    menu.classList.remove('is-open');
    document.body.style.overflow = '';
    setInert(false);
    if (lenis) lenis.start();
    setTimeout(function () { if (btn.getAttribute('aria-expanded') === 'false') menu.hidden = true; }, motion ? 700 : 0);
    if (returnFocus) btn.focus();
  }

  /* ========================================================================
     Pointer effects (fine pointers only)
     ======================================================================== */

  function setupCursor() {
    var cursor = $('.cursor');
    if (!cursor || mq('(forced-colors: active)').matches) return;
    root.classList.add('has-cursor');
    var dot = $('.cursor__dot', cursor), ring = $('.cursor__ring', cursor), label = $('.cursor__label', cursor);
    gsap.set([dot, ring], { x: -100, y: -100 });
    var dx = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3' });
    var dy = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3' });
    var rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
    var ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });

    // Stretch the ring along the direction of travel.
    var lx = 0, ly = 0, vx = 0, vy = 0, resting = false;
    var stretch = function () {
      var x = gsap.getProperty(ring, 'x'), y = gsap.getProperty(ring, 'y');
      vx += ((x - lx) - vx) * 0.3; vy += ((y - ly) - vy) * 0.3;
      var moved = Math.abs(x - lx) + Math.abs(y - ly);
      lx = x; ly = y;
      var v = Math.min(40, Math.sqrt(vx * vx + vy * vy));
      if (moved < 0.01 && v < 0.05) {
        if (!resting) { gsap.set(ring, { rotation: 0, scaleX: 1, scaleY: 1 }); resting = true; }
        return;
      }
      resting = false;
      // The label sits inside the ring, so never rotate it while a label shows or the pointer is nearly still.
      if (cursor.classList.contains('is-label') || v < 0.5) { gsap.set(ring, { rotation: 0, scaleX: 1, scaleY: 1 }); return; }
      gsap.set(ring, { rotation: Math.atan2(vy, vx) * 180 / Math.PI, scaleX: 1 + v * 0.012, scaleY: 1 - v * 0.006 });
    };
    gsap.ticker.add(stretch);
    cleanups.push(function () { gsap.ticker.remove(stretch); });

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      cursor.classList.remove('is-hidden');
    }, { passive: true });
    root.addEventListener('mouseleave', function () { cursor.classList.add('is-hidden'); });
    window.addEventListener('pointerdown', function () { cursor.classList.add('is-down'); });
    window.addEventListener('pointerup', function () { cursor.classList.remove('is-down'); });

    document.addEventListener('pointerover', function (e) {
      var labelled = e.target.closest('[data-cursor]');
      var link = e.target.closest('a, button, [data-magnetic]');
      if (labelled) {
        label.textContent = labelled.getAttribute('data-cursor');
        cursor.classList.add('is-label'); cursor.classList.remove('is-link');
      } else if (link) {
        cursor.classList.add('is-link'); cursor.classList.remove('is-label');
      } else {
        cursor.classList.remove('is-link', 'is-label');
      }
    });
  }

  function setupMagnetic() {
    $$('[data-magnetic]').forEach(function (el) {
      var ease = 'elastic.out(1, 0.4)';
      var xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: ease });
      var yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: ease });
      var inner = el.querySelector('span');
      var ixTo = inner ? gsap.quickTo(inner, 'x', { duration: 0.6, ease: ease }) : null;
      var iyTo = inner ? gsap.quickTo(inner, 'y', { duration: 0.6, ease: ease }) : null;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        // Take out the element's own magnetic offset so the pull doesn't feed back on itself.
        var cx = r.left + r.width / 2 - gsap.getProperty(el, 'x');
        var cy = r.top + r.height / 2 - gsap.getProperty(el, 'y');
        var x = e.clientX - cx, y = e.clientY - cy;
        xTo(x * 0.3); yTo(y * 0.4);
        if (ixTo) { ixTo(x * 0.12); iyTo(y * 0.15); }
      });
      el.addEventListener('pointerleave', function () {
        xTo(0); yTo(0); if (ixTo) { ixTo(0); iyTo(0); }
      });
    });
  }

  function setupTilt() {
    $$('[data-tilt]').forEach(function (el) {
      var rxTo = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
      var ryTo = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
      gsap.set(el, { transformPerspective: 900 });
      var max = el.classList.contains('card') ? 5 : 10;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        ryTo((px - 0.5) * max * 2);
        rxTo((0.5 - py) * max * 2);
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function () { rxTo(0); ryTo(0); });
    });
  }

  function setupScrambleHover() {
    if (!window.ScrambleTextPlugin) return;
    $$('[data-scramble-hover]').forEach(function (el) {
      var text = el.textContent;
      var busy = false;
      (el.closest('a') || el).addEventListener('pointerenter', function () {
        if (busy) return;
        busy = true;
        gsap.to(el, { duration: 0.6, scrambleText: { text: text, chars: 'upperCase', speed: 0.8 }, onComplete: function () { busy = false; } });
      });
    });
  }

  /* ========================================================================
     Scroll effects
     ======================================================================== */

  function setupMarquee() {
    var track = $('[data-marquee]');
    if (!track) return;
    var n = track.children.length;
    track.innerHTML += track.innerHTML;
    var loopW = function () { return track.children[n].offsetLeft - track.children[0].offsetLeft; };
    var tween = gsap.to(track, { x: function () { return -loopW(); }, duration: 28, ease: 'none', repeat: -1 });
    tween.totalTime(tween.duration() * 1000); // headroom so it can run backwards for a long time
    ScrollTrigger.addEventListener('refreshInit', function () {
      var tt = tween.totalTime();
      gsap.set(track, { x: 0 });
      tween.invalidate().totalTime(tt);
    });

    var dir = 1, bucket = 1, settle = null;
    ScrollTrigger.create({
      trigger: '.band', start: 'top bottom', end: 'bottom top',
      onUpdate: function (self) {
        var b = Math.min(4, 1 + Math.round(Math.abs(self.getVelocity()) / 600));
        if (self.direction !== dir || b !== bucket) {
          dir = self.direction; bucket = b;
          gsap.to(tween, { timeScale: dir * b, duration: 0.3, overwrite: true });
        }
        if (settle) settle.kill();
        settle = gsap.delayedCall(0.25, function () {
          bucket = 1;
          gsap.to(tween, { timeScale: dir, duration: 1.2, overwrite: true });
        });
      },
      onToggle: function (self) { if (self.isActive) tween.resume(); else tween.pause(); }
    });
  }

  function setupTitles() {
    if (SplitText) {
      $$('[data-reveal-title]').forEach(function (el) {
        SplitText.create(el, {
          type: 'words,chars,lines', mask: 'lines', linesClass: 'line', charsClass: 'char', aria: 'auto', autoSplit: true,
          onSplit: function (self) {
            return gsap.from(self.chars, {
              yPercent: 110, rotate: 8, duration: 1.1, ease: 'expo.out', stagger: 0.03,
              scrollTrigger: { trigger: el, start: 'top 85%' }
            });
          }
        });
      });
    }
    $$('.section__num').forEach(function (n) {
      gsap.from(n, { scale: 0, opacity: 0, duration: 0.8, ease: 'back.out(2)', scrollTrigger: { trigger: n, start: 'top 90%' } });
    });
  }

  function setupStatement() {
    var el = $('[data-scrub-words]');
    if (!el || !SplitText) return;
    // aria none: the words stay real text, so screen readers read the paragraph normally.
    var split = SplitText.create(el, { type: 'words', wordsClass: 'word', tag: 'span', aria: 'none' });
    var highlight = /^(FULK|Siemens|EDA|Python|Arabic|right-to-left|tested|kind)$/;
    split.words.forEach(function (w) {
      if (highlight.test(w.textContent.trim().replace(/[.,]$/, ''))) w.classList.add('hl');
    });
    gsap.to(split.words, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: 0.6 }
    });
  }

  function setupCounters() {
    $$('[data-count]').forEach(function (el) {
      var end = parseFloat(el.getAttribute('data-count'));
      var pre = el.getAttribute('data-prefix') || '';
      var suf = el.getAttribute('data-suffix') || '';
      var obj = { v: 0 };
      el.textContent = pre + '0' + suf;
      ScrollTrigger.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: function () {
          gsap.to(obj, { v: end, duration: 2, ease: 'power3.out', onUpdate: function () { el.textContent = pre + Math.round(obj.v) + suf; } });
        }
      });
    });
    gsap.from('.stat', {
      y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.1,
      scrollTrigger: { trigger: '.about__grid', start: 'top 85%' }
    });
  }

  function setupReveals() {
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%',
      onEnter: function (batch) { gsap.to(batch, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: 'auto' }); }
    });
  }

  // Small mono labels "decode" when they scroll in, echoing the hero's terminal line.
  function setupDecode() {
    if (!window.ScrambleTextPlugin) return;
    var labels = $$('.card__tag, .job__date, .cert__kicker');
    labels.forEach(function (el) { el.setAttribute('data-text', el.textContent); });
    ScrollTrigger.batch(labels, {
      start: 'top 92%', once: true,
      onEnter: function (batch) {
        batch.forEach(function (el, i) {
          gsap.to(el, { duration: 0.9, delay: i * 0.05, scrambleText: { text: el.getAttribute('data-text'), chars: '01<>/{}#_', speed: 0.5 } });
        });
      }
    });
  }

  function setupWork() {
    var pin = $('.work__pin');
    var track = $('.work__track');
    if (!pin || !track) return;
    var cards = $$('.card', track);
    var idx = $('[data-rail-idx]');
    var total = cards.filter(function (c) { return !c.classList.contains('card--more'); }).length;
    var mmw = gsap.matchMedia();

    mmw.add(DESKTOP, function () {
      var distance = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      var skewTo = gsap.quickTo(cards, 'skewX', { duration: 0.5, ease: 'power3' });
      var sk = { s: 0 };
      var kick = function (v) {
        if (Math.abs(v) <= Math.abs(sk.s)) return;
        sk.s = v;
        gsap.to(sk, { s: 0, duration: 0.8, ease: 'power3', overwrite: true, onUpdate: function () { skewTo(sk.s); } });
      };
      var tween = gsap.to(track, {
        x: function () { return -distance(); },
        ease: 'none',
        scrollTrigger: {
          trigger: pin, start: 'center center', end: function () { return '+=' + distance(); },
          pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
          refreshPriority: 1, // makes ScrollTrigger sort triggers, so later sections account for the pin
          onUpdate: function (self) {
            kick(gsap.utils.clamp(-6, 6, self.getVelocity() / -400));
            var n = Math.min(total, 1 + Math.floor(self.progress * total));
            if (idx) idx.textContent = (n < 10 ? '0' : '') + n;
          }
        }
      });
      gsap.to('.work__bar i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: pin, start: 'center center', end: function () { return '+=' + distance(); }, scrub: true } });

      // Each card's picture drifts against the scroll for depth.
      $$('.card__visual .viz', track).forEach(function (viz) {
        gsap.fromTo(viz, { xPercent: -6, scale: 1.2 }, {
          xPercent: 6, ease: 'none',
          scrollTrigger: { trigger: viz.closest('.card'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
        });
      });
      // Cards that start off screen wipe open from the right as they arrive.
      cards.forEach(function (card) {
        if (card.getBoundingClientRect().left < window.innerWidth) return;
        gsap.fromTo(card, { clipPath: 'inset(0% 0% 0% 100% round 22px)' }, {
          clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'power2.out',
          scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 65%', scrub: true }
        });
      });

      // Keyboard: tabbing to a link in an off-screen card scrolls the page to that card.
      var onFocus = function (e) {
        var card = e.target.closest('.card'), st = tween.scrollTrigger;
        pin.scrollLeft = 0;
        var kb = true;
        try { kb = e.target.matches(':focus-visible'); } catch (err) { /* old browser */ }
        if (!kb) return; // mouse clicks shouldn't jump the page
        if (!card || !st) return;
        var d = distance(); if (!d) return;
        var left = card.offsetLeft - (window.innerWidth - card.offsetWidth) / 2;
        var y = st.start + (st.end - st.start) * gsap.utils.clamp(0, 1, left / d);
        if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
      };
      track.addEventListener('focusin', onFocus);
      // Touch tablets in the pinned rail also get the in-view states.
      if (coarse) cards.forEach(function (card) {
        ScrollTrigger.create({ trigger: card, containerAnimation: tween, start: 'left 70%', end: 'right 30%', toggleClass: 'is-inview' });
      });
      return function () {
        track.removeEventListener('focusin', onFocus);
        gsap.set(cards, { clearProps: 'skewX,clipPath' });
      };
    });

    mmw.add(STACKED, function () {
      cards.forEach(function (card) {
        gsap.from(card, { y: 80, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: card, start: 'top 90%' } });
        if (coarse) ScrollTrigger.create({ trigger: card, start: 'top 70%', end: 'bottom 30%', toggleClass: 'is-inview' });
      });
    });
  }

  function setupTimeline() {
    var tl = $('.timeline');
    if (!tl) return;
    gsap.fromTo(tl, { '--progress': 0 }, {
      '--progress': 1, ease: 'none',
      scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 60%', scrub: true }
    });
    $$('.job__dot').forEach(function (dot) {
      gsap.from(dot, { scale: 0, duration: 0.6, ease: 'back.out(3)', scrollTrigger: { trigger: dot, start: 'top 70%' } });
    });
  }

  function setupProgress() {
    gsap.to('.progress span', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 }
    });
  }

  // Pause CSS loops (pulse, ECG, pipeline flow…) while their block is off screen.
  function setupPauseOffscreen() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('is-off', !e.isIntersecting); });
    }, { rootMargin: '100px' });
    $$('.hero, .band, .card, .contact, .nav__logo').forEach(function (el) { io.observe(el); });
  }

  /* ========================================================================
     Generated card visuals
     ======================================================================== */

  function setupViz(animate) {
    // Test grid: mostly passing runs, some failures that later self-heal.
    var grid = $('.viz-tests__grid');
    if (grid) {
      var cells = [];
      for (var i = 0; i < 140; i++) {
        var s = document.createElement('span');
        var r = Math.random();
        if (r < 0.07) s.className = 'fail'; else if (r < 0.12) s.className = 'heal';
        grid.appendChild(s);
        cells.push(s);
      }
      if (animate) {
        var timer = null;
        cleanups.push(function () { if (timer) clearInterval(timer); timer = null; });
        var step = function () {
          for (var k = 0; k < 3; k++) {
            var c = cells[Math.floor(Math.random() * cells.length)];
            c.className = c.className === 'fail' ? 'heal' : (Math.random() < 0.35 ? 'fail' : '');
          }
        };
        ScrollTrigger.create({
          trigger: grid, start: 'top bottom', end: 'bottom top',
          onToggle: function (self) {
            if (self.isActive && !timer) timer = setInterval(step, 420);
            if (!self.isActive && timer) { clearInterval(timer); timer = null; }
          }
        });
      }
    }

    // Scatter plot: two classes on either side of the dashed boundary in the SVG.
    var dots = $('.viz-ml__dots');
    if (dots) {
      for (var j = 0; j < 46; j++) {
        var x = Math.random(), y = Math.random();
        var by = (170 - 140 * Math.pow(x, 0.8)) / 200;
        if (Math.abs(y - by) < 0.06) continue;
        var d = document.createElement('i');
        d.style.left = (x * 100).toFixed(1) + '%';
        d.style.top = (y * 100).toFixed(1) + '%';
        d.style.background = y < by ? 'var(--cyan)' : 'var(--lime)';
        d.style.transitionDelay = (Math.random() * 0.3).toFixed(2) + 's';
        dots.appendChild(d);
      }
    }
  }

  /* ========================================================================
     Skills sphere
     ======================================================================== */

  function setupSphere(animate) {
    var stage = $('.sphere__stage');
    if (!stage) return;
    var words = ['Python', 'Django', 'TypeScript', 'Java', 'SQL', 'PostgreSQL', 'Docker', 'Jenkins', 'JUnit', 'Squish',
      'Postman', 'Git', 'Flask', 'REST', 'Claude API', 'Phi-3', 'scikit-learn', 'PyQt5', 'Flutter', 'MongoDB',
      'Firebase', 'Linux', 'Podman', 'Maven', 'C++', 'C#', 'Clerk', 'NLP', 'CI/CD', 'RTL UI', 'Tailscale', 'Hugging Face'];
    var colors = ['var(--text)', 'var(--cyan)', 'var(--lime)', 'var(--muted)'];
    var n = words.length;
    var pts = words.map(function (w, i) {
      var y = 1 - (i / (n - 1)) * 2; // Fibonacci sphere
      var rad = Math.sqrt(1 - y * y);
      var th = Math.PI * (3 - Math.sqrt(5)) * i;
      var el = document.createElement('span');
      el.className = 'sphere__tag';
      el.textContent = w;
      el.style.color = colors[i % colors.length];
      stage.appendChild(el);
      return { x: Math.cos(th) * rad, y: y, z: Math.sin(th) * rad, el: el, w: 0, h: 0, zi: -1 };
    });

    var R = 0;
    function measure() {
      R = stage.clientWidth * 0.4;
      pts.forEach(function (p) { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; });
    }
    function rotate(a, b) {
      var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      pts.forEach(function (p) {
        var y1 = p.y * ca - p.z * sa, z1 = p.y * sa + p.z * ca;
        var x2 = p.x * cb + z1 * sb, z2 = -p.x * sb + z1 * cb;
        p.x = x2; p.y = y1; p.z = z2;
      });
    }
    function render() {
      pts.forEach(function (p) {
        var scale = (p.z + 2) / 3;
        var x = p.x * R - p.w / 2, y = p.y * R - p.h / 2;
        p.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + scale.toFixed(3) + ')';
        p.el.style.opacity = (0.15 + 0.85 * (p.z + 1) / 2).toFixed(2);
        var zi = Math.round((p.z + 1) * 50);
        if (zi !== p.zi) { p.el.style.zIndex = zi; p.zi = zi; }
      });
    }
    measure();
    rotate(0.4, 0.3);
    render();
    var refit = function () { measure(); render(); };
    window.addEventListener('resize', refit, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    if (!animate) return;

    var sphere = $('.sphere');
    var BASE_X = 0.0015, BASE_Y = 0.004;
    var ax = BASE_X, ay = BASE_Y, tx = ax, ty = ay;
    var dragging = false, lastX = 0, lastY = 0;
    sphere.addEventListener('pointermove', function (e) {
      var r = sphere.getBoundingClientRect();
      if (dragging) {
        ty = (e.clientX - lastX) * 0.006; tx = -(e.clientY - lastY) * 0.006;
        lastX = e.clientX; lastY = e.clientY;
      } else if (e.pointerType === 'mouse') {
        ty = ((e.clientX - r.left) / r.width - 0.5) * 0.03;
        tx = -((e.clientY - r.top) / r.height - 0.5) * 0.03;
      }
    });
    sphere.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      if (e.pointerType === 'mouse') sphere.setPointerCapture(e.pointerId);
    });
    var release = function () { dragging = false; };
    sphere.addEventListener('pointerup', release);
    sphere.addEventListener('pointercancel', release);
    sphere.addEventListener('pointerleave', function () { if (!dragging) { tx = BASE_X; ty = BASE_Y; } });

    var tick = function () {
      var k = gsap.ticker.deltaRatio(60); // same speed on 60 Hz and 120 Hz screens
      ax += (tx - ax) * 0.06 * k; ay += (ty - ay) * 0.06 * k;
      rotate(ax * k, ay * k);
      render();
      if (!dragging) { tx += (BASE_X - tx) * 0.01 * k; ty += (BASE_Y - ty) * 0.01 * k; }
    };
    var on = false;
    cleanups.push(function () { gsap.ticker.remove(tick); on = false; });
    ScrollTrigger.create({
      trigger: sphere, start: 'top bottom', end: 'bottom top',
      onToggle: function (self) {
        if (self.isActive && !on) { gsap.ticker.add(tick); on = true; }
        if (!self.isActive && on) { gsap.ticker.remove(tick); on = false; }
      }
    });
  }

  /* ========================================================================
     Contact
     ======================================================================== */

  function setupContact() {
    var section = $('.contact');
    if (!section) return;

    if (SplitText) {
      $$('[data-wave]').forEach(function (line) {
        // The heading has an sr-only copy, so the visual letters are hidden from screen readers.
        // Words wrap as whole words; each letter is its own inline-block so it can jump.
        var split = SplitText.create(line, { type: 'words,chars', tag: 'span', wordsClass: 'word', charsClass: 'char', aria: 'hidden' });
        if (line.classList.contains('contact__line--accent')) {
          // Give each letter its own slice of one gradient (a parent text-clip breaks once letters move).
          // Read every position first, then write custom properties the stylesheet uses.
          var paint = function () {
            var chars = split.chars;
            var lr = line.getBoundingClientRect();
            var boxes = chars.map(function (c) { return { l: c.offsetLeft, w: c.offsetWidth, p: c.offsetParent }; });
            // offsetLeft is measured from the nearest positioned ancestor, so convert to the line's own box.
            var base = chars[0].getBoundingClientRect().left - lr.left - boxes[0].l;
            var x0 = boxes[0].l + base;
            var last = boxes[boxes.length - 1];
            var w = Math.max(1, last.l + base + last.w - x0);
            chars.forEach(function (c, i) {
              c.style.setProperty('--gx', -(boxes[i].l + base - x0) + 'px');
              c.style.setProperty('--gw', w + 'px');
            });
            line.classList.add('has-grad');
          };
          paint();
          window.addEventListener('resize', paint, { passive: true });
          if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
        }
        split.chars.forEach(function (c) {
          c.addEventListener('pointerenter', function () {
            gsap.fromTo(c, { y: 0 }, { y: -18, rotate: gsap.utils.random(-14, 14), duration: 0.25, ease: 'power2.out', yoyo: true, repeat: 1, overwrite: 'auto' });
          });
        });
        gsap.from(split.chars, {
          yPercent: 100, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.03,
          scrollTrigger: { trigger: line, start: 'top 85%' }
        });
      });
    }

    // Lime takeover: once the section is well in view, lime floods up from the bottom and the type flips dark.
    // A short timed transition (not a scrub), so nobody can stop halfway with dark text on dark or light on lime.
    var flood = gsap.fromTo('.contact__flood', { clipPath: 'circle(0% at 50% 100%)' }, {
      clipPath: 'circle(142% at 50% 100%)', duration: 0.9, ease: 'power3.inOut', paused: true
    });
    var setLime = function (on) {
      section.classList.toggle('is-inverted', on);
      root.classList.toggle('on-lime', on);
    };
    var flip = null;
    ScrollTrigger.create({
      trigger: section, start: 'top 40%',
      onEnter: function () {
        flood.timeScale(1).play();
        if (flip) flip.kill();
        flip = gsap.delayedCall(0.3, function () { setLime(true); });
      },
      onLeaveBack: function () {
        flood.timeScale(1.4).reverse();
        if (flip) flip.kill();
        setLime(false);
      }
    });
    // The page-wide on-lime class is for the cursor; drop it whenever the contact section is off screen.
    ScrollTrigger.create({
      trigger: section, start: 'top bottom', end: 'bottom top',
      onToggle: function (self) { if (!self.isActive) root.classList.remove('on-lime'); else if (section.classList.contains('is-inverted')) root.classList.add('on-lime'); }
    });
  }

  /* ========================================================================
     No-library helpers
     ======================================================================== */

  function setupClock() {
    var el = $('[data-clock]');
    if (!el || !window.Intl) return;
    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }); }
    catch (e) { return; }
    var update = function () { el.textContent = fmt.format(new Date()); };
    update();
    setInterval(update, 30000);
  }

  function setupYear() {
    var el = $('[data-year]');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  function setupCopy() {
    var live = $('[data-live]');
    $$('[data-copy]').forEach(function (btn) {
      var label = btn.querySelector('.copy__text');
      var original = label ? label.textContent : '';
      btn.addEventListener('click', function () {
        var value = btn.getAttribute('data-copy');
        var done = function (ok) {
          if (label) label.textContent = ok ? 'Copied!' : 'Copy failed';
          btn.classList.toggle('is-copied', ok);
          if (live) live.textContent = ok ? 'Email address copied to clipboard' : 'Could not copy. The address is ' + value;
          setTimeout(function () { if (label) label.textContent = original; btn.classList.remove('is-copied'); }, 1800);
        };
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(value).then(function () { done(true); }, function () { done(false); });
        } else {
          var ta = document.createElement('textarea');
          ta.value = value; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
          ta.remove();
          done(ok);
        }
      });
    });
  }
})();
