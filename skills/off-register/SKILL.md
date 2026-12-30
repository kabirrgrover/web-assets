---
name: off-register
description: "Build animated one-screen websites, ads or splash pages in the off-register style: cut-paper shapes with torn edges, a second color slipping out behind like a misaligned screen print, clean editorial type, colors drawn from the subject. Use for off-register, crayon cut-out, torn-paper, paper-collage or retro screen-print web pages."
---

# Off-register

Cut-paper illustration with a mid-century screen-print look. The picture is rough and everything else is clean. The name is the print term for ink layers that do not line up, which is the sliver of second color behind every shape. Output is one self-contained HTML file: inline CSS and JS, canvas drawing, no image files.

A complete working page is in `examples/new-york/index.html`. Read it for structure before building. Do not reuse its scene, colors or line for another subject.

Built on Sujin K's crayon cut-out prompt, https://www.sujin.tech/prompts/crayon-cutout, which was studied from @k_grajeda's Dessn splash screens. Use the technique. Never copy their scenes (the fish, the flower path).

## Work in this order

1. **Subject.** What is it, and what would a local or a customer recognize in one second?
2. **Color.** Decide it from the subject before drawing anything.
3. **Line.** 2 to 4 words, something you can do or see, ending in a full stop.
4. **Act.** One big picture that performs the line. If the line says open, something opens.
5. **Intro.** One small object from that world that can carry the viewer into the picture.
6. Build, look at it at several sizes, fix, then show the user the local file. Publish only if they ask.

Make these calls yourself and state them in a line. Ask only if the subject itself is unclear.

Two worked examples:

- **New York, "Stay up late."** A yellow cab is drawn, drives off and drags the night in behind it. Then a walk up an avenue while buildings rise and their windows light up floor by floor, toward a full moon.
- **Coffee, "Let it bloom."** A bean is drawn and drops, coffee floods up the screen, the view pulls back to show it is the top of a cup, and the latte art opens layer by layer.

## Color comes from the subject

Never default to a favorite palette. Ask: **if every shape were removed and only the colors stayed, would people still guess the subject?** If not, choose again.

Take the first of these that applies:

1. **The user named colors.** Use them.
2. **It is a company or product.** Its brand color leads. Look up the real hex, do not guess. Samsung is blue, Starbucks is green.
3. **It is a place.** Use the color people picture when they close their eyes, which may come from its buildings, its light, its hour or its pop culture.
4. **It is a feeling, event or idea.** Use its season, hour or material.

Starting points, not a lookup table:

| Subject | Page color | Signature | Support |
|---|---|---|---|
| New York | midnight blue #22395A | taxi yellow #F0A81C, used as light | ink #111E30, slate #3D5A85, brick #B23A26, pale dusk #8C9CCB, cream |
| Miami | hot pink or deep violet at sunset | neon aqua | coral, orange, cream |
| Jaipur | terracotta pink | marigold | deep red, peacock teal, cream |
| Samsung | brand blue | light | one warm accent, dark navy |
| Starbucks | brand green #006241 | cream | dark green #1E3932, espresso #38190F, caramel #C98A4B, a little cherry red |

Rules:

- **Page color and signature color are different jobs.** The page color sets the mood and place. The signature is the famous accent and needs contrast to work. New York on a flat taxi-yellow page reads as a generic yellow poster. The same yellow as cabs and lit windows on midnight blue reads as New York.
- One flat, strong color fills the page. No white or pale gray.
- 5 to 7 colors in total, with a dark and a light. Never pure black.
- The subject's colors may come from outside the house palette. Fill the remaining slots from it:
  - Warm: #D53927 #F06004 #F0A81C #EBCD70
  - Cool: #8284C4 #7A58BE #4BBDA5 #28717B #B9E2E6
  - Green: #199D48 #116048
  - Dark: #253B53 #28282A #460205
  - Light: #F2F2E5
- Text and button label need at least 4.5:1 contrast.

## Finish: polished by default

The result should look like an editorial illustration or a screen print, not a children's book. Use the playful finish only if the user asks for it or the audience is children.

| | Polished (default) | Playful |
|---|---|---|
| Point jitter | about 1px | 2 to 3px |
| Second color slip | 4 to 9px | 8 to 15px |
| Edge roughness (displacement scale) | 4 to 5, ticks 3.5 | 13 big, 8 small, ticks 6 |
| baseFrequency | 0.12 | 0.075 |
| Tick width | 2 to 3px, many | 6 to 9px, few |
| Color | one color family carries most of the picture, bright accents are rare | all colors at equal volume |

What makes it grown-up:

- **Real construction.** Correct proportions and specific parts: cornices, setbacks, fire escapes, wheel arches, bumpers, leaf veins. Detail beats wobble.
- **Small repeated detail.** Many small windows, not a few big ones.
- **Restraint.** Let the page color's own family do most of the work. Save the brightest color for light, or for the one thing to look at.
- **No faces on objects.** No eyes, pupils, smiles or blinking on cars, buildings, food or cups. Headlights and hubcaps are plain discs. Only real animals and people get eyes.
- **Watch accidental themes.** Round red berries on green read as Christmas. Change the shape or mix the colors.

## The drawing

- Flat shapes that look cut or torn from paper. Hand-made, never perfectly symmetrical.
- Every piece is three layers, bottom to top:
  1. the same shape in a second color, shifted, so a sliver shows on one or two sides
  2. the shape in its main color
  3. short loose ticks in 1 to 3 colors that follow the form, with uneven lengths and gaps
- All three layers are roughened with an SVG filter: feTurbulence (fractalNoise, 3 octaves) into feDisplacementMap. Values are in the finish table. The outline stays easy to read.
- A few small circles stay perfectly clean: headlights, lamps, bubbles, highlights, dots. Draw them live, on top.
- Detail comes from many small repeating pieces: windows, scales, bricks, leaves, petals.
- Depth comes from overlap, size and cropping.
- Use the real, specific things of the subject, drawn generically. Do not draw logos, mascots or characters unless the user supplies their own. For a real brand the user does not say they work for, set the name in plain Inter and put a small "unofficial concept" next to it.

## Type

- Headline: Newsreader 400, optical size 30, letter spacing -0.06em, line height 0.84, about 110 to 200px on a 1600px page, about 72px on a phone.
- Everything else: Inter 500 to 600, letter spacing -0.03em.
- On the page: a logo, the headline, one short line saying what it is, one button. Nothing else.
- Type, logo and button are perfectly clean.
- The button is shaped like an object from the picture (a taxi roof sign, a leaf, a ticket), with a clean outline, two or three words, and the second color slipping out behind it.
- Embed subset fonts as data URIs so a local file works offline.

## Layout

- The picture is huge, runs off at least one edge, and fills the space the text does not use.
- Pick one: **Beside** (text one side, picture off the other), **Above** (text in empty sky, picture along the bottom), **Around** (picture splits the headline).
- Nothing drawn ever touches the text, at any size. Do not eyeball this. Measure the text block with offsetLeft, offsetTop, offsetWidth and offsetHeight (they ignore entrance transforms) and compute the picture's limits from it. Shrink or drop any loose piece whose tip would reach the text.
- On a phone the text goes on top and the picture fills the space below.

## Intro

It teaches the style in about 2 seconds, then carries the viewer in:

1. **Flat.** On a flat contrasting color, one small object pops in as a clean flat shape, at 0s.
2. **Torn.** Edges go ragged and the second color slips out, at about 0.4s.
3. **Ticked.** Crayon ticks land, at about 0.8s.
4. **Finished.** The one clean detail lands: headlight and hubs, a bean's crease, a lamp, at about 1.1s.
5. **Carry.** At about 1.5s the object leaves and causes the change. A bulging torn edge sweeps in behind it, or a flood rises where it fell, and reveals the real scene.
6. **Arrive.** The scene builds itself, fast then settling. A walk forward suits places: pieces stand at different depths, rise as you approach, and slide past. A pull back suits objects: a flat color turns out to be the surface of something.

Give steps 2 and 3 a small squash so each change reads as a hit. Bake the intro object first and start at once. Bake the rest while it plays, and hold step 4 if the scene is not ready.

Skip the intro only if the user asks or the page is something people reload often.

## Motion

- One big move that acts out the headline: grow, drop in, fan open, gather, turn over. Quick start, half done by about 0.4s, long soft stop until about 1.4s.
- Pieces arrive 0.05 to 0.15s apart, in the order they would grow. Things that fall or hang go too far and swing back.
- Headline letters use the same kind of move, then the short line, then the button. The line and button must not travel across the headline: pop them in place. On a two-line headline the bottom line lands first, so falling letters never cross letters already in place.
- Never fade up from a blank page.
- Afterwards the picture never fully stops: it sways, drifts, shimmers, and reacts softly to the cursor.
- The rough edge travels with the piece and never flickers: each piece is drawn once to a canvas, and that canvas moves.
- With reduced motion on, show the finished picture and text at once.

## Code that works

Bake each piece as its own SVG image. This also works where canvas `filter: url()` does not. `color-interpolation-filters="sRGB"` matters: without it the whole shape shifts sideways.

```js
// o = {d, main, under, off:[x,y], rough, ticks, box:[x,y,w,h], seed}
// box must leave room for the slip, the roughness and any spire, or tips get cut off
const svg=(o,k)=>{const [x,y,w,h]=o.box;
  const F=(id,s,n)=>`<filter id="${id}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="3" seed="${n}"/><feDisplacementMap in="SourceGraphic" scale="${s}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w*k)}" height="${Math.ceil(h*k)}" viewBox="${x} ${y} ${w} ${h}">`+
    F('a',o.rough,o.seed)+F('b',o.rough,o.seed+7)+F('c',3.5,o.seed+13)+
    `<g filter="url(#a)"><path fill="${o.under}" transform="translate(${o.off})" d="${o.d}"/></g>`+
    `<g filter="url(#b)"><path fill="${o.main}" d="${o.d}"/></g>`+
    `<g filter="url(#c)">${o.ticks}</g></svg>`};
const bake=async(o,k)=>{const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(svg(o,k));await im.decode();
  const c=document.createElement('canvas');c.width=Math.ceil(o.box[2]*k);c.height=Math.ceil(o.box[3]*k);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c};
```

Easing:

```js
const cl=v=>v<0?0:v>1?1:v;
const out=v=>1-Math.pow(1-cl(v),4.2);                                  // fast start, long stop
const spring=(t,d=.8)=>t<=0?0:1-Math.exp(-6.2*t/d)*Math.cos(8.5*t/d); // overshoots, swings back
```

Torn wipe: clip the new scene to a path whose right edge is a sine bulge plus fixed random teeth. Make the teeth once and move them with the front, so the edge does not flicker.

```js
ctx.beginPath();ctx.moveTo(-10,-10);
teeth.forEach((n,i)=>{const y=i/(teeth.length-1);ctx.lineTo(front+Math.sin(y*Math.PI)*W*.33+n*9,y*(H+20)-10)});
ctx.lineTo(-10,H+10);ctx.clip();drawScene();
```

Walk forward: give each piece a depth z that wraps, draw far to near at scale S0/z, feet at horizon + eye*S0/z. Limit each piece's visible height to the space under the text until its inner edge has moved clear of the text, then let it rise. Slide it up from behind the ground line. Never stretch it.

Pull back: start with the scale so large that one flat color fills the screen, then ease scale and center to their final values with `out`.

Bloom or fan: hinge each piece at its base on a shared center line, start it folded along the line, and let `spring` swing it open, base first.

A bite, door or hole: punch it with `destination-out` on an offscreen canvas so other pieces can stand behind it.

Lights coming on: bake a piece twice with the same seed, lights off and lights on, and reveal the second from the bottom up.

Other notes:

- Use a seeded random function so the drawing is the same every time.
- Cap device pixel ratio at 2.
- Redraw after a resize in the reduced-motion version too, since resizing a canvas clears it.
- Give the canvas role="img" and a written description, and the h1 an aria-label if its letters are split into spans.

## Check before showing

Take screenshots at 1600x900, 1100x620, 2300x1000, 820x1180, 390x844 and 360x640, plus intro frames at about 0.2, 0.6, 0.95, 1.5, 2, 2.5 and 3 seconds, plus reduced motion. Look for:

- Colors alone suggest the subject
- It looks designed for adults, and nothing that is not alive has a face
- Nothing touches the text, including while the text arrives
- No clipped spires, tips or slips
- The picture reads instantly and performs the headline
- No empty holes, no blank first frame

## Never

- Gradients, shadows, blur, glow, 3D, shiny surfaces, see-through colors
- Thin outlines around shapes, tidy vector icons, emoji, handwritten fonts
- A small picture floating in the middle of the finished page (the intro object is the one exception)
- A flower because you ran out of ideas
- A palette carried over from the last job
