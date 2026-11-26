/* Cosmic Pets, site behaviour. No dependencies. */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── mobile nav ──────────────────────────────────────────────────────── */

  var toggle = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');

  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      links.classList.toggle('is-open', !open);
    });

    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        toggle.setAttribute('aria-expanded', 'false');
        links.classList.remove('is-open');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('is-open')) {
        toggle.setAttribute('aria-expanded', 'false');
        links.classList.remove('is-open');
        toggle.focus();
      }
    });
  }

  /* ── sticky nav shadow ───────────────────────────────────────────────── */

  var nav = document.querySelector('.nav');
  if (nav) {
    var onScroll = function () {
      nav.classList.toggle('is-stuck', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ── scroll reveal ───────────────────────────────────────────────────── */

  var reveals = document.querySelectorAll('.reveal');
  if (reveals.length) {
    if (reduced || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      reveals.forEach(function (el) { io.observe(el); });
    }
  }

  /* ── portrait story modal ──────────────────────────────────────────────

     Click a portrait and it opens in an overlay: the artwork on the left, the
     pet's story on the right (stacked on a phone). Content comes from the
     #crew-stories JSON island keyed by each portrait's data-slug, so the story
     text lives in the page markup once and every portrait that shares a slug
     reuses it. Arrows / swipe / keyboard step through the set on the page.
     ------------------------------------------------------------------- */

  var portraits = Array.prototype.slice.call(document.querySelectorAll('[data-portrait]'));
  var storyNode = document.getElementById('crew-stories');

  if (portraits.length && storyNode) {
    var CREW = {};
    try { CREW = JSON.parse(storyNode.textContent); } catch (e) { CREW = {}; }

    var box = document.createElement('div');
    box.className = 'story-modal';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Cosmic Pet portrait and story');
    box.innerHTML =
      '<div class="sm-backdrop" data-close></div>' +
      '<div class="sm-card" role="document">' +
        '<button class="sm-btn sm-close" type="button" aria-label="Close">✕</button>' +
        '<div class="sm-media"><img alt=""></div>' +
        '<div class="sm-body">' +
          '<p class="sm-eyebrow">The Cosmic Crew <span class="sm-count"></span></p>' +
          '<h2 class="sm-name"></h2>' +
          '<hr class="rule">' +
          '<div class="sm-story"></div>' +
          '<a class="btn btn-primary sm-cta" href="contact.html">Order a portrait like this</a>' +
        '</div>' +
        '<button class="sm-btn sm-nav sm-prev" type="button" aria-label="Previous">‹</button>' +
        '<button class="sm-btn sm-nav sm-next" type="button" aria-label="Next">›</button>' +
      '</div>';
    document.body.appendChild(box);

    var mImg   = box.querySelector('.sm-media img');
    var mName  = box.querySelector('.sm-name');
    var mCount = box.querySelector('.sm-count');
    var mStory = box.querySelector('.sm-story');
    var mBody  = box.querySelector('.sm-body');
    var index = 0, lastFocus = null;

    function dataFor(el) {
      var slug = el.getAttribute('data-slug');
      var d = CREW[slug] || {};
      return {
        name: d.name || el.getAttribute('data-name') || '',
        img: d.img || el.getAttribute('data-full'),
        story: d.story || ''
      };
    }

    function show(i) {
      index = (i + portraits.length) % portraits.length;
      var d = dataFor(portraits[index]);

      mImg.classList.remove('is-ready');
      var loader = new Image();
      loader.onload = function () {
        mImg.src = d.img;
        mImg.alt = d.name + ', a Cosmic Pet portrait';
        mImg.classList.add('is-ready');
      };
      loader.src = d.img;

      mName.textContent = d.name;
      mCount.textContent = (index + 1) + ' / ' + portraits.length;
      mStory.innerHTML = d.story;
      mBody.scrollTop = 0;

      // warm the neighbours so stepping through is instant
      [1, -1].forEach(function (o) {
        var n = dataFor(portraits[(index + o + portraits.length) % portraits.length]);
        if (n.img) { new Image().src = n.img; }
      });
    }

    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      box.classList.add('is-open');
      document.documentElement.classList.add('no-scroll');
      document.body.classList.add('no-scroll');
      box.querySelector('.sm-close').focus();
    }
    function close() {
      box.classList.remove('is-open');
      document.documentElement.classList.remove('no-scroll');
      document.body.classList.remove('no-scroll');
      if (lastFocus) { lastFocus.focus(); }
    }

    portraits.forEach(function (el, i) {
      el.addEventListener('click', function () { open(i); });
    });

    box.querySelector('.sm-close').addEventListener('click', close);
    box.querySelector('.sm-prev').addEventListener('click', function () { show(index - 1); });
    box.querySelector('.sm-next').addEventListener('click', function () { show(index + 1); });
    box.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close')) { close(); }
    });

    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('is-open')) { return; }
      if (e.key === 'Escape') { close(); }
      else if (e.key === 'ArrowRight') { show(index + 1); }
      else if (e.key === 'ArrowLeft') { show(index - 1); }
      else if (e.key === 'Tab') {
        var f = box.querySelectorAll('button, a[href]');
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // swipe (ignore gestures that start inside the scrolling story column)
    var startX = null, startY = null;
    box.addEventListener('touchstart', function (e) {
      if (e.target.closest('.sm-body')) { startX = null; return; }
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (startX === null) { return; }
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { show(index + (dx < 0 ? 1 : -1)); }
      startX = null;
    }, { passive: true });
  }

  /* ── preselect a package from ?package=… ─────────────────────────────── */

  var pkg = document.querySelector('[data-package-select]');
  if (pkg) {
    var wanted = new URLSearchParams(window.location.search).get('package');
    if (wanted) {
      Array.prototype.forEach.call(pkg.options, function (opt) {
        if (opt.value.toLowerCase() === wanted.toLowerCase()) { pkg.value = opt.value; }
      });
    }
  }

  /* ── contact form ─────────────────────────────────────────────────────

     Posts to FormSubmit (free, no account, no submission cap). If that ever
     fails, or the endpoint goes away entirely, the same answers are turned
     into a pre-filled email instead, so a message is never lost.
     ------------------------------------------------------------------- */

  var form = document.querySelector('[data-ajax-form]');
  if (form) {
    var status = form.querySelector('.form-status');
    var submit = form.querySelector('button[type="submit"]');
    var submitLabel = submit ? submit.textContent : '';
    var inbox = form.getAttribute('data-inbox') || 'hello@cosmicpets.co.uk';

    // Turn the answers into a mailto: the visitor can send by hand.
    function mailtoLink() {
      var get = function (n) {
        var f = form.querySelector('[name="' + n + '"]');
        return f && f.value ? f.value.trim() : '';
      };
      var body = [
        'Hello Irina,', '',
        'My name: ' + (get('name') || '(not given)'),
        'My email: ' + (get('email') || '(not given)'),
        'My pet: ' + (get('pet') || '(not given)'),
        'Package: ' + (get('package') || '(not chosen)'),
        '', 'About them:', get('message') || '', ''
      ].join('\n');
      return 'mailto:' + inbox +
             '?subject=' + encodeURIComponent('Cosmic Pet Portrait enquiry') +
             '&body=' + encodeURIComponent(body).slice(0, 1800);
    }

    function fallback(reason) {
      status.className = 'form-status is-visible is-err';
      status.innerHTML = reason + ' Your answers are safe, nothing was lost. ' +
        '<a class="text-link" href="' + mailtoLink() + '">Send them to me as an email instead</a>, ' +
        'or write to <a class="text-link" href="mailto:' + inbox + '">' + inbox + '</a>.';
    }

    form.addEventListener('submit', function (e) {
      var action = form.getAttribute('action') || '';
      e.preventDefault();

      if (!action || action.indexOf('YOUR_') !== -1) {
        fallback('This form is not connected to an inbox yet.');
        return;
      }

      status.className = 'form-status';
      if (submit) { submit.disabled = true; submit.textContent = 'Sending…'; }

      fetch(action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      }).then(function (res) {
        if (!res.ok) { throw new Error('http ' + res.status); }
        return res.json().catch(function () { return {}; });
      }).then(function (data) {
        if (data && data.success === 'false') { throw new Error('rejected'); }
        form.reset();
        status.className = 'form-status is-visible is-ok';
        status.textContent = 'Thank you! Your message is on its way. ' +
          'I will get back to you as soon as possible.';
      }).catch(function () {
        fallback('That did not send.');
      }).then(function () {
        if (submit) { submit.disabled = false; submit.textContent = submitLabel; }
      });
    });
  }

  /* ── hero cinema carousel ─────────────────────────────────────────────────

     Bends the flat marquee into a curved panorama. The horizontal travel is
     still the CSS animation, untouched, so the seamless loop is preserved. All
     this adds is depth: each frame it reads where every card currently sits and
     sets that card's rotateY, push-back and scale from its distance to centre.
     Cards near the middle face you; cards toward the edges angle away.

     It measures the .marquee-item (which never transforms) and writes to the
     .marquee-card inside it, so a card's own tilt can't pollute the reading it
     is computed from. Under reduced motion it does nothing and the CSS leaves a
     plain scrollable row.
     --------------------------------------------------------------------- */

  (function () {
    if (reduced) { return; }
    var marquee = document.querySelector('.marquee');
    if (!marquee) { return; }

    var cards = Array.prototype.map.call(
      marquee.querySelectorAll('.marquee-item'),
      function (el) { return { el: el, card: el.querySelector('.marquee-card') }; }
    ).filter(function (c) { return c.card; });
    if (!cards.length) { return; }

    marquee.classList.add('is-3d');

    var MAX_ROT = 40;    // degrees of turn at the edge
    var DEPTH   = 150;   // px a card is pushed back at the edge
    var MIN_SC  = 0.82;  // how small an edge card shrinks to
    var FADE    = 0.26;  // how much an edge card dims
    var SPREAD  = 1.15;  // <1 tightens the curve toward centre, >1 widens it

    var raf = 0, running = false;

    function frame() {
      var r = marquee.getBoundingClientRect();
      var mid = r.left + r.width / 2;
      var half = (r.width / 2) * SPREAD || 1;

      for (var i = 0; i < cards.length; i++) {
        var b = cards[i].el.getBoundingClientRect();
        var d = ((b.left + b.width / 2) - mid) / half;      // signed, ~ -1..1 on screen
        var cl = d < -1 ? -1 : d > 1 ? 1 : d;               // clamp for rot/scale
        var ad = cl < 0 ? -cl : cl;

        var st = cards[i].card.style;
        st.transform =
          'translateZ(' + (-ad * DEPTH).toFixed(1) + 'px) ' +
          'rotateY(' + (cl * MAX_ROT).toFixed(2) + 'deg) ' +
          'scale(' + (1 - (1 - MIN_SC) * ad).toFixed(3) + ')';
        st.opacity = (1 - FADE * ad).toFixed(3);
        st.zIndex = String(1000 - Math.round(ad * 1000));
      }
      raf = requestAnimationFrame(frame);
    }

    function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
    function stop() { if (running) { running = false; cancelAnimationFrame(raf); } }

    // Only spend frames on it while it is actually on screen.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        if (entries[entries.length - 1].isIntersecting) { start(); } else { stop(); }
      }, { threshold: 0 }).observe(marquee);
    } else {
      start();
    }
  })();

  /* ── hero fan: curve the moving polaroids into an arc ─────────────────────
     The rail scrolls horizontally via CSS. Each frame this reads where every
     card sits and writes a rotate + lift + scale from its distance to centre,
     so cards flow through a fixed arc: upright and raised in the middle,
     tilted and dropped toward the edges. Off under reduced motion. */
  (function () {
    var reducedFan = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedFan) { return; }
    var wrap = document.querySelector('.fanwrap');
    if (!wrap) { return; }
    var cards = Array.prototype.map.call(
      wrap.querySelectorAll('.fanslot'),
      function (el) { return { el: el, card: el.querySelector('.fancard') }; }
    ).filter(function (c) { return c.card; });
    if (!cards.length) { return; }

    var MAX_ROT = 12;   // degrees of tilt at the edge
    var DROP    = 86;   // px an edge card sinks below centre (scaled with larger cards)
    var RISE    = 13;   // px the centre card lifts
    var MIN_SC  = 0.9;  // how small an edge card shrinks to
    var SPREAD  = 1.06; // >1 widens the curve

    var raf = 0, running = false;
    function frame() {
      var r = wrap.getBoundingClientRect();
      var mid = r.left + r.width / 2;
      var half = (r.width / 2) * SPREAD || 1;
      for (var i = 0; i < cards.length; i++) {
        var b = cards[i].el.getBoundingClientRect();
        var d = ((b.left + b.width / 2) - mid) / half;
        var cl = d < -1 ? -1 : d > 1 ? 1 : d;
        var ad = cl < 0 ? -cl : cl;
        var st = cards[i].card.style;
        st.transform =
          'translateY(' + (-RISE + cl * cl * DROP).toFixed(1) + 'px) ' +
          'rotate(' + (cl * MAX_ROT).toFixed(2) + 'deg) ' +
          'scale(' + (1 - (1 - MIN_SC) * ad).toFixed(3) + ')';
        st.zIndex = String(1000 - Math.round(ad * 1000));
      }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
    function stop() { if (running) { running = false; cancelAnimationFrame(raf); } }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        if (entries[entries.length - 1].isIntersecting) { start(); } else { stop(); }
      }, { threshold: 0 }).observe(wrap);
    } else {
      start();
    }
  })();

  /* ── current year ────────────────────────────────────────────────────── */

  var year = document.querySelector('[data-year]');
  if (year) { year.textContent = new Date().getFullYear(); }
})();
