# dot-progress

![dot-progress demo](demo/preview.gif)

Full walkthrough: [demo/demo.mp4](demo/demo.mp4)

A status card for multi-step work: deploys, imports, agent runs. Waves of small square dots fall from the status bar into the step list, and the list glows softly as each wave lands. The dots carry the progress: the lit area widens from left to right as work gets done, turns red and stalls when a step fails, and ends with one green sweep. Zero dependencies.

```
dot-progress.js   the component (classic script)
index.html        demo with a pretend deploy
demo/             walkthrough video, GIF preview, screenshot
```

## Use it

```html
<div id="job"></div>

<script src="dot-progress.js"></script>
<script>
  const job = DotProgress.create(document.getElementById('job'), {
    name: 'atlas-web',
    detail: 'main',
    steps: [
      { label: 'Installing packages', status: 'is preparing' },
      { label: 'Building 31 routes', status: 'is building' },
      { label: 'Uploading to 14 regions', status: 'is uploading' }
    ]
  });

  // One async function per step. Throwing marks the step as failed.
  job.run([
    () => install(),
    report => build(p => report(p)),   // report 0 to 1 if you know it
    () => upload()
  ]);
</script>
```

Or straight from this repo:

```html
<script src="https://cdn.jsdelivr.net/gh/kabirrgrover/web-assets@main/assets/dot-progress/dot-progress.js"></script>
```

### Driving it yourself

When the work happens somewhere else and you only get events:

```js
job.start();
job.progress(0.4);              // how far into the current step
job.next();                     // finish this step, start the next (or finish)
job.fail('Region timed out');
```

A step that never reports still creeps forward slightly, so it doesn't look stuck.

## Options

| Option | Default | Notes |
| --- | --- | --- |
| `name`, `detail` | `''` | Shown as `name · detail` in the bar. |
| `steps` | `[]` | `{ label, status }`. `status` is the bar text while that step runs. |
| `ready`, `done`, `failed` | `is waiting`, `is live`, `failed` | Bar text for the other states. |
| `retry` | `'Try again'` | Button shown after a failure. `''` hides it. |
| `onRetry` | none | `(stepIndex)`, replaces the built-in retry. |
| `icon` | cube | SVG or `<img>` markup. Inserted as HTML, so never pass user input. |
| `dots` | blues | Hex colors the dots are picked from. |
| `good`, `bad` | green, red | |
| `cell`, `dot` | `12`, `4` | Grid spacing and dot size in px. |
| `period` | `2.4` | Seconds between waves. |
| `manual` | `false` | No animation loop. Call `job.step(seconds)` yourself. |

## API

```js
job.run(fns);      // resolves true when done, false if a step failed or another run took over
job.retry();       // carries on from the failed step
job.start(); job.progress(p); job.next(); job.fail(reason); job.reset();
job.state();       // { status, step, progress, seconds }
job.redraw();      // after changing theme variables
job.destroy();
```

## Theming

Light by default. Add class `dp-dark` for dark, or `dp-auto` to follow the system.

Set these with an id or inline style to override: `--dp-ink`, `--dp-muted`, `--dp-panel` (use a hex color), `--dp-line`, `--dp-rim`, `--dp-rim-hi`, `--dp-shadow`, `--dp-gap` (space the dots fall through), `--dp-font`.

## Accessibility and motion

- Each change of status is announced once. The dots are hidden from screen readers.
- Steps are an ordered list with `aria-current` on the active one.
- `prefers-reduced-motion` swaps the waves for a still band of dots that fills up, so progress still shows.
- The loop stops when nothing is running or the card is off screen.

## Credit

Based on a [progress concept by Gabriel](https://x.com/gabriell_lab/status/2133219066382827598). Code is my own, along with tying the dots to real progress, the failed state and retry.
