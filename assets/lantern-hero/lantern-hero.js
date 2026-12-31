/*!
 * LanternHero v1.0
 * A hero background of paper lanterns strung over a lake at dusk, plus live
 * "liquid glass": any element inside the hero marked data-glass becomes a pane
 * that refracts the moving scene behind it.
 *
 * No dependencies, no images: the sky, hills, lanterns and water are generated.
 * Usage:
 *   <script src="lantern-hero.js"></script>
 *   const hero = LanternHero.create(document.querySelector('.hero'), options);
 *   hero.setLit(false);   // put the lanterns out
 *   hero.refresh();       // after adding or removing [data-glass] elements
 *   hero.destroy();
 *
 * World units: the scene is about 900 units tall and as wide as the hero needs.
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    colors: ['#e2452f', '#f08a24', '#f6d9a0', '#d9546b'],   // paper colors, up to 4
    sky: ['#0b2233', '#1f5562', '#f0a068'],                 // top, middle, horizon
    hills: '#0c2027',
    water: '#0a2028',
    waterline: 0.66,      // where the lake starts, as a fraction of the hero height
    // from/to are fractions of the hero. sag is a fraction of its height.
    // depth 0 = far, 1 = near. size and gap are in world units.
    strings: [
      { from: [-0.05, 0.28], to: [1.05, 0.18], sag: 0.075, depth: 0.2, size: 15, gap: 84 },
      { from: [-0.05, 0.11], to: [1.05, 0.28], sag: 0.075, depth: 0.35, size: 20, gap: 112 },
      { from: [-0.10, 0.10], to: [0.78, -0.05], sag: 0.20, depth: 0.7, size: 35, gap: 158 },
      { from: [0.36, -0.05], to: [1.10, 0.12], sag: 0.17, depth: 0.75, size: 38, gap: 172 },
      { from: [-0.12, -0.03], to: [0.40, -0.12], sag: 0.17, depth: 1, size: 60, gap: 236 },
      { from: [0.64, -0.12], to: [1.12, -0.02], sag: 0.16, depth: 1, size: 64, gap: 250 }
    ],
    clearTop: 78,         // world units kept free of lanterns at the top, so a nav stays readable
    wind: 1,              // 0 = still air
    embers: 1,            // 0 = none
    lit: true,            // start with the lanterns lighting up one by one
    glass: { bezel: 26, thickness: 78, ior: 1.5, dispersion: 0.05, frost: 1.4, tint: 0.24 },
    seed: 7,
    maxDpr: 2,
    manual: false         // true = no animation loop, call hero.step(dt) yourself
  };

  var MAX_PANES = 6, STEP = 1 / 60, ATLAS = 2048, CW = 340, CH = 512, BODY = 110;

  var CSS = '.lh{position:relative;isolation:isolate;overflow:hidden;background:var(--lh-fallback)}' +
    '.lh-canvas{position:absolute;inset:0;width:100%;height:100%;z-index:-1;display:block}' +
    '.lh--no-gl .lh-canvas{display:none}' +
    '.lh--no-gl [data-glass]{background:rgba(12,32,40,.6);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}';

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function rgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function mix(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
  function css(c, a) {
    return 'rgba(' + c.map(function (v) { return Math.round(clamp(v, 0, 1) * 255); }).join(',') + ',' + (a == null ? 1 : a) + ')';
  }
  function random(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------- lantern artwork ---------- */
  // Half width of the paper at height t, from -1 (top) to 1 (bottom).
  var SHAPES = [
    { h: 94, w: function (t) { return 110 * Math.pow(1 - Math.pow(Math.abs(t), 2.3), 0.5); } },
    { h: 134, w: function (t) { return 80 * Math.pow(1 - Math.pow(Math.abs(t), 4.5), 0.5); } },
    { h: 116, w: function (t) { return 104 * Math.pow(1 - Math.pow(Math.abs(t), 2.2), 0.5) * (1 - 0.24 * t); } }
  ];

  function drawLantern(g, shape, color) {
    var top = -0.94, i, t, y, w, H = shape.h, W = 0;
    var hot = mix(color, [1, 0.93, 0.72], 0.72), dark = mix(color, [0.16, 0.02, 0.05], 0.5);
    for (t = -1; t <= 1; t += 0.05) W = Math.max(W, shape.w(t));
    function body() {
      g.beginPath();
      for (i = 0; i <= 40; i++) { t = top + (i / 40) * -2 * top; g.lineTo(shape.w(t), t * H); }
      for (i = 40; i >= 0; i--) { t = top + (i / 40) * -2 * top; g.lineTo(-shape.w(t), t * H); }
      g.closePath();
    }
    // hanger and tassel sit behind the paper
    g.strokeStyle = '#1a1110'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(0, -H - 34); g.lineTo(0, -H); g.stroke();
    g.beginPath(); g.moveTo(0, H); g.lineTo(0, H + 30); g.stroke();
    g.fillStyle = '#e8b45a';
    g.beginPath(); g.arc(0, H + 26, 7, 0, 7); g.fill();
    var f = g.createLinearGradient(0, H + 30, 0, H + 104);
    f.addColorStop(0, css(mix(color, [1, 0.8, 0.5], 0.2))); f.addColorStop(1, css(dark));
    g.strokeStyle = f; g.lineWidth = 2.4;
    for (i = -4; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 1.1, H + 31);
      g.quadraticCurveTo(i * 2.4, H + 58, i * 2.7, H + 100 - Math.abs(i) * 1.6); g.stroke();
    }

    g.save(); body(); g.clip();
    f = g.createRadialGradient(0, H * 0.22, 4, 0, H * 0.1, Math.max(W, H) * 1.08);
    f.addColorStop(0, css(hot)); f.addColorStop(0.3, css(mix(color, hot, 0.55)));
    f.addColorStop(0.68, css(color)); f.addColorStop(1, css(dark));
    g.fillStyle = f; g.fillRect(-W, -H, W * 2, H * 2);
    f = g.createLinearGradient(-W, 0, W, 0);
    f.addColorStop(0, css(dark, 0.75)); f.addColorStop(0.24, css(dark, 0));
    f.addColorStop(0.76, css(dark, 0)); f.addColorStop(1, css(dark, 0.75));
    g.fillStyle = f; g.fillRect(-W, -H, W * 2, H * 2);
    // bamboo ribs: the paper dips in at each one
    var ribs = Math.round(H / 9.5);
    for (i = 1; i < ribs; i++) {
      t = top + (i / ribs) * -2 * top; y = t * H; w = shape.w(t);
      var bow = w * 0.1 * (0.35 + 0.65 * (t + 1) / 2);
      g.lineWidth = 2.2; g.strokeStyle = css(dark, 0.42);
      g.beginPath(); g.moveTo(-w, y - bow * 0.4); g.quadraticCurveTo(0, y + bow, w, y - bow * 0.4); g.stroke();
      g.lineWidth = 2; g.strokeStyle = css(hot, 0.28);
      g.beginPath(); g.moveTo(-w, y + 3 - bow * 0.4); g.quadraticCurveTo(0, y + 3 + bow, w, y + 3 - bow * 0.4); g.stroke();
    }
    g.restore();

    // wooden collars
    [-1, 1].forEach(function (s) {
      var cw = shape.w(top * -s) + 5, cy = s * H * 0.94;
      g.fillStyle = '#23130f'; g.fillRect(-cw, cy - 7, cw * 2, 14);
      g.fillStyle = '#c98b3a'; g.fillRect(-cw, cy - s * 5 - 1.2, cw * 2, 2.4);
    });
  }

  // One texture: 12 sharp lanterns, 12 soft ones for the distance, a glow and a line.
  function makeAtlas(colors) {
    var c = document.createElement('canvas'); c.width = c.height = ATLAS;
    var g = c.getContext('2d'), small = document.createElement('canvas'), i, f;
    for (i = 0; i < 12; i++) {
      var col = i % 6, row = i / 6 | 0;
      g.save(); g.translate(col * CW + CW / 2, row * CH + 200);
      drawLantern(g, SHAPES[i % 3], colors[(i / 3 | 0) % colors.length]);
      g.restore();
      // shrink then enlarge: a blur that works in every browser
      small.width = 34; small.height = 51;
      var sg = small.getContext('2d'); sg.imageSmoothingQuality = 'high';
      sg.drawImage(c, col * CW, row * CH, CW, CH, 0, 0, 34, 51);
      g.imageSmoothingQuality = 'high';
      g.drawImage(small, 0, 0, 34, 51, i * 170, 1024, 170, 256);
    }
    f = g.createRadialGradient(128, 1428, 0, 128, 1428, 126);
    for (i = 0; i <= 16; i++) f.addColorStop(i / 16, 'rgba(255,255,255,' + Math.pow(1 - i / 16, 2.4).toFixed(4) + ')');
    g.fillStyle = f; g.fillRect(0, 1300, 256, 256);
    f = g.createLinearGradient(0, 1300, 0, 1332);
    f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(0.35, '#fff'); f.addColorStop(0.65, '#fff'); f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f; g.fillRect(300, 1300, 64, 32);
    return c;
  }
  var UV_GLOW = [0, 1300, 256, 256], UV_LINE = [320, 1301, 20, 30];

  /* ---------- shaders ---------- */
  var VS_FULL = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var VS_COPY = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FS_COPY = 'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}';
  var VS_SPRITE = 'attribute vec2 p,t;attribute vec4 c;uniform vec2 world;varying vec2 u;varying vec4 k;' +
    'void main(){u=t;k=c;gl_Position=vec4(p.x/world.x*2.-1.,1.-p.y/world.y*2.,0.,1.);}';
  var FS_SPRITE = 'precision mediump float;varying vec2 u;varying vec4 k;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,u)*k;}';

  var FS_SKY = [
    'precision highp float;uniform vec2 res;uniform float line;uniform vec3 a,b,c,hill;',
    'float h1(float n){return fract(sin(n*91.345)*43758.5);}',
    'float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}',
    'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}',
    'float fbm(vec2 p){return n2(p)*.55+n2(p*2.1+7.)*.28+n2(p*4.3+3.)*.17;}',
    'float ridge(float x,float s){return n2(vec2(x*2.2,s))*.6+n2(vec2(x*5.5,s+4.))*.28+n2(vec2(x*17.,s+9.))*.08;}',
    'void main(){',
    '  vec2 p=gl_FragCoord.xy/res.y;float y=1.-p.y,q=clamp(y/line,0.,1.);',   // q: 0 top, 1 shore
    '  vec3 col=mix(a,b,smoothstep(0.,.72,q));',
    '  col=mix(col,c,pow(smoothstep(.45,1.02,q),2.1)*.9);',
    '  float cl=smoothstep(.5,.82,fbm(vec2(p.x*1.3+3.,y*7.)))*smoothstep(.3,.75,q);',
    '  col=mix(col,mix(b*.8,c*1.05,smoothstep(.55,1.,q)),cl*.36);',
    '  vec2 g=p*70.,id=floor(g);float st=h2(id);',                              // stars
    '  if(st>.93){vec2 o=fract(g)-.5-(vec2(h2(id+3.),h2(id+8.))-.5)*.6;',
    '    col+=vec3(.85,.93,1.)*smoothstep(.09,.0,length(o))*(st-.93)*11.*(1.-smoothstep(.25,.7,q));}',
    '  float up=line-y;',                                                       // height above the shore
    '  float r1=.035+ridge(p.x,1.)*.13,r2=.012+ridge(p.x*1.3+4.,22.)*.085,r3=.004+ridge(p.x*2.2+9.,51.)*.03;',
    '  float e=1.2/res.y;',
    '  col=mix(col,mix(hill,mix(b,c,.35),.5),smoothstep(-e,e,r1-up));',
    '  col=mix(col,mix(hill,b,.3),smoothstep(-e,e,r2-up));',
    '  col=mix(col,hill,smoothstep(-e,e,r3-up));',
    '  float wx=p.x*60.,wi=floor(wx),on=step(.74,h1(wi+2.));',                  // windows on the far shore
    '  vec2 w=vec2((fract(wx)-.5)/60.,up-(.003+.011*h1(wi+31.)));',
    '  col+=on*vec3(1.,.66,.3)*(smoothstep(.0021,.0008,length(w))+.22*smoothstep(.009,.0,length(w)));',
    '  gl_FragColor=vec4(col,1.);',
    '}'].join('\n');

  var FS_FINAL = [
    'precision highp float;',
    'uniform sampler2D s;uniform vec2 res;uniform float line,time,px;uniform vec3 water;',
    'uniform vec4 box[' + MAX_PANES + '],opt[' + MAX_PANES + '];',              // center+half size; radius, strength, bezel, thickness
    'uniform vec4 glass;',                                                      // ior, dispersion, frost, tint
    'uniform vec3 ring[4];',
    'vec3 tex(vec2 p){return texture2D(s,clamp(p,vec2(.5),res-.5)/res).rgb;}',
    // The scene as the eye sees it: sky above the shore, its rippled mirror below.
    'vec3 view(vec2 p){',
    '  float w=(1.-line)*res.y;if(p.y>w)return tex(p);',
    '  float d=(w-p.y)/w,f=1./(d+.09);',
    '  float a=sin(f*9.+time*1.3+p.x/res.y*5.),b=sin(f*23.-time*1.9-p.x/res.y*9.),c=sin(p.x/res.y*31.+f*4.+time*.9);',
    '  vec2 o=vec2((a*.55+b*.35+c*.2)*(1.5+13.*d),(b*.6+c*.4)*(1.+16.*d))*px;',
    '  float shine=0.;',
    '  for(int i=0;i<4;i++){float age=ring[i].z;if(age<0.)continue;',
    '    vec2 q=(p-ring[i].xy)*vec2(1.,2.6);float l=length(q),k=(l-age*150.*px)/(16.*px);',
    '    float v=exp(-k*k)*max(0.,1.-age/2.6);o+=q/max(l,1.)*v*16.*px*sin(k*3.);shine+=v*.09;}',
    '  vec2 m=vec2(p.x,w+(w-p.y)*1.7)+o;float r=(1.+9.*d)*px;',
    '  vec3 t=(tex(m)*2.+tex(m+vec2(0.,r))+tex(m-vec2(0.,r))+tex(m+vec2(r*.4,2.2*r)))/5.;',
    '  t=mix(t*.72,water,.2+.52*smoothstep(0.,.9,d));',
    '  t+=t*max(0.,a*b)*.22+shine*vec3(1.,.8,.6);',
    '  return mix(t*.6,t,smoothstep(0.,.012,d));',
    '}',
    'float sd(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}',
    'vec2 bend(vec3 n,float h,float ior){vec3 r=refract(vec3(0.,0.,-1.),n,1./ior);return r.xy/max(-r.z,.2)*h;}',
    'void main(){',
    '  vec2 p=gl_FragCoord.xy;vec3 col=view(p);',
    '  for(int i=0;i<' + MAX_PANES + ';i++){',
    '    float on=opt[i].y;if(on<=.002)continue;',
    '    vec2 q=p-box[i].xy,b=box[i].zw;float r=opt[i].x,d=sd(q,b,r);',
    '    if(d>14.*px)continue;',
    '    if(d>.5){col*=1.-.2*on*exp(-max(sd(q+vec2(0.,3.*px),b,r),0.)/(4.*px));continue;}',
    '    vec2 e=vec2(1.,0.);float rr=min(max(r,opt[i].z),min(b.x,b.y));',
    '    vec2 g=vec2(sd(q+e.xy,b,rr)-sd(q-e.xy,b,rr),sd(q+e.yx,b,rr)-sd(q-e.yx,b,rr));g/=max(length(g),1e-4);',
    // quarter-round edge easing into a flat top
    '    float x=clamp(-d/opt[i].z,.03,1.),m=1.-x,hgt=sqrt(1.-m*m),slope=m/hgt*(1.-x*x);',
    '    vec3 n=normalize(vec3(g*slope,1.));float th=opt[i].w*(.35+.65*hgt)*on;',
    '    vec2 oR=bend(n,th,glass.x-glass.y),oG=bend(n,th,glass.x),oB=bend(n,th,glass.x+glass.y);',
    '    vec3 c=vec3(0.);float fr=glass.z*px*on;',
    '    for(int j=0;j<4;j++){float a=float(j)*1.5708+.6;vec2 k=vec2(cos(a),sin(a))*fr;',
    '      c.r+=view(p+oR+k).r;c.g+=view(p+oG+k).g;c.b+=view(p+oB+k).b;}',
    '    c*=.25*(1.-glass.w);',
    '    float lit=dot(g,normalize(vec2(-.5,.86))),edge=1.-smoothstep(.6*px,1.7*px,-d);',
    '    c+=pow(m,3.)*(.12*max(lit,0.)+.05*max(-lit,0.));',
    '    c=mix(c,vec3(1.,.96,.9),edge*(.16+.5*lit*lit));',
    '    col=mix(col,c,clamp(on,0.,1.)*(1.-smoothstep(-.5,.5,d)));',
    '  }',
    '  col+=(fract(sin(dot(p,vec2(12.98,78.23)))*43758.5)-.5)/170.;',            // dither, so the sky never bands
    '  gl_FragColor=vec4(col,1.);',
    '}'].join('\n');

  /* ---------- component ---------- */
  function create(host, options) {
    var cfg = Object.assign({}, DEFAULTS, options);
    cfg.glass = Object.assign({}, DEFAULTS.glass, options && options.glass);
    var colors = cfg.colors.slice(0, 4).map(rgb), sky = cfg.sky.map(rgb);

    if (!document.getElementById('lantern-hero-styles')) {
      var st = document.createElement('style');
      st.id = 'lantern-hero-styles'; st.textContent = CSS; document.head.appendChild(st);
    }
    host.classList.add('lh');
    host.style.setProperty('--lh-fallback', 'linear-gradient(' + cfg.sky[0] + ',' + cfg.sky[1] + ' 45%,' + cfg.sky[2] + ' ' +
      cfg.waterline * 100 + '%,' + cfg.water + ' ' + (cfg.waterline * 100 + 0.5) + '%)');
    var canvas = document.createElement('canvas');
    canvas.className = 'lh-canvas'; canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);

    var calm = matchMedia('(prefers-reduced-motion: reduce)');
    var W = 0, H = 0, k = 1, dpr = 1, WW = 0, HH = 0;      // css px, scale, world size
    var strings = [], lanterns = [], embers = [], rings = [];
    var time = 0, acc = 0, litGoal = cfg.lit, litAt = 0, dead = false, raf = 0, prev = 0, seen = true, calmKey = '';
    var ptr = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };
    var rnd = random(cfg.seed);

    /* --- build ropes: Verlet points, each lantern a weight on a short cord --- */
    function build() {
      var pick = random(cfg.seed); strings = []; lanterns = []; embers = [];
      cfg.strings.forEach(function (s, si) {
        var ax = s.from[0] * WW, ay = s.from[1] * HH, bx = s.to[0] * WW, by = s.to[1] * HH;
        var n = Math.max(14, Math.round(Math.hypot(bx - ax, by - ay, s.sag * HH * 2) / 20)), pts = [], rest = [], i;
        for (i = 0; i <= n; i++) {
          var f = i / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f + 4 * s.sag * HH * f * (1 - f);
          pts.push({ x: x, y: y, px: x, py: y, m: i === 0 || i === n ? 0 : 1 });
          if (i) rest.push(Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y));
        }
        var str = { pts: pts, rest: rest, depth: s.depth, lanterns: [] }, walked = 0, next = s.gap * (0.3 + pick() * 0.4), last = -1;
        for (i = 1; i < n; i++) {
          walked += rest[i - 1];
          if (walked < next) continue;
          next = walked + s.gap * (0.82 + pick() * 0.36);
          var kind = pick() * 3 | 0, col; do { col = pick() * colors.length | 0; } while (col === last && colors.length > 1); last = col;
          var size = s.size * (0.86 + pick() * 0.28), len = size * (SHAPES[kind].h / BODY + 0.42 + pick() * 0.5);
          len = Math.max(len, cfg.clearTop + size * (SHAPES[kind].h / BODY + 0.1 + pick() * 0.5) - pts[i].y);
          // and short enough that the tassel stays out of the lake
          len = clamp(cfg.waterline * HH - 24 - size * (SHAPES[kind].h / BODY + 0.95) - pts[i].y, size * (SHAPES[kind].h / BODY + 0.15), len);
          var l = { on: pts[i], x: pts[i].x, y: pts[i].y + len, len: len, size: size, kind: kind, color: col, depth: s.depth,
            lit: 0, flare: 0, ph: pick() * 6.3, wait: 0.35 + pts[i].x / WW * 1.5 + pick() * 0.35 };
          l.px = l.x; l.py = l.y;
          pts[i].m = 0.45;
          str.lanterns.push(l); lanterns.push(l);
        }
        strings.push(str);
      });
      for (var q = 0; q < 240; q++) simulate(STEP, 0);
    }

    function gust(x) {
      return 0.55 + 0.45 * Math.sin(time * 0.5 - x * 0.0024) + 0.3 * Math.sin(time * 1.13 - x * 0.004 + 1.9);
    }

    function link(a, b, len, wa, wb) {
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-4, e = (d - len) / d / (wa + wb || 1);
      a.x += dx * e * wa; a.y += dy * e * wa; b.x -= dx * e * wb; b.y -= dy * e * wb;
    }

    function simulate(dt, air) {
      var g = 900 * dt * dt, i, j, s, p, l, vx, vy;
      for (i = 0; i < strings.length; i++) {
        s = strings[i];
        for (j = 0; j < s.pts.length; j++) {
          p = s.pts[j]; if (!p.m) continue;
          vx = (p.x - p.px) * 0.985; vy = (p.y - p.py) * 0.985; p.px = p.x; p.py = p.y;
          p.x += vx + air * gust(p.x) * 26 * dt * dt; p.y += vy + g;
        }
        for (j = 0; j < s.lanterns.length; j++) {
          l = s.lanterns[j];
          vx = (l.x - l.px) * 0.992; vy = (l.y - l.py) * 0.992; l.px = l.x; l.py = l.y;
          l.x += vx + air * (gust(l.x) * 95 + 60 * Math.sin(time * (1.1 + l.ph * 0.12) + l.ph)) * dt * dt; l.y += vy + g;
        }
        for (var it = 0; it < 8; it++) {
          for (j = 1; j < s.pts.length; j++) link(s.pts[j - 1], s.pts[j], s.rest[j - 1], s.pts[j - 1].m, s.pts[j].m);
          for (j = 0; j < s.lanterns.length; j++) { l = s.lanterns[j]; link(l.on, l, l.len, 0.3, 0.7); }
        }
      }
    }

    function ember(l, burst) {
      if (embers.length > 70) return;
      embers.push({ x: l.x + (rnd() - 0.5) * l.size, y: l.y - l.size * (burst ? 0.1 : 0.7), vx: burst ? (rnd() - 0.5) * 150 : 0, vy: burst ? -30 - rnd() * 90 : -12,
        r: (1.6 + rnd() * 2.2) * (0.5 + 0.5 * l.depth), life: 2.6 + rnd() * 3.4, age: 0, ph: rnd() * 6.3 });
    }

    function advance(dt) {
      time += dt; acc = Math.min(acc + dt, 0.1);
      while (acc >= STEP) { simulate(STEP, cfg.wind); acc -= STEP; }
      var i, l, e;
      for (i = 0; i < lanterns.length; i++) {
        l = lanterns[i];
        var goal = litGoal && time - litAt > l.wait ? 1 : !litGoal && time - litAt > l.wait * 0.5 ? 0 : l.lit > 0.5 ? 1 : 0;
        if (goal && l.lit < 0.02) l.flare = Math.max(l.flare, 0.55);     // a small catch as the wick takes
        l.lit += (goal - l.lit) * Math.min(1, dt * 5); l.flare *= Math.exp(-dt * 1.9);
        if (cfg.embers && l.lit > 0.8 && l.depth > 0.5 && rnd() < dt * 0.13 * cfg.embers) ember(l);
      }
      for (i = embers.length; i--;) {
        e = embers[i]; e.age += dt; if (e.age > e.life) { embers.splice(i, 1); continue; }
        e.vx += (gust(e.x) * 20 * cfg.wind + Math.sin(e.age * 2.2 + e.ph) * 16 - e.vx) * dt * 1.6; e.vy += (-34 - e.vy) * dt * 1.2;
        e.x += e.vx * dt; e.y += e.vy * dt;
      }
      for (i = rings.length; i--;) if ((rings[i].age += dt) > 2.6) rings.splice(i, 1);
      ptr.vx *= Math.exp(-dt * 8); ptr.vy *= Math.exp(-dt * 8);
    }

    /* --- WebGL --- */
    var gl, prog = {}, atlasTex, skyTex, sceneTex, fbo, quad, vbuf, maxV = 0, data = null, nv = 0;

    function program(vs, fs, attrs, unis) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) {
        var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn('LanternHero:', gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      });
      attrs.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      var o = { p: p }; unis.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); });
      return o;
    }
    function texture(w, h, src) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      if (src) {
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.generateMipmap(gl.TEXTURE_2D);
      } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, src ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    function initGL() {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
      if (!gl) return false;
      prog.sky = program(VS_FULL, FS_SKY, ['p'], ['res', 'line', 'a', 'b', 'c', 'hill']);
      prog.copy = program(VS_COPY, FS_COPY, ['p'], []);
      prog.sprite = program(VS_SPRITE, FS_SPRITE, ['p', 't', 'c'], ['world']);
      prog.final = program(VS_FULL, FS_FINAL, ['p'], ['res', 'line', 'time', 'px', 'water', 'box', 'opt', 'glass', 'ring']);
      if (!prog.sky || !prog.copy || !prog.sprite || !prog.final) return false;
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      vbuf = gl.createBuffer(); maxV = 0;
      atlasTex = texture(0, 0, makeAtlas(colors));
      fbo = gl.createFramebuffer(); skyTex = sceneTex = null;
      return true;
    }
    function full() {
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0);
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function target(t) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t ? fbo : null);
      if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    }

    // Push one textured quad. Premultiplied color, so alpha 0 means "add light".
    function sprite(x, y, hw, hh, cos, sin, uv, r, g, b, a) {
      var u0 = uv[0] / ATLAS, v0 = uv[1] / ATLAS, u1 = (uv[0] + uv[2]) / ATLAS, v1 = (uv[1] + uv[3]) / ATLAS;
      for (var i = 0; i < 6; i++) {
        var sx = i === 1 || i === 3 || i === 4 ? 1 : -1, sy = i === 2 || i === 4 || i === 5 ? 1 : -1;
        data[nv++] = x + cos * sx * hw - sin * sy * hh; data[nv++] = y + sin * sx * hw + cos * sy * hh;
        data[nv++] = sx < 0 ? u0 : u1; data[nv++] = sy < 0 ? v0 : v1;
        data[nv++] = r; data[nv++] = g; data[nv++] = b; data[nv++] = a;
      }
    }
    function fill() {
      var need = embers.length + 80, i, j, s, l;
      for (i = 0; i < strings.length; i++) need += strings[i].pts.length + strings[i].lanterns.length * 4;
      if (!data || data.length < need * 48) data = new Float32Array(need * 48);
      nv = 0;
      for (i = 0; i < strings.length; i++) {
        s = strings[i];
        var far = s.depth < 0.5, th = 0.7 + s.depth * 1.3, rc = far ? 0.07 : 0.035, ra = far ? 0.7 : 1;
        for (j = 1; j < s.pts.length; j++) {
          var a = s.pts[j - 1], b = s.pts[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
          sprite((a.x + b.x) / 2, (a.y + b.y) / 2, d / 2 + 0.3, th, dx / d, dy / d, UV_LINE, rc * ra, rc * 1.5 * ra, rc * 1.7 * ra, ra);
        }
        for (j = 0; j < s.lanterns.length; j++) {
          l = s.lanterns[j];
          var ex = l.x - l.on.x, ey = l.y - l.on.y, el = Math.hypot(ex, ey) || 1, cos = ey / el, sin = -ex / el;
          var flick = 0.93 + 0.05 * Math.sin(time * 7.3 + l.ph * 5) + 0.04 * Math.sin(time * 12.7 + l.ph * 9);
          if (calm.matches) flick = 0.97;
          var power = l.lit * flick + l.flare, c = colors[l.color], w = mix(c, [1, 0.72, 0.36], 0.5);
          var cell = l.color * 3 + l.kind, q = l.size / BODY, dim = far ? 0.8 : 1, br = (0.2 + 0.8 * Math.min(1.15, power)) * dim;
          var uv = far ? [cell * 170 + 1, 1025, 168, 254] : [cell % 6 * CW + 1, (cell / 6 | 0) * CH + 1, CW - 2, CH - 2];
          var halo = l.size * 4.6, hv = 0.34 * power * (0.55 + 0.45 * l.depth);
          sprite(l.x, l.y, halo, halo, 1, 0, UV_GLOW, w[0] * hv, w[1] * hv, w[2] * hv, 0);
          sprite((l.on.x + l.x) / 2, (l.on.y + l.y) / 2, th * 0.8, el / 2, cos, sin, UV_LINE, 0.04 * ra, 0.05 * ra, 0.06 * ra, ra);
          // art is 340 x 512 with the lantern centered at (170, 200)
          sprite(l.x - sin * 56 * q, l.y + cos * 56 * q, 170 * q, 256 * q, cos, sin, uv, br, br * (0.88 + 0.12 * l.lit), br * (0.88 + 0.12 * l.lit), 1);
          var core = l.size * 1.25, cv = 0.3 * power * dim;
          sprite(l.x - sin * l.size * 0.15, l.y + cos * l.size * 0.15, core, core, 1, 0, UV_GLOW, cv, cv * 0.72, cv * 0.36, 0);
        }
      }
      embers.forEach(function (e) {
        var v = Math.min(1, e.age * 4) * Math.min(1, (e.life - e.age) * 0.9) * (0.7 + 0.3 * Math.sin(time * 9 + e.ph));
        sprite(e.x, e.y, e.r * 1.5, e.r * 1.5, 1, 0, UV_GLOW, v, v * 0.8, v * 0.5, 0);
        sprite(e.x, e.y, e.r * 6, e.r * 6, 1, 0, UV_GLOW, v * 0.5, v * 0.24, v * 0.07, 0);
      });
    }

    /* --- glass panes --- */
    var lenses = [];
    function refresh() {
      var old = lenses; lenses = [];
      [].forEach.call(host.querySelectorAll('[data-glass]'), function (el) {
        var name = el.getAttribute('data-glass'), l = name && lenses.filter(function (o) { return o.name === name; })[0];
        if (!l) {
          l = (name && old.filter(function (o) { return o.name === name; })[0]) || { name: name, p: 0, v: 0, el: null, box: null, move: 0, mv: 0 };
          l.els = []; lenses.push(l);
        }
        l.els.push(el);
      });
      if (lenses.length > MAX_PANES) console.warn('LanternHero: only the first ' + MAX_PANES + ' glass panes are drawn.');
      lenses.length = Math.min(lenses.length, MAX_PANES); calmKey = '';
    }
    function shown(el) { return el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'; }
    // Follow the element's own fade, so a pane never shows up before its label.
    function opacity(el) {
      var o = 1;
      for (; el && el !== host; el = el.parentElement) o *= +getComputedStyle(el).opacity;
      return o;
    }
    function measure(dt) {
      var o = canvas.getBoundingClientRect();
      lenses.forEach(function (l) {
        var el = l.els.filter(shown)[0] || null;
        if (el && el !== l.el) {
          // same group, new element: carry the pane over from where it was
          var r0 = el.getBoundingClientRect(), b = l.box;
          if (b && l.p > 0.05) { l.from = [b[0] - (r0.left - o.left), b[1] - (r0.top - o.top), b[2] - r0.width, b[3] - r0.height]; l.move = 1; l.mv = 0; }
          else l.move = 0;
          l.el = el; l.radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
        }
        var goal = el ? 1 : 0;
        if (calm.matches) { l.p = goal; l.v = 0; l.move = 0; }
        else for (var i = 0; i < 4; i++) {
          var h = dt / 4;
          l.v += ((goal - l.p) * (goal ? 240 : 480) - l.v * (goal ? 25 : 42)) * h; l.p += l.v * h;
          l.mv += (-l.move * 230 - l.mv * 26) * h; l.move += l.mv * h;
        }
        if (!goal && l.p < 0.005) { l.p = l.v = 0; l.el = null; return; }
        if (el) {
          l.fade = opacity(el);
          var r = el.getBoundingClientRect(), f = l.from, m = l.move;
          l.box = [r.left - o.left, r.top - o.top, r.width, r.height];
          if (f && m) l.box = l.box.map(function (v, i) { return v + f[i] * m; });
        }
      });
    }

    function draw() {
      if (!gl || !sceneTex) return;
      fill();
      gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
      target(sceneTex);
      gl.useProgram(prog.copy.p); gl.bindTexture(gl.TEXTURE_2D, skyTex); full();
      gl.useProgram(prog.sprite.p); gl.uniform2f(prog.sprite.world, WW, HH); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbuf);
      if (data.length > maxV) { maxV = data.length; gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); }
      else gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, nv));
      for (var a = 0; a < 3; a++) gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 8); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
      gl.drawArrays(gl.TRIANGLES, 0, nv / 8);
      gl.disable(gl.BLEND);

      target(null);
      var f = prog.final, G = cfg.glass, box = new Float32Array(MAX_PANES * 4), opt = new Float32Array(MAX_PANES * 4), ring = new Float32Array(12);
      lenses.forEach(function (l, i) {
        if (l.p <= 0 || !l.box) return;
        var b = l.box, s = 0.95 + 0.05 * l.p, hw = b[2] / 2 * s * dpr, hh = b[3] / 2 * s * dpr, half = Math.min(hw, hh);
        box.set([(b[0] + b[2] / 2) * dpr, canvas.height - (b[1] + b[3] / 2) * dpr, hw, hh], i * 4);
        var bez = Math.min(G.bezel * dpr, half);
        opt.set([Math.min(l.radius * dpr, half), l.p * l.fade, bez, G.thickness * dpr * bez / (G.bezel * dpr)], i * 4);
      });
      for (var i = 0; i < 4; i++) ring.set(rings[i] ? [rings[i].x * dpr, canvas.height - rings[i].y * dpr, rings[i].age] : [0, 0, -1], i * 3);
      gl.useProgram(f.p); gl.bindTexture(gl.TEXTURE_2D, sceneTex);
      gl.uniform2f(f.res, canvas.width, canvas.height); gl.uniform1f(f.line, cfg.waterline); gl.uniform1f(f.time, time); gl.uniform1f(f.px, dpr);
      gl.uniform3fv(f.water, rgb(cfg.water)); gl.uniform4fv(f.box, box); gl.uniform4fv(f.opt, opt); gl.uniform3fv(f.ring, ring);
      gl.uniform4f(f.glass, G.ior, G.dispersion, G.frost, G.tint);
      full();
    }

    function resize() {
      var w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      var rebuild = Math.abs(w - W) > 1 || Math.abs(h - H) > 90;             // ignore a phone's address bar
      W = w; H = h; dpr = Math.min(global.devicePixelRatio || 1, cfg.maxDpr);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      k = clamp(H / 900, 0.62, 2); WW = W / k; HH = H / k;
      if (rebuild) {
        var lit = lanterns.length && lanterns[0].lit > 0.5; build();
        if (lit || (calm.matches && litGoal)) lanterns.forEach(function (l) { l.lit = 1; });
      }
      if (gl) {
        if (skyTex) { gl.deleteTexture(skyTex); gl.deleteTexture(sceneTex); }
        skyTex = texture(canvas.width, canvas.height); sceneTex = texture(canvas.width, canvas.height);
        gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); target(skyTex);
        gl.useProgram(prog.sky.p); gl.uniform2f(prog.sky.res, canvas.width, canvas.height); gl.uniform1f(prog.sky.line, cfg.waterline);
        gl.uniform3fv(prog.sky.a, sky[0]); gl.uniform3fv(prog.sky.b, sky[1]); gl.uniform3fv(prog.sky.c, sky[2]); gl.uniform3fv(prog.sky.hill, rgb(cfg.hills));
        full(); target(null);
      }
      calmKey = ''; measure(0); draw();
    }

    /* --- pointer --- */
    function at(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; }
    function onMove(e) {
      if (calm.matches) return;
      var p = at(e), now = performance.now(), dt = Math.max(8, now - ptr.t) / 1000;
      if (dt < 0.12) {
        ptr.vx += (clamp((p.x - ptr.x) / dt, -1600, 1600) - ptr.vx) * 0.4; ptr.vy += (clamp((p.y - ptr.y) / dt, -1600, 1600) - ptr.vy) * 0.4;
        lanterns.forEach(function (l) {
          var d = Math.hypot(l.x - p.x, l.y - p.y), R = l.size * 1.5 + 40;
          if (d < R) { var f = Math.pow(1 - d / R, 2) * STEP * 0.32 * (0.4 + 0.6 * l.depth); l.px -= ptr.vx * f; l.py -= ptr.vy * f * 0.4; }
        });
      }
      ptr.x = p.x; ptr.y = p.y; ptr.t = now;
    }
    function onDown(e) {
      if (calm.matches || e.target.closest('a,button,input,select,textarea,label,[data-glass]')) return;
      var p = at(e), hit = null;
      lanterns.forEach(function (l) { if (Math.hypot(l.x - p.x, l.y - p.y) < l.size * 1.15) hit = l; });
      if (hit) {
        hit.flare = 0.9; hit.px -= (hit.x < p.x ? -1 : 1) * hit.size * 0.09;
        for (var i = 0; i < 9; i++) ember(hit, true);
      } else if (p.y > cfg.waterline * HH) {
        rings.push({ x: p.x * k, y: p.y * k, age: 0 }); if (rings.length > 4) rings.shift();
      } else lanterns.forEach(function (l) {
        var d = Math.hypot(l.x - p.x, l.y - p.y); if (d < 260) l.px -= (l.x < p.x ? -1 : 1) * (1 - d / 260) * 4;
      });
    }

    /* --- loop --- */
    function step(dt) {
      if (calm.matches) {
        // nothing moves; redraw only when a pane opens, closes or shifts
        lanterns.forEach(function (l) { l.lit = litGoal ? 1 : 0; l.flare = 0; }); embers.length = rings.length = 0;
        measure(0);
        var key = litGoal + JSON.stringify(lenses.map(function (l) { return l.p && [l.box, l.fade]; }));
        if (key !== calmKey) { calmKey = key; draw(); }
        return;
      }
      advance(dt); measure(dt); draw();
    }
    function frame(now) { var dt = clamp((now - prev) / 1000, 0.001, 0.05); prev = now; step(dt); raf = requestAnimationFrame(frame); }
    function run() {
      cancelAnimationFrame(raf); raf = 0;
      if (!dead && seen && gl && !cfg.manual) { prev = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function start() { var ok = initGL(); if (!ok) gl = null; host.classList.toggle('lh--no-gl', !ok); W = 0; resize(); run(); }
    function onLost(e) { e.preventDefault(); gl = null; host.classList.add('lh--no-gl'); run(); }

    refresh();
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', start);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerdown', onDown);
    var ro = new ResizeObserver(function () { if (host.clientWidth !== W || host.clientHeight !== H) resize(); });
    var io = new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; run(); });
    start(); ro.observe(host); io.observe(host);

    return {
      canvas: canvas,
      step: step,
      refresh: refresh,
      setLit: function (on) { litGoal = !!on; litAt = time; },
      isLit: function () { return litGoal; },
      destroy: function () {
        dead = true; run(); ro.disconnect(); io.disconnect();
        host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', start);
        var x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
        canvas.remove(); host.classList.remove('lh', 'lh--no-gl'); host.style.removeProperty('--lh-fallback');
      }
    };
  }

  var api = { create: create, defaults: DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.LanternHero = api;
})(typeof window !== 'undefined' ? window : this);
