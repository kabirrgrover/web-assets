/*!
 * MoonCalendar v1.0
 * A spiral-bound calendar where every day shows that night's real moon. Turn
 * the page and the sheet bends over the rings while the big moon above runs
 * through the month in time-lapse. Hover or tap a day to see its moon up close.
 *
 * Phases are calculated, not looked up, so any month works offline.
 * No dependencies, no images, no stylesheet: styles are injected on first use.
 * Usage:
 *   <script src="moon-calendar.js"></script>
 *   const cal = MoonCalendar.create(el);
 *   cal.next(); cal.goTo('2027-08'); MoonCalendar.phase(new Date());
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    month: null,          // 'YYYY-MM' to open on. Default: this month
    today: null,          // Date or 'YYYY-MM-DD'. Default: now
    hemisphere: 'north',  // 'south' turns every moon the way it looks down there
    marks: {},            // { '2027-01-22': 'Camping' } puts a dot on the day
    locale: 'en-US',
    weekStart: 1,         // 0 = Sunday, 1 = Monday
    moon: ['#fff0dc', '#5f2c57'],   // lit side, dark side
    drag: true,           // pull the page up or down to change month
    strips: 26,           // how many slices the bending page is made of
    rings: 12,
    labels: {
      phases: ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'],
      fullMoons: ['Wolf Moon', 'Snow Moon', 'Worm Moon', 'Pink Moon', 'Flower Moon', 'Strawberry Moon', 'Buck Moon', 'Sturgeon Moon', 'Corn Moon', 'Hunter\u2019s Moon', 'Beaver Moon', 'Cold Moon'],
      blue: 'Blue Moon', lit: 'lit', heading: 'Phases', next: 'Next month', prev: 'Previous month'
    },
    onChange: null,       // ({ year, month, phases }) after the month changes
    onSelect: null,       // (date, phase) when a day or row is picked
    manual: false         // true = no animation loop, call cal.step(dt) yourself
  };

  /* ---------- where the moon is ----------
     Angle between moon and sun as seen from Earth: 0 new, 90 first quarter, 180
     full, 270 last quarter. Main terms of the lunar series in Meeus, Astronomical
     Algorithms, ch. 47. Good to a few minutes for the times of phases. */
  var RAD = Math.PI / 180, DAY = 864e5, TERMS = [
    [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332],
    [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
    [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034],
    [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888], [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
    [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665]
  ];
  function wrap(a) { return ((a % 360) + 360) % 360; }
  function elongation(ms) {
    var T = (ms / DAY + 2440587.5 + 70 / 86400 - 2451545) / 36525, T2 = T * T;
    var L = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2, D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2;
    var M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2, N = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2;
    var F = 93.272095 + 483202.0175233 * T - 0.0036539 * T2, E = 1 - 0.002516 * T, m = 0;
    TERMS.forEach(function (t) { m += t[4] * (t[1] ? E : 1) * Math.sin((t[0] * D + t[1] * M + t[2] * N + t[3] * F) * RAD); });
    var sun = 280.46646 + 36000.76983 * T + 0.0003032 * T2 - 0.00569 +
      (1.914602 - 0.004817 * T) * Math.sin(M * RAD) + 0.019993 * Math.sin(2 * M * RAD) + 0.000289 * Math.sin(3 * M * RAD);
    return wrap(L + m / 1e6 - sun);
  }
  function lit(angle) { return (1 - Math.cos(angle * RAD)) / 2; }

  // The new, quarter and full moons between two times, to the minute.
  function events(from, to) {
    var out = [], step = DAY, a = elongation(from);
    for (var t = from; t < to; t += step) {
      var b = elongation(t + step), qa = Math.floor(a / 90), qb = Math.floor(b / 90);
      if (qa !== qb) {
        var goal = qb * 90, lo = t, hi = t + step;
        for (var i = 0; i < 24; i++) { var mid = (lo + hi) / 2; if (((elongation(mid) - goal + 540) % 360) - 180 < 0) lo = mid; else hi = mid; }
        if (hi < to) out.push({ quarter: qb, date: new Date(hi) });
      }
      a = b;
    }
    return out;
  }
  function phase(date) {
    var a = elongation(+toDate(date));
    return { angle: a, illumination: lit(a), index: Math.floor(wrap(a + 22.5) / 45), waxing: a < 180 };
  }

  var CSS = [
    '.mc{--mc-ink:#35122f;--mc-muted:#7d5b74;--mc-faint:#cdb9c3;--mc-paper:#fff6ec;--mc-back:#ff6b4a;--mc-back-ink:#ffe9d6;--mc-accent:#f0492a;--mc-out:#fff0dc;--mc-out-muted:#dcb9d0;--mc-hover:rgba(53,18,47,.09);--mc-ring-hi:#fff;--mc-ring-lo:#8f858c;--mc-shade:40,8,34;',
    '  position:relative;max-width:408px;margin:auto;color:var(--mc-ink);font-family:var(--mc-font,inherit);font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent}',
    '.mc *{box-sizing:border-box;margin:0}',
    '.mc button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation}',
    '.mc button:focus-visible{outline:2px solid var(--mc-accent);outline-offset:1px;border-radius:12px}',
    '.mc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '.mc-head{display:flex;align-items:center;justify-content:center;gap:24px;padding:0 6px 40px;color:var(--mc-out)}',
    '.mc-head canvas{flex:none;width:168px;height:168px}',
    '.mc-says{width:170px}',
    '.mc-pct{font-size:58px;font-weight:700;line-height:1;letter-spacing:-.04em}.mc-pct i{font-style:normal;font-size:.42em;letter-spacing:0;margin-left:.12em}',
    '.mc-name{margin-top:8px;font-size:18px;font-weight:600;line-height:1.2}.mc-when{margin-top:2px;font-size:15px;color:var(--mc-out-muted)}',
    '.mc-pad{position:relative;z-index:2;height:384px;perspective:1300px;perspective-origin:50% 45%;user-select:none;-webkit-user-select:none}',
    '.mc-pad.mc-drag{touch-action:none;cursor:grab}.mc-pad.mc-held{cursor:grabbing}',
    '.mc-under{position:absolute;inset:0;border-radius:18px;background:var(--mc-paper);box-shadow:0 3px 0 -1px var(--mc-back),0 6px 0 -2px var(--mc-paper),0 9px 0 -3px var(--mc-back),0 16px 24px -6px rgba(var(--mc-shade),.5),0 36px 50px -20px rgba(var(--mc-shade),.6)}',
    '.mc-stage{position:absolute;inset:0;transform-style:preserve-3d}',
    '.mc-page{position:absolute;left:0;top:0;width:100%;height:384px;padding:24px 14px 12px;border-radius:18px;background:var(--mc-paper);display:flex;flex-direction:column;overflow:hidden}',
    '.mc-page::before{content:"";position:absolute;left:28px;right:28px;top:7px;height:7px;background:radial-gradient(circle at 50% 50%,rgba(var(--mc-shade),.7) 2.7px,transparent 3.3px) 0 0/calc(100%/var(--mc-rings)) 7px}',
    '.mc-bar{display:flex;align-items:center;height:36px;padding-left:10px}',
    '.mc-month{font-size:22px;font-weight:700;letter-spacing:-.02em}.mc-month i{font-style:normal;font-weight:500;color:var(--mc-muted);margin-left:.3em}',
    '.mc-week,.mc-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}',
    '.mc-week{padding:5px 0 3px;text-align:center;font-size:12.5px;font-weight:500;color:var(--mc-muted)}',
    '.mc-days{flex:1;min-height:0;grid-auto-rows:minmax(0,1fr);font-size:13px;font-weight:600}',
    '.mc-day{position:relative;display:grid;align-content:center;justify-items:center;gap:2px;line-height:16px;width:100%;height:100%;border-radius:12px;transition:background-color .15s}',
    'button.mc-day:hover{background:var(--mc-hover)}.mc-day.mc-on{box-shadow:inset 0 0 0 2px var(--mc-accent)}',
    '.mc-gone{color:var(--mc-faint);padding-top:26px}',
    '.mc-day b{font-weight:inherit;padding:0 5px;border-radius:8px}.mc-today b{background:var(--mc-accent);color:#fff}',
    '.mc-mini{display:block;width:24px;height:24px}.mc-key .mc-mini{width:30px;height:30px;margin:-3px}',
    '.mc-mark{position:absolute;right:7px;top:5px;width:8px;height:8px;border-radius:50%;background:var(--mc-accent);box-shadow:0 0 0 2px var(--mc-paper)}',
    '.mc-nav,.mc-arrows{position:absolute;right:12px;top:22px;display:flex}',
    '.mc-nav{transform:translateZ(.2px)}.mc-nav button{width:40px;height:40px;border-radius:50%;transition:background-color .15s}.mc-nav button:hover{background:var(--mc-hover)}',
    '.mc-arrows svg{width:20px;margin:10px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.mc-rings{position:absolute;left:28px;right:28px;top:-13px;height:27px;display:flex;justify-content:space-around;transform:translateZ(5px);pointer-events:none}',
    '.mc-rings i{width:8px;height:27px;border-radius:4px;background:linear-gradient(90deg,var(--mc-ring-lo),var(--mc-ring-hi) 38%,#dcd5d9 60%,#74686f);box-shadow:0 0 0 .5px rgba(0,0,0,.3),2px 2px 3px rgba(var(--mc-shade),.35)}',
    '.mc-cast{position:absolute;inset:0;border-radius:18px;pointer-events:none;opacity:0;transform:translateZ(.4px)}',
    '.mc-flip,.mc-strip{position:absolute;left:0;top:0;width:100%;transform-style:preserve-3d;pointer-events:none}',
    '.mc-strip{transform-origin:50% 0;will-change:transform}',
    '.mc-face{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}',
    '.mc-back{transform:rotateX(180deg)}',
    '.mc-sheet{position:absolute;left:0;width:100%;border-radius:18px;overflow:hidden;background:var(--mc-back) 50% 50%/100% 100% no-repeat}',
    '.mc-lit{position:absolute;left:0;right:0}',
    '.mc-list{padding-top:38px;color:var(--mc-out)}',
    '.mc-list ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 8px}',
    '.mc .mc-row{display:flex;align-items:center;gap:12px;width:100%;height:100%;padding:9px 8px;border-radius:14px;text-align:left;transition:background-color .15s}',
    '.mc-row:hover{background:rgba(255,240,220,.1)}.mc-row.mc-on{background:rgba(255,240,220,.17)}',
    '.mc-row .mc-mini{flex:none;width:34px;height:34px;--mc-ink:#7a4070;--mc-paper:var(--mc-out)}',
    '.mc-row span{min-width:0;font-size:16px;font-weight:600;line-height:1.25}.mc-row span i{display:block;font-style:normal;font-weight:500;font-size:14px;color:var(--mc-out-muted)}',
    '@media(max-width:380px){.mc-head{gap:14px}.mc-head canvas{width:136px;height:136px}.mc-says{width:150px}.mc-pct{font-size:50px}.mc-row{gap:9px!important;padding:8px 4px!important}}',
    '@media(prefers-reduced-motion:reduce){.mc *{transition:none!important}}'
  ].join('\n');

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, parent) { var n = document.createElement(tag); if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; }
  function toDate(v) {
    if (v == null) return new Date();
    if (v instanceof Date || typeof v === 'number') return new Date(+v);
    var p = String(v).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2] || 1, 12);   // local, never UTC
  }
  function idx(d) { return d.getFullYear() * 12 + d.getMonth(); }
  function first(i) { return new Date(Math.floor(i / 12), i % 12, 1); }
  function length(i) { return new Date(Math.floor(i / 12), i % 12 + 1, 0).getDate(); }
  function hex(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }

  // Small printed moon: an ink disc with the lit part left as paper.
  function mini(angle, south) {
    var a = angle < 180 ? angle : 360 - angle, r = 10.4, rx = (r * Math.abs(Math.cos(a * RAD))).toFixed(2), flip = (angle >= 180) !== !!south;
    return '<svg class="mc-mini" viewBox="-12 -12 24 24" aria-hidden="true"><circle r="11.4" fill="var(--mc-ink)"/><path fill="var(--mc-paper)"' + (flip ? ' transform="scale(-1 1)"' : '') +
      ' d="M0-' + r + 'A' + r + ' ' + r + ' 0 0 1 0 ' + r + 'A' + rx + ' ' + r + ' 0 0 ' + (a < 90 ? 0 : 1) + ' 0-' + r + 'z"/></svg>';
  }

  /* ---------- the big moon ----------
     A lit sphere drawn pixel by pixel. The dark patches are the real seas, placed
     by latitude and longitude: [lat, lon, radius, stretch, depth]. */
  var SEAS = [[33, -16, 19, 1, 1], [28, 17, 12, 1, 1], [9, 31, 14, 1.2, 1], [17, 59, 8, 1.3, 1], [-7, 51, 12, .8, .85], [-15, 35, 7, 1, .85], [22, -56, 20, .8, .9],
    [-2, -44, 17, 1, .75], [-20, -16, 13, 1.1, .8], [-24, -39, 7.5, 1, .95], [-10, -23, 10, 1.2, .7], [57, -4, 6, 5, .6], [13, 4, 5, 1, .7]];
  var RAYS = [[-43, -11, 3, 26], [10, -20, 3, 11], [8, -38, 2, 8], [24, -47, 2.4, 6], [-9, 61, 2, 9]];   // Tycho, Copernicus, Kepler, Aristarchus, Langrenus
  function makeMoon(canvas, colors, south) {
    var S = canvas.width = canvas.height = 336, g = canvas.getContext('2d'), img = g.createImageData(S, S), R = S / 2 - 2, N = S * S;
    var nx = new Float32Array(N), ny = new Float32Array(N), nz = new Float32Array(N), alb = new Float32Array(N), hgt = new Float32Array(N), day = hex(colors[0]), night = hex(colors[1]), seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function hash(x, y, z) { var h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
    function noise(x, y, z) {
      var a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = x - a, v = y - b, w = z - c, s = 0;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
      for (var i = 0; i < 8; i++) s += hash(a + (i & 1), b + (i >> 1 & 1), c + (i >> 2)) * (i & 1 ? u : 1 - u) * (i & 2 ? v : 1 - v) * (i & 4 ? w : 1 - w);
      return s;
    }
    function at(lat, lon) { return [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)]; }
    var pits = [], i, x, y, k;
    for (i = 0; i < 230; i++) { var la = Math.asin(rnd() * 2 - 1) / RAD, p = at(la, rnd() * 180 - 90); pits.push([p[0], p[1], p[2], (1.1 + Math.pow(rnd(), 4) * 6) * RAD]); }
    RAYS.forEach(function (r) { var p = at(r[0], r[1]); pits.push([p[0], p[1], p[2], r[2] * RAD]); });
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      i = y * S + x; var X = (x + .5 - S / 2) / R, Y = -(y + .5 - S / 2) / R, q = 1 - X * X - Y * Y; if (q < 0) { nz[i] = -1; if (q < -.03) continue; q = 0; }
      if (south) { X = -X; Y = -Y; }
      var Z = Math.sqrt(q), n1 = noise(X * 4 + 9, Y * 4 + 9, Z * 4 + 9), n2 = noise(X * 13 + 5, Y * 13 + 5, Z * 13 + 5), n3 = noise(X * 34 + 40, Y * 34 + 40, Z * 34 + 40), sea = 0;
      var lat = Math.asin(clamp(Y, -1, 1)) / RAD, lon = Math.atan2(X, Z) / RAD;
      SEAS.forEach(function (s) {
        var dx = (lon - s[1]) * Math.cos(lat * RAD) / s[3], dy = lat - s[0], d = Math.sqrt(dx * dx + dy * dy) / s[2] + (n1 - .5) * .7 + (n2 - .5) * .35;
        sea = Math.max(sea, s[4] * clamp((1.12 - d) / .32, 0, 1));
      });
      var a = .93 + (n2 - .5) * .16 + (n3 - .5) * .12 - sea * (.33 + (n2 - .5) * .1), h = (n2 * .9 + n3 * .5) * (1 - sea * .75) * .014;
      RAYS.forEach(function (r) {
        var c = at(r[0], r[1]), d = Math.acos(clamp(c[0] * X + c[1] * Y + c[2] * Z, -1, 1)) / RAD; if (d > r[3]) return;
        var th = Math.atan2(Y - c[1], X - c[0]); a += Math.pow(1 - d / r[3], 1.5) * (.1 + .16 * Math.pow(Math.abs(Math.sin(th * 5.5 + r[0])), 6));
      });
      for (k = 0; k < pits.length; k++) {
        var P = pits[k], dd = (P[0] - X) * (P[0] - X) + (P[1] - Y) * (P[1] - Y) + (P[2] - Z) * (P[2] - Z), w = P[3]; if (dd > w * w * 2) continue;
        var e = Math.sqrt(dd) / w; h += w * .3 * (e < 1 ? e * e - .75 : .25 * Math.max(0, 1 - (e - 1) / .4)); if (e < .8) a -= .035;
      }
      alb[i] = a; hgt[i] = h; nx[i] = south ? -X : X; ny[i] = south ? -Y : Y; nz[i] = Z;
    }
    // bump the surface normal by the slope of the height map
    var bx = nx.slice(), by = ny.slice();
    for (y = 1; y < S - 1; y++) for (x = 1; x < S - 1; x++) {
      i = y * S + x; if (nz[i] < .12) continue;
      bx[i] = nx[i] - (hgt[i + 1] - hgt[i - 1]) * R * .5; by[i] = ny[i] + (hgt[i + S] - hgt[i - S]) * R * .5;
    }
    return function (angle) {
      var lx = Math.sin(angle * RAD) * (south ? -1 : 1), lz = -Math.cos(angle * RAD), D = img.data;
      for (var y = 0, i = 0; y < S; y++) for (var x = 0; x < S; x++, i++) {
        var dx = x + .5 - S / 2, dy = y + .5 - S / 2, edge = R + .5 - Math.sqrt(dx * dx + dy * dy); if (edge <= 0) continue;
        var base = nx[i] * lx + Math.max(0, nz[i]) * lz, d = bx[i] * lx + Math.max(0, nz[i]) * lz;
        var l = Math.pow(clamp(d * 1.25 + .02, 0, 1), .6) * clamp(base * 9 + .5, 0, 1), a = alb[i] || .9, j = i * 4;
        for (var c = 0; c < 3; c++) { var dark = night[c] * (.84 + .16 * a); D[j + c] = dark + (day[c] * a - dark) * l; }
        D[j + 3] = Math.min(1, edge) * 255;
      }
      g.putImageData(img, 0, 0);
    };
  }

  /* ---------- back of the page: one constellation per season ---------- */
  var SKIES = [
    { p: [[34, 22], [64, 26], [44, 48], [50, 50], [56, 52], [36, 78], [65, 74], [50, 11]], l: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6], [0, 7], [1, 7]] },            // Orion
    { p: [[24, 54], [27, 38], [36, 30], [42, 20], [34, 14], [66, 34], [82, 50], [68, 54]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [7, 0], [5, 7]] },                      // Leo
    { p: [[50, 12], [50, 34], [48, 54], [44, 80], [28, 26], [15, 20], [70, 44], [86, 58]], l: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [1, 6], [6, 7]] },                                      // Cygnus
    { p: [[14, 34], [32, 60], [50, 40], [66, 66], [86, 32]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] }                                                                                            // Cassiopeia
  ];
  var skyCache = {};
  function makeSky(season, color) {
    var key = season + color; if (skyCache[key]) return skyCache[key];
    var s = SKIES[season], W = 408, H = 384, out = '', seed = 5 + season * 31, i;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (i = 0; i < 70; i++) out += '<circle cx="' + (rnd() * W).toFixed(1) + '" cy="' + (rnd() * H).toFixed(1) + '" r="' + (.6 + rnd() * 1.1).toFixed(1) + '" opacity=".6"/>';
    s.l.forEach(function (l) { var a = s.p[l[0]], b = s.p[l[1]]; out += '<path stroke="' + color + '" stroke-width="1.6" opacity=".75" d="M' + a[0] * 4.08 + ' ' + a[1] * 3.84 + 'L' + b[0] * 4.08 + ' ' + b[1] * 3.84 + '"/>'; });
    s.p.forEach(function (p, n) { out += '<circle cx="' + p[0] * 4.08 + '" cy="' + p[1] * 3.84 + '" r="' + (n % 3 ? 4.5 : 6.5) + '"/>'; });
    return skyCache[key] = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 408 384" preserveAspectRatio="none" fill="' + color + '">' + out + '</svg>') + '")';
  }

  function create(root, options) {
    var cfg = Object.assign({}, DEFAULTS, options);
    cfg.labels = Object.assign({}, DEFAULTS.labels, options && options.labels);
    var south = cfg.hemisphere === 'south', today = toDate(cfg.today), now = idx(today), cur = cfg.month ? idx(toDate(cfg.month)) : now;
    var picked, hover = null, dead = false, raf = 0, prev = 0, moving = false;
    var calm = global.matchMedia('(prefers-reduced-motion: reduce)');
    var fmt = function (o) { return new Intl.DateTimeFormat(cfg.locale, o); };
    var fMonth = fmt({ month: 'long' }), fDay = fmt({ weekday: 'short', month: 'short', day: 'numeric' }), fTime = fmt({ month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), fWeek = fmt({ weekday: 'short' }), fFull = fmt({ weekday: 'long', month: 'long', day: 'numeric' });

    if (!document.getElementById('moon-calendar-styles')) {
      var st = el('style'); st.id = 'moon-calendar-styles'; st.textContent = CSS; document.head.appendChild(st);
    }

    /* --- a month's data. Each day is taken at 9 in the evening, except the day of an exact phase --- */
    var cache = {};
    function data(i) {
      if (cache[i]) return cache[i];
      var ev = events(+first(i), +first(i + 1)), fulls = 0, days = [];
      ev.forEach(function (e) { e.name = e.quarter === 2 ? (fulls++ ? cfg.labels.blue : cfg.labels.fullMoons[i % 12]) : cfg.labels.phases[e.quarter * 2]; });
      for (var d = 1; d <= length(i); d++) {
        var t = first(i); t.setDate(d); t.setHours(21);
        var hit = ev.filter(function (e) { return e.date.getDate() === d; })[0];
        if (hit) t = hit.date;
        var a = hit ? hit.quarter * 90 : elongation(+t), k = hit ? hit.quarter * 2 : [1, 3, 5, 7][Math.floor(a / 90)];
        days.push({ day: d, date: t, angle: a, event: hit, name: hit ? hit.name : cfg.labels.phases[k] });
      }
      return cache[i] = { events: ev, days: days };
    }
    // What the big moon shows when nobody is pointing: today, or that month's full moon.
    function rest(i) {
      var m = data(i); if (i === now) return m.days[today.getDate() - 1];
      return m.days.filter(function (d) { return d.event && d.event.quarter === 2; })[0] || m.days[0];
    }
    function markOf(d) { var t = d.date, p = function (n) { return (n < 10 ? '0' : '') + n; }; return cfg.marks[t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate())]; }

    /* --- markup --- */
    root.classList.add('mc'); root.style.setProperty('--mc-rings', cfg.rings);
    var head = el('div', 'mc-head', root), cv = el('canvas', '', head), says = el('div', 'mc-says', head), pct = el('div', 'mc-pct', says), num = document.createTextNode('');
    pct.appendChild(num); el('i', '', pct).textContent = '% ' + cfg.labels.lit;
    var name = el('div', 'mc-name', says), when = el('div', 'mc-when', says), live = el('div', 'mc-sr', head);
    cv.setAttribute('aria-hidden', 'true'); live.setAttribute('aria-live', 'polite');
    var paint = makeMoon(cv, cfg.moon, south);
    var pad = el('div', 'mc-pad' + (cfg.drag ? ' mc-drag' : ''), root); el('div', 'mc-under', pad);
    var stage = el('div', 'mc-stage', pad), page = null, cast = el('div', 'mc-cast', stage), rings = el('div', 'mc-rings', stage), nav = el('div', 'mc-nav', stage), ARROWS = '';
    for (var r = 0; r < cfg.rings; r++) el('i', '', rings);
    [['prev', 'M15 6l-6 6 6 6', -1], ['next', 'M9 6l6 6-6 6', 1]].forEach(function (b) {
      var n = el('button', '', nav); n.type = 'button'; n.setAttribute('aria-label', cfg.labels[b[0]]);
      ARROWS += '<svg viewBox="0 0 24 24"><path d="' + b[1] + '"/></svg>';
      n.addEventListener('click', function () { turn(cur + b[2]); });
    });
    var box = el('section', 'mc-list', root), ul = el('ul', '', box); box.setAttribute('aria-label', cfg.labels.heading);
    var backInk = getComputedStyle(root).getPropertyValue('--mc-back-ink').trim() || '#ffe9d6';
    function sky(i) { var m = i % 12; return makeSky(((m + 1) % 12) / 3 | 0, backInk); }       // Dec to Feb is winter

    function buildPage(i) {
      var n = el('div', 'mc-page'), top = el('div', 'mc-bar', n), m = el('div', 'mc-month', top), d = first(i), k;
      m.textContent = fMonth.format(d); el('i', '', m).textContent = d.getFullYear();
      var ar = el('div', 'mc-arrows', n); ar.innerHTML = ARROWS; ar.setAttribute('aria-hidden', 'true');
      var w = el('div', 'mc-week', n); w.setAttribute('aria-hidden', 'true');
      for (k = 0; k < 7; k++) el('span', '', w).textContent = fWeek.format(new Date(2023, 0, 1 + (k + cfg.weekStart) % 7));   // Jan 1 2023 was a Sunday
      var grid = el('div', 'mc-days', n), lead = (d.getDay() - cfg.weekStart + 7) % 7, days = data(i).days, cells = Math.max(35, Math.ceil((lead + days.length) / 7) * 7);
      for (k = 0; k < cells; k++) {
        var D = days[k - lead];
        if (!D) { var o = el('div', 'mc-day mc-gone', grid); o.setAttribute('aria-hidden', 'true'); el('b', '', o).textContent = k < lead ? length(i - 1) + k - lead + 1 : k - lead - days.length + 1; continue; }
        var c = el('button', 'mc-day' + (D.event ? ' mc-key' : ''), grid), note = markOf(D); c.type = 'button'; c._day = D;
        c.innerHTML = mini(D.angle, south); el('b', '', c).textContent = D.day;
        if (i === now && D.day === today.getDate()) { c.classList.add('mc-today'); c.setAttribute('aria-current', 'date'); }
        if (note) { el('i', 'mc-mark', c); c.title = note; }
        c.setAttribute('aria-label', fFull.format(D.date) + ': ' + D.name + ', ' + Math.round(lit(D.angle) * 100) + '% ' + cfg.labels.lit + (note ? '. ' + note : ''));
      }
      return n;
    }
    function setPage(i) {
      var had = page && page.contains(document.activeElement), n = buildPage(i);
      if (page) page.replaceWith(n); else stage.insertBefore(n, stage.firstChild);
      page = n; mark(); if (had) nav.lastChild.focus({ preventScroll: true });
    }
    function renderList(fresh) {
      ul.textContent = '';
      data(cur).events.forEach(function (e, n) {
        var li = el('li', '', ul), b = el('button', 'mc-row', li), s; b.type = 'button'; b._day = data(cur).days[e.date.getDate() - 1];
        b.innerHTML = mini(e.quarter * 90, south); s = el('span', '', b); s.textContent = e.name; el('i', '', s).textContent = fTime.format(e.date);
        if (fresh && !calm.matches) li.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 260 + n * 55, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' });
      });
      mark();
    }
    function mark() { [].forEach.call(root.querySelectorAll('.mc-stage>.mc-page .mc-day,.mc-row'), function (b) { b.classList.toggle('mc-on', !!b._day && b._day === picked); }); }
    function announce() { if (cfg.onChange) cfg.onChange({ year: Math.floor(cur / 12), month: cur % 12 + 1, phases: data(cur).events.map(function (e) { return { name: e.name, date: e.date }; }) }); }

    /* --- the big moon runs on its own clock and glides to whatever day it is pointed at --- */
    var clock = { t: 0, v: 0, goal: 0 }, shown = '';
    function aim(quiet) {
      var d = hover || picked, t = +d.date; clock.goal = t;
      if (Math.abs(t - clock.t) > 45 * DAY) clock.t = t - (t > clock.t ? 30 : -30) * DAY;         // a long jump still reads as one lap
      name.textContent = d.name; when.textContent = markOf(d) || (d.event ? fTime.format(d.date) : fDay.format(d.date));
      if (!hover && !quiet) live.textContent = fMonth.format(first(cur)) + ' ' + Math.floor(cur / 12) + '. ' + fFull.format(d.date) + ': ' + d.name;
      if (calm.matches) { clock.t = t; clock.v = 0; look(); } else { moving = true; wake(); }
    }
    function look() {
      var a = elongation(clock.t), key = a.toFixed(1); if (key === shown) return;
      shown = key; paint(a); num.nodeValue = Math.round(lit(a) * 100);
    }
    function wane(dt) {
      if (!moving) return;
      for (var i = 0; i < 4; i++) { clock.v += ((clock.goal - clock.t) * 42 - clock.v * 13) * dt / 4; clock.t += clock.v * dt / 4; }
      if (Math.abs(clock.goal - clock.t) < DAY / 60 && Math.abs(clock.v) < DAY / 8) { clock.t = clock.goal; clock.v = 0; moving = false; }
      look();
    }
    function onPick(e) {
      var b = e.target.closest('.mc-day,.mc-row'); if (!b || !b._day || swallow) return;
      picked = b._day; hover = null; mark(); aim(); if (cfg.onSelect) cfg.onSelect(new Date(+picked.date), phase(picked.date));
    }
    function onOver(e) {
      if (e.pointerType !== 'mouse' || grab && grab.flip) return;
      var b = e.target.closest('.mc-day,.mc-row'), d = b && b._day || null; if (d === hover) return;
      hover = d; aim(true);
    }
    function onOut(e) { if (hover && !root.contains(e.relatedTarget)) { hover = null; aim(true); } }

    /* ---------- the flip ----------
       The page is cut into strips. Each strip sits at the end of the last one, so
       setting an angle per strip bends the sheet. The free edge leads and the
       bound edge follows, which is what makes it peel instead of swing. */
    var flips = [], PERSP = 1300, LAG = 0.5, TURN = 268 * Math.PI / 180;

    function makeFlip(from, to, dir) {
      var up = dir > 0, H = pad.offsetHeight, n = cfg.strips, h = H / n, art = buildPage(up ? from : to), node = el('div', 'mc-flip'), parts = [];
      for (var i = 0; i < n; i++) {
        var s = el('div', 'mc-strip', node), f = el('div', 'mc-face', s), c = art.cloneNode(true), b = el('div', 'mc-face mc-back', s), sheet = el('div', 'mc-sheet', b), lf = el('div', 'mc-lit', c), lb = el('div', 'mc-lit', sheet);
        s.style.height = h + (i < n - 1 ? 0.8 : 0) + 'px'; c.style.top = -i * h + 'px'; f.appendChild(c);
        // both sides are the whole sheet, shifted, so rounded corners and shading line up across strips
        sheet.style.height = H + 'px'; sheet.style.backgroundImage = sky(up ? from : to); sheet.style.top = -(n - 1 - i) * h + 'px';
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
    function ink(a) { return 'rgba(var(--mc-shade),' + a.toFixed(3) + ')'; }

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
        s.lb.style.background = 'linear-gradient(' + ink(0.24 * Math.pow(Math.abs(sb), 1.5)) + ',' + ink(0.24 * Math.pow(Math.abs(sa), 1.5)) + ')';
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
      if (a) cast.style.background = 'linear-gradient(rgba(var(--mc-shade),.34) ' + (low - 30).toFixed(1) + 'px,rgba(var(--mc-shade),.13) ' + (low + 26).toFixed(1) + 'px,rgba(var(--mc-shade),0) ' + (low + 130).toFixed(1) + 'px)';
    }
    function finish(o) {
      flips.splice(flips.indexOf(o), 1); o.node.remove();
      var went = o.goal === (o.up ? 1 : 0);
      if (o.up ? !went : went) setPage(o.up ? o.from : o.to);
    }
    function settle() { while (flips.length) finish(flips[0]); shade(); }

    function commit(i) { cur = i; hover = null; picked = rest(i); aim(); renderList(true); announce(); }
    function turn(i) {
      if (i === cur || dead) return;
      var up = i > cur, from = cur;
      if (calm.matches) { cur = i; setPage(i); commit(i); return; }
      if (flips.some(function (o) { return o.up !== up || o.held; }) || flips.length > 3) settle();
      makeFlip(from, i, up ? 1 : -1); commit(i); wake();
    }

    function step(dt) {
      wane(dt);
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
      raf = !dead && (flips.length || moving) ? requestAnimationFrame(frame) : 0;
    }
    function wake() { if (!raf && !cfg.manual) { prev = performance.now(); raf = requestAnimationFrame(frame); } }

    /* --- drag the page --- */
    var grab = null, swallow = false;
    function down(e) {
      swallow = false;
      if (dead || !cfg.drag || calm.matches || e.button || !e.isPrimary || e.target.closest('.mc-nav')) return;
      grab = { id: e.pointerId, y: e.clientY, last: e.clientY, t: e.timeStamp, v: 0, flip: null };
    }
    function move(e) {
      if (!grab || e.pointerId !== grab.id) return;
      var d = grab.y - e.clientY, H = pad.offsetHeight;
      if (!grab.flip) {
        if (Math.abs(d) < 7) return;
        settle(); grab.y = e.clientY; d = 0; swallow = true;
        grab.flip = makeFlip(cur, cur + (e.clientY < grab.last ? 1 : -1), e.clientY < grab.last ? 1 : -1);
        grab.flip.held = true; pad.classList.add('mc-held'); pad.setPointerCapture(e.pointerId);
      }
      var dt = Math.max(1, e.timeStamp - grab.t); grab.v += ((grab.last - e.clientY) / dt - grab.v) * 0.5; grab.last = e.clientY; grab.t = e.timeStamp;
      grab.flip.p = clamp(grab.flip.up ? d / (H * 1.35) : 1 + d / (H * 1.35), 0.001, 0.98); wake();
    }
    function up(e) {
      if (!grab || e.pointerId !== grab.id) return;
      var g = grab, o = g.flip; grab = null; pad.classList.remove('mc-held'); if (!o) return;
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

    pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move);
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up); pad.addEventListener('keydown', key);
    root.addEventListener('click', onPick); root.addEventListener('pointerover', onOver); root.addEventListener('pointerout', onOut);
    picked = rest(cur); clock.t = +picked.date; setPage(cur); renderList(false); aim(true); look();

    return {
      next: function () { turn(cur + 1); },
      prev: function () { turn(cur - 1); },
      goTo: function (m) { turn(idx(toDate(m))); },
      today: function () { turn(now); },
      setMarks: function (m) { settle(); cfg.marks = m || {}; setPage(cur); aim(true); },
      month: function () { return { year: Math.floor(cur / 12), month: cur % 12 + 1 }; },
      step: step,
      destroy: function () {
        dead = true; cancelAnimationFrame(raf);
        root.removeEventListener('click', onPick); root.removeEventListener('pointerover', onOver); root.removeEventListener('pointerout', onOut);
        [head, pad, box].forEach(function (n) { n.remove(); }); root.classList.remove('mc'); root.style.removeProperty('--mc-rings');
      }
    };
  }

  var api = { create: create, phase: phase, defaults: DEFAULTS,
    phases: function (from, to) { return events(+toDate(from), +toDate(to)).map(function (e) { return { name: DEFAULTS.labels.phases[e.quarter * 2], date: e.date }; }); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.MoonCalendar = api;
})(typeof window !== 'undefined' ? window : this);
