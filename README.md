# A little surprise for Yukti

A birthday card that opens at **midnight IST on 4 January 2027**. Tap the teddy while you wait. Once the countdown ends, make a wish, blow out the candle and open the four gifts in any order. The balloons pop, the music is optional, and opening all four gifts unlocks fireworks.

## Run the page

The repository root is ready for static hosting, including GitHub Pages. All file paths are relative so the card also works under a project URL such as `/happy-birthday/`.

For local development, serve this directory over HTTP so the browser can fetch `wishes.json`. For example, run `python -m http.server 8000 --bind 127.0.0.1` and open [the local page](http://127.0.0.1:8000).

## Where to make changes

| File or folder | What it controls |
| --- | --- |
| `index.html` | Page structure, countdown date and visible labels |
| `scene.css` | Layout, animation, fonts and responsive styles |
| `effects.js` | Stars, fireworks, confetti and music |
| `card.js` | Countdown, teddy, candle, balloons, gifts and replay |
| `wishes.json` | Birthday greeting, four gift notes, balloon messages and closing line |
| `art/` | Desktop and mobile skies, teddy, cake and gift illustrations |
| `fonts/` | Local WOFF2 files and font licenses |
| `Artwork.md` | Illustration details and prompts |
| `build.mjs`, `worker.js`, `check.mjs` | Optional offline builds, server release and tests |
| `.openai/hosting.json` | Empty hosting configuration template with no account identifiers |

To change the release date, update both the `datetime` attribute and the text inside the `time` element. Keep the timezone offset if the date is in India.

## Optional builds and checks

With Node.js 22 or later, run the following commands from this directory. No package installation is required.

```sh
node build.mjs portable
node check.mjs
```

Open `portable/Preview.html` to test both screens before midnight. The build also creates an offline copy at `portable/index.html` and a server entry point at `dist/server/index.js`. Keep the generated folders out of the repository. Running `node build.mjs` without an output folder only builds the worker.

## Countdown and privacy

The static page uses the visitor’s device clock and requests the notes when the timer ends. Anyone can read the notes in this public repository. The optional worker uses server time and withholds its birthday response until midnight. For a private surprise, keep the source and its history private too.

