/*!
 * SiteCrew v1.0
 * A tiny construction crew that lives on your page. Buttons, cards and panels
 * become platforms: the crew walks them, jumps the gaps, climbs the sides,
 * hammers, welds and takes breaks. A tower crane lifts real page elements and
 * restacks them, with anyone standing on top along for the ride.
 *
 * No dependencies, no images. Everything is drawn on one canvas over the host.
 * Usage:
 *   <section id="hero"> ... <div data-platform>...</div> ... </section>
 *   <script src="site-crew.js"></script>
 *   const crew = SiteCrew.create(document.getElementById('hero'));
 *   crew.cheer(); crew.lift(tile); crew.refresh(); crew.destroy();
 *
 * Markup the script looks for inside the host:
 *   data-platform   something to stand on
 *   data-slot       a place a block can sit      (needs data-crane)
 *   data-lift       a block, placed inside a slot (needs data-crane)
 *   data-crane      an empty box: its top edge is the jib, its bottom the ground
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    count: 14,
    size: 1,              // 1 = about 38px tall
    speed: 1,
    body: '#ffffff', ink: '#0a1a4f', hats: ['#ffd21f', '#ffd21f', '#ff6a1f', '#ffffff'], vest: '#ff6a1f',
    crane: '#ffd21f',
    craneRest: 2.2,       // seconds between lifts
    ground: 0,            // px between the ground line and the bottom of the host
    grab: true,           // pick people up with a mouse
    seed: 3,
    maxDpr: 2,
    manual: false         // true = no animation loop, call crew.step(dt) yourself
  };
  var GRAV = 900, THIGH = 8, SHIN = 8, TORSO = 11, ARM = 6.2, HEAD = 4.3, TAU = Math.PI * 2;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function random(s) { return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function create(host, options) {
    var cfg = Object.assign({}, DEFAULTS, options), rnd = random(cfg.seed), Z = cfg.size;
    var calm = global.matchMedia('(prefers-reduced-motion: reduce)');
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5';
    host.appendChild(cv);

    var W = 0, H = 0, dpr = 1, plats = [], ground, jib = null, slots = [], tiles = [], crane = null, crew = [], bits = [], time = 0, dead = false, raf = 0, prev = 0, seen = true;
    function pick(a) { return a[rnd() * a.length | 0]; }
    function chance(p) { return rnd() < p; }

    /* ---------- reading the page ---------- */
    function box(el) {
      var h = host.getBoundingClientRect(), r = el.getBoundingClientRect();
      return { l: r.left - h.left - host.clientLeft, t: r.top - h.top - host.clientTop, w: r.width, h: r.height };
    }
    function plat(kind, el) { return { kind: kind, el: el, l: 0, r: 0, t: 0, b: 0, vx: 0, vy: 0, busy: false }; }
    function place(p, l, t, w, h) { p.l = l; p.t = t; p.r = l + w; p.b = t + h; }

    function refresh() {
      W = host.clientWidth; H = host.clientHeight; if (!W || !H) return;
      dpr = Math.min(global.devicePixelRatio || 1, cfg.maxDpr); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      tiles.forEach(function (t) { t.el.style.transform = ''; });
      var old = plats; plats = [];
      function keep(kind, el) { return old.filter(function (p) { return p.kind === kind && p.el === el; })[0] || plat(kind, el); }
      function visible(el) { return el.getClientRects().length > 0; }
      ground = keep('ground', null); place(ground, 0, H - cfg.ground, W, 400); plats.push(ground);
      [].filter.call(host.querySelectorAll('[data-platform]'), visible).forEach(function (el) { var b = box(el), p = keep('page', el); place(p, b.l, b.t + (+el.getAttribute('data-inset') || 0), b.w, b.h); plats.push(p); });

      slots = [].filter.call(host.querySelectorAll('[data-slot]'), visible).map(function (el) { var b = box(el); return { el: el, l: b.l, t: b.t, w: b.w, h: b.h, tile: null, under: null }; });
      slots.forEach(function (s) {
        slots.forEach(function (o) { if (o !== s && Math.abs(o.l - s.l) < s.w / 2 && o.t > s.t && (!s.under || o.t < s.under.t)) s.under = o; });
      });
      var was = tiles; tiles = [];
      [].filter.call(host.querySelectorAll('[data-lift]'), visible).forEach(function (el) {
        var t = was.filter(function (o) { return o.el === el; })[0] || { el: el, home: null, slot: null }, homeEl = el.closest('[data-slot]');
        t.home = slots.filter(function (s) { return s.el === homeEl; })[0]; if (!t.home) return;
        var at = t.slot && slots.filter(function (s) { return s.el === t.slot.el && !s.tile; })[0];
        t.slot = at || (t.home.tile ? null : t.home); if (!t.slot) return;
        t.slot.tile = t; t.x = t.slot.l; t.y = t.slot.t; t.a = 0; t.p = keep('tile', el); t.p.tile = t; t.p.busy = false; plats.push(t.p); tiles.push(t);
      });
      // anything left floating after a layout change drops to the lowest free place in its column
      tiles.forEach(function (t) { while (t.slot.under && !t.slot.under.tile) { t.slot.tile = null; t.slot = t.slot.under; t.slot.tile = t; } t.x = t.slot.l; t.y = t.slot.t; setTile(t); });

      var ce = host.querySelector('[data-crane]'); jib = null;
      if (ce && visible(ce)) {
        var b = box(ce), m = b.l + b.w * (+ce.getAttribute('data-mast') || 0.94), c = crane || { x: b.l + b.w * 0.5, v: 0, hook: 0, hv: 0, a: 0, av: 0, load: null, job: null, rest: 1.4, queue: [] };
        c.l = b.l; c.r = b.l + b.w; c.top = b.t; c.base = ground.t; c.mast = m;
        if (c.job) { c.job = null; c.load = null; c.rest = 1; }
        c.x = clamp(c.x, c.l + 20, m - 30); c.hook = Math.max(c.hook, 34); crane = c;
        jib = keep('jib', ce); place(jib, c.l, c.top, c.r - c.l, 10); plats.push(jib);
      } else crane = null;
      crew.forEach(function (w) { if (w.p && plats.indexOf(w.p) < 0) { w.p = null; w.s = 'fall'; } w.x = clamp(w.x, 8, W - 8); if (w.y > ground.t) w.y = ground.t; });
      if (calm.matches) draw();
    }
    function setTile(t) {
      place(t.p, t.x, t.y, t.slot.w, t.slot.h);
      t.el.style.transform = 'translate(' + (t.x - t.home.l).toFixed(2) + 'px,' + (t.y - t.home.t).toFixed(2) + 'px) rotate(' + (t.a || 0).toFixed(4) + 'rad)';
      t.el.style.transformOrigin = '50% -60px'; t.el.style.zIndex = t.p.busy ? 3 : '';
    }

    /* ---------- the crew ---------- */
    var JOBS = ['hammer', 'weld', 'carry', 'hammer', 'signal', 'check', 'carry', 'weld'];
    function hire(i) {
      var spots = plats.filter(function (p) { return p.kind !== 'ground' && !covered(p, (p.l + p.r) / 2); }), p = i % 3 === 0 || !spots.length ? ground : pick(spots);
      var w = { i: i, job: JOBS[i % JOBS.length], hat: cfg.hats[i % cfg.hats.length], x: 0, y: 0, vx: 0, vy: 0, d: chance(.5) ? 1 : -1, p: p, s: 'walk', t: 0, next: .3 + rnd() * 2, ph: rnd() * 6, sp: 24 + rnd() * 12, run: false, rot: 0, pose: null, mood: 0 };
      if (w.job === 'check') w.hat = '#ffffff';
      for (var n = 0; n < 12; n++) { w.x = p.l + 12 + rnd() * Math.max(1, p.r - p.l - 24); if (p !== ground || !inside(w.x, p.t)) break; }
      w.y = p.t; return w;
    }
    // Is there something sitting right on top of this platform at x?
    function covered(p, x) { return plats.some(function (q) { return q !== p && q.kind === 'tile' && x > q.l - 2 && x < q.r + 2 && q.t < p.t - 4 && q.b > p.t - 16; }); }
    function inside(x, y) { return plats.some(function (q) { return q.kind === 'tile' && x > q.l - 6 && x < q.r + 6 && q.t < y - 6 && q.b > y - 20; }); }
    function go(w, s, t) { w.s = s; w.t = 0; w.len = t || 0; }
    function stand(w, p) { w.p = p; w.y = p.t; w.vx = w.vy = 0; w.rot = 0; }
    function land(w, p) {
      var hard = w.vy > 560; stand(w, p); puff(w.x, w.y, hard ? 9 : 4);
      go(w, hard ? 'dazed' : 'land', hard ? 1.3 : .16);
    }
    function leap(w, x, y) {
      var up = Math.max(0, w.y - y), peak = up + 12 + Math.abs(x - w.x) * .16, v = Math.sqrt(2 * GRAV * peak), T = v / GRAV + Math.sqrt(2 * (peak - (w.y - y)) / GRAV);
      w.vx = (x - w.x) / T; w.vy = -v; w.p = null; if (Math.abs(w.vx) > 4) w.d = w.vx > 0 ? 1 : -1; go(w, 'jump');
    }
    function drop(w, push) { w.p = null; w.vx = push || 0; w.vy = 0; go(w, 'fall'); }

    // Reached the end of a platform: weigh up everything in reach.
    function edge(w) {
      var p = w.p, d = w.d, opts = [];
      function add(k, f) { opts.push([k, f]); }
      add(w.flee ? .01 : 1.1, function () { w.d = -d; });
      if (p.busy) { w.d = -d; return; }
      plats.forEach(function (q) {
        if (q === p || q.busy) return;
        var near = d > 0 ? q.l : q.r, gap = d * (near - w.x), dy = q.t - p.t, spot = near + d * 9;
        if (q.r - q.l < 14 || spot < 8 || spot > W - 8 || covered(q, spot)) return;
        if (gap > -6 && gap <= 15 && Math.abs(dy) <= 7) add(6, function () { w.p = q; w.y = q.t; w.x = Math.max(q.l + 1, Math.min(q.r - 1, w.x + d * gap)); });
        else if (gap > 3 && gap < 96 && dy > -60 && dy < 150) add(3, function () { leap(w, spot, q.t); });
      });
      if (p.kind !== 'ground') {
        var fall = floorAt(w.x + d * 8, p.t + 2).t - p.t; add(w.flee ? 3 : fall < 170 ? .5 : .1, function () { w.x += d * 6; drop(w, d * 26); });
        if (!w.flee && w.job !== 'carry') add(.32, function () { w.x = d > 0 ? p.r - 1 : p.l + 1; go(w, 'sit', 4 + rnd() * 5); });
      }
      var sum = opts.reduce(function (a, o) { return a + o[0]; }, 0), r = rnd() * sum;
      for (var i = 0; i < opts.length; i++) if ((r -= opts[i][0]) <= 0) { opts[i][1](); return; }
    }
    function floorAt(x, y) { var best = ground; plats.forEach(function (q) { if (x > q.l && x < q.r && q.t >= y && q.t < best.t && !covered(q, x)) best = q; }); return best; }
    function wall(w) {
      var hit = null; plats.forEach(function (q) {
        if (q === w.p || q.kind !== 'tile' || q.busy) return;
        var side = w.d > 0 ? q.l : q.r, gap = w.d * (side - w.x); if (gap > -2 && gap < 7 && q.t < w.y - 6 && q.b > w.y - 24) hit = q;
      }); return hit;
    }
    function work(w) {
      if (w.p.busy) { go(w, 'hold', 2); return; }
      var j = w.job, r = rnd();
      if (r < .1) go(w, 'wave', 1.6);
      else if (r < .18) { w.run = !w.run; }
      else if (r < .26) w.d = -w.d;
      else if (j === 'hammer') go(w, 'hammer', 2.4 + rnd() * 2);
      else if (j === 'weld') go(w, 'weld', 2.6 + rnd() * 2.4);
      else if (j === 'signal') go(w, 'signal', 2.6 + rnd() * 2);
      else if (j === 'check') go(w, 'check', 2.4 + rnd() * 2);
      w.next = 1 + rnd() * 2.6;
    }

    function live(w, dt) {
      w.t += dt; var p = w.p, i;
      if (w.held) { w.ph += dt * 11; w.rot += (clamp(-w.hx * .0016, -.7, .7) - w.rot) * Math.min(1, dt * 9); w.hx *= Math.exp(-dt * 6); return; }
      if (p) { w.x += p.vx * dt; w.y = p.t; }                                                // ride along
      switch (w.s) {
        case 'walk':
          var v = w.sp * (w.flee || w.run ? 2.3 : 1) * (w.job === 'carry' ? .85 : 1);
          w.ph += Math.PI * v * dt / (w.run || w.flee ? 27 : 14.5) / Z; w.x += w.d * v * dt;
          if (w.x < 10 || w.x > W - 10) { w.x = clamp(w.x, 10, W - 10); w.d = w.x < W / 2 ? 1 : -1; break; }
          var q = wall(w);
          if (q) { if (w.job === 'carry' && chance(.6) || chance(.25)) { w.d = -w.d; w.x += w.d * 3; } else { w.on = q; w.x = (w.d > 0 ? q.l : q.r) - w.d * 4.5; w.p = null; go(w, 'climb'); } break; }
          if (w.x < p.l + 2 && w.d < 0 || w.x > p.r - 2 && w.d > 0) { edge(w); break; }
          if (crane && !w.flee && (p === ground || p === jib) && Math.abs(w.x - crane.mast) < 1.5 && chance(.6)) { w.x = crane.mast; w.p = null; w.up = p === ground; go(w, 'ladder'); break; }
          if ((w.next -= dt) < 0 && !w.flee) {
            // platforms are one-way, so a hop can go up through one
            var over = plats.filter(function (o) { return o.kind === 'page' && o.t < w.y - 20 && o.t > w.y - 74 && w.x > o.l + 8 && w.x < o.r - 8; })[0];
            if (over && chance(.5)) { w.next = 2; leap(w, w.x, over.t); } else work(w);
          }
          break;
        case 'climb':
          var c = w.on; if (plats.indexOf(c) < 0 || c.busy) { drop(w, -w.d * 40); break; }
          w.ph += dt * 8; w.y -= 30 * dt;
          if (w.y - 20 < c.t) { var top = plats.filter(function (o) { return o.kind === 'tile' && !o.busy && Math.abs(o.l - c.l) < 6 && o.b <= c.t + 2 && o.b > c.t - 18; })[0]; if (top) w.on = top; else if (w.y - 13 < c.t) go(w, 'mantle'); }
          break;
        case 'mantle':
          var m = clamp(w.t / .42, 0, 1), o = w.on; w.y = o.t + 13 * (1 - Math.min(1, m * 1.5)); w.x = (w.d > 0 ? o.l : o.r) + w.d * (-4.5 + 11 * clamp(m * 2 - 1, 0, 1));
          if (m >= 1) { stand(w, o); go(w, 'walk'); w.next = .6 + rnd() * 2; } break;
        case 'ladder':
          if (!crane) { drop(w); break; }
          w.ph += dt * 8; w.x = crane.mast; w.y += (w.up ? -36 : 40) * dt;
          if (w.up && w.y <= jib.t) { stand(w, jib); w.d = -1; w.x -= 3; go(w, 'walk'); w.next = 2; } else if (!w.up && w.y >= ground.t) { stand(w, ground); w.x += w.d * 3; go(w, 'walk'); w.next = 3; }
          break;
        case 'jump': case 'fall':
          var y0 = w.y; w.vy += GRAV * dt; w.x = clamp(w.x + w.vx * dt, 8, W - 8); w.y += w.vy * dt; w.ph += dt * 13;
          if (w.s === 'fall' && w.vy > 420) w.rot += w.d * dt * 7;
          if (w.vy > 0) {
            var best = null; plats.forEach(function (f) { if (w.x >= f.l - 1 && w.x <= f.r + 1 && y0 <= f.t + 1 && w.y >= f.t && (!best || f.t < best.t)) best = f; });
            if (best) { for (i = 0; i < 6 && covered(best, w.x); i++) best = plats.filter(function (f) { return f.kind === 'tile' && w.x > f.l - 3 && w.x < f.r + 3 && f.t < best.t - 4; }).sort(function (a, b) { return b.t - a.t; })[0] || best; land(w, best); }
            else if (w.y > ground.t) land(w, ground);
          }
          break;
        case 'hold': if (!p.busy) go(w, 'walk'); break;
        case 'cheer': w.ph += dt * 9; if (w.t > w.len) go(w, 'walk'); break;
        default:                                                                             // timed poses
          w.ph += dt * (w.s === 'hammer' ? 8.5 : 6);
          if (p && p.busy && w.s !== 'sit') { go(w, 'hold'); break; }
          if (w.s === 'hammer') { var beat = Math.floor(w.ph / TAU); if (beat !== w.beat) { w.beat = beat; if (w.t > .3) spark(w.x + w.d * 11 * Z, w.y - 2, 3, 60); } }
          if (w.s === 'weld' && w.t > .35 && chance(dt * 34)) spark(w.x + w.d * 12 * Z, w.y - 3, 1, 110);
          if (w.t > w.len) { if (w.s === 'sit') w.d = -w.d; go(w, 'walk'); w.next = 1 + rnd() * 2.4; }
      }
    }

    function spark(x, y, n, v) { while (n--) bits.push({ x: x, y: y, vx: (rnd() - .5) * v * 1.6, vy: -rnd() * v - 20, g: 420, a: 0, life: .25 + rnd() * .35, r: 1.1, c: chance(.4) ? '#ffffff' : '#ffd21f' }); }
    function puff(x, y, n) { while (n--) bits.push({ x: x + (rnd() - .5) * 8, y: y - 1, vx: (rnd() - .5) * 60, vy: -rnd() * 22, g: 0, a: 0, life: .35 + rnd() * .3, r: 2 + rnd() * 1.6, c: 'rgba(255,255,255,.55)' }); }

    /* ---------- the crane ---------- */
    function open(t) { return !slots.some(function (s) { return s.under === t.slot && s.tile; }); }
    function places(t) { return slots.filter(function (s) { return !s.tile && s !== t.slot && (!s.under || s.under.tile && s.under.tile !== t); }); }
    function plan(c) {
      var t = null; while (c.queue.length && !t) { t = c.queue.shift(); if (tiles.indexOf(t) < 0 || !open(t) || !places(t).length) t = null; }
      if (!t) { var can = tiles.filter(function (o) { return open(o) && o !== c.last && places(o).length; }); if (!can.length) return; t = pick(can); }
      c.last = t; c.job = { t: t, to: pick(places(t)), at: 'reach' };
    }
    function glide(c, to, dt, top) { var a = clamp((to - c.x) * 7 - c.v * 4.5, -170, 170); c.v = clamp(c.v + a * dt, -top, top); c.x += c.v * dt; c.acc = a; return Math.abs(to - c.x) < .6 && Math.abs(c.v) < 4; }
    function winch(c, to, dt, v) { var d = to - c.hook, s = clamp(d * 5, -v, v); c.hv += (s - c.hv) * Math.min(1, dt * 7); c.hook += c.hv * dt; return Math.abs(to - c.hook) < .5; }
    function run(c, dt) {
      var SL = 26, travel = 30, j = c.job, k = cfg.speed; c.acc = 0;
      if (!j) { glide(c, c.x, dt, 60); winch(c, travel, dt, 60); if ((c.rest -= dt) < 0) { plan(c); c.rest = cfg.craneRest; } }
      else {
        var t = j.t, w2 = t.slot.w / 2;
        if (j.at === 'reach') { if (glide(c, t.x + w2, dt, 120 * k) & winch(c, travel, dt, 120 * k)) j.at = 'lower'; }
        else if (j.at === 'lower') { glide(c, t.x + w2, dt, 60); if (winch(c, t.y - c.top - SL, dt, 90 * k)) { j.at = 'hitch'; j.w = .45; } }
        else if (j.at === 'hitch') { if ((j.w -= dt) < 0) { c.load = t; t.slot.tile = null; j.to.tile = t; j.from = t.slot; t.slot = j.to; t.p.busy = true; j.at = 'raise'; } }
        else if (j.at === 'raise') { if (winch(c, travel, dt, 80 * k)) j.at = 'carry'; }
        else if (j.at === 'carry') { if (glide(c, j.to.l + w2, dt, 95 * k)) { j.at = 'set'; clear(j); } }
        else if (j.at === 'set') {
          glide(c, j.to.l + w2, dt, 60);
          if (winch(c, j.to.t - c.top - SL, dt, c.hook > j.to.t - c.top - SL - 30 ? 36 : 85 * k)) {
            t.x = j.to.l; t.y = j.to.t; t.a = 0; t.p.busy = false; t.p.vx = t.p.vy = 0; c.load = null; setTile(t); puff(t.x + 6, t.p.b, 4); puff(t.p.r - 6, t.p.b, 4);
            // anyone who did not get out of the way pops up onto the new block
            crew.forEach(function (w) { if (w.held) return; if (w.p && w.p !== t.p && w.x > t.p.l - 3 && w.x < t.p.r + 3 && w.y > t.p.t + 4 && w.y <= t.p.b + 14) { w.y = t.p.t + 2; leap(w, w.x, t.p.t); } w.flee = false; });
            j.at = 'free'; j.w = .4;
          }
        } else if ((j.w -= dt) < 0) { c.job = null; c.rest = c.queue.length ? .2 : cfg.craneRest; }
      }
      c.av += (-c.a * 26 - c.av * 1.9 - (c.acc || 0) * .011) * dt; c.a += c.av * dt;           // the load swings
      if (c.load) {
        var L = c.load, x = c.x - L.slot.w / 2, y = c.top + c.hook + SL; L.a = c.a * .8;
        L.p.vx = dt ? (x - L.x) / dt : 0; L.x = x; L.y = y; setTile(L);
      }
    }
    function clear(j) {
      crew.forEach(function (w) { if (w.p && w.p !== j.t.p && !w.held && w.x > j.to.l - 8 && w.x < j.to.l + j.to.w + 8 && Math.abs(w.y - (j.to.t + j.to.h)) < 24) { w.flee = true; w.d = w.x < j.to.l + j.to.w / 2 ? -1 : 1; go(w, 'walk'); } });
    }

    /* ---------- drawing people ----------
       A pose is ten angles: lean, two legs (hip, knee), two arms (shoulder, elbow)
       and the head. 0 hangs straight down, positive swings forward. */
    function pose(w) {
      var s = Math.sin(w.ph), c = Math.cos(w.ph), S = Math.sin(w.ph * .7);
      if (w.held) return [0, .5 + s * .6, -.9, -.3 - s * .6, -.7, 2.6 + c * .3, .3, 2.2 - c * .5, .4, 0];
      switch (w.s) {
        case 'walk': var r = w.run || w.flee, a = r ? .85 : .48, kb = r ? 1.25 : .75, b = r ? .3 : .12, load = w.job === 'carry' && !w.flee;
          return [r ? .24 : .05, a * s, -(b + kb * Math.max(0, c)), -a * s, -(b + kb * Math.max(0, -c)), load ? 2.3 : -a * s * .95, load ? 1.5 : r ? 1.5 : .35, load ? 1.9 : a * s * .95, load ? 1.7 : r ? 1.5 : .35, 0];
        case 'climb': case 'ladder': return [.05, .95 + s * .5, -1.35 - s * .35, .95 - s * .5, -1.35 + s * .35, 2.65 - s * .4, .45 + s * .3, 2.65 + s * .4, .45 - s * .3, -.25];
        case 'mantle': return [.6, 1.3, -1.7, .2, -.6, 1.2, .2, 1, .3, 0];
        case 'jump': return w.vy < 0 ? [.15, .95, -1.1, -.35, -.7, 2.2, .4, -.9, .5, -.1] : [.05, .6, -.5, -.1, -.5, 1.7, .5, 1.2, .5, .15];
        case 'fall': return [0, .5 + s * .5, -.7, -.4 + s * .4, -.8, 2.5 + c * .5, .4, 2.1 - s * .6, .5, 0];
        case 'land': return [.45, 1.1, -1.7, .8, -1.6, .5, .6, -.2, .6, .1];
        case 'dazed': return [-.25 + S * .06, 1.5, -.35, 1.35, -.2, -.5, .1, .6, .7, .2 + S * .25];
        case 'hammer': var h = Math.pow(Math.max(0, Math.cos(w.ph)), .7); return [.5 - h * .22, .45, -.75, -.25, -.35, .75 + h * 1.9, .35 + h * .8, .7, .6, .2];
        case 'weld': return [.42, 1.55, -2.1, .75, -2.05, 1.05, .35, .95, .5, .25];
        case 'signal': return [0, .12, -.05, -.12, -.05, 2.75 + s * .3, .15, 1.5 + S * .15, .1, -.2];
        case 'check': return [.03, .1, -.05, -.12, -.05, .55, 1.6, .75 + s * .08, 1.35, .3];
        case 'wave': return [0, .1, -.05, -.12, -.05, 2.6 + s * .3, .5 + s * .3, -.1, .2, -.1];
        case 'cheer': return [0, .2, -.2, -.2, -.2, 2.8 + s * .2, .1, 2.6 - s * .2, .1, -.2];
        case 'sit': return [-.08, 1.4, -1.25 + s * .22, 1.32, -1.3 - s * .22, -.45, .1, .65, 1.2, 0];
        case 'hold': return [.1, 1.2, -1.75, .6, -1.5, 2.3, .4, 1.9, .5, -.1];
      }
      return [0, .1, 0, -.1, 0, .1, .2, -.1, .2, 0];
    }
    function limb(o, a, b, l1, l2) { var x = o[0] + Math.sin(a) * l1, y = o[1] + Math.cos(a) * l1; return [o, [x, y], [x + Math.sin(a + b) * l2, y + Math.cos(a + b) * l2]]; }
    function trace(l) { g.beginPath(); g.moveTo(l[0][0], l[0][1]); g.lineTo(l[1][0], l[1][1]); g.lineTo(l[2][0], l[2][1]); g.stroke(); }

    function person(w, dt) {
      var goal = pose(w), P = w.pose || (w.pose = goal.slice()), e = dt ? 1 - Math.exp(-dt * (w.s === 'walk' || w.s === 'hammer' ? 26 : 15)) : 1, i;
      for (i = 0; i < 10; i++) P[i] += (goal[i] - P[i]) * e;
      var hip = [0, 0], sh = [Math.sin(P[0]) * TORSO, -Math.cos(P[0]) * TORSO], A = limb(hip, P[1], P[2], THIGH, SHIN), B = limb(hip, P[3], P[4], THIGH, SHIN), sp = [sh[0] * .9, sh[1] * .9], R = limb(sp, P[5], P[6], ARM, ARM), L = limb(sp, P[7], P[8], ARM, ARM);
      var hd = [sh[0] + Math.sin(P[0] + P[9]) * 6, sh[1] - Math.cos(P[0] + P[9]) * 6], low = Math.max(A[2][1], B[2][1]) + 2.4, dy;
      if (w.s === 'sit') dy = -2; else if (w.s === 'dazed') dy = -3; else if (w.p || w.s === 'mantle') dy = -low; else dy = -17;
      if (w.s === 'cheer') dy -= Math.abs(Math.sin(w.ph)) * 9;
      w.lift = w.lift == null ? dy : w.lift + (dy - w.lift) * (w.s === 'walk' ? 1 : e);
      g.save(); g.translate(w.x, w.y); g.scale(w.d * Z, Z); g.translate(0, w.lift); if (w.rot) { g.translate(0, -6); g.rotate(w.rot * w.d); g.translate(0, 6); }
      g.lineCap = g.lineJoin = 'round';
      // one outline around everything, then the fills, so limbs read as one body
      g.strokeStyle = cfg.ink; g.lineWidth = 6; trace(L); trace(B); trace(A); g.lineWidth = 8.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(sh[0], sh[1]); g.stroke();
      g.fillStyle = cfg.ink; g.beginPath(); g.arc(hd[0], hd[1], HEAD + 1.5, 0, TAU); g.fill();
      g.strokeStyle = cfg.body; g.lineWidth = 3.1; trace(L); trace(B); trace(A);
      g.strokeStyle = cfg.vest; g.lineWidth = 5.3; g.beginPath(); g.moveTo(sh[0] * .16, sh[1] * .16); g.lineTo(sh[0], sh[1]); g.stroke();
      g.strokeStyle = cfg.body; g.lineWidth = 1.5; g.lineCap = 'butt'; var n = [Math.cos(P[0]) * 2.6, Math.sin(P[0]) * 2.6]; g.beginPath(); g.moveTo(sh[0] * .42 - n[0], sh[1] * .42 - n[1]); g.lineTo(sh[0] * .42 + n[0], sh[1] * .42 + n[1]); g.stroke(); g.lineCap = 'round';
      g.fillStyle = cfg.body; g.beginPath(); g.arc(hd[0], hd[1], HEAD, 0, TAU); g.fill();
      props(w, R, L, sh);
      g.strokeStyle = cfg.ink; g.lineWidth = 5.6; trace(R); g.strokeStyle = cfg.body; g.lineWidth = 2.9; trace(R);
      // hard hat, or a welding mask while the torch is on
      g.save(); g.translate(hd[0], hd[1]); g.rotate(P[0] + P[9]); g.lineWidth = 1.5; g.strokeStyle = cfg.ink; g.fillStyle = w.hat;
      g.beginPath(); g.arc(0, -.9, HEAD + .7, Math.PI, 0); g.lineTo(HEAD + 3.2, -.9); g.lineTo(HEAD + 3.2, .5); g.lineTo(-HEAD - .7, .5); g.closePath(); g.fill(); g.stroke();
      if (w.s === 'weld') { g.fillStyle = cfg.ink; g.fillRect(.2, -.6, HEAD + 1.6, 6); }
      g.restore(); g.restore();
      if (w.s === 'weld' && w.t > .35 && !calm.matches) { var gx = w.x + w.d * 12 * Z, gy = w.y - 3, rr = 9 + Math.random() * 11, gl = g.createRadialGradient(gx, gy, 0, gx, gy, rr); gl.addColorStop(0, '#fff'); gl.addColorStop(.25, 'rgba(255,236,150,.85)'); gl.addColorStop(1, 'rgba(255,210,31,0)'); g.fillStyle = gl; g.fillRect(gx - rr, gy - rr, rr * 2, rr * 2); }
    }
    function props(w, R, L, sh) {
      var h = R[2]; g.strokeStyle = cfg.ink; g.lineWidth = 1.4;
      function bar(x, y, a, l, t, c) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.rect(-l / 2, -t / 2, l, t); g.fill(); g.stroke(); g.restore(); }
      if (w.held) return;
      if (w.s === 'walk' && w.job === 'carry' && !w.flee) bar(sh[0] + 1, sh[1] - 3.5, Math.sin(w.ph * 2) * .03, 36, 4.6, w.i % 2 ? '#ffd21f' : '#cfd9ff');
      if (w.s === 'hammer') { var a = Math.atan2(h[1] - R[1][1], h[0] - R[1][0]); g.lineWidth = 2; g.beginPath(); g.moveTo(h[0], h[1]); var tx = h[0] + Math.cos(a - .5) * 8, ty = h[1] + Math.sin(a - .5) * 8; g.lineTo(tx, ty); g.stroke(); g.lineWidth = 1.4; bar(tx, ty, a + 1.07, 7, 4, '#cfd9ff'); }
      if (w.s === 'weld') { g.lineWidth = 2; g.beginPath(); g.moveTo(h[0], h[1]); g.lineTo(12, h[1] + 5); g.stroke(); }
      if (w.s === 'check') bar(L[2][0] + 1.5, L[2][1] - 3, .35, 7.5, 9.5, '#ffd21f');
      if (w.s === 'signal') { bar(h[0], h[1] - 4, 0, 7, 7, '#ff6a1f'); }
    }

    function drawCrane(c) {
      var y = c.top, m = c.mast, w = 11, i, x;
      function line(a, b, c2, d) { g.moveTo(a, b); g.lineTo(c2, d); }
      function steel(path, t) { g.lineCap = 'round'; g.strokeStyle = cfg.ink; g.lineWidth = t + 2.4; g.beginPath(); path(); g.stroke(); g.strokeStyle = cfg.crane; g.lineWidth = t; g.beginPath(); path(); g.stroke(); }
      var far = Math.max(c.r, m + 40);
      steel(function () { for (i = y + 26; i < c.base - 8; i += 22) { line(m - w, i, m + w, i + 22); line(m + w, i, m - w, i + 22); } }, 1.4);
      steel(function () { line(m - w, y + 10, m - w, c.base); line(m + w, y + 10, m + w, c.base); }, 3);
      steel(function () { line(m - 26, c.base - 1.5, m + 26, c.base - 1.5); }, 5);
      steel(function () { line(m - 8, y, m, y - 46); line(m + 8, y, m, y - 46); line(m, y - 44, c.l + (m - c.l) * .36, y); line(m, y - 44, c.l + (m - c.l) * .72, y); line(m, y - 44, far, y); }, 1.5);
      steel(function () { for (x = c.l + 4, i = 0; x < far - 8; x += 13, i++) line(x, i % 2 ? y + 13 : y + 1.5, x + 13, i % 2 ? y + 1.5 : y + 13); }, 1.3);
      steel(function () { line(c.l, y + 1.5, far, y + 1.5); line(c.l + 4, y + 13, far, y + 13); }, 2.6);
      g.lineWidth = 1.6; g.strokeStyle = cfg.ink; g.fillStyle = cfg.body; g.beginPath(); g.rect(m - 34, y + 15, 22, 24); g.fill(); g.stroke(); g.fillStyle = '#8fb0ff'; g.fillRect(m - 31, y + 18, 12, 11);
      g.fillStyle = cfg.vest; g.beginPath(); g.rect(far - 26, y + 6, 22, 26); g.fill(); g.stroke();
      // trolley, cable, hook and slings
      var hx = c.x - Math.sin(c.a) * c.hook * .25, hy = y + c.hook;
      g.fillStyle = cfg.vest; g.beginPath(); g.rect(c.x - 10, y + 12, 20, 7); g.fill(); g.stroke();
      g.strokeStyle = cfg.body; g.lineWidth = 1.5; g.beginPath(); line(c.x - 4, y + 19, hx - 2, hy); line(c.x + 4, y + 19, hx + 2, hy);
      if (c.load) { var t = c.load, ca = Math.cos(t.a), sa = Math.sin(t.a), tw = t.slot.w / 2 - 6; [-1, 1].forEach(function (s) { line(hx, hy + 4, c.x + s * tw * ca - 60 * sa * 1, t.y - 60 + 60 * ca + s * tw * sa); }); }
      g.stroke(); g.fillStyle = cfg.crane; g.strokeStyle = cfg.ink; g.beginPath(); g.arc(hx, hy + 2, 4.5, 0, TAU); g.fill(); g.stroke();
      if (!c.load) { g.strokeStyle = cfg.body; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy + 11, 4, -1.4, 2.6); g.stroke(); }
    }

    function draw(dt) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      if (crane) drawCrane(crane);
      crew.forEach(function (w) { person(w, dt || 0); });
      bits.forEach(function (b) { g.globalAlpha = 1 - b.a / b.life; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); }); g.globalAlpha = 1;
    }

    function step(dt) {
      if (dead || !W) return; time += dt;
      if (crane) run(crane, dt);
      crew.forEach(function (w) { live(w, dt * (w.p || w.s === 'climb' || w.s === 'ladder' ? cfg.speed : 1)); });
      for (var i = bits.length; i--;) { var b = bits[i]; b.a += dt; if (b.a > b.life) { bits.splice(i, 1); continue; } b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
      draw(dt);
    }
    function frame(t) { var dt = clamp((t - prev) / 1000, .001, .034); prev = t; step(dt); raf = requestAnimationFrame(frame); }
    function wake() { cancelAnimationFrame(raf); raf = 0; if (dead || !seen || cfg.manual) return; if (calm.matches) { draw(); return; } prev = performance.now(); raf = requestAnimationFrame(frame); }

    /* ---------- pointer: pick someone up, or poke a block ---------- */
    var hand = null, eat = false;
    function at(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function near(p) { var b = null, bd = 20 * Z; crew.forEach(function (w) { var d = Math.hypot(w.x - p.x, w.y - 17 * Z - p.y); if (d < bd) { bd = d; b = w; } }); return b; }
    function onDown(e) {
      eat = false; if (calm.matches || e.button) return; var p = at(e), w = near(p); if (!w) return;
      if (e.pointerType !== 'mouse' || !cfg.grab) { if (w.p && !w.p.busy) leap(w, w.x, w.p.t); return; }
      hand = w; w.held = true; go(w, 'held'); w.p = null; w.flee = false; w.hx = 0; w.rot = 0; eat = true; e.preventDefault(); host.style.cursor = 'grabbing'; carry(e);
    }
    function carry(e) { var p = at(e), dt = Math.max(8, e.timeStamp - (hand.ts || 0)) / 1000; if (hand.ts) { hand.vx = clamp((p.x - hand.x) / dt, -480, 480) * .6 + hand.vx * .4; hand.vy = clamp((p.y + 26 * Z - hand.y) / dt, -480, 480) * .6 + hand.vy * .4; } else hand.vx = hand.vy = 0; hand.hx = hand.vx; hand.ts = e.timeStamp; hand.x = clamp(p.x, 8, W - 8); hand.y = Math.min(p.y + 26 * Z, ground.t); }
    function onMove(e) { if (hand) { carry(e); return; } if (e.pointerType === 'mouse' && cfg.grab && !calm.matches) host.style.cursor = near(at(e)) ? 'grab' : ''; }
    function onUp(e) { if (!hand) return; var w = hand; hand = null; w.held = false; if (e.timeStamp - w.ts > 90) w.vx = w.vy = 0; w.ts = 0; go(w, 'fall'); host.style.cursor = ''; }
    function onClick(e) {
      if (eat) { eat = false; e.preventDefault(); e.stopPropagation(); return; }
      var el = e.target.closest && e.target.closest('[data-lift]'); if (el) lift(el);
    }
    function lift(el) {
      var t = tiles.filter(function (o) { return o.el === el; })[0]; if (!t || !crane || calm.matches) return false;
      if (!open(t) || !places(t).length || crane.queue.indexOf(t) >= 0 || crane.job && crane.job.t === t) return false;
      crane.queue.push(t); if (!crane.job) crane.rest = 0; return true;
    }
    host.addEventListener('pointerdown', onDown, true); global.addEventListener('pointermove', onMove); global.addEventListener('pointerup', onUp); global.addEventListener('pointercancel', onUp);
    host.addEventListener('click', onClick, true); calm.addEventListener('change', wake);

    refresh();
    for (var n = 0; n < cfg.count; n++) crew.push(hire(n));
    var ro = new ResizeObserver(function () { if (host.clientWidth !== W || host.clientHeight !== H) refresh(); }), io = new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; wake(); });
    ro.observe(host); io.observe(host); if (document.fonts) document.fonts.ready.then(function () { if (!dead) refresh(); });
    draw(); wake();

    return {
      step: step, refresh: refresh, lift: lift,
      cheer: function () { crew.forEach(function (w) { if (w.p && !w.held) go(w, 'cheer', 1.5 + rnd() * .5); }); },
      state: function () { return { crew: crew.map(function (w) { return { x: w.x, y: w.y, doing: w.s, on: w.p && w.p.kind }; }), crane: crane && crane.job && crane.job.at, blocks: tiles.length }; },
      destroy: function () {
        dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); cv.remove(); host.style.cursor = '';
        tiles.forEach(function (t) { t.el.style.transform = t.el.style.transformOrigin = t.el.style.zIndex = ''; });
        host.removeEventListener('pointerdown', onDown, true); global.removeEventListener('pointermove', onMove); global.removeEventListener('pointerup', onUp); global.removeEventListener('pointercancel', onUp);
        host.removeEventListener('click', onClick, true); calm.removeEventListener('change', wake);
      }
    };
  }

  var api = { create: create, defaults: DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SiteCrew = api;
})(typeof window !== 'undefined' ? window : this);
