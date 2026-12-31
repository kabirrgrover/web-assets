# second-source

![second-source demo](demo/preview.gif)

Full walkthrough: [demo/demo.mp4](demo/demo.mp4)

A research card that shows how sure an AI agent is. The bar is confidence, not progress, so it can go down. When two sources disagree, it drops, the line splits, and another agent has to find out who's right. Anyone can cross out a source they don't trust and watch the answer change. Light and dark, zero dependencies.

```
second-source.js   the component (classic script)
index.html         demo: how tall is Mount Everest?
demo/              walkthrough video, GIF preview, screenshot
```

## Use it

```html
<script src="second-source.js"></script>
<second-source></second-source>

<script>
  const card = document.querySelector('second-source');
  card.agents = {
    codex: { name: 'Codex', mark: 'braces' },
    claude: { name: 'Claude', mark: 'arcs', color: '#D9673F' },
  };
  card.start('How tall is Mount Everest?');
  card.status = { agent: 'codex', text: 'checking the data' };

  card.add({
    id: 'china', agent: 'codex', title: 'China survey', year: 2005, icon: 'radar',
    claim: 'lower', answer: '8,844.43 m', finding: '8,844.43 m, a different number', trust: 0.6,
  });
  card.add({
    id: 'joint', agent: 'claude', title: 'Nepal and China', year: 2020, icon: 'flag',
    claim: 'higher', answer: '8,848.86 m', finding: '8,848.86 m, announced together', trust: 0.85,
    settles: { china: 'Measured the rock, not the snow' },
  });
  card.status = '';
</script>
```

Call `add()` as your agent finds things. The component has no timers of its own.

## Source fields

| Field | What it does |
|---|---|
| `id` | Required, unique |
| `title`, `year` | Shown on the row |
| `agent` | Which agent found it, matching a key in `card.agents` |
| `answer` | What this source says the answer is |
| `finding` | The line under the title. Defaults to `answer` |
| `claim` | Sources with the same claim back each other up, even if the wording differs. Defaults to `answer` |
| `trust` | 0 to 1, how much you believe it. Defaults to 0.5 |
| `settles` | `{ otherId: 'reason' }`. Sets another source aside and shows why |
| `icon` | `compass`, `satellite`, `radar`, `flag`, `web` or `page` |

## Agents

`card.agents` takes `{ id: { name, mark, color } }`. Set it before adding sources. Each agent gets a chip with its source count, and pressing one shows only what that agent found. The chip pulses while its agent is working.

The built-in marks (`arcs`, `braces`, `twins`, `dot`) are original stand-ins, not company logos. To use a real logo, pass a file you have the right to use:

```js
card.agents = { claude: { name: 'Claude', logo: '/logos/claude.svg' } };
```

## How sure is worked out

It's real math on whatever you add, not a script.

- Sources that agree stack up: two at 50% make 75%.
- A rival claim that's still standing pulls the number down.
- A source that's been set aside or crossed out doesn't count.
- The answer shown comes from the most trusted source on the winning side.

`SecondSource.weigh(sources)` gives you the same result without the card. `trust` is yours to set, so the percentage is only as honest as those numbers.

## Everything else

| | |
|---|---|
| `card.sure`, `card.answer`, `card.sources` | Read the current state |
| `card.toggle(id)` | Cross a source out, or bring it back |
| `collapsed` | Attribute. Shows just the answer |
| `theme="dark"` | Attribute |
| `--ss-font`, `--yes`, `--no`, `--card`, `--ink` | CSS variables |
| `sure-change` | Event: `{ sure, answer, disputed }` |
| `source-toggle` | Event: `{ id, crossed, sure, answer }` |

Works with keyboard and touch, announces changes to screen readers, and respects reduced motion. Text you pass in is never treated as HTML.

## Credits

Sparked by [Flo's agent task card](https://x.com/flohoeller/status/2134730808380313666) from affectUI, where the line bends when a step fails. Written from scratch with a different idea behind the bend. The Everest heights are real published figures. The trust scores, and which agent found what, are made up for the demo. Agent names belong to their owners.
