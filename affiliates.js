// Expand Partners: affiliates.html (calculator, apply form) and go.html (partner landing).
(function () {
  'use strict';

  var root = document.documentElement;
  var page = document.body.getAttribute('data-page');
  // ?static renders everything at once (screenshots, and anyone who prefers no motion). Same switch as main.js.
  var isStatic = /[?&]static\b/.test(location.search);
  var reduce = isStatic || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (isStatic) root.classList.add('is-static');

  var $ = function (id) { return document.getElementById(id); };

  // The pages say the prices from Dec 25, 2026. Until then, show today's.
  var OLD_PRICES = new Date() < new Date(2026, 11, 25);
  if (OLD_PRICES) {
    document.querySelectorAll('[data-before-dec-25]').forEach(function (el) {
      el.textContent = el.getAttribute('data-before-dec-25');
    });
  }


  // =====================================================================
  // affiliates.html
  // =====================================================================
  function initAffiliates() {
    // ---- Nav: transparent over the hero, solid after ----
    var nav = $('nav');
    var hero = document.querySelector('.aff-hero');
    if (nav && hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var e = entries[0];
        nav.classList.toggle('solid', e.intersectionRatio < 0.08 || e.boundingClientRect.bottom < 80);
      }, { threshold: [0, 0.08, 0.2] }).observe(hero);
    } else if (nav) {
      nav.classList.add('solid');
    }

    // ---- Reveal on scroll ----
    var reveals = document.querySelectorAll('.reveal');
    if (reduce || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('in-view'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
      reveals.forEach(function (el) { io.observe(el); });
    }

    initCalculator();
    initForm();
  }

  // ---------------------------------------------------------------------
  // Earnings calculator. Figures come straight from PROGRAM.md: partner codes
  // get their first year at 10% off ($107.99 from Dec 25, 2026; $71.99 before).
  // After Apple's 15%, 30% of the rest is about $27 ($18 before) per paying subscriber, paid once for their first year.
  // ---------------------------------------------------------------------
  var PER_SUB = OLD_PRICES ? 18 : 27;
  var MONTHS = 12;

  function money(v, cents) {
    return '$' + v.toLocaleString('en-US', {
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: cents ? 2 : 0
    });
  }
  // Whole dollars when whole, cents otherwise (values are multiples of $0.25).
  function moneyAuto(v) { return money(v, Math.round(v * 100) % 100 !== 0); }

  function initCalculator() {
    var n = $('calc-n');
    if (!n) return;
    var svg = $('chart-svg'), tip = $('chart-tip'), box = $('chart');
    var tbody = document.querySelector('#chart-table tbody');
    var bars = [], values = [];

    // Build 12 bars once; heights update on input.
    var W = 480, H = 150, gap = 6, bw = (W - gap * (MONTHS - 1)) / MONTHS;
    var NS = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < MONTHS; i++) {
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('class', 'bar');
      r.setAttribute('x', String(i * (bw + gap)));
      r.setAttribute('width', String(bw));
      r.setAttribute('rx', '4');
      svg.appendChild(r);
      bars.push(r);
    }
    var base = document.createElementNS(NS, 'line');
    base.setAttribute('class', 'base');
    base.setAttribute('x1', '0'); base.setAttribute('x2', String(W));
    base.setAttribute('y1', String(H)); base.setAttribute('y2', String(H));
    svg.appendChild(base);

    function fill(el) {
      var p = (el.value - el.min) / (el.max - el.min) * 100;
      el.style.setProperty('--p', p + '%');
    }

    function update() {
      var count = parseInt(n.value, 10) || 0;
      var cohort = count * PER_SUB;

      $('calc-n-out').textContent = String(count);
      $('m-a-count').textContent = String(count);
      $('m-a').textContent = moneyAuto(cohort);
      $('res-cohort').textContent = moneyAuto(cohort);
      $('res-year').textContent = moneyAuto(cohort * MONTHS);

      // Running total: each month's new subscribers add one payout.
      values = [];
      for (var k = 1; k <= MONTHS; k++) values.push(cohort * k);
      var max = Math.max.apply(null, values) || 1;
      tbody.textContent = '';
      values.forEach(function (v, idx) {
        var h = Math.max(v > 0 ? 4 : 0, v / max * (H - 4));
        bars[idx].setAttribute('y', String(H - h));
        bars[idx].setAttribute('height', String(h));
        var tr = document.createElement('tr');
        var th = document.createElement('th'); th.textContent = 'Month ' + (idx + 1);
        var td = document.createElement('td'); td.textContent = moneyAuto(v);
        tr.appendChild(th); tr.appendChild(td); tbody.appendChild(tr);
      });

      fill(n);
      n.setAttribute('aria-valuetext', count + ' paying subscribers a month');
    }

    n.addEventListener('input', update);

    // Hover tooltip on the bars (mouse/touch). The table above carries the same values for screen readers.
    function showTip(clientX) {
      var rect = svg.getBoundingClientRect();
      var x = (clientX - rect.left) / rect.width;
      var idx = Math.min(MONTHS - 1, Math.max(0, Math.floor(x * MONTHS)));
      bars.forEach(function (b, j) { b.classList.toggle('on', j === idx); });
      tip.textContent = 'Month ' + (idx + 1) + ': ' + moneyAuto(values[idx]) + ' so far';
      tip.hidden = false;
      var cx = (idx + 0.5) / MONTHS * rect.width;
      var half = tip.offsetWidth / 2;
      tip.style.left = Math.min(rect.width - half, Math.max(half, cx)) + 'px';
    }
    function hideTip() { tip.hidden = true; bars.forEach(function (b) { b.classList.remove('on'); }); }
    box.addEventListener('pointermove', function (e) { showTip(e.clientX); });
    box.addEventListener('pointerdown', function (e) { showTip(e.clientX); });
    box.addEventListener('pointerleave', hideTip);

    update();
  }

  // ---------------------------------------------------------------------
  // Apply form
  // ---------------------------------------------------------------------
  var ENDPOINT = 'https://zdabtbmrbdbzgwllxsgo.supabase.co/functions/v1/affiliate-apply';
  // Public anon key (the app and join.html ship it too). Sent so the call works whether or not
  // the function is deployed with JWT verification on.
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpkYWJ0Ym1yYmRiemd3bGx4c2dvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM5NDk2NjEsImV4cCI6MjA5OTUyNTY2MX0.XanBcux1cA04CQJo968rsEcQm1_vCqcALfENH2Cz5AA';
  var TEAM = 'tristan@expandyourbeliefs.com';

  function initForm() {
    var form = $('apply-form');
    if (!form) return;
    var submit = $('f-submit'), fail = $('form-fail'), done = $('form-done');
    var tried = false;

    var fields = {
      name:     { el: $('f-name'),     msg: 'Please add your name.' },
      email:    { el: $('f-email'),    msg: 'Please add an email we can reply to.' },
      platform: { el: $('f-platform'), msg: 'Please choose your main platform.' },
      handle:   { el: $('f-handle'),   msg: 'Please add your handle or channel name.' },
      url:      { el: $('f-url'),      msg: 'Please add a link to your profile or site.' },
      audience: { el: $('f-size'),     msg: 'Please choose a rough audience size.' },
      niche:    { el: $('f-niche'),    msg: 'Please tell us what you make content about.' },
      pitch:    { el: $('f-pitch'),    msg: 'A sentence or two about why Expand fits, please.' },
      rules:    { el: $('f-rules'),    msg: 'Please confirm you\'ll follow the rules.' }
    };

    function val(el) { return (el.value || '').trim(); }
    function normUrl(v) {
      v = v.trim();
      if (v && !/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
      return v;
    }
    function check(key) {
      var f = fields[key], el = f.el, err = $(el.id + '-err'), msg = '';
      if (el.type === 'checkbox') {
        if (!el.checked) msg = f.msg;
      } else {
        var v = val(el);
        if (!v) msg = f.msg;
        else if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'That email doesn\'t look quite right.';
        else if (key === 'url' && !/^https?:\/\/[^\s/]+\.[^\s/]{2,}(\S*)$/i.test(normUrl(v))) msg = 'That link doesn\'t look quite right. Try something like youtube.com/@yourname.';
      }
      if (msg) { el.setAttribute('aria-invalid', 'true'); err.textContent = msg; err.hidden = false; }
      else { el.removeAttribute('aria-invalid'); err.textContent = ''; err.hidden = true; }
      return !msg;
    }

    Object.keys(fields).forEach(function (k) {
      var el = fields[k].el;
      var ev = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'blur';
      el.addEventListener(ev, function () { if (tried || val(el) || el.type === 'checkbox') check(k); });
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) check(k); });
    });
    fields.url.el.addEventListener('blur', function () {
      var v = val(fields.url.el);
      if (v) fields.url.el.value = normUrl(v);
    });

    function payload() {
      return {
        name: val(fields.name.el),
        email: val(fields.email.el),
        platform: val(fields.platform.el),
        handle: val(fields.handle.el),
        url: normUrl(val(fields.url.el)),
        audience_size: val(fields.audience.el),
        niche: val(fields.niche.el),
        pitch: val(fields.pitch.el),
        links: val($('f-links'))
      };
    }

    function mailtoHref(p) {
      var subject = 'Expand Partners application: ' + p.name;
      var body = [
        'Name: ' + p.name,
        'Email: ' + p.email,
        'Main platform: ' + p.platform,
        'Handle: ' + p.handle,
        'Profile link: ' + p.url,
        'Audience size: ' + p.audience_size,
        'Content about: ' + p.niche,
        '',
        'Why Expand fits:',
        p.pitch,
        '',
        'Other links:',
        p.links || '(none)',
        '',
        'I have read the partner rules and will follow them.'
      ].join('\r\n'); // CRLF, as RFC 6068 asks for mailto bodies
      return 'mailto:' + TEAM + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    }
    function plainText(p) {
      return decodeURIComponent(mailtoHref(p).split('&body=')[1]);
    }

    function setBusy(on) {
      submit.disabled = on;
      submit.textContent = '';
      if (on) {
        var s = document.createElement('span'); s.className = 'spin'; s.setAttribute('aria-hidden', 'true');
        submit.appendChild(s);
      }
      var l = document.createElement('span'); l.className = 'label';
      l.textContent = on ? 'Sending' : 'Send application';
      submit.appendChild(l);
    }

    function showSuccess(p) {
      var first = (p.name || '').split(/\s+/)[0];
      $('done-title').textContent = first ? 'Thank you, ' + first + '. It\'s in.' : 'Thank you. It\'s in.';
      form.hidden = true; fail.hidden = true; done.hidden = false;
      done.focus({ preventScroll: true });
      done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }
    function showFailure(p) {
      $('fail-mail').href = mailtoHref(p);
      fail.hidden = false;
      fail.focus({ preventScroll: true });
      fail.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }

    $('fail-copy').addEventListener('click', function () {
      var btn = this, text = plainText(payload());
      var ok = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy my answers'; }, 2400); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, function () { btn.textContent = 'Couldn\'t copy'; });
      } else {
        btn.textContent = 'Couldn\'t copy';
      }
    });
    $('fail-retry').addEventListener('click', function () {
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else submit.click();
    });

    var sending = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      tried = true;
      var firstBad = null;
      Object.keys(fields).forEach(function (k) {
        if (!check(k) && !firstBad) firstBad = fields[k].el;
      });
      if (firstBad) { firstBad.focus(); return; }

      var p = payload();
      fields.url.el.value = p.url;

      // Honeypot: real people never see this field. Pretend it worked, send nothing.
      if (val($('f-company'))) { showSuccess(p); return; }

      sending = true;
      setBusy(true);
      fail.hidden = true;

      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);

      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON },
        body: JSON.stringify(p),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) {
          if (r.ok && j && j.ok === true) return true;
          throw new Error('Not ok: ' + r.status);
        });
      }).then(function () {
        showSuccess(p);
      }).catch(function () {
        showFailure(p);
      }).then(function () {
        clearTimeout(timer);
        sending = false;
        setBusy(false);
      });
    });
  }

  // =====================================================================
  // go.html: /go?c=CODE&n=Name
  // =====================================================================
  function initGo() {
    var APP_ID = '6792031527';
    var params = new URLSearchParams(location.search);

    // Code: letters and digits only, uppercase, at most 20.
    var code = (params.get('c') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
    // DECISION: a code shorter than 3 characters is treated as missing (likely a mangled link).
    if (code.length < 3) code = '';

    // Name: letters (any script), spaces, apostrophes, hyphens and dots; at most 30 characters.
    var nameRe;
    try { nameRe = new RegExp('[^\\p{L}\\p{M}\\s\'’.\\-]', 'gu'); }
    catch (e) { nameRe = /[^A-Za-z\u00C0-\u024F\s'’.\-]/g; } // older browsers without Unicode property escapes
    var name = (params.get('n') || '')
      .replace(nameRe, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 30)
      .trim();

    var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    if (!code) {
      // Fallback: the no-code view is what the HTML shows by default.
      $('go-fallback').hidden = false;
      $('go-offer').hidden = true;
      return;
    }

    $('go-fallback').hidden = true;
    $('go-offer').hidden = false;

    var label = name ? name + '\'s code' : 'Partner code';
    $('go-eyebrow').textContent = label;
    var codeEl = $('go-code');
    codeEl.textContent = code;
    if (code.length > 10) codeEl.classList.add('long');
    $('go-manual-code').textContent = code;
    document.title = (name ? name + '\'s code' : 'Your code') + ': 10% off Expand\'s yearly plan';

    var redeem = 'https://apps.apple.com/redeem?ctx=offercodes&id=' + APP_ID + '&code=' + encodeURIComponent(code);
    $('go-redeem').href = redeem;

    // Copy the code
    var copyBtn = $('go-copy'), copyLabel = $('go-copy-label');
    copyBtn.addEventListener('click', function () {
      var done = function () {
        copyLabel.textContent = 'Copied';
        $('go-copy-status').textContent = 'Code copied';
        setTimeout(function () { copyLabel.textContent = 'Copy'; $('go-copy-status').textContent = ''; }, 2400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done, function () {});
      }
    });

    if (!isIOS) {
      // On a computer the redeem sheet can't install an iPhone app, so the QR code leads instead.
      $('go-desktop').hidden = false;
      $('go-redeem').hidden = true;
      var base = 'https://expandyourbeliefs.com/go?c=' + code;
      var svg = '';
      if (window.ExpandQR) {
        // The SVG is generated from numbers only; the URL never enters the markup.
        // A very long non-Latin name can overflow the encoder, so fall back to the code alone.
        svg = window.ExpandQR.svg(name ? base + '&n=' + encodeURIComponent(name) : base, { dark: '#142842', light: '#ffffff' }) ||
              window.ExpandQR.svg(base, { dark: '#142842', light: '#ffffff' });
      }
      if (svg) $('go-qr').innerHTML = svg;
      else $('go-qr').hidden = true;
    }
  }

  // Run last, after the constants above are assigned.
  if (page === 'affiliates') initAffiliates();
  if (page === 'go') initGo();
})();
