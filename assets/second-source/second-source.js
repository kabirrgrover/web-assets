/*
 * <second-source>: a research card that shows how sure an AI agent is.
 * The bar is confidence, not progress. It drops when sources disagree, and
 * anyone can cross out a source to see the answer change.
 * No dependencies, no network calls, no storage. MIT.
 */
(() => {
  'use strict';

  const SETTLE = 'cubic-bezier(.22,.8,.2,1)';
  const SWAP = 'cubic-bezier(.4,0,.2,1)';
  const LANE = [13, 33]; // x of the main line and of the line that disagrees
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ms = (n) => (calm.matches ? 0 : n);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  const GLYPHS = {
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.2 8.8-2 4.4-4.4 2 2-4.400z"/>',
    satellite: '<path d="m9 9 6 6M7 5 4 8l4 4 3-3zM16 12l-3 3 4 4 3-3zM5 15a5 5 0 0 0 4 4"/>',
    radar: '<path d="M3 12.5a12.7 12.7 0 0 1 18 0M6.8 16.3a7.4 7.4 0 0 1 10.4 0"/><path d="M12 20h.01"/>',
    flag: '<path d="M6 21V4M6 4h11l-2.5 4L17 12H6"/>',
    page: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',
    web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>',
    x: '<path d="M17 7 7 17M7 7l10 10"/>',
    undo: '<path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.500H14a5 5 0 0 1 0 10h-2"/>',
    fold: '<path d="m7 14 5-5 5 5"/>',
  };
  const glyph = (name, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPHS[name] || GLYPHS.page}</svg>`;

  // Original marks for agents. Pass `logo` with an image URL to use a real one.
  const MARKS = {
    arcs: '<path d="M5 18a7 7 0 0 1 14 0" /><path d="M9 18a3 3 0 0 1 6 0"/><path d="M12 7V4M5.5 9.5 3.5 7.500M18.5 9.500l2-2"/>',
    braces: '<path d="M9 4.500c-3 0-2.5 2-2.5 4S6 12 4 12c2 0 2.5 1.5 2.5 3.500s-.5 4 2.5 4M15 4.500c3 0 2.5 2 2.5 4S18 12 20 12c-2 0-2.5 1.5-2.5 3.500s.5 4-2.5 4"/>',
    twins: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
    dot: '<circle cx="12" cy="12" r="6"/>',
  };
  const markFor = (agent) => {
    const el = document.createElement('span');
    el.className = 'mark';
    if (!agent) return el;
    if (agent.logo) { const img = new Image(); img.alt = ''; img.src = agent.logo; el.append(img); return el; }
    if (agent.color) el.style.setProperty('--mark', agent.color);
    el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MARKS[agent.mark] || MARKS.dot}</svg>`;
    return el;
  };

  /*
   * How sure are we? Pure function, exported as SecondSource.weigh.
   *  - Sources with the same `claim` back each other up: two at 50% make 75%.
   *  - A source can set another one aside with `settles: { id: reason }`.
   *  - The best rival claim still standing pulls the result down.
   */
  const weigh = (sources) => {
    const used = sources.filter((s) => !s.crossed);
    const aside = {};
    used.forEach((s) => Object.entries(s.settles || {}).forEach(([id, why]) => { aside[id] = why; }));
    const claims = new Map();
    used.filter((s) => !(s.id in aside)).forEach((s) => {
      const c = claims.get(s.claim) || { claim: s.claim, doubt: 1, lead: s, count: 0 };
      c.doubt *= 1 - Math.min(0.99, Math.max(0, s.trust));
      c.count += 1;
      if (s.trust > c.lead.trust) c.lead = s;
      claims.set(s.claim, c);
    });
    const [top, rival] = [...claims.values()].sort((a, b) => a.doubt - b.doubt);
    if (!top) return { sure: 0, answer: null, top: null, rival: null, aside };
    const sure = (1 - top.doubt) * (rival ? 1 - 0.6 * (1 - rival.doubt) : 1);
    return { sure: Math.round(sure * 100), answer: top.lead.answer, top, rival: rival || null, aside };
  };

  // Replace a line of text in place. Nothing around it moves.
  const roll = (el, text) => {
    if (el.dataset.value === text) return;
    el.dataset.value = text;
    const old = [...el.children];
    const next = document.createElement('span');
    next.textContent = text;
    el.append(next);
    old.slice(0, -1).forEach((o) => o.remove());
    const last = old[old.length - 1];
    if (!last) return;
    last.setAttribute('aria-hidden', 'true');
    const drop = () => last.remove();
    last.animate([{ transform: 'none' }, { transform: 'translateY(-105%)' }], { duration: ms(280), easing: SWAP, fill: 'forwards' }).finished.then(drop, drop);
    next.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: ms(280), easing: SWAP });
  };

  const CSS = `
    :host{display:block;width:100%;max-width:440px;--card:#fff;--ink:#16181D;--soft:#666A73;--faint:#A3A6AD;--line:#D9DADD;--fill:#F2F2F0;--yes:#0B7F55;--no:#DB3B12}
    :host([theme=dark]){--card:#1B1D22;--ink:#F3F3F1;--soft:#A2A6B0;--faint:#6F737D;--line:#3C3F47;--fill:#292C33;--yes:#3CC48C;--no:#FF7347}
    :host([hidden]){display:none}
    *{box-sizing:border-box;margin:0}
    .card{position:relative;padding:22px 22px 20px;border-radius:26px;background:var(--card);color:var(--ink);font:500 15px/1.35 var(--ss-font,Inter,ui-sans-serif,system-ui,sans-serif);letter-spacing:-.011em;
      -webkit-font-smoothing:antialiased;box-shadow:0 1px 2px rgb(20 22 28/.06),0 20px 44px -20px rgb(20 22 28/.22);transition:background-color .3s,color .3s}
    .top{display:flex;align-items:center;gap:10px;min-height:32px}.ask{flex:1;min-width:0;font-size:15px;font-weight:500;color:var(--soft)}
    button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;display:grid;place-items:center;-webkit-tap-highlight-color:transparent}
    button:focus-visible{outline:2.500px solid var(--ink);outline-offset:1px}
    .fold{position:relative;width:32px;height:32px;margin-right:-6px;border-radius:11px;color:var(--soft);transition:background-color .15s,transform .4s ${SETTLE}}.fold::after{content:"";position:absolute;inset:-6px}.fold:hover{background:var(--fill)}:host([collapsed]) .fold{transform:rotate(180deg)}
    .roll{display:grid;overflow:hidden}.roll>*{grid-area:1/1;min-width:0}.answer>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .answer{margin-top:4px;font-size:44px;line-height:1.14;font-weight:600;letter-spacing:-.045em;font-variant-numeric:tabular-nums}
    .meter{display:flex;align-items:center;gap:14px;margin-top:16px}.track{position:relative;flex:1;height:10px;border-radius:5px;background:var(--fill)}
    .fill{height:100%;min-width:0;border-radius:5px;background:var(--yes);transition:width .75s ${SETTLE},background-color .3s}.split .fill{background:var(--no)}
    .peak{position:absolute;top:-4px;bottom:-4px;width:2.500px;margin-left:-1px;border-radius:2px;background:var(--faint);opacity:0;transition:opacity .4s}.peak.on{opacity:1}
    .sure{min-width:78px;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
    .why{margin-top:10px;color:var(--soft);font-size:14px}
    .stack{display:flex;position:absolute;right:22px;bottom:16px;opacity:0;transition:opacity .2s;pointer-events:none}:host([collapsed]) .stack{opacity:1;transition-delay:.12s}
    .stack span{display:grid;place-items:center;width:28px;height:28px;margin-left:-7px;border-radius:50%;background:var(--fill);border:2px solid var(--card)}.stack .mark{width:28px;height:28px;padding:5px}.stack .out{display:none}:host([collapsed]) .why{padding-right:110px}
    .body{display:grid;grid-template-rows:1fr;transition:grid-template-rows .5s ${SETTLE}}:host([collapsed]) .body{grid-template-rows:0fr}.clip{min-height:0;overflow:hidden;margin:0 -8px;padding:0 8px}:host([collapsed]) .clip{visibility:hidden;transition:visibility 0s .5s}
    .list{position:relative;margin-top:18px;padding:14px 0 0;border-top:1px solid var(--line);list-style:none}
    .rail{position:absolute;left:0;top:0;width:48px;height:100%;overflow:visible;pointer-events:none}.rail path{fill:none;stroke-width:2.5;stroke-linecap:round;transition:stroke .3s}
    .rail circle{transition:fill .3s,stroke .3s,r .3s ${SETTLE}}
    li{position:relative;display:flex;align-items:center;gap:12px;min-height:58px;padding:6px 0 6px 54px}
    .text{flex:1;min-width:0}.name{display:flex;gap:7px;font-weight:600;transition:color .3s}.name i{font-style:normal;font-weight:500;color:var(--faint);font-variant-numeric:tabular-nums}
    .find{font-size:14px;color:var(--soft);transition:color .3s}li.against .find{color:var(--no)}li.aside .name,li.crossed .name,li.crossed .find{color:var(--faint)}
    .name b{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:inherit;background:linear-gradient(currentColor,currentColor) 0 54%/0 1.500px no-repeat;transition:background-size .32s ${SETTLE}}li.crossed .name b{background-size:100% 1.500px}
    .cut{position:relative;flex:none;width:32px;height:32px;border-radius:11px;color:var(--faint);transition:background-color .15s,color .15s}.cut::after{content:"";position:absolute;inset:-6px}.cut:hover{background:var(--fill);color:var(--ink)}
    .tile{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:12px;background:var(--fill);color:var(--ink);transition:color .3s,opacity .3s}li.aside .tile,li.crossed .tile{color:var(--faint)}
    .mark{display:inline-grid;place-items:center;flex:none;width:20px;height:20px;color:var(--mark,var(--ink));transition:opacity .3s,filter .3s}.mark svg,.mark img{display:block;width:100%;height:100%;object-fit:contain}
    li.aside .mark,li.crossed .mark{opacity:.45}li{transition:opacity .25s}.focus li:not(.hit){opacity:.28}
    .agents{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;padding-bottom:2px}.agents:empty{display:none}
    .agents button{display:flex;align-items:center;gap:7px;height:38px;padding:0 13px 0 10px;border-radius:19px;background:var(--fill);font-size:14px;font-weight:600;transition:background-color .2s,color .2s,transform .12s ${SWAP}}.agents button:active{transform:scale(.97)}
    .agents i{font-style:normal;font-weight:500;color:var(--faint);font-variant-numeric:tabular-nums}.agents [aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--ink)}
    .agents .on .mark{animation:work 1.3s ${SWAP} infinite alternate}@keyframes work{from{transform:scale(.86)}to{transform:scale(1.12)}}
    .card{container-type:inline-size}@container(max-width:350px){.tile,.name i{display:none}li{gap:8px;padding-left:46px}}
    .busy{gap:8px;min-height:44px;color:var(--soft);font-size:14px}.busy[hidden]{display:none}
    .ping{transform-box:fill-box;transform-origin:center;animation:ping 1.500s ${SETTLE} infinite}@keyframes ping{from{transform:scale(1);opacity:.5}to{transform:scale(2.6);opacity:0}}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}`;

  class SecondSource extends HTMLElement {
    static observedAttributes = ['collapsed'];
    static weigh = weigh;

    #sources = [];
    #rows = new Map();
    #ui = null;
    #busy = '';
    #busyAgent = null;
    #agents = {};
    #focus = null;
    #question = '';
    #shown = 0;
    #peak = 0;
    #result = weigh([]);
    #railFrame = 0;
    #countFrame = 0;

    connectedCallback() {
      if (this.#ui) { this.#draw(); return; }
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${CSS}</style><article class="card">
        <div class="top"><h3 class="ask"></h3><button class="fold" type="button">${glyph('fold', 20)}</button></div>
        <div class="answer roll"></div>
        <div class="meter"><div class="track" role="meter" aria-label="How sure the agent is" aria-valuemin="0" aria-valuemax="100"><div class="fill"></div><span class="peak"></span></div><span class="sure"></span></div>
        <p class="why roll"></p><div class="stack" aria-hidden="true"></div>
        <div class="body"><div class="clip"><ol class="list"><li class="busy" hidden></li></ol><div class="agents" role="group" aria-label="Agents on this question"></div></div></div>
        <p class="sr" role="status"></p></article>`;
      const get = (s) => root.querySelector(s);
      this.#ui = { ask: get('.ask'), fold: get('.fold'), answer: get('.answer'), card: get('.card'), track: get('.track'), fill: get('.fill'), peak: get('.peak'), sure: get('.sure'), why: get('.why'), stack: get('.stack'), list: get('.list'), busy: get('.busy'), live: get('.sr'), agents: get('.agents') };
      this.#ui.rail = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      this.#ui.rail.classList.add('rail');
      this.#ui.rail.setAttribute('aria-hidden', 'true');
      this.#ui.list.prepend(this.#ui.rail);
      this.#ui.fold.addEventListener('click', () => { this.collapsed = !this.collapsed; });
      this.#sources.forEach((s) => this.#addRow(s, false));
      this.#syncFold();
      this.#draw();
    }

    disconnectedCallback() { cancelAnimationFrame(this.#railFrame); cancelAnimationFrame(this.#countFrame); this.#railFrame = 0; }
    attributeChangedCallback() { if (this.#ui) this.#syncFold(); }

    /* ----- public API ----- */

    get collapsed() { return this.hasAttribute('collapsed'); }
    set collapsed(on) { this.toggleAttribute('collapsed', Boolean(on)); }
    get sure() { return this.#result.sure; }
    get answer() { return this.#result.answer; }
    get sources() { return this.#sources.map((s) => ({ ...s })); }

    /** Clear the card and ask something new. */
    start(question) {
      this.#rows.forEach((row) => row.li.remove());
      this.#rows.clear(); this.#sources = []; this.#question = String(question); this.#busy = ''; this.#busyAgent = null; this.#focus = null; this.#peak = 0; this.#shown = 0;
      this.#draw();
    }
    /** Who is working: { id: { name, mark, color } } or { id: { name, logo } }. */
    set agents(map) { this.#agents = { ...map }; if (this.#ui) this.#ui.agents.replaceChildren(); this.#draw(); }
    get agents() { return { ...this.#agents }; }
    /** What is happening right now: a string, or { agent, text }. Pass '' when finished. */
    set status(value) {
      const { text = '', agent = null } = typeof value === 'object' && value ? value : { text: value };
      this.#busy = String(text || ''); this.#busyAgent = this.#busy ? agent : null; this.#draw();
    }
    get status() { return this.#busy; }
    /** Add one source. See the README for its fields. */
    add(source) {
      if (this.#sources.some((s) => s.id === source.id)) throw new Error(`second-source: "${source.id}" was already added`);
      const s = { trust: 0.5, claim: source.answer, ...source, crossed: Boolean(source.crossed) };
      this.#sources.push(s);
      if (this.#ui) this.#addRow(s, true);
      this.#draw();
    }
    /** Cross a source out, or bring it back. */
    toggle(id) {
      const s = this.#sources.find((x) => x.id === id);
      if (!s) return;
      s.crossed = !s.crossed;
      this.#draw();
      this.dispatchEvent(new CustomEvent('source-toggle', { bubbles: true, composed: true, detail: { id, crossed: s.crossed, sure: this.sure, answer: this.answer } }));
    }

    /* ----- drawing ----- */

    #syncFold() { this.#ui.fold.setAttribute('aria-expanded', !this.collapsed); this.#ui.fold.setAttribute('aria-label', this.collapsed ? 'Show sources' : 'Hide sources'); }

    #addRow(s, animated) {
      const li = document.createElement('li');
      li.innerHTML = `<span class="tile">${glyph(s.icon, 19)}</span><div class="text"><p class="name"><b></b><i></i></p><p class="find roll"></p></div><button class="cut" type="button"></button>`;
      li.querySelector('b').textContent = s.title;
      li.querySelector('i').textContent = s.year ?? '';
      const agent = this.#agents[s.agent];
      if (agent) { const m = markFor(agent); m.setAttribute('role', 'img'); m.setAttribute('aria-label', `Found by ${agent.name}`); m.title = `Found by ${agent.name}`; li.lastElementChild.before(m); }
      const row = { li, find: li.querySelector('.find'), cut: li.querySelector('.cut'), x: LANE[0], born: animated ? performance.now() : 0 };
      row.cut.addEventListener('click', () => this.toggle(s.id));
      this.#rows.set(s.id, row);
      this.#ui.list.insertBefore(li, this.#ui.busy);
      if (animated && !this.collapsed) {
        const h = li.offsetHeight;
        li.animate([{ minHeight: 0, height: 0, opacity: 0, overflow: 'hidden' }, { minHeight: 0, height: `${h}px`, opacity: 1, overflow: 'hidden' }], { duration: ms(460), easing: SETTLE });
      }
    }

    #lane(s) { return !s.crossed && (s.id in this.#result.aside || (this.#result.top && s.claim !== this.#result.top.claim)) ? 1 : 0; }

    #reason() {
      const { top, rival, aside } = this.#result;
      if (!this.#sources.length) return 'No sources yet';
      if (!top) return 'Every source is crossed out';
      if (rival) return `${plural(top.count, 'source says', 'sources say')} this, ${plural(rival.count, 'says', 'say')} ${rival.lead.answer}`;
      const set = this.#sources.filter((s) => !s.crossed && s.id in aside).length;
      return `${plural(top.count, 'source backs', 'sources back')} this${set ? `, ${set} set aside` : ''}`;
    }

    #draw() {
      if (!this.#ui) return;
      const ui = this.#ui;
      const before = this.#result;
      this.#result = weigh(this.#sources);
      const { sure, answer, rival, aside } = this.#result;

      ui.ask.textContent = this.#question;
      roll(ui.answer, answer ?? (this.#sources.length ? 'No answer' : 'Looking'));
      roll(ui.why, this.#reason());
      ui.card.classList.toggle('split', Boolean(rival));
      ui.fill.style.width = `${sure}%`;
      ui.track.setAttribute('aria-valuenow', sure);
      // Leave a mark where confidence stood before it dropped.
      if (sure < before.sure) this.#peak = Math.max(this.#peak, before.sure);
      if (sure >= this.#peak) this.#peak = 0;
      if (this.#peak) ui.peak.style.left = `${this.#peak}%`;
      ui.peak.classList.toggle('on', this.#peak > 0);
      this.#count(sure);
      if (sure !== before.sure || answer !== before.answer) {
        ui.live.textContent = answer ? `${answer}, ${sure}% sure. ${this.#reason()}` : this.#reason();
        this.dispatchEvent(new CustomEvent('sure-change', { bubbles: true, composed: true, detail: { sure, answer, disputed: Boolean(rival) } }));
      }

      ui.stack.replaceChildren(...this.#team().map((id) => markFor(this.#agents[id])));
      this.#drawAgents();
      ui.list.classList.toggle('focus', Boolean(this.#focus));
      this.#sources.forEach((s) => {
        const row = this.#rows.get(s.id); const off = s.crossed;
        row.li.classList.toggle('hit', s.agent === this.#focus);
        row.li.classList.toggle('crossed', off);
        row.li.classList.toggle('aside', !off && s.id in aside);
        row.li.classList.toggle('against', !off && !(s.id in aside) && this.#lane(s) === 1);
        roll(row.find, off ? 'Crossed out by you' : (aside[s.id] ?? s.finding ?? s.answer));
        if (row.off !== off) {
          row.off = off; row.cut.innerHTML = glyph(off ? 'undo' : 'x', 18);
          row.cut.setAttribute('aria-label', `${off ? 'Bring back' : 'Cross out'} ${s.title}${s.year ? ` ${s.year}` : ''}`);
        }
      });
      ui.busy.hidden = !this.#busy;
      const who = this.#agents[this.#busyAgent];
      ui.busy.replaceChildren(...(who ? [markFor(who)] : []), document.createTextNode(who ? `${who.name} is ${this.#busy}` : this.#busy));
      this.#runRail();
    }

    // Agents that have found something or are working right now, in the order they joined.
    #team() { return [...new Set([...this.#sources.map((s) => s.agent), this.#busyAgent])].filter((id) => id in this.#agents); }

    #drawAgents() {
      const box = this.#ui.agents; const team = this.#team();
      [...box.children].filter((b) => !team.includes(b.dataset.id)).forEach((b) => b.remove());
      team.forEach((id) => {
        const agent = this.#agents[id];
        let b = [...box.children].find((x) => x.dataset.id === id);
        if (!b) {
          b = document.createElement('button'); b.type = 'button'; b.dataset.id = id;
          b.append(markFor(agent), agent.name, document.createElement('i'));
          b.addEventListener('click', () => { this.#focus = this.#focus === id ? null : id; this.#draw(); });
          box.append(b);
          b.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: ms(360), easing: SETTLE });
        }
        const n = this.#sources.filter((s) => s.agent === id).length;
        b.lastElementChild.textContent = n || '';
        b.classList.toggle('on', id === this.#busyAgent);
        b.setAttribute('aria-pressed', id === this.#focus);
        b.setAttribute('aria-label', `${agent.name}, ${plural(n, 'source', 'sources')}. Show only these`);
      });
    }

    #count(to) {
      cancelAnimationFrame(this.#countFrame);
      const from = this.#shown; const start = performance.now(); const length = ms(650) || 1;
      const step = (now) => {
        const p = Math.min(1, Math.max(0, (now - start) / length));
        this.#shown = Math.round(from + (to - from) * (1 - (1 - p) ** 3));
        this.#ui.sure.textContent = `${this.#shown}% sure`;
        if (p < 1) this.#countFrame = requestAnimationFrame(step);
      };
      step(start);
    }

    // The line is redrawn from real row positions while anything is moving, then stops.
    #runRail() {
      const from = new Map([...this.#rows].map(([id, r]) => [id, r.x]));
      const start = performance.now(); const length = ms(520) || 1;
      cancelAnimationFrame(this.#railFrame);
      const step = (now) => {
        const p = Math.min(1, Math.max(0, (now - start) / length)); const e = 1 - (1 - p) ** 3.4;
        this.#sources.forEach((s) => { const r = this.#rows.get(s.id); const to = LANE[this.#lane(s)]; r.x = from.get(s.id) + (to - from.get(s.id)) * e; });
        this.#paintRail();
        this.#railFrame = p < 1 ? requestAnimationFrame(step) : 0;
      };
      step(start);
    }

    #paintRail() {
      const { list, busy, rail } = this.#ui;
      const y = (li) => li.offsetTop + Math.min(li.offsetHeight / 2, 29);
      const paths = []; const dots = []; let main = null;
      const curve = (a, b) => { const m = (b.y - a.y) * 0.55; return `M${a.x} ${a.y}C${a.x} ${a.y + m} ${b.x} ${b.y - m} ${b.x} ${b.y}`; };
      this.#sources.forEach((s) => {
        const r = this.#rows.get(s.id); const at = { x: r.x, y: y(r.li) }; const other = this.#lane(s) === 1; const set = s.id in this.#result.aside;
        const color = s.crossed ? 'var(--line)' : other ? (set ? 'var(--line)' : 'var(--no)') : 'var(--yes)';
        const origin = main || (other && { x: LANE[0], y: at.y - 22 });
        if (origin) paths.push(`<path d="${curve(origin, at)}" stroke="${color}" ${other && set ? 'stroke-dasharray="1 6"' : ''}/>`);
        if (s.crossed) dots.push(`<circle cx="${at.x}" cy="${at.y}" r="3.5" fill="var(--card)" stroke="var(--faint)" stroke-width="2"/>`);
        else dots.push(`<circle cx="${at.x}" cy="${at.y}" r="${set ? 4 : 5.5}" fill="${set ? 'var(--card)' : color}" stroke="${set ? 'var(--faint)' : 'var(--card)'}" stroke-width="${set ? 2 : 3}"/>`);
        if (!other) main = at;
        else if (!main) main = { x: LANE[0], y: at.y - 22 };
      });
      if (this.#busy) {
        const at = { x: LANE[0], y: busy.offsetTop + busy.offsetHeight / 2 };
        if (main) paths.push(`<path d="${curve(main, at)}" stroke="var(--line)"/>`);
        dots.push(`<circle class="ping" cx="${at.x}" cy="${at.y}" r="5" fill="var(--faint)"/><circle cx="${at.x}" cy="${at.y}" r="4.5" fill="var(--soft)"/>`);
      }
      rail.setAttribute('viewBox', `0 0 48 ${Math.max(1, list.offsetHeight)}`);
      rail.innerHTML = paths.join('') + dots.join('');
    }
  }

  if (!customElements.get('second-source')) customElements.define('second-source', SecondSource);
  window.SecondSource = SecondSource;
})();
