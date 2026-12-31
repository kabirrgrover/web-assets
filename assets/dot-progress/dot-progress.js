/*!
 * DotProgress v1.0
 * Status card for multi-step work: deploys, imports, agent runs. Waves of small
 * square dots fall from the status bar into the step list, and the lit area
 * widens from left to right with real progress.
 *
 * No dependencies, no stylesheet: styles are injected once on first use.
 * Usage:
 *   <script src="dot-progress.js"></script>
 *   const job = DotProgress.create(el, { name: 'atlas-web', detail: 'main', steps: [...] });
 *   job.run([install, build, deploy]);          // async functions, one per step
 *   // or drive it yourself: job.start(); job.progress(.4); job.next(); job.fail('Timed out');
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    name: '',             // what is being worked on
    detail: '',           // branch, environment, file
    steps: [],            // [{ label: 'Building 31 routes', status: 'is building' }]
    ready: 'is waiting',  // status text before it starts
    done: 'is live',      // and once everything is finished
    failed: 'failed',
    retry: 'Try again',   // button shown after a failure. '' hides it
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/></svg>',
    dots: ['#7d9fe8', '#8f93dc', '#6fa9b8', '#a9c3f5'],
    good: '#2f9461', bad: '#d5453b',
    cell: 12,             // distance between dots, px
    dot: 4,               // size of a dot, px
    period: 2.4,          // seconds between waves
    onRetry: null,        // called instead of the built-in retry
    manual: false         // true = no animation loop, call job.step(dt) yourself
  };

  var CSS = [
    '.dp{--dp-ink:#0f1113;--dp-muted:#74797f;--dp-panel:#fdfdfd;--dp-line:rgba(15,17,19,.10);--dp-rim:rgba(120,126,134,.13);--dp-rim-hi:rgba(255,255,255,.95);--dp-shadow:rgba(30,36,48,.10);--dp-gap:74px;',
    '  position:relative;isolation:isolate;max-width:600px;margin:auto;color:var(--dp-ink);font-family:var(--dp-font,inherit);font-size:17px;line-height:1.35;letter-spacing:-.012em;font-variant-numeric:tabular-nums}',
    '.dp.dp-dark{--dp-ink:#f2f3f4;--dp-muted:#8b9097;--dp-panel:#17181a;--dp-line:rgba(255,255,255,.10);--dp-rim:rgba(255,255,255,.07);--dp-rim-hi:rgba(255,255,255,.14);--dp-shadow:rgba(0,0,0,.45)}',
    '@media(prefers-color-scheme:dark){.dp.dp-auto{--dp-ink:#f2f3f4;--dp-muted:#8b9097;--dp-panel:#17181a;--dp-line:rgba(255,255,255,.10);--dp-rim:rgba(255,255,255,.07);--dp-rim-hi:rgba(255,255,255,.14);--dp-shadow:rgba(0,0,0,.45)}}',
    '.dp *{box-sizing:border-box;margin:0}',
    '.dp canvas{position:absolute;z-index:-1;pointer-events:none}',
    // a panel is a solid sheet in a see-through rim, so dots blur as they pass under the edge
    '.dp-panel{border-radius:30px;padding:8px;background:var(--dp-rim);box-shadow:inset 0 0 0 1px var(--dp-rim-hi),0 18px 40px -18px var(--dp-shadow);-webkit-backdrop-filter:blur(2.5px);backdrop-filter:blur(2.5px)}',
    '.dp-in{border-radius:22px;background:var(--dp-panel);box-shadow:0 0 0 1px var(--dp-line)}',
    '.dp-bar{display:flex;align-items:center;gap:14px;min-height:62px;padding:10px 20px}',
    '.dp-logo{flex:none;width:24px;height:24px;display:grid;place-items:center}.dp-logo svg,.dp-logo img{width:100%;height:100%;display:block}',
    '.dp-say{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:0 .32em}',
    '.dp-who{color:var(--dp-muted);overflow-wrap:anywhere}.dp-verb{position:relative;font-weight:500;white-space:nowrap}.dp-verb span{display:inline-block}.dp-verb .dp-old{position:absolute;left:0;top:0}',
    '.dp-time{color:var(--dp-muted);font-size:15px}',
    '.dp-retry{font:inherit;font-size:15px;font-weight:500;height:38px;padding:0 15px;border:0;border-radius:12px;background:var(--dp-ink);color:var(--dp-panel);cursor:pointer}.dp-retry:focus-visible{outline:2px solid var(--dp-ink);outline-offset:2px}',
    '.dp-list{margin-top:var(--dp-gap)}',
    '.dp ol{list-style:none;padding:9px 20px}',
    '.dp li{display:grid;grid-template-columns:24px minmax(0,1fr) auto;align-items:center;gap:0 14px;padding:11px 0;color:var(--dp-muted);transition:color .4s}',
    '.dp li.dp-on,.dp li.dp-ok,.dp li.dp-no{color:var(--dp-ink)}',
    '.dp li small{font-size:15px;color:var(--dp-muted);opacity:0;transition:opacity .4s}.dp li.dp-on small,.dp li.dp-ok small,.dp li.dp-no small{opacity:1}',
    '.dp li em{grid-column:2/4;font-style:normal;font-size:15px;color:var(--dp-bad)}.dp li em:empty{display:none}',
    '.dp-label{overflow-wrap:anywhere}.dp-label::after{content:"\\2026";transition:opacity .3s}.dp-ok .dp-label::after,.dp-no .dp-label::after{opacity:0}',
    '.dp-on .dp-label{background:linear-gradient(90deg,var(--dp-ink) 40%,var(--dp-faint,rgba(128,134,142,.35)) 50%,var(--dp-ink) 60%) 100% 0/300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:dp-sheen 2.4s linear infinite}',
    '@keyframes dp-sheen{from{background-position:100% 0}to{background-position:0 0}}',
    // eight dashes: four point outward while waiting, all eight fold round into a ring when done
    '.dp-mark{width:24px;height:24px;display:block;overflow:visible;stroke:currentColor;stroke-width:1.7;fill:none}',
    '.dp-mark line{transform:rotate(var(--r)) translateY(-7.500px);transition:transform .55s cubic-bezier(.3,1.35,.5,1),opacity .3s}',
    '.dp-mark line:nth-child(even){opacity:0}',
    '.dp-on .dp-spin{animation:dp-tick 1.6s cubic-bezier(.6,0,.2,1) infinite}.dp-spin{transform-origin:12px 12px}',
    '@keyframes dp-tick{50%{transform:rotate(45deg)}to{transform:rotate(90deg)}}',
    '.dp-ok .dp-mark{stroke:var(--dp-good)}.dp-no .dp-mark{stroke:var(--dp-bad)}',
    '.dp-ok .dp-mark line,.dp-no .dp-mark line{opacity:1;transform:rotate(var(--r)) translateY(-9.500px) rotate(90deg)}',
    '.dp-mark path{stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:14;stroke-dashoffset:14;transition:stroke-dashoffset .35s .22s}.dp-ok .dp-tick,.dp-no .dp-cross{stroke-dashoffset:0}',
    '.dp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '@media(max-width:460px){.dp-bar:has(.dp-retry) .dp-time{display:none}.dp{font-size:16px}.dp-bar{padding:10px 15px;gap:11px}.dp ol{padding:7px 15px}.dp li{gap:0 11px}}',
    '@media(prefers-reduced-motion:reduce){.dp *{animation:none!important;transition:none!important}.dp-on .dp-label{background:none;color:inherit}}'
  ].join('\n');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, parent) { var n = document.createElement(tag); if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; }
  function hash(a, b, c) { var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function clockText(s) { return s < 60 ? (s < 10 ? s.toFixed(1) : Math.floor(s)) + 's' : Math.floor(s / 60) + 'm ' + ('0' + Math.floor(s % 60)).slice(-2) + 's'; }

  function create(root, options) {
    var cfg = Object.assign({}, DEFAULTS, options), calm = global.matchMedia('(prefers-reduced-motion: reduce)');
    if (!document.getElementById('dot-progress-styles')) { var st = el('style'); st.id = 'dot-progress-styles'; st.textContent = CSS; document.head.appendChild(st); }
    root.classList.add('dp'); root.style.setProperty('--dp-good', cfg.good); root.style.setProperty('--dp-bad', cfg.bad);

    /* --- markup --- */
    var cv = el('canvas', '', root), g = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true');
    var top = el('div', 'dp-panel', root), bar = el('div', 'dp-in dp-bar', top), logo = el('div', 'dp-logo', bar), say = el('div', 'dp-say', bar), who = el('span', 'dp-who', say), verb = el('span', 'dp-verb', say), clock = el('span', 'dp-time', bar), again = null;
    logo.innerHTML = cfg.icon; logo.setAttribute('aria-hidden', 'true'); who.textContent = cfg.name + (cfg.detail ? ' \u00b7 ' + cfg.detail : ''); say.setAttribute('aria-hidden', 'true');
    var live = el('div', 'dp-sr', root); live.setAttribute('role', 'status');
    var low = el('div', 'dp-panel dp-list', root), ol = el('ol', '', el('div', 'dp-in', low));
    var MARK = '<svg class="dp-mark" viewBox="0 0 24 24" aria-hidden="true"><g class="dp-spin"><g transform="translate(12 12)">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<line y1="-2.300" y2="2.300" style="--r:' + i * 45 + 'deg"/>'; }).join('') + '</g></g><path class="dp-tick" d="M8.300 12.400l2.600 2.600 4.900-5.600"/><path class="dp-cross" d="M9 9l6 6M15 9l-6 6"/></svg>';
    var rows = cfg.steps.map(function (s) {
      var li = el('li', '', ol); li.innerHTML = MARK; var l = el('span', 'dp-label', li); l.textContent = s.label;
      return { li: li, time: el('small', '', li), why: el('em', '', li), step: s, from: 0, took: 0 };
    });

    /* --- state --- */
    var state = 'ready', at = -1, part = 0, began = 0, spent = 0, t = 0, shown = 0, heat = 0, tint = 0, sweep = -1, wave = 0, phase = 0, token = 0, tasks = null, dead = false, raf = 0, prev = 0, seen = true;
    function now() { return cfg.manual ? t : performance.now() / 1000; }
    function setVerb(text, dots) {
      var old = verb.querySelector('span:not(.dp-old)'), s = el('span', '', verb); s.textContent = text + (dots ? '\u2026' : '');
      [].forEach.call(verb.querySelectorAll('.dp-old'), function (o) { o.remove(); });
      if (!old) return; if (calm.matches) { old.remove(); return; }
      var o = { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }; old.className = 'dp-old';
      old.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(-9px)', filter: 'blur(4px)' }], o).onfinish = function () { old.remove(); };
      s.animate([{ opacity: 0, transform: 'translateY(9px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], o);
    }
    function tell(text) { live.textContent = [cfg.name, cfg.detail, text].filter(Boolean).join(' '); }
    function paintRows() {
      rows.forEach(function (r, i) {
        r.li.className = i < at || state === 'done' ? 'dp-ok' : i === at ? state === 'failed' ? 'dp-no' : 'dp-on' : '';
        if (i > at) { r.time.textContent = r.why.textContent = ''; }
        if (i === at && state === 'running') r.li.setAttribute('aria-current', 'step'); else r.li.removeAttribute('aria-current');
      });
      root.setAttribute('aria-busy', state === 'running');
    }
    function retryButton(on) {
      if (again) { again.remove(); again = null; } if (!on || !cfg.retry) return;
      again = el('button', 'dp-retry', bar); again.type = 'button'; again.textContent = cfg.retry; again.onclick = function () { cfg.onRetry ? cfg.onRetry(at) : retry(); };
    }
    function enter(i) {
      at = i; part = 0; state = 'running'; rows[i].from = now(); rows[i].why.textContent = '';
      setVerb(rows[i].step.status || 'is working', true); tell((rows[i].step.status || 'is working') + ': ' + rows[i].step.label); paintRows(); wake();
    }
    function start(from) {
      token++; tasks = null; retryButton(false); if (!rows.length) return; from = from || 0;
      if (!from) { began = now(); spent = 0; shown = 0; } else began = now() - spent;
      sweep = -1; enter(from);
    }
    function next() {
      if (state !== 'running') return; rows[at].took = now() - rows[at].from; rows[at].time.textContent = clockText(rows[at].took);
      if (at + 1 < rows.length) { enter(at + 1); return; }
      spent = now() - began; state = 'done'; at = rows.length; part = 0; sweep = 0; setVerb(cfg.done); tell(cfg.done); clock.textContent = clockText(spent); paintRows(); wake();
    }
    function progress(p) { if (state === 'running') { part = clamp(p, 0, 1); wake(); } }
    function fail(why) {
      if (state !== 'running') return; token++; spent = now() - began; state = 'failed'; rows[at].time.textContent = clockText(now() - rows[at].from);
      rows[at].why.textContent = why || ''; setVerb(cfg.failed); tell(cfg.failed + '. ' + rows[at].step.label + (why ? '. ' + why : '')); clock.textContent = clockText(spent); paintRows(); retryButton(true); wake();
    }
    function reset() { token++; tasks = null; state = 'ready'; at = -1; part = shown = spent = 0; sweep = -1; clock.textContent = ''; retryButton(false); setVerb(cfg.ready); paintRows(); wake(); }

    // Hand over one async function per step. Each gets a function to report 0 to 1.
    function run(fns, from) {
      start(from); var mine = token; tasks = fns;
      return (from ? fns.slice(from) : fns).slice(0, rows.length - (from || 0)).reduce(function (p, fn) {
        return p.then(function () { if (token !== mine) return; return Promise.resolve(fn(function (v) { if (token === mine) progress(v); })).then(function () { if (token === mine) next(); }); });
      }, Promise.resolve()).then(function () { return token === mine && state === 'done'; }, function (e) { if (token === mine) { var keep = tasks; fail(e && e.message || String(e)); tasks = keep; } return false; });
    }
    function retry() { if (state !== 'failed') return Promise.resolve(false); if (tasks) return run(tasks, at); start(at); return Promise.resolve(true); }

    /* ---------- the dots ----------
       The grid never moves. A wave is a bright band that falls through it, each
       column a little ahead or behind, so it reads as rain rather than a bar. */
    var W = 0, H = 0, dpr = 1, PAD = 60, PX = 60, y0 = 0, y1 = 0, cols = 0, ink = cfg.dots.map(rgb), GOOD = rgb(cfg.good), BAD = rgb(cfg.bad);
    function size() {
      var w = root.clientWidth; if (!w) return;
      // the glow spills past the card, but never past the page
      var box = root.getBoundingClientRect(); PX = Math.floor(clamp(Math.min(box.left, document.documentElement.clientWidth - box.right), 0, PAD)); W = w + PX * 2; H = root.clientHeight + PAD * 2; dpr = Math.min(global.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.cssText = 'left:' + -PX + 'px;top:' + -PAD + 'px;width:' + W + 'px;height:' + H + 'px';
      y0 = PAD + top.offsetTop + top.offsetHeight; y1 = PAD + low.offsetTop; cols = Math.floor((w - 24) / cfg.cell); draw();
    }
    function draw() {
      if (!W) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var c = cfg.cell, s = cfg.dot, gap = y1 - y0, left = PX + 12 + ((W - PX * 2 - 24) - (cols - 1) * c) / 2, rowsN = Math.floor(gap / c) + 2, first = y0 + (gap - (rowsN - 1) * c) / 2, dark = getComputedStyle(root).getPropertyValue('--dp-panel').trim() < '#8';
      // glow that swells on the list as each wave lands
      if (heat > .01) {
        var gc = tint > .5 ? BAD : sweep >= 0 ? GOOD : ink[1], gw = (W - PX * 2) * clamp(.35 + shown * .75, 0, 1), gx = PX + gw * .5, rad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        rad.addColorStop(0, 'rgba(' + gc + ',' + (dark ? .38 : .30) * heat + ')'); rad.addColorStop(.5, 'rgba(' + gc + ',' + (dark ? .14 : .11) * heat + ')'); rad.addColorStop(1, 'rgba(' + gc + ',0)');
        g.save(); g.translate(gx, y1 + 14); g.scale(gw * .5 + 56, 78); g.fillStyle = rad; g.fillRect(-1, -1, 2, 2); g.restore();
      }
      var reach = shown * cols, travel = rowsN + 7;
      for (var x = 0; x < cols; x++) {
        // progress: columns up to `reach` are lit, with a soft front edge
        var env = clamp((reach + 5 - x) / 9, 0, 1), px = left + x * c, lag = hash(x, 3, 1) * 3.2 + Math.sin(x * .55) * 1.1;
        for (var r = 0; r < rowsN; r++) {
          var k = hash(x, r, 9), a = 0, col = ink[k * ink.length | 0];
          if (calm.matches) a = env * (.25 + k * .5) * (state === 'ready' ? 0 : 1);
          else {
            for (var n = 0; n < 2; n++) {
              var head = (phase + n) / 2 * travel * 1.35 - 2.5 - lag, d = head - r, seed = hash(x, wave - n, 5 + r * .37);
              if (d > -1 && d < 5.5) a = Math.max(a, (d < 0 ? 1 + d : Math.pow(1 - d / 5.5, 1.4)) * (seed > .24 ? .42 + seed * .58 : .12));
            }
            a *= env * level;
            if (sweep >= 0) { var q = sweep * (cols + 26) - x - hash(x, r, 2) * 6; if (q > 0 && q < 18) { var b = Math.sin(q / 18 * Math.PI) * (.35 + k * .65); if (b > a) { a = b; col = GOOD; } } }
          }
          if (tint > .01) { a = Math.max(a, tint * env * (k > .45 ? .16 + .34 * k : .05) * (.8 + .2 * Math.sin(t * 2.2 + k * 9))); col = [0, 1, 2].map(function (i) { return Math.round(col[i] + (BAD[i] - col[i]) * tint); }); }
          var rest = (.05 + .05 * k) * (state === 'ready' ? .7 : 1) * clamp(Math.min(x + 1, cols - x) / 6, 0, 1);      // the idle grid, barely there
          if (a > .02) { g.fillStyle = 'rgba(' + col + ',' + Math.min(1, a).toFixed(3) + ')'; g.fillRect(px - s / 2, first + r * c - s / 2, s, s); }
          else { g.fillStyle = 'rgba(128,134,142,' + rest.toFixed(3) + ')'; g.fillRect(px - s / 2, first + r * c - s / 2, s, s); }
        }
      }
    }

    var level = 0;
    function step(dt) {
      if (dead) return; t += dt;
      var goal = state === 'done' ? 1 : state === 'ready' ? 0 : (at + part) / rows.length;
      // creep a little inside a step that never reports, so it doesn't look stuck
      if (state === 'running' && !part) goal += (1 - Math.exp(-(now() - rows[at].from) / 6)) * .6 / rows.length;
      shown += (Math.max(goal, state === 'running' ? .04 : 0) - shown) * Math.min(1, dt * 3.2);
      level += ((state === 'running' ? 1 : 0) - level) * Math.min(1, dt * 3); tint += ((state === 'failed' ? 1 : 0) - tint) * Math.min(1, dt * 4);
      phase += dt / cfg.period; if (phase >= 1) { phase -= 1; wave++; }
      if (sweep >= 0) { sweep += dt / 1.5; if (sweep > 1) sweep = -1; }
      // the band reaches the list late in each cycle
      var beat = Math.max(0, Math.cos((phase - .62) * Math.PI * 2)), hot = calm.matches ? 0 : state === 'failed' ? .5 : sweep >= 0 ? Math.sin(sweep * Math.PI) * 1.2 : level * (.22 + beat * .78);
      heat += (hot - heat) * Math.min(1, dt * 5);
      if (state === 'running') { clock.textContent = clockText(now() - began); rows[at].time.textContent = clockText(now() - rows[at].from); }
      draw();
    }
    function idle() { return state !== 'running' && state !== 'failed' && sweep < 0 && level < .01 && heat < .01 && tint < .01 && Math.abs(shown - (state === 'done' ? 1 : 0)) < .003; }
    function frame(n) { var dt = clamp((n - prev) / 1000, .001, .05); prev = n; step(dt); raf = !dead && seen && !idle() ? requestAnimationFrame(frame) : 0; }
    function wake() { if (!raf && !cfg.manual && !dead && seen) { prev = performance.now(); raf = requestAnimationFrame(frame); } }

    verb.textContent = ''; setVerb(cfg.ready); paintRows();
    var ro = new ResizeObserver(size), io = new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }), scheme = global.matchMedia('(prefers-color-scheme: dark)');
    ro.observe(root); io.observe(root); scheme.addEventListener('change', draw); size();

    return {
      start: function () { start(0); }, next: next, progress: progress, fail: fail, retry: retry, reset: reset, step: step, redraw: draw,
      run: function (fns) { return run(fns, 0); },
      state: function () { return { status: state, step: at, progress: state === 'done' ? 1 : at < 0 ? 0 : (at + part) / rows.length, seconds: state === 'running' ? now() - began : spent }; },
      destroy: function () {
        dead = true; token++; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); scheme.removeEventListener('change', draw);
        [cv, top, live, low].forEach(function (n) { n.remove(); }); root.classList.remove('dp'); root.removeAttribute('aria-busy'); root.style.removeProperty('--dp-good'); root.style.removeProperty('--dp-bad');
      }
    };
  }

  var api = { create: create, defaults: DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.DotProgress = api;
})(typeof window !== 'undefined' ? window : this);
