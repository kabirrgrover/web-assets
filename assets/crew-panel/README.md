# crew-panel

![crew-panel demo](demo/preview.gif)

Full walkthrough: [demo/demo.mp4](demo/demo.mp4)

A small panel that pops out of a button and shows a crew of agents at work, as a Web Component. No container: the bubbles, pills and card float over your app, and the page blurs softly behind them. Each agent gets a dot-matrix loader and a live percentage. The card lists the subagents with progress rings, and a row can unfold into choices. Light and dark. Zero dependencies.

```
crew-panel.js   the component (classic script)
index.html      demo over a stand-in canvas in white, grey or dark, scripted, no model behind it
demo/           walkthrough video, GIF preview, screenshot
```

Based on the interaction in [@AdheebHameed's agent canvas](https://x.com/AdheebHameed/status/2133951220784271473). Code, icons and content are original.

## Use it

Put it in a corner of any positioned parent.

```html
<script src="crew-panel.js"></script>
<crew-panel id="panel" name="Relay" style="position:absolute;top:18px;right:20px"></crew-panel>

<script>
  const panel = document.getElementById('panel');
  panel.open();
  panel.user('Find a better cover');
  panel.say('On it.');

  const crew = panel.crew([
    { id: 'lead', name: 'Lead', color: '#d9702f', motion: 'rise', model: 'Opus 5.6' },
    { id: 'cover', name: 'Cover', color: '#2f9464', motion: 'rain', icon: 'image', task: 'Calm photo, no people',
      choices: [{ id: 'a', label: 'Low tide', image: 'url(/a.jpg)' }, { id: 'b', label: 'Salt flat', image: 'url(/b.jpg)' }], value: 'a' },
  ]);
  crew.set('cover', { pct: 45, status: 'Seeing how it feels', count: '18 of 40' });
  crew.show('lead');      // open the card
  crew.unfold('cover');   // unfold one row

  panel.addEventListener('choose', (e) => console.log(e.detail.agent, e.detail.value));
</script>
```

## Methods

| method | what it does |
|---|---|
| `open()` / `close()` / `toggle()` | pop out or tuck away. Work keeps counting in the "agents running" chip |
| `user(text)` | the person's bubble |
| `say(text, { name })` | crew bubble, words sharpen in. Resolves with `{ remove() }` |
| `crew(agents)` | pills. The first agent is the lead, the rest are its subagents |
| `crew.set(id, { pct, status, count, value })` | update an agent. `pct: 100` settles it into a tick |
| `crew.show(id)` / `crew.unfold(id)` / `crew.fold()` | open the card / unfold a row / close the card |
| `clear()` | empty it |

Events: `choose` `{ agent, value }`, `toggle` `{ open }`, `send` `{ text }`.

Add the `composer` attribute for a small reply box at the bottom. Off by default.

Loader motions: `snake`, `orbit`, `rain`, `rise`. Icons: `text`, `chart`, `image`, `check`, `scissors`, `drop`, `music`, `code`, `search`, or add one with `CrewPanel.icon('star', '<path d="..."/>')` on a 20x20 grid. `image` is any CSS background value, so only pass URLs you trust.

## Theming

Attributes: `name`, `icon`, `theme="dark"`, `composer`, `placeholder`. Slot: `bar`, for your own buttons beside the trigger. CSS variables: `--cp-font`, `--cp-accent`, `--cp-card`, `--cp-ink`, `--cp-muted`, `--cp-line`, `--cp-soft`, `--cp-veil`, `--cp-max-height`. On a pure white page, set `--cp-veil: rgb(255 255 255/.8)` so the blur behind the panel matches. Respects reduced motion.
