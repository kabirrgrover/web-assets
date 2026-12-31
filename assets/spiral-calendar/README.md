# spiral-calendar

![spiral-calendar demo](demo/preview.gif)

Full walkthrough: [demo/demo.mp4](demo/demo.mp4)

A spiral-bound month calendar for subscriptions, bills or anything that repeats. Change month and the page peels up from the bottom, bends over the metal rings and drops behind, showing the next month underneath. The total rolls to the new amount and the list follows. Zero dependencies, real DOM, CSS 3D.

```
spiral-calendar.js   the component (classic script)
index.html           demo with made-up subscriptions
demo/                walkthrough video, GIF preview, screenshot
```

## Use it

```html
<div id="cal"></div>

<script src="spiral-calendar.js"></script>
<script>
  const cal = SpiralCalendar.create(document.getElementById('cal'), {
    items: [
      { name: 'Loopcast', amount: 12.99, day: 18, icon: { bg: '#12a05c' } },
      { name: 'Reel House', amount: 17.99, day: 28, icon: { src: 'reel.png' } },
      { name: 'Domain', amount: 14, day: 13, every: 'year', month: 1 }
    ]
  });
</script>
```

Or straight from this repo:

```html
<script src="https://cdn.jsdelivr.net/gh/kabirrgrover/web-assets@main/assets/spiral-calendar/spiral-calendar.js"></script>
```

Leave about 150px above the calendar. The total sits there by default, and the page swings through that space.

## Ways to turn the page

- Arrow buttons. Click fast and several pages fly at once.
- Drag the page up for next month, down for the previous one. Let go early and it falls back.
- Left / Right or Page Up / Page Down while focus is in the calendar.

Click a payment on the calendar to light up its row, or a row to light up its day.

## Items

| Key | Notes |
| --- | --- |
| `name`, `amount` | Required. `amount` is a number. |
| `day` | Day of the month. `31` lands on the last day of shorter months. |
| `every` | `'year'` for yearly, otherwise monthly. |
| `month` | 1 to 12, for yearly items. |
| `from`, `until` | `'YYYY-MM'`, first and last month it shows. |
| `icon` | `{ src }`, `{ svg }` or `{ text }`, plus `bg` and `fg` colors. Default is the first letter. `svg` is inserted as HTML, so never pass user input to it. |

In the current month, days before `today` are ticked as paid and left out of the total.

## Options

| Option | Default | Notes |
| --- | --- | --- |
| `month` | current | `'YYYY-MM'` to open on. |
| `today` | now | `Date` or `'YYYY-MM-DD'`. |
| `currency`, `locale` | `USD`, `en-US` | Passed to `Intl`, which also names months and weekdays. |
| `weekStart` | `1` | `0` Sunday, `1` Monday. |
| `sort` | `'date'` | Or `'price'`. |
| `drag` | `true` | Drag to turn. While on, a touch that starts on the calendar won't scroll the page. |
| `strips` | `26` | Slices the bending page is cut into. Fewer is cheaper, more is smoother. |
| `rings` | `12` | |
| `labels` | English | Every visible string. |
| `onChange` | none | `({ year, month, total, items })` |
| `onSelect` | none | `(item, date)` |
| `manual` | `false` | No animation loop. Call `cal.step(seconds)` yourself. |

## API

```js
cal.next(); cal.prev(); cal.today();
cal.goTo('2027-03');     // one flip, however far
cal.setItems(items);
cal.month();             // { year, month }
cal.destroy();
```

## Theming

Set these on the calendar element with an id or inline style, so they beat the defaults on `.sc`:

| Property | Default | |
| --- | --- | --- |
| `--sc-ink`, `--sc-muted`, `--sc-faint` | `#17150f`, `#6d685c`, `#b9b4a8` | Text on the paper |
| `--sc-label` | `--sc-muted` | Secondary text off the paper |
| `--sc-paper`, `--sc-paper-back` | `#fff`, `#f7f5f0` | Front and back of a page |
| `--sc-today`, `--sc-today-ink` | ink, white | Today marker |
| `--sc-paid` | `#1c9a5b` | Tick |
| `--sc-ring-hi`, `--sc-ring-lo` | `#fff`, `#8d8b87` | Metal |
| `--sc-shade` | `23,18,8` | Shadow color as `r,g,b` |
| `--sc-font` | inherit | |

A saturated background makes the white page stand out as it turns.

## How the bend works

The page is cut into 26 horizontal strips, each a clone shifted to show its own slice. Every strip starts where the last one ended and gets its own angle. The free edge gets its angle first and the bound edge last, so the sheet curls instead of swinging like a door. Clones exist only while a page is moving.

## React / Next

```jsx
'use client';
import { useEffect, useRef } from 'react';

export default function Calendar({ items }) {
  const ref = useRef(null);
  useEffect(() => {
    const cal = window.SpiralCalendar.create(ref.current, { items });
    return () => cal.destroy();
  }, [items]);
  return <div ref={ref} />;
}
```

## Accessibility and motion

- Payments are real buttons with full labels: date, name, amount, paid or not.
- Month and total are announced after each change.
- `prefers-reduced-motion` swaps months instantly and turns dragging off.

## Credit

Recreates the interaction from Maksym Kunytsia's [subscription calendar](https://x.com/marten_maxxx/status/2135395547121176906), which he is turning into an iPhone app called Rema. Code, look and sample services here are my own.
