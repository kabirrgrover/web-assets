# off-register

![off-register demo](demo/preview.gif)

Full walkthrough: [demo/demo.mp4](demo/demo.mp4)

An AI skill that turns a subject into an animated one-screen page: cut-paper shapes with torn edges, a second color slipping out behind each one like a misaligned screen print, dry crayon ticks on top, and perfectly clean type over it. Name a city, a product or an idea and it picks the colors, the line, the picture and the intro.

```
SKILL.md                      the skill
examples/new-york/index.html  a finished page made with it, one file, opens offline
screenshots/                  pages made with it
demo/                         walkthrough video, GIF preview, screenshot
```

## Made with it

**New York, "Stay up late."** A cab gets drawn, drives off and drags the night in behind it. Then you head up an avenue as the lights come on.

![New York page](screenshots/new-york.png)
![New York intro, step by step](screenshots/new-york-intro.png)

**Coffee, "Let it bloom."** A bean drops, coffee floods the screen, and the view pulls back to a cup with the latte art opening.

![Starbucks concept page](screenshots/starbucks-concept.png)
![Starbucks concept intro, step by step](screenshots/starbucks-concept-intro.png)

The same two pages on a phone:

<img src="screenshots/new-york-phone.png" width="260" alt="New York page on a phone"> <img src="screenshots/starbucks-concept-phone.png" width="260" alt="Starbucks concept page on a phone">

The Starbucks page is an unofficial style study, not affiliated with or endorsed by Starbucks.

## What it decides

- **Color from the subject.** If you removed every shape and kept only the colors, people should still guess what it is. New York is midnight blue with taxi yellow as light. Miami is sunset pink and aqua. A company starts from its real brand color.
- **A line the picture acts out.** Two to four words. "Stay up late." and the windows come on floor by floor.
- **An intro that builds the style in front of you.** One object appears flat, tears, gets its ticks, then carries you into the scene.
- **A polished finish.** Real construction and small detail over wobble, and no faces on objects. A playful finish is there if you ask for it.

## Use it

Copy the `off-register` folder into wherever your AI tool loads skills from, then ask for something like:

> Make an off-register page for Miami.

For tools without skills, paste the contents of `SKILL.md` in as the prompt.

To see the example, open `examples/new-york/index.html` in a browser. No server needed.

## Notes

- Output is plain HTML, CSS and canvas. No build step, no dependencies, no image files.
- Every piece is drawn once to its own canvas and then moved, so the torn edges never flicker.
- With reduced motion turned on, the finished picture shows right away.
- The New York page is a style example, not an official ad for the city.

## Credits

Built on [Sujin K's crayon cut-out prompt](https://www.sujin.tech/prompts/crayon-cutout), which was studied from [@k_grajeda's Dessn splash screens](https://x.com/k_grajeda/status/2135846795456475493). The example embeds Newsreader and Inter, both under the SIL Open Font License.
