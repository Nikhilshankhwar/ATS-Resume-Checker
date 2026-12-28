/* Resume SAT: light visual effects, inspired by React Bits (BlurText, ShinyText,
   SpotlightCard, AnimatedContent, CountUp, GradientText), rewritten in plain JavaScript.
   It only changes how the page looks. It reads no resume text, stores nothing and sends nothing. */
(function () {
  var d = document, root = d.documentElement;
  if (root.classList.contains('fx-on')) return;
  var mm = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var reduce = mm('(prefers-reduced-motion: reduce)');
  var fine = mm('(hover: hover) and (pointer: fine)');
  root.classList.add('fx-on');
  if (fine) root.classList.add('fx-fine');
  if (reduce) root.classList.add('fx-reduce');

  var CARDS = '.cards a,.hubgrid a,.gcards a,.afk-card';
  var css =
    /* ShinyText: a soft sheen that crosses the main buttons now and then */
    '.fx-shine{position:relative;overflow:hidden;isolation:isolate}' +
    '.fx-shine::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:45%;pointer-events:none;z-index:1;' +
    'background:linear-gradient(105deg,transparent 0%,rgba(255,255,255,.38) 50%,transparent 100%);transform:skewX(-18deg);' +
    'animation:fx-shine 5.5s ease-in-out 1.2s infinite}' +
    '@keyframes fx-shine{0%{left:-60%}22%,100%{left:130%}}' +
    /* SpotlightCard: a soft light that follows the mouse over cards (mouse only) */
    '.fx-fine :is(' + CARDS + '){background-image:radial-gradient(260px circle at var(--mx,-400px) var(--my,-400px),rgba(43,165,150,.13),transparent 70%)}' +
    '.fx-fine :is(' + CARDS + '):hover{border-color:rgba(15,110,102,.55);box-shadow:0 10px 28px -18px rgba(15,110,102,.55)}' +
    /* BlurText: headline words come into focus one after another */
    '.fx-w{display:inline-block;animation:fx-blur .7s cubic-bezier(.2,.7,.2,1) both}' +
    '@keyframes fx-blur{from{filter:blur(9px);transform:translateY(7px)}to{filter:blur(0);transform:none}}' +
    /* GradientText: the highlighted word in the homepage headline drifts slowly */
    '.hero .h1-look em{background-size:220% 100%!important;animation:fx-grad 7s ease-in-out infinite alternate}' +
    '@keyframes fx-grad{from{background-position:0% 50%}to{background-position:100% 50%}}' +
    /* AnimatedContent: sections below the fold slide up a little as you scroll (never fully hidden) */
    '.fx-rv{opacity:.35;transform:translateY(16px);transition:opacity .6s ease,transform .6s cubic-bezier(.2,.7,.2,1)}' +
    '.fx-rv.fx-in{opacity:1;transform:none}' +
    '.fx-reduce .fx-shine::after,.fx-reduce .hero .h1-look em{animation:none}';
  var st = d.createElement('style');
  st.textContent = css;
  d.head.appendChild(st);

  function each(sel, fn, ctx) { Array.prototype.forEach.call((ctx || d).querySelectorAll(sel), fn); }

  /* buttons */
  each('.go, .btn.primary, .cta .btn', function (b) { b.classList.add('fx-shine'); });

  /* spotlight position */
  if (fine) {
    d.addEventListener('pointermove', function (e) {
      var c = e.target && e.target.closest && e.target.closest(CARDS);
      if (!c) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  if (reduce) return;

  /* BlurText on the main headline. Words stay visible the whole time (only blur and a
     small lift), so the page's largest text paints at once and nothing moves the layout. */
  var h = d.querySelector('.hero .h1-look') || d.querySelector('main h1');
  if (h && !h.dataset.fx) {
    h.dataset.fx = '1';
    var i = 0, delay = function (el) { el.classList.add('fx-w'); el.style.animationDelay = (i++ * 55) + 'ms'; };
    Array.prototype.slice.call(h.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var parts = n.textContent.split(/(\s+)/), frag = d.createDocumentFragment();
        parts.forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(p)); return; }
          var s = d.createElement('span'); s.textContent = p; delay(s); frag.appendChild(s);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.getAttribute('aria-hidden') !== 'true' && n.tagName !== 'BR') {
        delay(n);
      }
    });
  }

  /* AnimatedContent: only things that start below the first screen */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    var vh = window.innerHeight || 800, n = 0;
    each('main h2, main .cards a, main .tb, main .quote, main .authorbox, .sec .sec-head, .hubgrid a, .gcards a', function (el) {
      if (el.getBoundingClientRect().top > vh) {
        el.classList.add('fx-rv');
        el.style.transitionDelay = ((n++ % 4) * 60) + 'ms';
        io.observe(el);
      }
    });
  }

  /* CountUp: the ATS score climbs to its value and the ring fills when a result appears.
     When the score is redrawn after an edit, it moves from the old number to the new one. */
  var last = {};
  function countUp(el, idx) {
    if (el.dataset.fx) return;
    el.dataset.fx = '1';
    var to = parseInt(el.textContent, 10);
    if (!(to >= 0)) return;
    var from = last[idx] && last[idx].n != null ? last[idx].n : 0;
    var g = el.closest('.gauge'), ring = g && g.querySelector('circle.fill');
    if (ring) {
      var end = ring.getAttribute('stroke-dashoffset');
      var start = last[idx] && last[idx].off != null ? last[idx].off : ring.getAttribute('stroke-dasharray');
      last[idx] = { n: to, off: end };
      if (start === end) return;
      ring.style.transition = 'none';
      ring.setAttribute('stroke-dashoffset', start);
      ring.getBoundingClientRect();
      ring.style.transition = 'stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)';
      requestAnimationFrame(function () { ring.setAttribute('stroke-dashoffset', end); });
    } else {
      last[idx] = { n: to };
    }
    if (from === to) return;
    var t0 = null, dur = from ? 500 : 900;
    el.textContent = String(from);
    requestAnimationFrame(function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(step);
    });
  }
  if ('MutationObserver' in window && d.querySelector('.gauge, #resultsPanel')) {
    var mo = new MutationObserver(function () { each('.gauge-num .n', function (el, i) { countUp(el, i); }); });
    mo.observe(d.body, { childList: true, subtree: true });
  }
})();
