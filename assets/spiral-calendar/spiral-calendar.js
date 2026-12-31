/*!
 * SpiralCalendar v1.0
 * A spiral-bound month calendar for recurring payments. Changing month peels
 * the page up from the bottom, bends it over the rings and drops it behind,
 * while the total rolls over to the new amount.
 *
 * No dependencies, no stylesheet: styles are injected once on first use.
 * Usage:
 *   <script src="spiral-calendar.js"></script>
 *   const cal = SpiralCalendar.create(el, { items: [{ name: 'Gym', amount: 29, day: 18 }] });
 *   cal.next(); cal.prev(); cal.goTo('2027-03'); cal.destroy();
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    items: [],            // [{ name, amount, day, every, month, from, until, icon }] see README
    month: null,          // 'YYYY-MM' to open on. Default: the month of `today`
    today: null,          // Date or 'YYYY-MM-DD'. Default: now
    currency: 'USD',
    locale: 'en-US',
    weekStart: 1,         // 0 = Sunday, 1 = Monday
    sort: 'date',         // or 'price'
    drag: true,           // pull the page up or down to change month
    strips: 26,           // how many slices the bending page is made of
    rings: 12,
    labels: { remaining: 'Left to pay this month', due: 'Due in {month}', paid: 'Paid in {month}', upcoming: 'Upcoming', all: 'All payments', empty: 'Nothing due', byDate: 'By date', byPrice: 'By price', next: 'Next month', prev: 'Previous month', paidMark: 'paid' },
    onChange: null,       // ({ year, month, total, items }) after the month changes
    onSelect: null,       // (item, date) when a day or row is picked
    manual: false         // true = no animation loop, call cal.step(dt) yourself
  };

  var CSS = [
    '.sc{--sc-ink:#17150f;--sc-muted:#6d685c;--sc-faint:#b9b4a8;--sc-paper:#fff;--sc-paper-back:#f7f5f0;--sc-today:#17150f;--sc-today-ink:#fff;--sc-hover:rgba(23,21,15,.07);--sc-paid:#1c9a5b;--sc-ring-hi:#fff;--sc-ring-lo:#8d8b87;--sc-shade:23,18,8;',
    '  position:relative;max-width:400px;margin:auto;color:var(--sc-ink);font-family:var(--sc-font,inherit);font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent}',
    '.sc *{box-sizing:border-box;margin:0}',
    '.sc button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation}',
    '.sc button:focus-visible{outline:2px solid var(--sc-ink);outline-offset:2px;border-radius:10px}',
    '.sc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '.sc-head{text-align:center;padding-bottom:42px}',
    '.sc-total{display:flex;justify-content:center;font-size:60px;font-weight:700;line-height:1.1;letter-spacing:-.035em}',
    '.sc-slot{position:relative;display:inline-block}.sc-slot span{display:inline-block}.sc-slot .sc-old{position:absolute;left:0;top:0}',
    '.sc-label{margin-top:4px;color:var(--sc-label,var(--sc-muted));font-size:16px;font-weight:500}',
    // the pad: everything in .sc-stage shares one 3D space, so the page can pass in front of the rings
    '.sc-pad{position:relative;z-index:2;height:348px;perspective:1300px;perspective-origin:50% 45%;user-select:none;-webkit-user-select:none}',
    '.sc-pad.sc-drag{touch-action:none;cursor:grab}.sc-pad.sc-held{cursor:grabbing}',
    '.sc-under{position:absolute;inset:0;border-radius:22px;background:var(--sc-paper);box-shadow:0 3px 0 -1px var(--sc-paper-back),0 4px 0 -1px rgba(var(--sc-shade),.16),0 7px 0 -3px var(--sc-paper-back),0 8px 0 -3px rgba(var(--sc-shade),.16),0 14px 22px -6px rgba(var(--sc-shade),.28),0 34px 50px -20px rgba(var(--sc-shade),.35)}',
    '.sc-stage{position:absolute;inset:0;transform-style:preserve-3d}',
    '.sc-page{position:absolute;left:0;top:0;width:100%;height:348px;padding:24px 16px 14px;border-radius:22px;background:var(--sc-paper);display:flex;flex-direction:column;overflow:hidden}',
    '.sc-page::before{content:"";position:absolute;left:28px;right:28px;top:7px;height:7px;background:radial-gradient(circle at 50% 50%,rgba(var(--sc-shade),.62) 2.7px,transparent 3.3px) 0 0/calc(100%/var(--sc-rings)) 7px}',
    '.sc-bar{display:flex;align-items:center;height:36px;padding-left:9px}',
    '.sc-month{font-size:20px;font-weight:700;letter-spacing:-.015em}.sc-month i{font-style:normal;font-weight:500;color:var(--sc-muted);margin-left:.3em}',
    '.sc-week{display:grid;grid-template-columns:repeat(7,1fr);padding:5px 0 3px;text-align:center;font-size:12.5px;font-weight:500;color:var(--sc-muted)}',
    '.sc-days{flex:1;min-height:0;display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:1fr;font-size:16px;font-weight:600}',
    '.sc-day{position:relative;display:grid;place-items:center}',
    '.sc-out{color:var(--sc-faint)}',
    '.sc-today b{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--sc-today);color:var(--sc-today-ink)}',
    '.sc-day b{font-weight:inherit}',
    '.sc-pay{position:relative;width:36px;height:36px;transition:transform .3s cubic-bezier(.3,1.7,.5,1)}',
    '.sc-pay:hover,.sc-pay.sc-on{transform:translateY(-2px) scale(1.14)}',
    '.sc-icon{display:grid;place-items:center;width:100%;height:100%;border-radius:28%;overflow:hidden;background:var(--bg,#17150f);color:var(--fg,#fff);font-weight:700;font-size:1em;box-shadow:0 1px 2px rgba(var(--sc-shade),.25),inset 0 0 0 .5px rgba(0,0,0,.12)}',
    '.sc-icon img,.sc-icon svg{width:100%;height:100%;display:block;object-fit:cover}',
    '.sc-pay small{position:absolute;right:-7px;bottom:-5px;min-width:18px;padding:0 4px;border-radius:9px;background:var(--sc-paper);font-size:11px;line-height:16px;font-weight:700;text-align:center;white-space:nowrap;box-shadow:0 1px 3px rgba(var(--sc-shade),.22)}',
    '.sc-today small{background:var(--sc-today);color:var(--sc-today-ink)}',
    '.sc-paid small{color:var(--sc-paid)}.sc-paid .sc-icon{opacity:.5}',
    '.sc-pay em{position:absolute;left:-5px;top:-5px;min-width:17px;height:17px;border-radius:9px;background:var(--sc-ink);color:var(--sc-paper);font:700 11px/17px inherit;font-style:normal;font-size:11px;line-height:17px;text-align:center}',
    '.sc-nav,.sc-arrows{position:absolute;right:12px;top:22px;display:flex}',
    '.sc-nav button{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;transition:background-color .15s}',
    '.sc-nav button:hover{background:var(--sc-hover)}.sc-nav button:active{background:var(--sc-hover)}',
    '.sc-nav{transform:translateZ(.2px)}.sc-arrows svg{width:20px;margin:10px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.sc-rings{position:absolute;left:28px;right:28px;top:-13px;height:27px;display:flex;justify-content:space-around;transform:translateZ(5px);pointer-events:none}',
    '.sc-rings i{width:8px;height:27px;border-radius:4px;background:linear-gradient(90deg,var(--sc-ring-lo),var(--sc-ring-hi) 38%,#d9d7d3 60%,#77756f);box-shadow:0 0 0 .5px rgba(0,0,0,.25),2px 2px 3px rgba(var(--sc-shade),.3)}',
    '.sc-cast{position:absolute;inset:0;border-radius:22px;pointer-events:none;opacity:0;transform:translateZ(.4px)}',
    '.sc-flip,.sc-strip{position:absolute;left:0;top:0;width:100%;transform-style:preserve-3d;pointer-events:none}',
    '.sc-strip{transform-origin:50% 0;will-change:transform}',
    '.sc-face{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}',
    '.sc-back{transform:rotateX(180deg)}',
    '.sc-sheet{position:absolute;left:0;width:100%;border-radius:22px;overflow:hidden;background:var(--sc-paper-back)}',
    '.sc-lit{position:absolute;left:0;right:0}',
    // list
    '.sc-list{position:relative;padding-top:40px}',
    '.sc-list header{display:flex;justify-content:space-between;align-items:center;padding:0 4px 8px}',
    '.sc-list h3{font-size:20px;font-weight:700;letter-spacing:-.015em}',
    '.sc-list .sc-sort{height:36px;padding:0 14px;border-radius:18px;font-size:14px;font-weight:600;background:var(--sc-hover)}',
    '.sc-list ul{list-style:none;padding:0}',
    '.sc-row{display:flex!important;align-items:center;gap:13px;width:100%;padding:8px 4px!important;border-radius:16px;text-align:left;transition:background-color .2s}',
    '.sc-row:hover,.sc-row.sc-on{background:var(--sc-hover)}',
    '.sc-row .sc-icon{flex:none;width:42px;height:42px}',
    '.sc-row span{flex:1;min-width:0;font-size:16px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}.sc-row span i{display:block;font-style:normal;font-weight:500;font-size:14px;color:var(--sc-label,var(--sc-muted))}',
    '.sc-row strong{font-size:16px;font-weight:700}',
    '.sc-empty{padding:14px 4px;color:var(--sc-label,var(--sc-muted))}',
    '@media(prefers-reduced-motion:reduce){.sc *{transition:none!important}}'
  ].join('\n');

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, parent) { var n = document.createElement(tag); if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; }
  function toDate(v) {
    if (!v) return new Date();
    if (v instanceof Date) return v;
    var p = String(v).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2] || 1);   // local, never UTC
  }
  function idx(d) { return d.getFullYear() * 12 + d.getMonth(); }                            // months since year 0
  function first(i) { return new Date(Math.floor(i / 12), i % 12, 1); }
  function length(i) { return new Date(Math.floor(i / 12), i % 12 + 1, 0).getDate(); }

  function create(root, options) {
    var cfg = Object.assign({}, DEFAULTS, options);
    cfg.labels = Object.assign({}, DEFAULTS.labels, options && options.labels);
    var today = toDate(cfg.today), now = idx(today), cur = cfg.month ? idx(toDate(cfg.month)) : now;
    var sort = cfg.sort, picked = null, dead = false, raf = 0, prev = 0, pending = null;
    var calm = global.matchMedia('(prefers-reduced-motion: reduce)');
    var fmt = function (o) { return new Intl.DateTimeFormat(cfg.locale, o); };
    var money = new Intl.NumberFormat(cfg.locale, { style: 'currency', currency: cfg.currency });
    var fMonth = fmt({ month: 'long' }), fLong = fmt({ weekday: 'long', month: 'short', day: 'numeric' }), fWeek = fmt({ weekday: 'short' });

    if (!document.getElementById('spiral-calendar-styles')) {
      var st = el('style'); st.id = 'spiral-calendar-styles'; st.textContent = CSS; document.head.appendChild(st);
    }

    /* --- which payments fall in a month --- */
    function payments(i) {
      var out = [];
      cfg.items.forEach(function (it) {
        if (it.every === 'year' && i % 12 !== (it.month || 1) - 1) return;
        if (it.from && i < idx(toDate(it.from))) return;
        if (it.until && i > idx(toDate(it.until))) return;
        var day = Math.min(it.day, length(i)), d = first(i); d.setDate(day);                 // the 31st becomes the 30th or 28th
        out.push({ item: it, day: day, date: d, paid: i < now || (i === now && day < today.getDate()) });
      });
      return out.sort(function (a, b) { return a.day - b.day; });
    }
    function sum(list) { return list.reduce(function (t, p) { return t + Math.round(p.item.amount * 100); }, 0) / 100; }
    function showing(i) { var all = payments(i); return i === now ? all.filter(function (p) { return !p.paid; }) : all; }

    /* --- markup --- */
    root.classList.add('sc'); root.style.setProperty('--sc-rings', cfg.rings);
    var head = el('div', 'sc-head', root), total = el('div', 'sc-total', head), label = el('div', 'sc-label', head);
    total.setAttribute('aria-hidden', 'true');
    var live = el('div', 'sc-sr', head); live.setAttribute('aria-live', 'polite');
    var pad = el('div', 'sc-pad' + (cfg.drag ? ' sc-drag' : ''), root);
    el('div', 'sc-under', pad);
    var stage = el('div', 'sc-stage', pad), page = null, cast = el('div', 'sc-cast', stage), rings = el('div', 'sc-rings', stage);
    for (var r = 0; r < cfg.rings; r++) el('i', '', rings);
    var nav = el('div', 'sc-nav', stage), ARROWS = '';
    [['prev', 'M15 6l-6 6 6 6', -1], ['next', 'M9 6l6 6-6 6', 1]].forEach(function (b) {
      var n = el('button', '', nav); n.type = 'button'; n.setAttribute('aria-label', cfg.labels[b[0]]);
      ARROWS += '<svg viewBox="0 0 24 24"><path d="' + b[1] + '"/></svg>';
      n.addEventListener('click', function () { turn(cur + b[2]); });
    });
    var box = el('section', 'sc-list', root), bar = el('header', '', box), title = el('h3', '', bar), sorter = el('button', 'sc-sort', bar), ul = el('ul', '', box);
    sorter.type = 'button';

    function icon(it, parent) {
      var n = el('div', 'sc-icon', parent), ic = it.icon || {};
      if (ic.bg) n.style.setProperty('--bg', ic.bg);
      if (ic.fg) n.style.setProperty('--fg', ic.fg);
      if (ic.src) { var im = el('img', '', n); im.src = ic.src; im.alt = ''; im.draggable = false; }
      else if (ic.svg) n.innerHTML = ic.svg;                                                 // your own markup, never user input
      else n.textContent = ic.text || it.name.charAt(0);
      return n;
    }

    function buildPage(i) {
      var n = el('div', 'sc-page'), top = el('div', 'sc-bar', n), m = el('div', 'sc-month', top), d = first(i), k;
      m.textContent = fMonth.format(d); el('i', '', m).textContent = d.getFullYear();
      var ar = el('div', 'sc-arrows', n); ar.innerHTML = ARROWS; ar.setAttribute('aria-hidden', 'true');
      var w = el('div', 'sc-week', n); w.setAttribute('aria-hidden', 'true');
      for (k = 0; k < 7; k++) el('span', '', w).textContent = fWeek.format(new Date(2023, 0, 1 + (k + cfg.weekStart) % 7));   // Jan 1 2023 was a Sunday
      var grid = el('div', 'sc-days', n), lead = (d.getDay() - cfg.weekStart + 7) % 7, days = length(i), cells = Math.max(35, Math.ceil((lead + days) / 7) * 7), pays = payments(i);
      for (k = 0; k < cells; k++) {
        var day = k - lead + 1, c = el('div', 'sc-day', grid);
        if (day < 1 || day > days) {
          c.classList.add('sc-out'); c.setAttribute('aria-hidden', 'true');
          el('b', '', c).textContent = day < 1 ? length(i - 1) + day : day - days; continue;
        }
        if (i === now && day === today.getDate()) { c.classList.add('sc-today'); c.setAttribute('aria-current', 'date'); }
        var here = pays.filter(function (p) { return p.day === day; });
        if (!here.length) { el('b', '', c).textContent = day; continue; }
        var b = el('button', 'sc-pay', c); b.type = 'button'; b._pay = here;
        if (here[0].paid) c.classList.add('sc-paid');
        icon(here[0].item, b); el('small', '', b).textContent = (here[0].paid ? '\u2713' : '') + day;
        if (here.length > 1) el('em', '', b).textContent = here.length;
        b.setAttribute('aria-label', fLong.format(here[0].date) + ': ' + here.map(function (p) { return p.item.name + ' ' + money.format(p.item.amount); }).join(', ') + (here[0].paid ? ', ' + cfg.labels.paidMark : ''));
      }
      return n;
    }
    function setPage(i) { var n = buildPage(i); if (page) page.replaceWith(n); else stage.insertBefore(n, stage.firstChild); page = n; mark(); }

    /* --- total: only the digits that changed roll --- */
    function roll(text) {
      var old = [].slice.call(total.children), chars = text.split(''), still = calm.matches || !old.length, moved = 0;
      while (old.length > chars.length) old.shift().remove();                                // keep the cents lined up
      while (old.length < chars.length) { var s = el('div', 'sc-slot'); el('span', '', s); total.insertBefore(s, total.firstChild); old.unshift(s); }
      chars.forEach(function (ch, n) {
        var slot = old[n], a = slot.querySelector('span:not(.sc-old)');
        if (a.textContent === ch) return;
        if (still) { a.textContent = ch; return; }
        var t = { duration: 520, delay: moved++ * 45, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'both' };
        [].forEach.call(slot.querySelectorAll('.sc-old'), function (o) { o.remove(); });
        var b = el('span', '', slot); b.textContent = ch; a.classList.add('sc-old');
        a.animate([{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: 'translateY(-55%) scale(.8)', opacity: 0, filter: 'blur(5px)' }], t).onfinish = function () { a.remove(); };
        b.animate([{ transform: 'translateY(60%) scale(.8)', opacity: 0, filter: 'blur(5px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], t);
      });
    }

    function renderList(fresh) {
      var list = showing(cur), before = {}, still = calm.matches;
      if (sort === 'price') list = list.slice().sort(function (a, b) { return b.item.amount - a.item.amount; });
      if (!fresh) [].forEach.call(ul.children, function (li) { if (li._pay) before[cfg.items.indexOf(li._pay.item)] = li.getBoundingClientRect().top; });
      ul.textContent = '';
      title.textContent = cur < now ? cfg.labels.all : cfg.labels.upcoming;
      sorter.textContent = sort === 'date' ? cfg.labels.byDate : cfg.labels.byPrice;
      if (!list.length) el('li', 'sc-empty', ul).textContent = cfg.labels.empty;
      list.forEach(function (p, n) {
        var li = el('li', '', ul), b = el('button', 'sc-row', li); li._pay = p; b.type = 'button'; b._pay = [p];
        icon(p.item, b); var s = el('span', '', b); s.textContent = p.item.name; el('i', '', s).textContent = fLong.format(p.date);
        el('strong', '', b).textContent = money.format(p.item.amount);
        if (still) return;
        var was = before[cfg.items.indexOf(p.item)];
        if (fresh === 'soft') return;
        if (was != null) li.animate([{ transform: 'translateY(' + (was - li.getBoundingClientRect().top) + 'px)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' });
        else li.animate([{ opacity: 0, transform: 'translateY(14px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 420, delay: n * 40, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' });
      });
      mark();
    }
    function renderMoney(fresh) {
      var list = showing(cur), t = sum(list), name = fMonth.format(first(cur));
      label.textContent = (cur === now ? cfg.labels.remaining : cur > now ? cfg.labels.due : cfg.labels.paid).replace('{month}', name);
      live.textContent = name + ' ' + first(cur).getFullYear() + '. ' + label.textContent + ': ' + money.format(t);
      roll(money.format(t)); renderList(fresh);
    }
    function announce() {
      var d = first(cur), l = showing(cur);
      if (cfg.onChange) cfg.onChange({ year: d.getFullYear(), month: d.getMonth() + 1, total: sum(l), items: l.map(function (p) { return p.item; }) });
    }

    /* --- picking a payment lights up its day and its row --- */
    function mark() {
      [].forEach.call(root.querySelectorAll('.sc-pay,.sc-row'), function (b) {
        b.classList.toggle('sc-on', !!picked && !!b._pay && b._pay.some(function (p) { return p.item === picked; }));
      });
    }
    function onPick(e) {
      var b = e.target.closest('.sc-pay,.sc-row'); if (!b || swallow) return;
      var p = b._pay[0]; picked = picked === p.item ? null : p.item; mark();
      if (picked && cfg.onSelect) cfg.onSelect(p.item, p.date);
    }

    /* ---------- the flip ----------
       The page is cut into strips. Each strip sits at the end of the last one, so
       setting an angle per strip bends the sheet. The free edge leads and the
       bound edge follows, which is what makes it peel instead of swing. */
    var flips = [], PERSP = 1300, LAG = 0.5, TURN = 268 * Math.PI / 180;

    function makeFlip(from, to, dir) {
      var up = dir > 0, H = pad.offsetHeight, n = cfg.strips, h = H / n, art = buildPage(up ? from : to), node = el('div', 'sc-flip'), parts = [];
      for (var i = 0; i < n; i++) {
        var s = el('div', 'sc-strip', node), f = el('div', 'sc-face', s), c = art.cloneNode(true), b = el('div', 'sc-face sc-back', s), sheet = el('div', 'sc-sheet', b), lf = el('div', 'sc-lit', c), lb = el('div', 'sc-lit', sheet);
        s.style.height = h + (i < n - 1 ? 0.8 : 0) + 'px'; c.style.top = -i * h + 'px'; f.appendChild(c);
        // both sides are the whole sheet, shifted, so rounded corners and shading line up across strips
        sheet.style.height = H + 'px'; sheet.style.top = -(n - 1 - i) * h + 'px';
        lf.style.top = i * h - 0.5 + 'px'; lb.style.top = (n - 1 - i) * h - 0.5 + 'px'; lf.style.height = lb.style.height = h + 1.5 + 'px';
        parts.push({ s: s, f: f, b: b, lf: lf, lb: lb });
      }
      node.setAttribute('aria-hidden', 'true'); node.inert = true;
      var o = { from: from, to: to, up: up, p: up ? 0 : 1, v: 0, goal: up ? 1 : 0, held: false, node: node, parts: parts, h: h, H: H };
      flips.push(o);
      if (up) setPage(to);
      stage.appendChild(node); bend(o); return o;
    }

    // Angle of the sheet at u (0 = rings, 1 = free edge) when the turn is p done.
    function angle(p, u) { var q = clamp(p * (1 + LAG) - LAG * (1 - u), 0, 1); return TURN * q * q * (3 - 2 * q); }
    function ink(a) { return 'rgba(var(--sc-shade),' + a.toFixed(3) + ')'; }

    function bend(o) {
      var n = o.parts.length, y = 0, z = 0.8, low = 0, lift = 0, layer = flips.indexOf(o);
      if (o.up) z += (flips.length - 1 - layer) * 0.5; else z += layer * 0.5;                // older pages on top going up, newer on top coming down
      var tilt = Math.sin(clamp(o.p, 0, 1) * Math.PI) * -2.6;
      o.node.style.transform = 'rotateZ(' + tilt.toFixed(3) + 'deg)';
      for (var i = 0; i < n; i++) {
        var a = angle(o.p, (i + 0.5) / n), s = o.parts[i], sin = Math.sin(a), cos = Math.cos(a);
        s.s.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,' + z.toFixed(2) + 'px) rotateX(' + (a * 180 / Math.PI).toFixed(2) + 'deg)';
        // shade each strip from its top edge to its bottom edge, so the curve stays smooth
        var sa = Math.sin(angle(o.p, i / n)), sb = Math.sin(angle(o.p, (i + 1) / n));
        s.lf.style.background = 'linear-gradient(' + ink(0.32 * Math.pow(Math.max(0, sa), 1.6)) + ',' + ink(0.32 * Math.pow(Math.max(0, sb), 1.6)) + ')';
        s.lb.style.background = 'linear-gradient(' + ink(0.02 + 0.24 * Math.pow(Math.abs(sb), 1.5)) + ',' + ink(0.02 + 0.24 * Math.pow(Math.abs(sa), 1.5)) + ')';
        s.f.style.visibility = a > 3.2 ? 'hidden' : 'visible';                               // printed side now faces away
        s.b.style.opacity = clamp((TURN - 0.12 - a) / 0.6, 0, 1).toFixed(3);
        y += cos * o.h; z += sin * o.h;
        low = Math.max(low, y * PERSP / (PERSP - Math.max(0, z))); lift = Math.max(lift, z);
      }
      o.low = low; o.lift = lift;
    }
    function shade() {
      var a = 0, low = 0;
      flips.forEach(function (o) { var k = clamp(o.lift / 60, 0, 1) * clamp((1 - o.p) * 2.2, 0, 1); if (k > a) { a = k; low = o.low; } });
      cast.style.opacity = a.toFixed(3);
      if (a) cast.style.background = 'linear-gradient(rgba(var(--sc-shade),.34) ' + (low - 30).toFixed(1) + 'px,rgba(var(--sc-shade),.13) ' + (low + 26).toFixed(1) + 'px,rgba(var(--sc-shade),0) ' + (low + 130).toFixed(1) + 'px)';
    }
    function finish(o) {
      flips.splice(flips.indexOf(o), 1); o.node.remove();
      var went = o.goal === (o.up ? 1 : 0);
      if (o.up ? !went : went) setPage(o.up ? o.from : o.to);
    }
    function settle() { while (flips.length) finish(flips[0]); shade(); }

    function commit(i) { cur = i; picked = null; pending = { t: 0.42 }; announce(); }
    function turn(i) {
      if (i === cur || dead) return;
      var up = i > cur, from = cur;
      if (calm.matches) { cur = i; picked = null; setPage(i); renderMoney('soft'); announce(); return; }
      if (flips.some(function (o) { return o.up !== up || o.held; }) || flips.length > 3) settle();
      makeFlip(from, i, up ? 1 : -1); commit(i); wake();
    }

    function step(dt) {
      if (pending && (pending.t -= dt) <= 0) { pending = null; renderMoney(true); }
      flips.slice().forEach(function (o) {
        if (!o.held) {
          for (var i = 0; i < 4; i++) { o.v += ((o.goal - o.p) * 26 - o.v * 9.2) * dt / 4; o.p += o.v * dt / 4; }
          if (o.p < 0) { o.p = -o.p * 0.4; o.v *= -0.3; }                                    // the page lands with a small flap
          if (o.goal ? o.p > 0.955 : o.p < 0.004 && Math.abs(o.v) < 0.12) { finish(o); return; }
        }
        bend(o);
      });
      shade();
    }
    function frame(t) {
      var dt = clamp((t - prev) / 1000, 0.001, 0.04); prev = t; step(dt);
      raf = !dead && (flips.length || pending) ? requestAnimationFrame(frame) : 0;
    }
    function wake() { if (!raf && !cfg.manual) { prev = performance.now(); raf = requestAnimationFrame(frame); } }

    /* --- drag the page --- */
    var grab = null, swallow = false;
    function down(e) {
      swallow = false;
      if (!cfg.drag || calm.matches || e.button || !e.isPrimary || e.target.closest('.sc-nav')) return;
      grab = { id: e.pointerId, y: e.clientY, last: e.clientY, t: e.timeStamp, v: 0, flip: null };
    }
    function move(e) {
      if (!grab || e.pointerId !== grab.id) return;
      var d = grab.y - e.clientY, H = pad.offsetHeight;
      if (!grab.flip) {
        if (Math.abs(d) < 7) return;
        settle(); grab.y = e.clientY; d = 0; swallow = true;
        grab.flip = makeFlip(cur, cur + (e.clientY < grab.last ? 1 : -1), e.clientY < grab.last ? 1 : -1);
        grab.flip.held = true; pad.classList.add('sc-held'); pad.setPointerCapture(e.pointerId);
      }
      var dt = Math.max(1, e.timeStamp - grab.t); grab.v += ((grab.last - e.clientY) / dt - grab.v) * 0.5; grab.last = e.clientY; grab.t = e.timeStamp;
      grab.flip.p = clamp(grab.flip.up ? d / (H * 1.35) : 1 + d / (H * 1.35), 0.001, 0.98); wake();
    }
    function up(e) {
      if (!grab || e.pointerId !== grab.id) return;
      var g = grab, o = g.flip; grab = null; pad.classList.remove('sc-held'); if (!o) return;
      o.held = false;
      var v = e.type === 'pointercancel' || e.timeStamp - g.t > 90 ? 0 : g.v, far = o.up ? o.p > 0.3 : o.p < 0.7;
      o.v = clamp(v * 1000 / (o.H * 1.35), -4, 4);
      var go = Math.abs(v) > 0.35 ? (v > 0) === o.up : far;
      if (go) commit(o.to); else o.goal = o.up ? 0 : 1;
      wake();
    }
    function key(e) {
      var d = { ArrowLeft: -1, ArrowRight: 1, PageUp: -1, PageDown: 1 }[e.key];
      if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); turn(cur + d);
    }
    function resort() { sort = sort === 'date' ? 'price' : 'date'; renderList(false); }

    pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move);
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    pad.addEventListener('keydown', key); root.addEventListener('click', onPick); sorter.addEventListener('click', resort);
    setPage(cur); renderMoney('soft');

    return {
      next: function () { turn(cur + 1); },
      prev: function () { turn(cur - 1); },
      goTo: function (m) { turn(idx(toDate(m))); },
      today: function () { turn(now); },
      setItems: function (items) { settle(); cfg.items = items; setPage(cur); renderMoney('soft'); },
      month: function () { return { year: Math.floor(cur / 12), month: cur % 12 + 1 }; },
      step: step,
      destroy: function () {
        dead = true; cancelAnimationFrame(raf); root.removeEventListener('click', onPick);
        [head, pad, box].forEach(function (n) { n.remove(); }); root.classList.remove('sc'); root.style.removeProperty('--sc-rings');
      }
    };
  }

  var api = { create: create, defaults: DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SpiralCalendar = api;
})(typeof window !== 'undefined' ? window : this);
