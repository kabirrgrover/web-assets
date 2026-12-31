# moon-calendar

![moon-calendar demo](demo/preview.gif)

Full walkthrough: [demo/demo.mp4](demo/demo.mp4)

A spiral-bound calendar where every day shows that night's moon. Turn the month and the page bends over the metal rings, showing a constellation printed on its back, while the big moon above runs through the month in time-lapse. Hover or tap any day to see its moon up close. Zero dependencies, no images, works offline.

```
moon-calendar.js   the component (classic script)
index.html         demo
demo/              walkthrough video, GIF preview, screenshot
```

## Use it

```html
<div id="cal"></div>

<script src="moon-calendar.js"></script>
<script>
  const cal = MoonCalendar.create(document.getElementById('cal'), {
    marks: { '2027-01-22': 'Camping' }
  });
</script>
```

Or straight from this repo:

```html
<script src="https://cdn.jsdelivr.net/gh/kabirrgrover/web-assets@main/assets/moon-calendar/moon-calendar.js"></script>
```

## Ways to turn the page

- Arrow buttons. Click fast and several pages fly at once.
- Drag the page up for next month, down for the previous one. Let go early and it falls back.
- Left / Right or Page Up / Page Down while focus is in the calendar.

## Options

| Option | Default | Notes |
| --- | --- | --- |
| `month` | current | `'YYYY-MM'` to open on. |
| `today` | now | `Date` or `'YYYY-MM-DD'`. |
| `hemisphere` | `'north'` | `'south'` turns the moons the way they look down there. |
| `marks` | `{}` | `{ 'YYYY-MM-DD': 'Label' }` puts a dot on the day. |
| `locale` | `'en-US'` | Passed to `Intl` for months, weekdays and times. |
| `weekStart` | `1` | `0` Sunday, `1` Monday. |
| `moon` | `['#fff0dc', '#5f2c57']` | Lit side, dark side. |
| `drag` | `true` | While on, a touch that starts on the calendar won't scroll the page. |
| `strips` | `26` | Slices the bending page is cut into. |
| `rings` | `12` | |
| `labels` | English | Every visible string, including the full moon names. |
| `onChange` | none | `({ year, month, phases })` |
| `onSelect` | none | `(date, phase)` |
| `manual` | `false` | No animation loop. Call `cal.step(seconds)` yourself. |

## API

```js
cal.next(); cal.prev(); cal.today();
cal.goTo('2027-08');
cal.setMarks({ '2027-08-17': 'Beach night' });
cal.month();             // { year, month }
cal.destroy();

// No calendar needed for these
MoonCalendar.phase(new Date());                  // { angle, illumination, index, waxing }
MoonCalendar.phases('2027-01', '2027-07');       // [{ name, date }] new, quarter and full moons
```

## How accurate is it

Phases come from the main terms of the lunar series in Meeus, *Astronomical Algorithms*. Checked against `astronomy-engine` for 792 phases across 1990 to 2060, the worst was off by 2.7 minutes. Times show in the viewer's own time zone. Each day is drawn as of 9 PM, except the day of an exact phase, which shows that phase.

Full moon names are the common North American ones. The second full moon in a month is the Blue Moon.

## Theming

Set these on the calendar element with an id or inline style, so they beat the defaults on `.mc`:

| Property | Default | |
| --- | --- | --- |
| `--mc-paper`, `--mc-ink`, `--mc-muted`, `--mc-faint` | cream, plum | The page |
| `--mc-back`, `--mc-back-ink` | `#ff6b4a`, `#ffe9d6` | Back of the page and its stars |
| `--mc-accent` | `#f0492a` | Today, selection, marks |
| `--mc-out`, `--mc-out-muted` | cream, pink | Text off the page |
| `--mc-shade` | `40,8,34` | Shadow color as `r,g,b` |
| `--mc-font` | inherit | |

## Accessibility and motion

- Days are real buttons labeled with date, phase, percent lit and any mark.
- The month and moon are announced after each change.
- `prefers-reduced-motion` swaps months instantly and turns dragging off.

## Credit

The page-over-the-rings turn started from Maksym Kunytsia's [subscription calendar](https://x.com/marten_maxxx/status/2135395547121176906). The moon idea, code and art are my own.
