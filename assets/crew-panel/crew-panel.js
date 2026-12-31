/*!
 * <crew-panel> v1.0.0
 * A small panel that pops out of a button and shows a crew of agents at work.
 * Sits over your app, not a chat screen. Framework-free web component.
 * MIT License.
 */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (cls, html, tag = 'div') => { const n = document.createElement(tag); n.className = cls; if (html != null) n.innerHTML = html; if (tag === 'button') n.type = 'button'; return n; };

  /* ---------- 4x4 loader, one motion per agent, settles into a tick ---------- */
  const PATH = {
    snake: [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12],
    orbit: [0, 1, 2, 3, 11, 12, 13, 4, 10, 15, 14, 5, 9, 8, 7, 6],
    rain: [0, 9, 4, 13, 1, 10, 5, 14, 2, 11, 6, 15, 3, 12, 7, 8],
    rise: [12, 13, 14, 15, 8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3],
  };
  const TICK = [8, 13, 10, 7];
  const matrix = (m) => `<span class="mx" aria-hidden="true">${(PATH[m] || PATH.snake).map((o, i) => `<i${TICK.includes(i) ? ' class="t"' : ''} style="animation-delay:${(o * 0.1 - 1.6).toFixed(1)}s"></i>`).join('')}</span>`;

  /* ---------- Icons for the rows. Add more with CrewPanel.icon(name, svgPaths) ---------- */
  const ICONS = {
    text: '<path d="M4 6h12M4 10h12M4 14h7"/>',
    chart: '<path d="M4 16V9M8.5 16V4M13 16v-5M17 16V7"/>',
    image: '<rect x="3" y="4" width="14" height="12" rx="2.5"/><path d="m3.5 14 4-4 3 3 2-2 4 3.5"/><circle cx="12.8" cy="7.8" r="1"/>',
    check: '<path d="m4.5 10.5 3.6 3.6 7.4-8"/>',
    scissors: '<circle cx="5.5" cy="6" r="2"/><circle cx="5.5" cy="14" r="2"/><path d="M7.2 7.2 16 14M7.2 12.8 16 6"/>',
    drop: '<path d="M10 3c3 3.6 4.6 6 4.6 8.2a4.6 4.6 0 0 1-9.2 0C5.4 9 7 6.6 10 3Z"/>',
    music: '<path d="M8 14.500V5l7-1.500V13"/><circle cx="6" cy="14.5" r="2"/><circle cx="13" cy="13" r="2"/>',
    code: '<path d="m7 6-4 4 4 4M13 6l4 4-4 4"/>',
    search: '<circle cx="9" cy="9" r="5"/><path d="m13 13 3.5 3.5"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.text}</svg>`;

  const words = (t) => String(t).split(/\s+/).filter(Boolean).map((w, i) => `<span class="w" style="animation-delay:${120 + i * 48}ms">${esc(w)}</span>`).join(' ');

  // Only the characters that changed roll.
  function roll(node, value) {
    const next = String(value), prev = node.dataset.v;
    if (prev === next) return;
    node.dataset.v = next;
    if (prev == null || calm()) { node.textContent = next; return; }
    const pad = next.length - prev.length;
    node.innerHTML = [...next].map((c, i) => { const o = prev[i - pad]; return o === c ? esc(c) : `<span class="rl"><b>${esc(c)}</b><u aria-hidden="true">${esc(o || '')}</u></span>`; }).join('');
    setTimeout(() => { if (node.dataset.v === next) node.textContent = next; }, 420);
  }

  const CSS = `
:host{--card:var(--cp-card,#fff);--ink:var(--cp-ink,#1c1c1f);--mut:var(--cp-muted,#77777f);--line:var(--cp-line,#ececef);--soft:var(--cp-soft,#f4f4f6);--accent:var(--cp-accent,#1f6f5c);--veil:var(--cp-veil,rgb(245 245 247/.72));
 --sh:0 0 0 1px rgb(20 20 30/.06),0 1px 2px rgb(20 20 30/.08),0 6px 16px -6px rgb(20 20 30/.16);--big:0 0 0 1px rgb(20 20 30/.06),0 2px 4px rgb(20 20 30/.05),0 22px 48px -16px rgb(20 20 30/.28);--ease:cubic-bezier(.22,1.1,.3,1);
 display:block;width:min(100%,440px);font:400 15px/1.4 var(--cp-font,ui-sans-serif,system-ui,sans-serif);color:var(--ink);position:relative;pointer-events:none;color-scheme:light;container-type:inline-size}
:host([theme=dark]){--card:var(--cp-card,#26272b);--ink:var(--cp-ink,#f3f3f5);--mut:var(--cp-muted,#a3a4ad);--line:var(--cp-line,#37383e);--soft:var(--cp-soft,#303137);--veil:var(--cp-veil,rgb(22 22 26/.72));--sh:0 0 0 1px rgb(255 255 255/.08),0 8px 18px -8px #000;--big:0 0 0 1px rgb(255 255 255/.09),0 24px 50px -16px #000;color-scheme:dark}
*{box-sizing:border-box;min-width:0}button,input{font:inherit;color:inherit;border:0;background:none;padding:0}button{cursor:pointer}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.veil{position:absolute;inset:-24px -24px -40px -110px;background:var(--veil);backdrop-filter:blur(13px);-webkit-backdrop-filter:blur(13px);opacity:0;transition:opacity .45s;-webkit-mask:linear-gradient(90deg,transparent,#000 34%),linear-gradient(#000 78%,transparent);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,transparent,#000 34%) intersect,linear-gradient(#000 78%,transparent)}
.open .veil{opacity:1}
.bar{position:relative;z-index:2;display:flex;justify-content:flex-end;align-items:center;gap:9px}.bar>*,::slotted(*){pointer-events:auto}
.run,.btn{height:40px;border-radius:13px;background:var(--card);box-shadow:var(--sh);display:flex;align-items:center;gap:10px;font-weight:500}
.run{padding:0 14px 0 12px;font-size:14.5px;font-variant-numeric:tabular-nums;animation:pop .45s var(--ease)}.run[hidden]{display:none}
.btn{width:42px;justify-content:center;position:relative;transition:background .2s,transform .15s}.btn:hover,.open .btn{background:var(--soft)}.btn:active{transform:scale(.94)}.btn svg{width:21px}
.btn i{position:absolute;top:-3px;right:-3px;width:11px;height:11px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 2px var(--card);transform:scale(0);transition:transform .3s var(--ease)}.new .btn i{transform:none}
.body{position:relative;z-index:1;max-height:var(--cp-max-height,none);overflow-y:auto;scrollbar-width:none;margin:0 -28px -40px;padding:14px 28px 48px;visibility:hidden;pointer-events:none;transition:visibility 0s .35s}
.body::-webkit-scrollbar{display:none}
.open .body{visibility:visible;pointer-events:auto;transition:none}
.th{display:flex;flex-direction:column;align-items:flex-start;gap:9px}
.th>*{transform-origin:100% 0;transition:opacity .25s,transform .35s var(--ease),filter .3s}
.root:not(.open) .th>*{opacity:0;filter:blur(8px);transform:translateY(-14px) scale(.94)}
.open .th>*{transition-delay:calc(var(--i,0)*45ms)}
@keyframes pop{from{opacity:0;filter:blur(9px);transform:translateY(10px) scale(.93)}}
.me,.bub{background:var(--card);box-shadow:var(--sh);border-radius:20px;padding:12px 17px;font-size:16px;overflow-wrap:anywhere;animation:pop .5s var(--ease) backwards}
.me{align-self:flex-end;max-width:84%;padding-inline:18px;margin-bottom:3px}.bub{max-width:88%}
.who{display:flex;align-items:center;gap:8px;font-weight:500;font-size:14.5px;padding-left:3px;animation:pop .45s var(--ease) backwards}.who span{color:var(--mut);font-weight:400}
.who i{width:23px;height:23px;border-radius:7px;background:var(--accent);color:#fff;display:grid;place-items:center}.who svg{width:15px}
.gone{animation:gone .28s ease-in forwards}@keyframes gone{to{opacity:0;filter:blur(8px);transform:translateY(8px) scale(.97)}}
.w{display:inline-block;animation:sharp .5s ease-out backwards}@keyframes sharp{from{opacity:0;filter:blur(7px)}}
.mx{display:inline-grid;grid-template-columns:repeat(4,4.4px);gap:1px;color:var(--c,var(--ink));flex:none}.mx i{height:4.4px;border-radius:1px;background:currentColor;opacity:.13;transition:opacity .4s}
.on .mx i{animation:cell 1.6s infinite linear}@keyframes cell{0%,34%,100%{opacity:.13}6%{opacity:1}16%{opacity:.6}}
.ok .mx .t{opacity:1}.ok .mx i{animation:none}
.pills{display:flex;flex-wrap:wrap;gap:8px}
.pill{display:flex;align-items:center;gap:9px;height:40px;padding:0 14px 0 12px;border-radius:20px;background:var(--card);box-shadow:var(--sh);font-weight:500;animation:pop .5s var(--ease) backwards;transition:box-shadow .25s,color .25s}
.pc{color:var(--mut);font-weight:400;font-variant-numeric:tabular-nums;white-space:nowrap}
.pill:hover{box-shadow:0 0 0 1px color-mix(in srgb,var(--c) 35%,transparent),0 6px 16px -6px rgb(20 20 30/.2)}.pill[aria-expanded=true]{box-shadow:0 0 0 1.6px color-mix(in srgb,var(--c) 55%,transparent),0 6px 16px -6px color-mix(in srgb,var(--c) 40%,transparent)}
.pill.idle{color:var(--mut);padding-left:15px}.pill.idle .mx{display:none}
.card{width:100%;background:var(--card);box-shadow:var(--big);border-radius:22px;padding:0 18px;overflow:hidden;animation:pop .55s var(--ease) backwards}
.hd{display:flex;align-items:baseline;gap:8px;padding:15px 0 13px;font-weight:500}.hd span{color:var(--mut);font-weight:400;font-size:14.5px}.hd .n{margin-left:auto}
.ag{border-top:1px solid var(--line)}
.ag>button{width:100%;display:grid;grid-template-columns:28px 66px minmax(0,1fr) auto 20px;gap:11px;align-items:center;text-align:left;min-height:52px;padding:8px 0;position:relative}
.ag>button::before{content:"";position:absolute;inset:3px -9px;border-radius:12px;background:var(--soft);opacity:0;transition:opacity .15s;z-index:-1}.card{isolation:isolate}.ag>button:hover::before{opacity:1}
.ic{width:28px;height:28px;border-radius:9px;display:grid;place-items:center;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);transition:filter .3s,opacity .3s}.ic svg{width:17px}
.nm{color:var(--mut);transition:color .2s}.ag.sel .nm{color:var(--ink);font-weight:500}.ag.idle .ic{filter:grayscale(1);opacity:.7}.ag.idle .tk{color:var(--mut)}
.ring{width:20px;height:20px;transform:rotate(-90deg);fill:none;stroke-width:2.7;stroke:color-mix(in srgb,var(--c) 18%,transparent)}.ring .v{stroke:var(--c);stroke-linecap:round;stroke-dasharray:var(--p,0) 100;transition:stroke-dasharray .4s linear}.idle .ring .v{opacity:0}
.fold{display:grid;grid-template-rows:0fr;transition:grid-template-rows .42s var(--ease)}.fold>div{overflow:hidden;opacity:0;filter:blur(7px);visibility:hidden;transition:opacity .25s,filter .35s,visibility .35s}
.sel .fold{grid-template-rows:1fr}.sel .fold>div{opacity:1;filter:none;visibility:visible}
.sub{position:relative;margin-left:39px;padding:3px 3px 15px;display:grid;gap:9px}.sub::before{content:"";position:absolute;left:-25px;top:-2px;bottom:25px;width:17px;border:solid var(--line);border-width:0 0 1.5px 1.5px;border-radius:0 0 0 9px}
.chs{display:flex;flex-wrap:wrap;gap:8px}.chs:empty{display:none}
.ch{display:flex;align-items:center;gap:8px;height:38px;padding:0 12px 0 6px;border-radius:12px;background:var(--soft);color:var(--mut);transition:background .25s,color .25s,box-shadow .25s}.ch:hover{color:var(--ink)}.ch[aria-pressed=true]{background:var(--card);color:var(--ink);font-weight:500;box-shadow:var(--sh)}
.ch i{width:26px;height:26px;border-radius:8px;background:var(--soft) center/cover;box-shadow:inset 0 0 0 1px rgb(0 0 0/.07)}
.st{display:flex;justify-content:space-between;gap:10px;color:var(--mut);font-size:14.5px;font-variant-numeric:tabular-nums}
form{width:100%;display:flex;align-items:center;height:48px;padding:0 5px 0 17px;border-radius:24px;background:var(--card);box-shadow:var(--sh)}form[hidden]{display:none}form:focus-within{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 60%,transparent)}form input{flex:1;font-size:16px;outline:none!important}form input::placeholder{color:var(--mut)}form button{width:38px;height:38px;border-radius:50%;background:var(--ink);color:var(--card);display:grid;place-items:center}form svg{width:18px}
.rl{display:inline-block;position:relative;overflow:hidden;vertical-align:bottom}.rl b{display:inline-block;font-weight:inherit;animation:up .4s var(--ease)}.rl u{position:absolute;right:0;top:0;text-decoration:none;animation:aw .4s var(--ease) forwards}
@keyframes up{from{transform:translateY(80%);filter:blur(2px);opacity:0}}@keyframes aw{to{transform:translateY(-80%);filter:blur(2px);opacity:0}}
@container(max-width:400px){.card{padding:0 14px}.ag>button{grid-template-columns:28px minmax(0,1fr) auto 20px;gap:1px 10px}.ic{grid-row:1/3}.tk{grid-column:2;grid-row:2;font-size:14px}.nm{font-size:13.5px}.pc,.ring{grid-row:1/3}.ag .pc{grid-column:3;grid-row:1/3}.ring{grid-column:4}.sub{margin-left:32px}.sub::before{left:-18px;width:12px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.on .mx i{opacity:.55}}
`;

  class CrewPanel extends HTMLElement {
    static icon(name, paths) { ICONS[name] = paths; }

    connectedCallback() {
      if (this.shadowRoot) return;
      const r = this.attachShadow({ mode: 'open' });
      r.innerHTML = `<style>${CSS}</style><div class="root"><div class="veil"></div>
<div class="bar"><button type="button" class="run on" hidden>${matrix('snake')}<span></span></button><slot name="bar"></slot><button type="button" class="btn" aria-expanded="false" aria-label="Agents"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M10 3a7 7 0 1 1-3.3 13.200L3.3 17l.9-3.200A7 7 0 0 1 10 3Z"/></svg><i></i></button></div>
<div class="body"><div class="th" role="log"></div></div></div>`;
      this._r = r.querySelector('.root'); this._t = r.querySelector('.th'); this._run = r.querySelector('.run'); this._btn = r.querySelector('.btn'); this._crew = null;
      const f = this._f = el('', `<input id="crew-panel-message" aria-label="Message" autocomplete="off" placeholder="${esc(this.getAttribute('placeholder') || 'Reply')}"><button aria-label="Send"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5"/></svg></button>`, 'form');
      f.hidden = !this.hasAttribute('composer'); f.style.order = 9; this._t.append(f);
      f.onsubmit = (e) => { e.preventDefault(); const i = f.firstChild, v = i.value.trim(); if (!v) return; i.value = ''; this.user(v); this._fire('send', { text: v }); };
      this._btn.onclick = () => this.toggle(); this._run.onclick = () => this.open();
      this.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen) { this.close(); this._btn.focus(); } });
    }
    _fire(t, detail) { this.dispatchEvent(new CustomEvent(t, { detail, bubbles: true, composed: true })); }
    _add(n) { n.style.setProperty('--i', this._t.children.length - 1); this._f.before(n); if (!this.isOpen) this._r.classList.add('new'); else if (this._t.children.length > 2) { const b = this._t.parentElement; requestAnimationFrame(() => b.scrollTo({ top: b.scrollHeight, behavior: calm() ? 'auto' : 'smooth' })); } return n; }

    get isOpen() { return this._r.classList.contains('open'); }
    toggle(yes = !this.isOpen) { if (yes === this.isOpen) return; this._r.classList.toggle('open', yes); this._r.classList.remove('new'); this._btn.setAttribute('aria-expanded', String(yes)); this._fire('toggle', { open: yes }); }
    open() { this.toggle(true); }
    close() { this.toggle(false); }

    /** The person's message. */
    user(text) { const n = el('me'); n.textContent = text; return this._add(n); }
    /** A line from the crew. Resolves with { el, remove() } when the words have settled. */
    async say(text, { name = true } = {}) {
      const nm = this.getAttribute('name'); let w = null;
      if (name && nm) w = this._add(el('who', `<i>${icon(this.getAttribute('icon') || 'check')}</i>${esc(nm)} <span>now</span>`));
      const b = this._add(el('bub', words(text)));
      if (!calm()) await wait(300 + String(text).split(/\s+/).length * 48);
      return { el: b, remove: async () => { b.classList.add('gone'); if (!calm()) await wait(260); b.remove(); if (w) w.remove(); } };
    }
    /** Start a crew. The first agent is the lead, the rest are its subagents.
     *  { id, name, color, motion, icon, task, model, choices: [{ id, label, image }], value } */
    crew(agents) {
      const pills = el('pills'), map = new Map(), [lead, ...subs] = agents; let card = null, sel = null, row = null;
      agents.forEach((g, i) => {
        const a = { ...g, pct: 0, state: 'idle' };
        a.pill = pills.appendChild(el('pill idle', `${matrix(g.motion)}<span>${esc(g.name)}</span><span class="pc">next</span>`, 'button'));
        a.pill.style.setProperty('--c', g.color || '#6b7280'); a.pill.style.animationDelay = i * 90 + 'ms'; a.pill.setAttribute('aria-expanded', 'false');
        a.pill.onclick = () => (sel === g.id ? api.fold() : api.show(g.id)); map.set(g.id, a);
      });
      this._add(pills);
      const build = () => {
        card = el('card', `<div class="hd">${esc(lead.name)} <span>${esc(lead.model)}</span><span class="n">${subs.length} subagents</span></div>`);
        subs.forEach((g) => {
          const a = map.get(g.id);
          a.row = card.appendChild(el('ag', `<button type="button" aria-expanded="false"><span class="ic">${icon(g.icon)}</span><span class="nm">${esc(g.name)}</span><span class="tk">${esc(g.task)}</span><span class="pc"></span><svg class="ring" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><circle class="v" cx="10" cy="10" r="7.5" pathLength="100"/></svg></button><div class="fold"><div><div class="sub"><div class="chs"></div><div class="st"><span></span><span></span></div></div></div></div>`));
          a.row.style.setProperty('--c', g.color || '#6b7280'); a.row.firstChild.onclick = () => unfold(row === g.id ? null : g.id);
          const box = a.row.querySelector('.chs');
          (g.choices || []).forEach((c) => { const b = box.appendChild(el('ch', `<i></i>${esc(c.label)}`, 'button')); if (c.image) b.firstChild.style.background = c.image; b.dataset.id = c.id; b.onclick = () => { if (a.value === c.id) return; api.set(g.id, { value: c.id }); this._fire('choose', { agent: g.id, value: c.id }); }; });
          paint(a);
        });
        pills.after(card); card.style.setProperty('--i', 4);
      };
      const unfold = (id) => { row = id; subs.forEach((g) => { const r = map.get(g.id).row; r.classList.toggle('sel', g.id === id); r.firstChild.setAttribute('aria-expanded', String(g.id === id)); }); };
      const paint = (a) => {
        const t = a.state === 'idle' ? 'next' : a.state === 'done' ? 'done' : Math.round(a.pct) + '%';
        [a.pill, a.row].forEach((n) => { if (!n) return; n.classList.toggle('idle', a.state === 'idle'); n.classList.toggle('on', a.state === 'on'); n.classList.toggle('ok', a.state === 'done'); roll(n.querySelector('.pc'), t); });
        if (!a.row) return;
        a.row.querySelector('.ring').style.setProperty('--p', a.pct);
        const [s, c] = a.row.querySelectorAll('.st>span'), txt = a.status || (a.state === 'idle' ? 'Waiting for the others' : a.state === 'done' ? 'Finished' : 'Working');
        if (s.textContent !== txt) s.innerHTML = words(txt); roll(c, a.count || '');
        a.row.querySelectorAll('.ch').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === a.value)));
      };
      const api = {
        /** Patch an agent: { pct, status, count, value }. pct 100 finishes it. */
        set: (id, patch) => { const a = map.get(id); if (!a) return; Object.assign(a, patch); if ('pct' in patch) a.state = a.pct >= 100 ? 'done' : 'on'; paint(a); if (this._crew === api) count(); },
        get: (id) => { const { pct, status, value, state } = map.get(id); return { pct, status, value, state }; },
        /** Open the card on an agent. */
        show: (id = lead.id) => { if (!card) build(); sel = id; map.forEach((a, k) => a.pill.setAttribute('aria-expanded', String(k === id))); if (id !== lead.id) unfold(id); },
        /** Unfold one row without changing the selected pill. */
        unfold,
        fold: () => { sel = row = null; map.forEach((a) => { a.pill.setAttribute('aria-expanded', 'false'); a.row = null; }); if (card) { const c = card; card = null; c.classList.add('gone'); setTimeout(() => c.remove(), calm() ? 0 : 260); } },
      };
      const count = () => { const n = [...map.values()].filter((a) => a.state === 'on').length; this._run.hidden = !n; if (n) roll(this._run.lastElementChild, `${n} ${n === 1 ? 'agent' : 'agents'} running`); };
      this._crew = api; count(); return api;
    }
    clear() { [...this._t.children].forEach((n) => { if (n !== this._f) n.remove(); }); this._crew = null; this._run.hidden = true; this._r.classList.remove('new'); }
  }
  if (!customElements.get('crew-panel')) customElements.define('crew-panel', CrewPanel);
  window.CrewPanel = CrewPanel;
})();
