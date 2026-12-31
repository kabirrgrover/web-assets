/*
 * pocket-widgets: six small, fully working interface cards as Web Components.
 * No dependencies, no network calls, no storage, no tracking. MIT.
 *
 *   <daily-rhythm>  <now-spinning>  <boarding-pass>
 *   <share-project>  <profile-menu>  <design-huddle>
 *
 * Give any of them your own content with `element.data = { ... }`.
 * All text from `data` is escaped before it reaches the page.
 */
(() => {
  'use strict';

  /* ---------- shared helpers ---------- */

  const SETTLE = 'cubic-bezier(.22,.8,.2,1)';
  const SWAP = 'cubic-bezier(.4,0,.2,1)';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ms = (n) => (calm.matches ? 0 : n);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const pad = (n) => String(n).padStart(2, '0');
  const clock = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Icon shapes follow Lucide (ISC licence).
  const ICONS = {
    play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="3.5"/>',
    flip: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    next: '<path d="m9 18 6-6-6-6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
    team: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4.2a4 4 0 0 1 0 7.6M22 21a7 7 0 0 0-4-6.3"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/>',
    tune: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
    help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9.2a2.9 2.9 0 0 1 5.6.9c0 1.9-2.8 2.4-2.8 4"/><path d="M12 17.4h.01"/>',
    mic: '<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5"/>',
    micOff: '<path d="m3 3 18 18"/><path d="M9 9v3a3 3 0 0 0 4.6 2.5M15 10.500V5.500a3 3 0 0 0-5.7-1.3"/><path d="M5 11a7 7 0 0 0 11.5 5.300M19 11a7 7 0 0 1-.6 2.900M12 18v3.5"/>',
    hand: '<path d="M18 11V6.500a2 2 0 0 0-4 0V11M14 10V4.500a2 2 0 0 0-4 0V10M10 10.500V6.500a2 2 0 0 0-4 0V14"/><path d="M18 9a2 2 0 0 1 4 0v5a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.300l-3.4-3.500a2 2 0 0 1 2.9-2.800L7 15"/>',
    plane: '<path d="M2 12h20M13 12 8 4M13 12l-5 8M5 12 3 9M5 12l-2 3"/>',
  };
  const icon = (name, size = 20) => `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  // Small flat portraits, so the set ships with no image files.
  const LOOKS = [
    { bg: '#FFD9C7', skin: '#B97850', hair: '#2B1B15', top: '#D8431C', back: 'M10.5 19c-1-11 4-14 9.5-14s10.5 3 9.5 14v7h-19z', front: 'M12.5 16c1-6 4-7.5 8-7.5 3.5 0 6.5 2 7 7.5-5 0-8-1.5-10-4-1 2-2.5 3.5-5 4z' },
    { bg: '#CFE3FF', skin: '#F0C4A2', hair: '#A8552B', top: '#1C4E9C', back: '', front: 'M12 16c-1-7 3-10 8.5-10S29 9 28 16c-1-3-2-4.5-3.5-5.5-3 1-7 1-9.5 0C13.5 12 13 13.5 12 16z' },
    { bg: '#FFE48A', skin: '#7C4A30', hair: '#17110F', top: '#17181C', back: 'M20 3.500a5 5 0 1 1 0 9 5 5 0 0 1 0-9z', front: 'M12.5 15.500c0-6 3-8 7.5-8s7.5 2 7.5 8c-2-3-4-4-7.5-4s-5.5 1-7.5 4z' },
    { bg: '#CDEFD9', skin: '#DDA07A', hair: '#3A2A20', top: '#0B7F55', back: 'M11 14a5 5 0 0 1 4-7.5 6 6 0 0 1 10 0A5 5 0 0 1 29 14l-1 4H12z', front: 'M12.5 14.500c1-3 3-4.5 7.5-4.500s6.5 1.5 7.5 4.500c-3-1.5-5-2-7.5-2s-4.5.5-7.5 2z' },
    { bg: '#E3E1DA', skin: '#F3D2B8', hair: '#D9B36A', top: '#5B5F6A', back: 'M11 18c-1-10 4-13 9-13s10 3 9 13l1.5 11h-21z', front: 'M12.5 17c0-6 2.5-8.5 7.5-8.500s7.5 2.5 7.5 8.500c-1.5-3.5-3-5.5-4.5-6-2 2.5-6 4.5-10.5 6z' },
  ];
  const portrait = (i) => {
    const l = LOOKS[((i % LOOKS.length) + LOOKS.length) % LOOKS.length];
    return `<svg class="portrait" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="${l.bg}"/>${l.back ? `<path d="${l.back}" fill="${l.hair}"/>` : ''}<path d="M5 41c0-9 6-12.5 15-12.500S35 32 35 41z" fill="${l.top}"/><rect x="17" y="21" width="6" height="10" rx="3" fill="${l.skin}"/><ellipse cx="20" cy="17.5" rx="7.2" ry="8.2" fill="${l.skin}"/><path d="${l.front}" fill="${l.hair}"/></svg>`;
  };

  // Swap one line of text for another without moving anything around it.
  const roll = (el, text) => {
    if (el.dataset.value === String(text)) return;
    el.dataset.value = text;
    const old = [...el.children];
    const next = document.createElement('span');
    next.textContent = text;
    el.append(next);
    old.forEach((o, i) => {
      if (i < old.length - 1) return o.remove();
      o.setAttribute('aria-hidden', 'true');
      o.animate([{ transform: 'none' }, { transform: 'translateY(-105%)' }], { duration: ms(260), easing: SWAP, fill: 'forwards' }).finished.then(() => o.remove(), () => o.remove());
      return undefined;
    });
    if (old.length) next.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: ms(260), easing: SWAP });
  };
  const rolled = (text, cls = '') => `<span class="roll ${cls}" data-value="${esc(text)}"><span>${esc(text)}</span></span>`;

  // Move elements between two layouts, starting from wherever they are right now.
  const flip = (els, change, duration = 560) => {
    const from = els.map((e) => e.getBoundingClientRect());
    els.forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
    change();
    els.forEach((e, i) => {
      const to = e.getBoundingClientRect();
      if (!to.width || !from[i].width) return;
      e.animate(
        [{ transformOrigin: '0 0', transform: `translate(${from[i].left - to.left}px,${from[i].top - to.top}px) scale(${from[i].width / to.width},${from[i].height / to.height})` }, { transformOrigin: '0 0', transform: 'none' }],
        { duration: ms(duration), delay: ms(i * 35), easing: SETTLE, fill: 'backwards' },
      );
    });
  };

  // Slide between panels. Hidden panels are inert, so focus can never land inside them.
  const showPanel = (panels, name, dir = 1) => {
    panels.forEach((p) => {
      const on = p.dataset.panel === name;
      if (on === !p.inert) return;
      p.inert = !on;
      p.getAnimations().forEach((a) => a.cancel());
      p.style.visibility = 'visible';
      const away = { opacity: 0, transform: `translateX(${(on ? 1 : -1) * dir * 28}px)` };
      const here = { opacity: 1, transform: 'none' };
      const run = p.animate(on ? [away, here] : [here, away], { duration: ms(on ? 420 : 180), easing: SETTLE });
      if (!on) run.finished.then(() => { if (p.inert) p.style.visibility = 'hidden'; }, () => {});
    });
  };

  const BASE = `
    :host{display:block;width:100%;max-width:380px;--ink:#17181C;--soft:#62656E;--line:#E6E6E3;--fill:#F3F3F0;--accent:#0A6CFF;--on:#fff}
    :host([hidden]){display:none}
    *{box-sizing:border-box;margin:0}
    .card{position:relative;display:flex;flex-direction:column;height:520px;padding:24px;overflow:hidden;border-radius:32px;background:#fff;color:var(--ink);
      font:500 15px/1.35 var(--pw-font,Inter,ui-sans-serif,system-ui,sans-serif);letter-spacing:-.011em;-webkit-font-smoothing:antialiased;
      box-shadow:0 1px 2px rgb(23 24 28/.05),0 18px 40px -18px rgb(23 24 28/.18)}
    h2,h3{font-size:20px;line-height:1.2;font-weight:600;letter-spacing:-.022em}
    .soft{color:var(--soft)}.small{font-size:13.5px}.big{font-size:46px;line-height:1.05;font-weight:600;letter-spacing:-.045em;font-variant-numeric:tabular-nums;margin-right:4px}
    .num{font-variant-numeric:tabular-nums}.row{display:flex;align-items:center;gap:12px}.grow{flex:1;min-width:0}.icon{display:block;flex:none}
    button,input,select{font:inherit;letter-spacing:inherit;color:inherit}
    button{border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    button:disabled{cursor:default;opacity:.38}
    .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;padding:0 20px;border-radius:16px;background:var(--accent);color:var(--on);font-weight:600;transition:transform .12s ${SWAP},background-color .2s}
    .btn.quiet{background:var(--fill);color:var(--ink)}.btn.square{width:48px;padding:0;flex:none}
    .btn:active:not(:disabled){transform:scale(.97)}
    :focus-visible{outline:2.5px solid var(--ink);outline-offset:2px}
    .roll{display:inline-grid;overflow:hidden;vertical-align:bottom}.roll>*{grid-area:1/1;white-space:nowrap}
    .panels{position:relative;flex:1;min-height:0}.panels>*{position:absolute;inset:0;display:flex;flex-direction:column}.panels>[inert]{visibility:hidden}
    .portrait{display:block;width:100%;height:100%;border-radius:50%}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}`;

  class Widget extends HTMLElement {
    get data() { return this.#data ??= this.constructor.defaults(); }
    set data(value) {
      this.#data = { ...this.constructor.defaults(), ...value };
      if (this.shadowRoot) this.#mount();
    }
    connectedCallback() {
      if (!this.shadowRoot) { this.attachShadow({ mode: 'open' }); this.#mount(); }
    }
    disconnectedCallback() { this.stop(); }
    $(selector) { return this.shadowRoot.querySelector(selector); }
    $$(selector) { return [...this.shadowRoot.querySelectorAll(selector)]; }
    emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true })); }
    stop() {} // timers and frames end here
    #data;
    #mount() {
      this.stop();
      this.shadowRoot.innerHTML = `<style>${BASE}${this.constructor.css}</style>${this.view(this.data)}`;
      this.setup(this.data);
    }
  }

  /* ---------- 1. daily-rhythm ---------- */

  class DailyRhythm extends Widget {
    static defaults() {
      return { water: 1.25, waterGoal: 2.5, serving: 0.25, moveGoal: 45, moves: [0, 12, 4, 0, 0, 8, 0, 0, 0, 0, 0, 0], firstHour: 7, hour: 8, breaths: 4 };
    }
    static css = `
      :host{--accent:#0A6CFF}
      .tabs{position:relative;display:grid;grid-template-columns:repeat(3,1fr);margin:18px 0 22px;padding:4px;border-radius:16px;background:var(--fill)}
      .tabs button{position:relative;height:44px;font-weight:600;color:var(--soft);transition:color .2s}.tabs [aria-selected=true]{color:var(--ink)}
      .thumb{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/3);border-radius:12px;background:#fff;box-shadow:0 1px 3px rgb(23 24 28/.14);transition:transform .42s ${SETTLE}}
      .art{flex:1;min-height:0;display:grid;place-items:center}.foot{display:flex;gap:10px;margin-top:18px}
      .bars{display:grid;grid-template-columns:repeat(12,1fr);gap:4px;width:100%;height:158px}
      .bars label{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:8px;cursor:pointer;border-radius:8px}
      .bars i{display:block;min-height:6px;border-radius:7px;background:#D5D6D3;transition:height .55s ${SETTLE},background-color .2s}
      .bars small{height:16px;text-align:center;font-size:13px;color:var(--soft);font-variant-numeric:tabular-nums}
      .bars input{position:absolute;opacity:0;inset:0}.bars input:checked~i{background:var(--accent)}.bars input:checked~small{color:var(--ink);font-weight:600}
      .bars label:has(:focus-visible){outline:2.5px solid var(--ink);outline-offset:2px}
      .liquid{transition:transform .8s ${SETTLE}}.wave{animation:drift 3.6s linear infinite}@keyframes drift{to{transform:translateX(-80px)}}
      .flower{position:relative;display:grid;place-items:center}.flower .say{position:absolute;color:#fff;font-weight:600;text-align:center}`;

    view(d) {
      const tab = (id, label, on) => `<button role="tab" id="t-${id}" aria-controls="p-${id}" aria-selected="${on}" tabindex="${on ? 0 : -1}" data-tab="${id}">${label}</button>`;
      const petals = [...Array(8)].map((_, i) => `<ellipse class="petal" cx="100" cy="62" rx="25" ry="38" fill="${i % 2 ? '#0A6CFF' : '#4C96FF'}" transform="rotate(${i * 45} 100 100)"/>`).join('');
      return `<section class="card" aria-label="Daily rhythm">
        <div class="row"><h2 class="grow">Daily rhythm</h2><span class="soft small">${new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date())}</span></div>
        <div class="tabs" role="tablist" aria-label="Routine"><span class="thumb"></span>${tab('move', 'Move', false)}${tab('water', 'Water', true)}${tab('breathe', 'Breathe', false)}</div>
        <div class="panels">
          <div data-panel="move" id="p-move" role="tabpanel" aria-labelledby="t-move" inert>
            <div><span class="big">${rolled('0', 'move-total')}</span> <span class="soft">of ${esc(d.moveGoal)} min</span></div>
            <div class="art"><div class="bars" role="radiogroup" aria-label="Hour of the walk"></div></div>
            <div class="foot"><button class="btn quiet square" data-do="move-undo" aria-label="Undo last walk" disabled>${icon('undo')}</button><button class="btn grow" data-do="move-add">Log a 10 min walk</button></div>
          </div>
          <div data-panel="water" id="p-water" role="tabpanel" aria-labelledby="t-water">
            <div><span class="big">${rolled('0', 'water-total')}</span> <span class="soft">of ${esc(d.waterGoal)} L</span></div>
            <div class="art"><svg width="150" height="172" viewBox="0 0 150 172" role="img" aria-label="Glass of water">
              <defs><clipPath id="glass"><path d="M14 8h122l-11 146a12 12 0 0 1-12 11H37a12 12 0 0 1-12-11z"/></clipPath></defs>
              <g clip-path="url(#glass)"><rect width="150" height="172" fill="#EEF4FF"/><g class="liquid"><path class="wave" d="M0 6q20-10 40 0t40 0 40 0 40 0 40 0 40 0v180H0z" fill="#0A6CFF"/></g></g>
              <path d="M14 8h122l-11 146a12 12 0 0 1-12 11H37a12 12 0 0 1-12-11z" fill="none" stroke="#17181C" stroke-width="3" stroke-linejoin="round"/></svg></div>
            <div class="foot"><button class="btn quiet square" data-do="water-undo" aria-label="Undo last glass" disabled>${icon('undo')}</button><button class="btn grow" data-do="water-add">Add ${Math.round(d.serving * 1000)} ml</button></div>
          </div>
          <div data-panel="breathe" id="p-breathe" role="tabpanel" aria-labelledby="t-breathe" inert>
            <div class="art"><div class="flower"><svg width="236" height="236" viewBox="0 0 200 200" aria-hidden="true"><g class="bloom">${petals}<circle cx="100" cy="100" r="34" fill="#0A6CFF"/></g></svg>
              <div class="say" aria-live="polite">${rolled('Ready', 'cue')}</div></div></div>
            <p class="soft small cycle" style="text-align:center">${esc(d.breaths)} slow breaths, about a minute</p>
            <div class="foot"><button class="btn grow" data-do="breathe">${rolled('Start breathing', 'go')}</button></div>
          </div>
        </div></section>`;
    }

    setup(d) {
      let { water } = d;
      const moves = [...d.moves];
      const walks = [];
      let glasses = 0;
      const order = ['move', 'water', 'breathe'];
      let current = 'water';

      this.$('.bars').innerHTML = moves.map((_, i) => `<label><input type="radio" name="hour" value="${i}" aria-label="${(d.firstHour + i) % 24}:00" ${i === d.hour ? 'checked' : ''}><i></i><small aria-hidden="true">${i % 2 ? '' : (d.firstHour + i) % 24}</small></label>`).join('');
      const drawMoves = () => {
        const peak = Math.max(30, ...moves);
        this.$$('.bars i').forEach((bar, i) => { bar.style.height = `${(moves[i] / peak) * 130}px`; });
        roll(this.$('.move-total'), moves.reduce((a, b) => a + b, 0));
        this.$('[data-do=move-undo]').disabled = !walks.length;
      };
      const drawWater = () => {
        this.$('.liquid').style.transform = `translateY(${166 - clamp(water / d.waterGoal, 0, 1) * 142}px)`;
        roll(this.$('.water-total'), String(Math.round(water * 100) / 100));
        this.$('[data-do=water-undo]').disabled = !glasses;
      };
      const open = (name) => {
        const dir = order.indexOf(name) > order.indexOf(current) ? 1 : -1;
        if (name !== 'breathe') this.stop();
        current = name;
        this.$$('[role=tab]').forEach((t) => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
        this.$('.thumb').style.transform = `translateX(${order.indexOf(name) * 100}%)`;
        showPanel(this.$$('[data-panel]'), name, dir);
      };

      const bloom = this.$('.bloom');
      const setBloom = (k) => bloom.setAttribute('transform', `translate(100 100) scale(${k}) translate(-100 -100)`);
      const PHASES = [['Breathe in', 4], ['Hold', 4], ['Breathe out', 6]];
      const LENGTH = 14;
      const breathe = (start) => {
        const t = (performance.now() - start) / 1000;
        const cycle = Math.floor(t / LENGTH);
        if (cycle >= d.breaths) { this.stop(); roll(this.$('.cue'), 'Done'); this.emit('breathe-done', { breaths: d.breaths }); return; }
        let into = t % LENGTH; let phase = 0;
        while (into >= PHASES[phase][1]) { into -= PHASES[phase][1]; phase += 1; }
        const p = into / PHASES[phase][1]; const e = p * p * (3 - 2 * p);
        if (!calm.matches) setBloom([0.62 + 0.38 * e, 1, 1 - 0.38 * e][phase]);
        roll(this.$('.cue'), PHASES[phase][0]);
        this.$('.cycle').textContent = `Breath ${cycle + 1} of ${d.breaths}`;
        this.frame = requestAnimationFrame(() => breathe(start));
      };
      this.stop = () => {
        if (!this.frame) return;
        cancelAnimationFrame(this.frame); this.frame = 0;
        setBloom(0.62); roll(this.$('.cue'), 'Ready'); roll(this.$('.go'), 'Start breathing');
        this.$('.cycle').textContent = `${d.breaths} slow breaths, about a minute`;
      };

      const actions = {
        'water-add': () => { water += d.serving; glasses += 1; drawWater(); this.emit('water-change', { litres: water }); },
        'water-undo': () => { water -= d.serving; glasses -= 1; drawWater(); this.emit('water-change', { litres: water }); },
        'move-add': () => { const i = Number(this.$('.bars input:checked').value); moves[i] += 10; walks.push(i); drawMoves(); this.emit('move-change', { minutes: [...moves] }); },
        'move-undo': () => { moves[walks.pop()] -= 10; drawMoves(); this.emit('move-change', { minutes: [...moves] }); },
        breathe: () => { if (this.frame) this.stop(); else { roll(this.$('.go'), 'Stop'); breathe(performance.now()); } },
      };
      this.$$('[data-do]').forEach((b) => b.addEventListener('click', () => actions[b.dataset.do]()));
      this.$$('[role=tab]').forEach((t) => t.addEventListener('click', () => open(t.dataset.tab)));
      this.$('[role=tablist]').addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const name = order[(order.indexOf(current) + step + 3) % 3];
        open(name); this.$(`[data-tab=${name}]`).focus();
      });
      this.$('.thumb').style.transform = 'translateX(100%)';
      setBloom(0.62); drawMoves(); drawWater();
    }
  }

  /* ---------- 2. now-spinning ---------- */

  class NowSpinning extends Widget {
    static defaults() {
      return { artist: 'Ines Vale', album: 'Harbour Lights', sides: [{ name: 'A', title: 'Low Tide', seconds: 214 }, { name: 'B', title: 'Night Bus', seconds: 187 }] };
    }
    static css = `
      :host{--accent:#E8410F}
      .stage{position:relative;flex:none;height:252px;margin:-24px -24px 22px;background:#F1EFEA;overflow:hidden}
      .deck{position:absolute;top:0;left:50%;width:380px;height:100%;margin-left:-190px}
      .disc,.sleeve{position:absolute;top:20px;left:84px;width:212px;height:212px;transition:transform .7s ${SETTLE}}
      .disc{border-radius:50%;touch-action:none;cursor:grab}.disc:active{cursor:grabbing}.disc svg{display:block;width:100%;height:100%}
      .sleeve{border-radius:6px;overflow:hidden;box-shadow:0 10px 24px -10px rgb(23 24 28/.4)}.sleeve svg{position:absolute;inset:0;width:100%;height:100%;transition:opacity .3s}
      .open .disc{transform:translateX(26px)}.open .sleeve{transform:translateX(-166px)}
      .arm{position:absolute;left:333px;top:18px;width:24px;height:166px;transform-origin:12px 14px;transition:transform .6s ${SETTLE}}
      .wave{position:relative;display:flex;align-items:center;gap:2px;height:48px;margin:20px 0 6px;cursor:pointer;touch-action:none;border-radius:8px}
      .wave i{flex:1;border-radius:2px;background:#D8D7D2}.wave i.on{background:var(--accent)}
      .foot{margin-top:auto}.play{border-radius:50%;width:56px!important;height:56px}`;

    view(d) {
      const grooves = [94, 86, 78, 70, 62, 54, 46].map((r) => `<circle cx="106" cy="106" r="${r}" fill="none" stroke="#34353B" stroke-width="1"/>`).join('');
      return `<section class="card" aria-label="Now spinning">
        <div class="stage"><div class="deck">
          <div class="disc"><svg viewBox="0 0 212 212" aria-hidden="true"><circle cx="106" cy="106" r="106" fill="#17181C"/>${grooves}
            <path d="M106 8a98 98 0 0 1 60 21L140 62a56 56 0 0 0-34-11zM106 204a98 98 0 0 1-60-21l26-33a56 56 0 0 0 34 11z" fill="#292A30"/>
            <circle class="label" cx="106" cy="106" r="36" fill="#E8410F"/><path d="M106 74v14" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="106" cy="106" r="4.5" fill="#F1EFEA"/></svg></div>
          <div class="sleeve" aria-hidden="true">
            <svg viewBox="0 0 212 212"><rect width="212" height="212" fill="#F6B58E"/><circle cx="140" cy="92" r="46" fill="#E8410F"/><path d="M0 118h212v94H0z" fill="#17364A"/><path d="M96 134h88M108 150h64M118 166h44M128 182h24" stroke="#E8410F" stroke-width="6" stroke-linecap="round"/><path d="M22 118l16-44 16 44z" fill="#17181C"/></svg>
            <svg class="b" viewBox="0 0 212 212" style="opacity:0"><rect width="212" height="212" fill="#17364A"/><rect x="26" y="96" width="160" height="70" rx="14" fill="#E8410F"/><path d="M40 110h28v24H40zM76 110h28v24H76zM112 110h28v24h-28zM148 110h24v24h-24z" fill="#F6E3C4"/><circle cx="62" cy="168" r="13" fill="#17181C"/><circle cx="150" cy="168" r="13" fill="#17181C"/><circle cx="164" cy="44" r="16" fill="#F6E3C4"/></svg></div>
          <svg class="arm" viewBox="0 0 24 166" aria-hidden="true"><path d="M12 14v116l-3 14" stroke="#8B8D94" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="3" y="138" width="11" height="20" rx="3" fill="#17181C" transform="rotate(12 9 148)"/><circle cx="12" cy="14" r="11" fill="#17181C"/><circle cx="12" cy="14" r="4" fill="#8B8D94"/></svg>
        </div></div>
        <h2>${rolled(d.sides[0].title, 'title')}</h2><p class="soft">${esc(d.artist)}, ${esc(d.album)}</p>
        <div class="wave" role="slider" tabindex="0" aria-label="Position in track" aria-valuemin="0"></div>
        <div class="row small num soft"><span class="now grow">0:00</span><span class="left"></span></div>
        <div class="row foot"><button class="btn square play" aria-label="Play">${icon('play', 24)}</button><span class="grow soft small hint">Press play, then drag the record</span><button class="btn quiet side" aria-label="Turn the record over">${icon('flip', 18)}<span>Side ${rolled(d.sides[0].name, 'side-name')}</span></button></div>
      </section>`;
    }

    setup(d) {
      const deck = this.$('.deck'); const disc = this.$('.disc'); const vinyl = disc.querySelector('svg'); const wave = this.$('.wave'); const arm = this.$('.arm'); const play = this.$('.play');
      const BARS = 56; const TURN = 200; // 33⅓ rpm is 200 degrees a second
      let side = 0; let time = 0; let angle = 0; let playing = false; let last = 0; let grab = null;
      const track = () => d.sides[side];

      const shape = () => {
        let seed = 7 + side * 31;
        const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        wave.innerHTML = [...Array(BARS)].map((_, i) => `<i style="height:${Math.round(8 + 34 * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.31 + side))) * (0.45 + 0.55 * rnd()))}px"></i>`).join('');
      };
      const draw = () => {
        const p = time / track().seconds;
        vinyl.style.transform = `rotate(${angle}deg)`;
        [...wave.children].forEach((b, i) => b.classList.toggle('on', i / BARS < p));
        this.$('.now').textContent = clock(time); this.$('.left').textContent = `-${clock(Math.ceil(track().seconds - time))}`;
        wave.setAttribute('aria-valuemax', track().seconds); wave.setAttribute('aria-valuenow', Math.round(time)); wave.setAttribute('aria-valuetext', `${clock(time)} of ${clock(track().seconds)}`);
        arm.style.transform = `rotate(${playing || grab ? 20 + 20 * p : 0}deg)`;
      };
      const tick = (now) => {
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        if (!grab) { time += dt; if (!calm.matches) angle += dt * TURN; }
        if (time >= track().seconds) { time = 0; setPlaying(false); return; }
        draw(); this.frame = requestAnimationFrame(tick);
      };
      const setPlaying = (on) => {
        cancelAnimationFrame(this.frame); playing = on;
        play.innerHTML = icon(on ? 'pause' : 'play', 24); play.setAttribute('aria-label', on ? 'Pause' : 'Play');
        if (on) { deck.classList.add('open'); this.$('.hint').textContent = 'Drag the record to scrub'; last = performance.now(); this.frame = requestAnimationFrame(tick); }
        draw(); this.emit('spin-change', { playing: on, side: track().name, seconds: time });
      };
      this.stop = () => { if (playing) setPlaying(false); };
      const seek = (t) => { time = clamp(t, 0, track().seconds - 0.5); draw(); };

      play.addEventListener('click', () => setPlaying(!playing));
      const degrees = (e) => { const r = disc.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI; };
      disc.addEventListener('pointerdown', (e) => { if (!deck.classList.contains('open')) return; disc.setPointerCapture(e.pointerId); grab = { at: degrees(e) }; draw(); });
      disc.addEventListener('pointermove', (e) => {
        if (!grab) return;
        const at = degrees(e); const step = ((at - grab.at + 540) % 360) - 180; // unwrap across the ±180 seam
        grab.at = at; angle += step; seek(time + step / 24); // one turn moves 15 seconds
      });
      const release = () => { if (grab) { grab = null; draw(); } };
      disc.addEventListener('pointerup', release); disc.addEventListener('pointercancel', release);

      const fromPointer = (e) => { const r = wave.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * track().seconds); };
      wave.addEventListener('pointerdown', (e) => { wave.setPointerCapture(e.pointerId); fromPointer(e); });
      wave.addEventListener('pointermove', (e) => { if (wave.hasPointerCapture(e.pointerId)) fromPointer(e); });
      wave.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 }[e.key];
        if (step) seek(time + step); else if (e.key === 'Home') seek(0); else if (e.key === 'End') seek(track().seconds); else return;
        e.preventDefault();
      });

      this.$('.side').addEventListener('click', () => {
        side = (side + 1) % d.sides.length; time = 0;
        const show = () => { this.$('.label').setAttribute('fill', side % 2 ? '#F6B58E' : '#E8410F'); };
        disc.getAnimations().filter((a) => a.id === 'turn').forEach((a) => a.cancel());
        disc.animate([{ scale: '1 1' }, { scale: '0 1' }, { scale: '1 1' }], { id: 'turn', duration: ms(560), easing: SWAP });
        setTimeout(show, ms(280));
        this.$('.sleeve .b').style.opacity = side % 2; roll(this.$('.title'), track().title); roll(this.$('.side-name'), track().name);
        shape(); draw(); this.emit('spin-change', { playing, side: track().name, seconds: 0 });
      });
      shape(); draw();
    }
  }

  /* ---------- 3. boarding-pass ---------- */

  class BoardingPass extends Widget {
    static defaults() {
      return {
        passenger: 'Mara Lindqvist', flight: 'NV 214', from: 'JFK', fromCity: 'New York', to: 'LIS', toCity: 'Lisbon', departs: '18:40', arrives: '06:35', nextDay: true, length: '6h 55m', boards: '18:05', gate: 'B22',
        seat: '14C', rows: [11, 12, 13, 14, 15, 16], taken: ['11A', '11B', '11E', '12C', '12D', '13A', '13B', '13F', '14B', '14D', '15C', '15E', '15F', '16B'], extraRow: 12, extraPrice: '$38',
      };
    }
    static css = `
      :host{--accent:#D3154F}
      .card{padding:0;background:none;box-shadow:none;overflow:visible;filter:drop-shadow(0 14px 18px rgb(23 24 28/.13))}
      .body,.stub{--r:11px;padding:24px;position:relative}
      .body{flex:1;min-height:0;display:flex;flex-direction:column;background:#fff;border-radius:32px 32px 0 0;-webkit-mask:radial-gradient(circle var(--r) at 0 100%,#0000 98%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle var(--r) at 100% 100%,#0000 98%,#000) 100% 0/51% 100% no-repeat;mask:radial-gradient(circle var(--r) at 0 100%,#0000 98%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle var(--r) at 100% 100%,#0000 98%,#000) 100% 0/51% 100% no-repeat}
      .stub{height:128px;display:flex;gap:20px;align-items:center;color:#fff;background:var(--accent);border-radius:0 0 32px 32px;-webkit-mask:radial-gradient(circle var(--r) at 0 0,#0000 98%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle var(--r) at 100% 0,#0000 98%,#000) 100% 0/51% 100% no-repeat;mask:radial-gradient(circle var(--r) at 0 0,#0000 98%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle var(--r) at 100% 0,#0000 98%,#000) 100% 0/51% 100% no-repeat}
      .stub::before{content:"";position:absolute;top:-1px;left:20px;right:20px;border-top:2px dashed #fff}
      .stub dt,.facts dt{font-size:13.500px}.facts dt{color:var(--soft)}.stub dd,.facts dd{font-weight:600}
      .stub .seat{font-size:44px;line-height:1.05;letter-spacing:-.045em}.stub dl{display:flex;gap:22px}
      .code{font-size:50px;line-height:1;font-weight:600;letter-spacing:-.05em}.route{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;margin:30px 0 28px}.route>:last-child{text-align:right}
      .facts{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;padding-top:18px;border-top:1px solid var(--line)}.foot{display:flex;gap:10px;margin-top:auto}
      .map{display:grid;grid-template-columns:repeat(3,1fr) 30px repeat(3,1fr);gap:6px;margin:12px 0 12px;align-items:center;text-align:center}
      .map label{position:relative;height:30px;border-radius:9px 9px 5px 5px;background:#F9DCE5;cursor:pointer;transition:background-color .2s}
      .map input{position:absolute;inset:0;opacity:0;cursor:inherit;margin:0;width:100%;height:100%}.map label:hover{background:#F1B4C7}.map label:has(:checked){background:var(--accent)}
      .map label:has(:disabled){background:#EDEDEA;cursor:default}.map label:has(:focus-visible){outline:2.500px solid var(--ink);outline-offset:2px}
      .pane{position:relative;flex:1;min-height:0;width:188px;margin:12px auto 16px;border-radius:84px;border:12px solid #E9E9E5;overflow:hidden;background:#1D3557}.pane svg{position:absolute;inset:0;width:100%;height:100%}
      .shade{position:absolute;inset:0;background:#FBFBF9;border-bottom:4px solid #D3D3CE;transform:translateY(var(--up,0%))}.shade::after{content:"";position:absolute;bottom:14px;left:50%;width:44px;height:6px;margin-left:-22px;border-radius:3px;background:#C9C9C4}
      .pane input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ns-resize;writing-mode:vertical-lr;touch-action:none}.pane:has(:focus-visible){outline:2.500px solid var(--ink);outline-offset:3px}`;

    view(d) {
      const seats = d.rows.map((row) => ['A', 'B', 'C', '', 'D', 'E', 'F'].map((l) => {
        if (!l) return `<span class="small soft num">${esc(row)}</span>`;
        const id = `${row}${l}`; const taken = d.taken.includes(id);
        return `<label><input type="radio" name="seat" value="${esc(id)}" aria-label="Seat ${esc(id)}${taken ? ', taken' : ''}" ${taken ? 'disabled' : ''} ${id === d.seat ? 'checked' : ''}></label>`;
      }).join('')).join('');
      return `<section class="card" aria-label="Boarding pass"><div class="body"><div class="panels">
          <div data-panel="pass">
            <div class="row"><h2 class="grow">${esc(d.passenger)}</h2><span class="soft num">${esc(d.flight)}</span></div>
            <div class="route"><div><div class="code">${esc(d.from)}</div><div class="soft">${esc(d.fromCity)}</div></div><span style="color:var(--accent)">${icon('plane', 26)}</span><div><div class="code">${esc(d.to)}</div><div class="soft">${esc(d.toCity)}</div></div></div>
            <dl class="facts num"><div><dt>Departs</dt><dd>${esc(d.departs)}</dd></div><div><dt>In the air</dt><dd>${esc(d.length)}</dd></div><div><dt>Lands</dt><dd>${esc(d.arrives)}${d.nextDay ? ' <span class="soft">+1 day</span>' : ''}</dd></div></dl>
            <div class="foot"><button class="btn quiet grow" data-do="seats">Change seat</button><button class="btn grow" data-do="window">Look outside</button></div>
          </div>
          <div data-panel="seats" inert>
            <div class="row"><h2 class="grow">Pick a seat</h2><button class="btn quiet square" style="height:44px;width:44px;margin:-8px -8px -8px 0" data-do="cancel" aria-label="Keep my seat">${icon('x')}</button></div>
            <div class="map" role="radiogroup" aria-label="Seats">${seats}</div>
            <p class="soft small info" aria-live="polite"></p>
            <div class="foot"><button class="btn grow num" data-do="confirm">${rolled('Keep', 'confirm')}</button></div>
          </div>
          <div data-panel="window" inert>
            <div class="row"><h2 class="grow">Your window</h2><button class="btn quiet square" style="height:44px;width:44px;margin:-8px -8px -8px 0" data-do="close" aria-label="Back to the pass">${icon('x')}</button></div>
            <div class="pane"><svg viewBox="0 0 164 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#1D3557" d="M0 0h164v240H0z"/><path fill="#35557F" d="M0 78h164v162H0z"/><path fill="#D3154F" d="M0 116h164v124H0z"/><path fill="#F58A5B" d="M0 138h164v102H0z"/><circle cx="58" cy="150" r="20" fill="#FFE2A8"/><path fill="#F9DCE5" d="M0 168c18-12 34-6 44 0 12-14 38-14 50 0 16-10 40-8 70 4v68H0z"/><path fill="#fff" d="M0 190c24-10 44-4 60 4 20-12 60-12 104 2v44H0z"/><path fill="#17181C" d="M164 172 62 206l-4 6 106 4z"/><path fill="#17181C" d="M66 206l-8-18 10 1 10 14z"/><circle cx="26" cy="30" r="1.5" fill="#fff"/><circle cx="104" cy="22" r="1.5" fill="#fff"/><circle cx="136" cy="54" r="1.5" fill="#fff"/></svg>
              <div class="shade"></div><input type="range" min="0" max="100" value="100" aria-label="Window shade, percent closed"></div>
            <p class="soft small" style="text-align:center">Drag the shade up or down</p>
          </div>
        </div></div>
        <div class="stub"><dl class="num grow"><div><dt>Seat</dt><dd class="seat">${rolled(d.seat, 'seat-now')}</dd></div><div style="align-self:end;padding-bottom:3px"><dt>Boards</dt><dd>${esc(d.boards)}</dd></div><div style="align-self:end;padding-bottom:3px"><dt>Gate</dt><dd>${esc(d.gate)}</dd></div></dl>
          <svg width="52" height="62" viewBox="0 0 52 62" aria-hidden="true"><path stroke="#fff" d="M1 0v62M5.5 0v62M13 0v62M21 0v62M25 0v62M33 0v62M41 0v62M50 0v62" stroke-width="2"/><path stroke="#fff" d="M9 0v62M29 0v62M46 0v62" stroke-width="4"/></svg></div></section>`;
    }

    setup(d) {
      let { seat } = d;
      const panels = this.$$('[data-panel]'); const shade = this.$('.pane input');
      const place = (id) => ({ A: 'Window', F: 'Window', B: 'Middle', E: 'Middle', C: 'Aisle', D: 'Aisle' }[id.slice(-1)]);
      const picked = () => this.$('.map input:checked').value;
      const describe = () => {
        const id = picked(); const extra = parseInt(id, 10) === d.extraRow;
        this.$('.info').textContent = `${place(id)} seat. ${extra ? `Extra legroom, ${d.extraPrice}.` : 'No extra cost.'} Grey seats are taken.`;
        roll(this.$('.confirm'), id === seat ? `Keep ${id}` : `Move to ${id}`);
      };
      const setWindow = () => { this.$('[data-do=window]').hidden = place(seat) !== 'Window'; this.$('[data-do=window]').style.display = place(seat) === 'Window' ? '' : 'none'; };
      const setShade = (v) => { shade.value = v; this.$('.shade').style.setProperty('--up', `${v - 100}%`); };
      const go = (name, dir, focus) => { showPanel(panels, name, dir); this.$(focus).focus({ preventScroll: true }); };
      this.stop = () => cancelAnimationFrame(this.frame);
      const raise = () => {
        this.stop(); setShade(100); const start = performance.now();
        const step = (now) => { const p = clamp((now - start - ms(350)) / (ms(900) || 1), 0, 1); setShade(100 - 82 * (1 - (1 - p) ** 3)); if (p < 1) this.frame = requestAnimationFrame(step); };
        this.frame = requestAnimationFrame(step);
      };
      const actions = {
        seats: () => { this.$(`.map input[value="${CSS.escape(seat)}"]`).checked = true; describe(); go('seats', 1, '.map input:checked'); },
        cancel: () => go('pass', -1, '[data-do=seats]'),
        confirm: () => { const before = seat; seat = picked(); roll(this.$('.seat-now'), seat); setWindow(); go('pass', -1, place(seat) === 'Window' ? '[data-do=window]' : '[data-do=seats]'); if (before !== seat) this.emit('seat-change', { from: before, to: seat }); },
        window: () => { go('window', 1, '[data-do=close]'); raise(); },
        close: () => { this.stop(); go('pass', -1, '[data-do=window]'); },
      };
      this.$$('[data-do]').forEach((b) => b.addEventListener('click', () => actions[b.dataset.do]()));
      this.$('.map').addEventListener('change', describe);
      shade.addEventListener('input', () => { this.stop(); setShade(Number(shade.value)); });
      setWindow(); describe();
    }
  }

  /* ---------- 4. share-project ---------- */

  class ShareProject extends Widget {
    static defaults() {
      return {
        project: 'Harbour rebrand', link: 'https://example.com/p/harbour-rebrand',
        people: [{ name: 'Mara Lindqvist', email: 'mara@example.com', role: 'owner', look: 4 }, { name: 'Theo Park', email: 'theo@example.com', role: 'edit', look: 1 }, { name: 'Noor Haddad', email: 'noor@example.com', role: 'view', look: 0 }],
      };
    }
    static css = `
      :host{--accent:#FFC81E;--on:#17181C}
      form{display:flex;flex-direction:column;gap:10px;margin:18px 0 6px}
      .field{display:flex;align-items:center;height:48px;border-radius:16px;background:var(--fill);padding-right:4px}.field:focus-within{outline:2.500px solid var(--ink);outline-offset:1px}
      .field input{flex:1;min-width:0;height:100%;border:0;background:none;padding:0 0 0 16px;outline:0;font-size:16px}.field input::placeholder{color:var(--soft)}
      select{height:44px;border:0;border-radius:12px;background:transparent;padding:0 6px;cursor:pointer;color:var(--soft);font-size:14px}
      .note{min-height:20px;display:flex;gap:8px}.note button{font-weight:600;text-decoration:underline;text-underline-offset:3px}
      ul{list-style:none;padding:0;margin:0 -24px;flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin}
      li{display:flex;align-items:center;gap:12px;height:60px;padding:0 14px 0 24px}li>.face{width:36px;height:36px;flex:none}.face.letter{display:grid;place-items:center;border-radius:50%;background:var(--accent);font-weight:600}
      li p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}li .name{font-weight:600}.owner{padding-right:12px}
      .foot{margin-top:14px}.copy{width:100%}`;

    view(d) {
      return `<section class="card" aria-label="Share project"><h2>Share ${esc(d.project)}</h2>
        <form novalidate><div class="field"><input type="email" name="email" placeholder="Add someone by email" aria-label="Email address" autocomplete="off"><select name="role" aria-label="Access for the new person"><option value="edit">Can edit</option><option value="view">Can view</option></select></div>
          <button class="btn">Send invite</button></form>
        <p class="note small soft" role="status"></p><ul aria-label="People with access"></ul>
        <div class="foot"><button class="btn quiet copy"><span class="glyph">${icon('link', 18)}</span>${rolled('Copy link', 'copy-label')}</button></div></section>`;
    }

    setup(d) {
      const list = this.$('ul'); const note = this.$('.note'); const email = this.$('[name=email]');
      let people = d.people.map((p) => ({ ...p })); let timer = 0;
      this.stop = () => clearTimeout(timer);

      const say = (text, undo) => {
        note.textContent = text;
        if (!undo) return;
        const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.addEventListener('click', undo); note.append(b);
      };
      const rowFor = (p) => {
        const li = document.createElement('li');
        const face = Number.isInteger(p.look) ? `<span class="face">${portrait(p.look)}</span>` : `<span class="face letter" aria-hidden="true">${esc(p.name[0].toUpperCase())}</span>`;
        const access = p.role === 'owner' ? '<span class="soft small owner">Owner</span>' : `<select aria-label="Access for ${esc(p.name)}"><option value="edit">Can edit</option><option value="view">Can view</option><option value="remove">Remove</option></select>`;
        li.innerHTML = `${face}<div class="grow"><p class="name">${esc(p.name)}</p><p class="soft small">${p.pending ? 'Invited' : esc(p.email)}</p></div>${access}`;
        const select = li.querySelector('select');
        if (select) {
          select.value = p.role;
          select.addEventListener('change', () => {
            if (select.value !== 'remove') { p.role = select.value; say(`${p.name} can now ${p.role}.`); this.emit('access-change', { email: p.email, role: p.role }); return; }
            const at = people.indexOf(p); people = people.filter((q) => q !== p);
            closeRow(li); say(`Removed ${p.name}.`, () => { people.splice(at, 0, p); openRow(p, at); say(`${p.name} is back.`); this.emit('access-change', { email: p.email, role: p.role }); });
            this.emit('access-change', { email: p.email, role: null }); email.focus();
          });
        }
        return li;
      };
      const openRow = (p, at) => {
        const li = rowFor(p); const live = [...list.children].filter((c) => !c.inert);
        list.insertBefore(li, live[at] ?? null);
        li.animate([{ height: 0, opacity: 0 }, { height: '60px', opacity: 1 }], { duration: ms(420), easing: SETTLE });
        li.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
      };
      const closeRow = (li) => { li.inert = true; li.style.overflow = 'hidden'; li.animate([{ height: '60px', opacity: 1 }, { height: 0, opacity: 0 }], { duration: ms(260), easing: SWAP, fill: 'forwards' }).finished.then(() => li.remove(), () => li.remove()); };

      this.$('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const address = email.value.trim().toLowerCase(); const role = this.$('[name=role]').value;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { say(address ? 'That email doesn\u2019t look complete.' : 'Type an email first.'); email.focus(); return; }
        if (people.some((p) => p.email.toLowerCase() === address)) { say('They already have access.'); email.select(); return; }
        const name = address.split('@')[0].split(/[._-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') || address;
        const person = { name, email: address, role, pending: true };
        people.splice(1, 0, person); openRow(person, 1); email.value = ''; say(`${name} added, can ${role}.`);
        this.emit('invite', { email: address, role }); email.focus();
      });

      const label = this.$('.copy-label'); const glyph = this.$('.glyph');
      this.$('.copy').addEventListener('click', async () => {
        let ok = true;
        try { await navigator.clipboard.writeText(d.link); } catch { ok = false; }
        clearTimeout(timer);
        roll(label, ok ? 'Link copied' : 'Copying is blocked here'); glyph.innerHTML = icon(ok ? 'check' : 'x', 18);
        timer = setTimeout(() => { roll(label, 'Copy link'); glyph.innerHTML = icon('link', 18); }, 1900);
      });
      list.append(...people.map(rowFor));
    }
  }

  /* ---------- 5. profile-menu ---------- */

  class ProfileMenu extends Widget {
    static defaults() {
      return {
        name: 'Mara Lindqvist', workspace: 'Forma Studio', look: 4, seats: 5, seatPrice: 12, currency: '$', renews: '1 February',
        team: [{ name: 'Theo Park', job: 'Motion', look: 1, on: true }, { name: 'Noor Haddad', job: 'Research', look: 0, on: true }, { name: 'June Okafor', job: 'Brand', look: 2, on: false }, { name: 'Sol Reyes', job: 'Engineering', look: 3, on: true }],
        settings: [{ id: 'mentions', label: 'Mentions', note: 'When someone tags you', on: true }, { id: 'digest', label: 'Weekly digest', note: 'Monday mornings', on: true }, { id: 'sounds', label: 'Sounds', note: 'Only while the app is open', on: false }],
        help: [{ q: 'Invite someone from outside', a: 'Open Team, then add their email. Guests only see the projects you share.' }, { q: 'Move a project', a: 'Open the project menu and choose Move. Links keep working.' }, { q: 'Get a copy of an invoice', a: 'Every invoice is emailed to the workspace owner on the renewal date.' }],
      };
    }
    static css = `
      :host{--accent:#D2F23A;--on:#17181C}
      .face{position:relative;width:48px;height:48px;flex:none}.dot{position:absolute;right:-1px;bottom:-1px;width:15px;height:15px;border-radius:50%;border:3px solid #fff;background:#13A05F;transition:background-color .2s}.dot.focus{background:#D3154F}.dot.away{background:#B4B6BC}
      nav{position:relative;margin:22px -10px 0;display:grid;gap:2px}.glow{position:absolute;left:0;right:0;top:0;height:56px;border-radius:18px;background:var(--accent);transition:transform .26s ${SETTLE},opacity .2s}
      nav button{position:relative;display:flex;align-items:center;gap:14px;height:56px;padding:0 14px;text-align:left;font-size:16px;font-weight:600;border-radius:18px}nav button .soft{font-weight:500;font-size:14px;transition:color .2s}nav button.lit .soft{color:var(--ink)}
      .head{display:flex;align-items:center;gap:8px;margin:0 0 20px -10px}.head button{width:44px;height:44px;display:grid;place-items:center;border-radius:14px}.head button:hover{background:var(--fill)}.head h2{transform-origin:0 50%}
      .scroll{flex:1;min-height:0;overflow-y:auto;margin:0 -24px;padding:3px 24px;scrollbar-width:thin}
      .label{display:block;font-weight:600;margin-bottom:8px}.text{width:100%;height:48px;border:0;border-radius:16px;background:var(--fill);padding:0 16px;font-size:16px}
      .chips{display:grid;gap:8px}.chips label{position:relative;display:flex;align-items:center;gap:12px;height:48px;padding:0 16px;border-radius:16px;background:var(--fill);cursor:pointer;transition:background-color .2s}.chips input{position:absolute;opacity:0}.chips label:has(:checked){background:var(--accent);font-weight:600}.chips label:has(:focus-visible){outline:2.500px solid var(--ink);outline-offset:2px}.chips i{width:10px;height:10px;border-radius:50%}
      .person{display:flex;align-items:center;gap:12px;height:62px}.person .pic{position:relative;width:40px;height:40px}.person .dot{width:13px;height:13px}
      .stepper{display:flex;align-items:center;justify-content:space-between;padding:8px;border-radius:20px;background:var(--fill);margin:20px 0}.stepper .btn{background:#fff}
      .pips{display:grid;grid-template-columns:repeat(12,1fr);gap:4px;margin-top:18px}.pips i{height:28px;border-radius:6px;background:var(--fill);transition:background-color .25s}.pips i.on{background:var(--ink)}
      .switch{display:flex;align-items:center;gap:12px;width:100%;min-height:68px;text-align:left}.switch b{display:block;font-weight:600}.track{position:relative;width:50px;height:30px;border-radius:15px;background:#D6D6D2;transition:background-color .22s}.track::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:transform .28s ${SETTLE}}[aria-checked=true] .track{background:var(--ink)}[aria-checked=true] .track::after{transform:translateX(20px);background:var(--accent)}
      details{border-bottom:1px solid var(--line)}summary{display:flex;align-items:center;min-height:56px;font-weight:600;cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}summary .icon{margin-left:auto;transition:transform .28s ${SETTLE}}details[open] .icon{transform:rotate(90deg)}details p{padding:0 24px 18px 0}`;

    view(d) {
      const items = [['profile', 'user', 'Profile', ''], ['team', 'team', 'Team', d.team.length + 1], ['billing', 'card', 'Billing', `${d.currency}${d.seats * d.seatPrice}`], ['settings', 'tune', 'Notifications', ''], ['help', 'help', 'Help', '']];
      const panel = (id, title, body) => `<div data-panel="${id}" inert><div class="head"><button data-back aria-label="Back to menu">${icon('back', 22)}</button><h2>${title}</h2></div><div class="scroll">${body}</div></div>`;
      const status = [['free', 'Available', '#13A05F'], ['focus', 'Focusing', '#D3154F'], ['away', 'Away', '#8B8D94']];
      return `<section class="card" aria-label="Account menu"><div class="panels">
        <div data-panel="menu"><div class="row"><div class="face">${portrait(d.look)}<span class="dot"></span></div><div class="grow"><h2 class="who">${esc(d.name)}</h2><p class="soft">${esc(d.workspace)}</p></div></div>
          <nav aria-label="Account"><span class="glow"></span>${items.map(([id, ic, label, extra]) => `<button data-open="${id}">${icon(ic, 22)}<span class="grow"><span class="word">${label}</span></span><span class="soft num" data-extra="${id}">${esc(extra)}</span></button>`).join('')}</nav></div>
        ${panel('profile', 'Profile', `<label class="label" for="name">Display name</label><input id="name" class="text" value="${esc(d.name)}" maxlength="40" autocomplete="off"><fieldset style="border:0;padding:0;margin-top:22px"><legend class="label" style="padding:0">Status</legend><div class="chips">${status.map(([v, l, c], i) => `<label><input type="radio" name="status" value="${v}" ${i ? '' : 'checked'}><i style="background:${c}"></i>${l}</label>`).join('')}</div></fieldset>`)}
        ${panel('team', 'Team', d.team.map((p) => `<div class="person"><span class="pic">${portrait(p.look)}<span class="dot ${p.on ? '' : 'away'}"></span></span><div class="grow"><b style="font-weight:600">${esc(p.name)}</b><p class="soft small">${esc(p.job)}</p></div><span class="soft small">${p.on ? 'Online' : 'Offline'}</span></div>`).join(''))}
        ${panel('billing', 'Billing', `<div><span class="big">${rolled(`${d.currency}${d.seats * d.seatPrice}`, 'total')}</span> <span class="soft">a month</span></div><div class="pips" aria-hidden="true">${'<i></i>'.repeat(12)}</div><div class="stepper"><button class="btn square" data-seat="-1" aria-label="Remove a seat">${icon('minus')}</button><span class="num" aria-live="polite" style="font-weight:600">${rolled(`${d.seats} seats`, 'count')}</span><button class="btn square" data-seat="1" aria-label="Add a seat">${icon('plus')}</button></div><p class="soft">${esc(d.currency)}${esc(d.seatPrice)} per seat. The new total starts on ${esc(d.renews)}.</p>`)}
        ${panel('settings', 'Notifications', d.settings.map((s) => `<button class="switch" role="switch" aria-checked="${Boolean(s.on)}" data-setting="${esc(s.id)}"><span class="grow"><b>${esc(s.label)}</b><span class="soft small">${esc(s.note)}</span></span><span class="track"></span></button>`).join(''))}
        ${panel('help', 'Help', d.help.map((h) => `<details name="help"><summary>${esc(h.q)}${icon('next', 18)}</summary><p class="soft">${esc(h.a)}</p></details>`).join(''))}
      </div></section>`;
    }

    setup(d) {
      const panels = this.$$('[data-panel]'); const rows = this.$$('[data-open]'); const glow = this.$('.glow'); let { seats } = d; let chosen = rows[0];
      const light = (row) => { glow.style.transform = `translateY(${rows.indexOf(row) * 58}px)`; rows.forEach((r) => r.classList.toggle('lit', r === row)); };
      rows.forEach((row) => {
        row.addEventListener('pointerenter', () => light(row)); row.addEventListener('focus', () => light(row));
        row.addEventListener('click', () => {
          chosen = row; light(row);
          const target = this.$(`[data-panel=${row.dataset.open}]`); const title = target.querySelector('h2');
          const a = row.querySelector('.word').getBoundingClientRect();
          showPanel(panels, row.dataset.open, 1);
          target.getAnimations().forEach((x) => x.pause()); // measure the title in its final place
          const now = target.getAnimations()[0]; const at = now?.currentTime; now?.finish(); const b = title.getBoundingClientRect(); if (now) { now.currentTime = at; now.play(); }
          title.animate([{ transform: `translate(${a.left - b.left}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.height / b.height})` }, { transform: 'none' }], { duration: ms(460), easing: SETTLE });
          target.querySelector('[data-back]').focus({ preventScroll: true }); this.emit('menu-open', { panel: row.dataset.open });
        });
      });
      this.$('nav').addEventListener('pointerleave', () => light(chosen));
      const back = () => { showPanel(panels, 'menu', -1); chosen.focus({ preventScroll: true }); };
      this.$$('[data-back]').forEach((b) => b.addEventListener('click', back));
      this.$('.card').addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.$('[data-panel=menu]').inert) back(); });

      const name = this.$('#name');
      name.addEventListener('input', () => { this.$('.who').textContent = name.value.trim() || d.name; });
      name.addEventListener('change', () => this.emit('profile-change', { name: name.value.trim() || d.name }));
      this.$$('[name=status]').forEach((r) => r.addEventListener('change', () => { this.$('.face .dot').className = `dot ${r.value}`; this.emit('profile-change', { status: r.value }); }));

      const drawSeats = () => {
        const total = `${d.currency}${seats * d.seatPrice}`;
        roll(this.$('.total'), total); roll(this.$('.count'), `${seats} seats`); this.$('[data-extra=billing]').textContent = total;
        this.$$('.pips i').forEach((p, i) => p.classList.toggle('on', i < seats));
        this.$('[data-seat="-1"]').disabled = seats <= d.team.length + 1; this.$('[data-seat="1"]').disabled = seats >= 12;
      };
      this.$$('[data-seat]').forEach((b) => b.addEventListener('click', () => { seats += Number(b.dataset.seat); drawSeats(); this.emit('seats-change', { seats }); }));
      this.$$('[role=switch]').forEach((s) => s.addEventListener('click', () => { const on = s.getAttribute('aria-checked') !== 'true'; s.setAttribute('aria-checked', on); this.emit('setting-change', { id: s.dataset.setting, on }); }));
      drawSeats(); light(chosen);
    }
  }

  /* ---------- 6. design-huddle ---------- */

  class DesignHuddle extends Widget {
    static defaults() {
      return { title: 'Design huddle', topic: 'Icon review', agenda: ['Line weight at 16 px', 'Which arrows to keep', 'Names for the new set'], people: [{ name: 'Theo', look: 1 }, { name: 'Noor', look: 0 }, { name: 'June', look: 2 }], you: { name: 'You', look: 4 } };
    }
    static css = `
      :host{--accent:#0B7F55}
      .lobby{flex:1;display:flex;flex-direction:column}.stack{display:flex;margin:26px 0 24px}.stack .face{width:76px;height:76px;margin-right:-18px;border:4px solid #fff;border-radius:50%;background:#fff}
      ol{padding:0;list-style:none;border-top:1px solid var(--line)}li{display:flex;gap:14px;padding:12px 0;border-bottom:1px solid var(--line)}
      .grid{position:relative;flex:1;display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:18px 0 14px}.tile{position:relative;display:grid;place-items:center;border-radius:22px;background:var(--fill)}.tile .face{width:84px;height:84px}
      .tile .tag{position:absolute;left:12px;bottom:9px;font-size:13.500px;font-weight:600;display:flex;gap:5px;align-items:center}.tile .up{position:absolute;top:10px;right:10px;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#FFC81E;transform:scale(0);transition:transform .3s ${SETTLE}}.tile .up.on{transform:none}
      .ring{position:absolute;top:0;left:0;border-radius:22px;border:3px solid var(--accent);pointer-events:none;transition:transform .45s ${SETTLE},opacity .2s}
      .foot{display:flex;gap:10px;margin-top:auto}.btn[aria-pressed=true]{background:var(--ink);color:#fff}.leave{background:#C42B1C;color:#fff}[hidden]{display:none!important}`;

    view(d) {
      const face = (p, i) => `<span class="face" data-face="${i}">${portrait(p.look)}</span>`;
      const all = [...d.people, d.you];
      return `<section class="card" aria-label="${esc(d.title)}">
        <div class="row"><h2 class="grow">${esc(d.title)}</h2><span class="soft num time" hidden>0:00</span></div><p class="soft" aria-live="polite">${rolled(`${d.topic}, ${d.people.length} people in`, 'line')}</p>
        <div class="lobby"><div class="stack">${d.people.map(face).join('')}</div><ol>${d.agenda.map((a, i) => `<li><span class="soft num">${i + 1}</span>${esc(a)}</li>`).join('')}</ol>
          <div class="foot"><button class="btn grow" data-do="join">Join huddle</button></div></div>
        <div class="call" hidden style="flex:1;display:flex;flex-direction:column"><div class="grid">${all.map((p, i) => `<div class="tile" data-tile="${i}">${i === d.people.length ? face(p, i) : ''}<span class="tag">${esc(p.name)}${i === d.people.length ? '<span class="own"></span>' : ''}</span>${i === d.people.length ? `<span class="up">${icon('hand', 17)}</span>` : ''}</div>`).join('')}<span class="ring" aria-hidden="true"></span></div>
          <div class="foot"><button class="btn quiet square" data-do="mic" aria-pressed="false" aria-label="Microphone">${icon('micOff')}</button><button class="btn quiet square" data-do="hand" aria-pressed="false" aria-label="Raise hand">${icon('hand')}</button><button class="btn leave grow" data-do="leave">Leave</button></div></div></section>`;
    }

    setup(d) {
      const call = this.$('.call'); const lobby = this.$('.lobby'); const stack = this.$('.stack'); const ring = this.$('.ring'); const me = d.people.length;
      const faces = d.people.map((_, i) => this.$(`[data-face="${i}"]`)); let start = 0; let turn = 0; let speaker = 0; let live = false; let hand = false; let seconds = 0; let ticker = 0;
      const point = () => { const t = this.$(`[data-tile="${speaker}"]`); ring.style.width = `${t.offsetWidth}px`; ring.style.height = `${t.offsetHeight}px`; ring.style.transform = `translate(${t.offsetLeft}px,${t.offsetTop}px)`; roll(this.$('.line'), speaker === me ? 'You are speaking' : `${d.people[speaker].name} is speaking`); };
      const setMic = (on) => { live = on; const b = this.$('[data-do=mic]'); b.setAttribute('aria-pressed', on); b.innerHTML = icon(on ? 'mic' : 'micOff'); this.$('.own').innerHTML = on ? '' : icon('micOff', 14); if (on || speaker === me) { speaker = on ? me : 0; turn = 0; if (start) point(); } };
      const setHand = (on) => { hand = on; this.$('[data-do=hand]').setAttribute('aria-pressed', on); this.$('.up').classList.toggle('on', on); };
      this.stop = () => clearInterval(ticker);
      const beat = () => {
        seconds = Math.floor((performance.now() - start) / 1000); this.$('.time').textContent = clock(seconds); turn += 1;
        if (turn >= 4) { turn = 0; const pool = [...faces.keys(), ...(live ? [me] : [])]; speaker = pool[(pool.indexOf(speaker) + 1) % pool.length]; point(); }
      };
      const actions = {
        join: () => {
          start = performance.now(); speaker = 0; turn = 0;
          flip(faces, () => { lobby.hidden = true; lobby.style.display = 'none'; call.hidden = false; faces.forEach((f, i) => this.$(`[data-tile="${i}"]`).prepend(f)); });
          this.$(`[data-tile="${me}"]`).animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: ms(480), delay: ms(160), easing: SETTLE, fill: 'backwards' });
          ring.style.transition = 'none'; point(); ring.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(300), delay: ms(420), fill: 'backwards' }); requestAnimationFrame(() => { ring.style.transition = ''; });
          this.$('.time').hidden = false; this.$('.time').textContent = '0:00'; ticker = setInterval(beat, 1000); this.$('[data-do=mic]').focus({ preventScroll: true }); this.emit('huddle-change', { joined: true });
        },
        leave: () => {
          this.stop(); start = 0; setMic(false); setHand(false);
          flip(faces, () => { call.hidden = true; lobby.hidden = false; lobby.style.display = ''; stack.append(...faces); });
          this.$('.time').hidden = true; roll(this.$('.line'), `${d.topic}, ${d.people.length} people in`); this.$('[data-do=join]').focus({ preventScroll: true }); this.emit('huddle-change', { joined: false });
        },
        mic: () => { setMic(!live); this.emit('mic-change', { on: live }); },
        hand: () => { setHand(!hand); this.emit('hand-change', { up: hand }); },
      };
      this.$$('[data-do]').forEach((b) => b.addEventListener('click', () => actions[b.dataset.do]()));
      new ResizeObserver(() => { if (start) point(); }).observe(call);
      setMic(false);
    }
  }

  const TAGS = { 'daily-rhythm': DailyRhythm, 'now-spinning': NowSpinning, 'boarding-pass': BoardingPass, 'share-project': ShareProject, 'profile-menu': ProfileMenu, 'design-huddle': DesignHuddle };
  Object.entries(TAGS).forEach(([tag, cls]) => { if (!customElements.get(tag)) customElements.define(tag, cls); });
})();
