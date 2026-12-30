# Portfolio of Haikal Peto Cendekia

<a href="https://hekallskibidi.github.io/portfolio"><img src="docs/hero.webp" width="100%" alt="The first screen: the name HAIKAL in front of green satin that starts as characters of code"></a>

**[Open the website](https://hekallskibidi.github.io/portfolio)**

A web page is plain text with rules on top. So this one arrives as plain text and writes its own rules in front of you. The last rule waits for your scroll.

## Worth a look

- **The satin is a shader.** A small program draws it on the graphics card, first as characters of code, then as cloth. See [`components/Silk.tsx`](components/Silk.tsx).
- **My portrait is 12,000 dots.** The code reads the brightness of the photo and sets a dot for each spot. The dots scatter under the mouse and find their way back, and a button shows the real photo. See [`components/Portrait.tsx`](components/Portrait.tsx) and [`components/ascii.ts`](components/ascii.ts).
- **Dust turns into words.** It gathers, melts into black lacquer, floods the screen and becomes the next section. Your scroll is the clock. See [`components/Gild.tsx`](components/Gild.tsx).
- **A globe flies to the places I went to for programs abroad.** Its land is about 26,000 dots, worked out from a map packed into 10 KB. See [`components/Globe.tsx`](components/Globe.tsx) and [`components/land.ts`](components/land.ts).
- **The awards sit on a dial.** Scroll, drag or use the arrow keys to turn it. With less motion it is a plain list. See [`components/Awards.tsx`](components/Awards.tsx).
- **The chain and its four charms are solid shapes worked out from numbers.** There are no 3D models or picture files. See [`components/Charms.tsx`](components/Charms.tsx) and [`components/shapes.ts`](components/shapes.ts).
- **The letters of my name are calculated,** so they can take any width without their strokes changing. See [`components/letters.ts`](components/letters.ts).
- **The page has no end.** After the contact section my photos keep falling for as long as you scroll. See [`components/Endless.tsx`](components/Endless.tsx) and [`components/Fall.tsx`](components/Fall.tsx).
- **You can switch off the CSS and the JavaScript.** What stays is the same page, still readable. See [`components/Layers.tsx`](components/Layers.tsx).
- **It respects the visitor.** Motion stays off when the device asks for that. A computer without a graphics card gets a drawn version instead of a frozen one.

![The words I compete in black lacquer on a dark red light](docs/compete.webp)

![The projects hang on a silver chain](docs/work.png)

## Built with

Next.js 16, React 19, TypeScript, WebGL 2 and plain CSS. No animation or 3D libraries. Playwright for the tests.

## Run it

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

```bash
npm run typecheck
npx playwright install chromium
npm test
```

## Where things are

| Folder | What is in it |
| --- | --- |
| `content/` | Every fact and text on the site |
| `components/` | The page sections, the shaders and the drawings |
| `components/toys/` | The boat, the glove and the app you can play with |
| `app/` | The pages and the style sheets |
| `.github/workflows/` | Puts the site on GitHub Pages after every change |
| `tests/` | 102 tests: 97 in a browser, 3 on the boat's logic, 1 on the portrait's tones, 1 on the map |

## Not mine

The land shapes come from [Natural Earth](https://github.com/nvkelso/natural-earth-vector) (public domain) by way of [world-atlas](https://github.com/topojson/world-atlas). The tool logos come from [gilbarbara/logos](https://github.com/gilbarbara/logos) (CC0) and the CSS one from [vscode-icons](https://github.com/vscode-icons/vscode-icons) (MIT). They belong to their owners.

## Who did what

Claude Code, an AI coding tool, wrote most of the code. I chose the concept, turned down the first design, decided what each project may claim, and sent back what I did not like.
