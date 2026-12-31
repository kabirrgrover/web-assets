# pocket-widgets

![pocket-widgets demo](demo/preview.gif)

Full walkthrough: [demo/demo.mp4](demo/demo.mp4)

Six small interface cards that actually work. Each one is its own Web Component, all in one script, with no dependencies.

| Element | What it does |
|---|---|
| `<now-spinning>` | Record player. The sleeve slides away, the arm drops, and dragging the record scrubs the track. Turn it over for side B. |
| `<boarding-pass>` | Change seat on a real seat map and the stub updates. Window seats get a view with a shade you can drag. |
| `<daily-rhythm>` | Log walks by hour, fill a glass of water, or follow a breathing flower. |
| `<profile-menu>` | Account menu with a highlight that follows the pointer and five real screens behind it. |
| `<design-huddle>` | People move from a stack into a call grid, with a ring that follows whoever is speaking. |
| `<share-project>` | Invite by email, change access, remove with undo, copy the link. |

```
pocket-widgets.js   all six components (classic script)
index.html          demo: the six cards in a grid
demo/               walkthrough video, GIF preview, screenshot
```

## Use it

```html
<script src="pocket-widgets.js"></script>
<boarding-pass></boarding-pass>
```

Give any card your own content. Anything you leave out keeps its default:

```js
document.querySelector('boarding-pass').data = { passenger: 'Kabir Grover', from: 'IAD', fromCity: 'Washington' };
```

The full shape of each `data` object is in the `defaults()` function at the top of its class.

## Events

They all bubble, with details in `event.detail`.

| Element | Events |
|---|---|
| `now-spinning` | `spin-change` |
| `boarding-pass` | `seat-change` |
| `daily-rhythm` | `water-change`, `move-change`, `breathe-done` |
| `profile-menu` | `menu-open`, `profile-change`, `seats-change`, `setting-change` |
| `design-huddle` | `huddle-change`, `mic-change`, `hand-change` |
| `share-project` | `invite`, `access-change` |

## Good to know

- Works with mouse, touch and keyboard, and respects reduced motion.
- Text from `data` is escaped before it reaches the page.
- No network calls, storage or tracking. The only outside thing it touches is the clipboard, when someone presses Copy link.
- Nothing is real behind the cards: no audio plays, no invites send, no calls connect. Listen for the events and wire up your own.
- It uses Inter if the page has it. Set `--pw-font` to change the font.

Icon shapes follow [Lucide](https://lucide.dev) (ISC license).
