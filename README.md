# Y2K-ify

A Chrome extension that makes every website look like it's 1997.

It turns modern pages into grey, serif, blue-link, outset-button 90s pages, then adds a random set of kitschy 90s touches (sparkle trails, "Under Construction" stripes, visitor counters, a Netscape badge, falling pizza) that stays the same for each site while the browser is open. Everything still works: links, forms, buttons and videos behave as normal.

![A made-up coffee shop page before and after Y2K-ify: rounded cards and a teal button on the left; Times New Roman, a rainbow heading, blue links, a visitor counter and an Under Construction stripe on the right.](docs/before-after.png)

## What it does

**The base look (the same on every site, at the default Medium strength):**
- Grey `#c0c0c0` background and black text.
- Times New Roman for text, Courier New for code and text boxes, Arial on buttons.
- Classic blue links, purple visited links, red active links.
- Buttons and dropdowns get the chunky outset 3D border, and ordinary buttons a grey face.
- Text boxes get the sunken inset border.
- Squared corners, no shadows, no blur, no fades or slides on hover. The page's own animations are left alone, because some pages use them to reveal content.
- Chunky grey scrollbars.
- Headers, menus and dialogs get a solid grey background so they stay readable.
- Images, video and canvases are left alone.

Low strength changes only colours, fonts and links. High goes further, with 90s heading sizes, bullets, `[bracketed]` nav links and top bars that scroll away. See [Configure it](#configure-it).

**The kitsch (random per site):** each site gets 4 to 7 effects from a pool of 47, in 10 categories. The same site gets the same set until you close the browser. A different site gets a different set.

| Category | Effects |
|---|---|
| Backgrounds | stars, checkerboard, diagonal stripes, polka dots, sky gradient, graph paper |
| Fonts | Comic Sans, typewriter, Papyrus/Impact |
| Headings | rainbow, wobble, blinking NEW!, blinking cursor, ALL CAPS, centered, wavy underline, construction signs, red drop cap |
| Links and text | wavy underlines, red-on-yellow hover, blinking bold, hot-pink visited links, highlighter |
| Mouse | hourglass cursor, sparkle trail, an emoji that chases your cursor, POW! on click |
| Badges and bars | Under Construction stripe, "Best viewed in Netscape" badge, visitor counter, scrolling marquee, webring footer |
| Falling stuff | snow, stars, hearts, pizza, confetti |
| Frame and images | ridged window frame, CRT scanlines, oversaturated images, ridge image borders, tilted images, zebra table rows |
| Popup | the "you are the 1,000,000th visitor" dialog (closes with X, OK or Esc; never shown on pages with a password field) |
| Tab title | `~*~ Title ~*~`, star title, "Best Viewed in Netscape 4" |

All decorations are click-through, so they never block a link or button.

## Install (developer mode)

1. Download or clone this repo.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the repo folder.
4. Click the toolbar icon to turn the 90s on or off. The badge shows `90s` or `off`.

## Configure it

**Settings page:** right-click the toolbar icon and pick **Options**. Changes save by themselves and open tabs update right away.

- **Translation strength:** Low (colours, fonts, links), Medium (plus buttons, text boxes, square corners, scrollbars; the default) or High (plus page structure). Every rule and its level is listed in [`docs/TRANSLATION_MAP.md`](docs/TRANSLATION_MAP.md).
- **Decorations:** on or off, how many per site, how often each category shows up, and a tick box for each of the 47.
- **Fine tuning:** the numbers below.
- **Reset to defaults** goes back to `effects.yaml`.

**Defaults file:** [`effects.yaml`](effects.yaml) holds the defaults the settings page starts from:

```yaml
strength: medium        # low, medium or high
effects_enabled: on     # master switch for the decorations
min_effects: 4          # how many effects each site gets (range)
max_effects: 7

settings:
  falling_count: 16     # how many things fall at once
  sparkle_gap_ms: 45    # sparkle density (smaller = more)
  popup_delay_seconds: 3.5
  ticker_seconds: 22    # marquee speed (bigger = slower)

categories:
  Backgrounds: { chance: 0.85, max: 1 }   # chance 0-1, max effects from this category
  Popup:       { chance: 0.10, max: 1 }   # max: 0 turns the whole category off

effects:
  bg-stars: on          # turn any single effect on or off
  p-pizza: on
```

This is a shortened copy; the file lists all 47 effects, all on.

After editing, save the file and click the reload arrow for Y2K-ify on `chrome://extensions`. Reloading also rolls a fresh random set for every site. The settings page saves only the values you changed there; each of those keeps winning over the file until you set it back or press **Reset to defaults**. Numbers are clamped to safe ranges, and a missing or broken config falls back to the built-in defaults.

## How it works

- `manifest.json`: Manifest V3, one permission (`storage`), one content script on all pages.
- `content.js`: injects the base CSS and the picked effects as constructed stylesheets (effects sit in a CSS `@layer` so they win over page styles), runs the JS effects (sparkles, falling items, bars, popup) as fixed, click-through overlays, and removes everything cleanly when toggled off.
- `options.html`, `options.js`, `catalog.js`: the settings page and the list of decorations it shows. Saved settings live in `chrome.storage.local` and are laid over `effects.yaml`.
- `docs/TRANSLATION_MAP.md`: every translation rule, its level, and what is planned.
- `background.js`: the toolbar toggle and badge, a small YAML reader for `effects.yaml`, and the per-site picks, kept in `chrome.storage.session` so a site keeps its look until the browser closes.
- `effects.yaml`: the settings above.

It only runs on normal HTML pages. PDFs, images and other file types are skipped, and nothing is injected into iframes.

## Privacy

No data is collected, sent or shared. It never reads page text, forms or cookies and makes no network requests. See [PRIVACY.md](PRIVACY.md).

## Known limits

- Icons drawn as CSS background images on non-empty elements are removed by the base look.
- Some sites keep very pale grey text.
- Framed content (iframes) is left unstyled on purpose, so payment and login frames are untouched.
- Turn the extension off with the toolbar button on any site that looks broken.

## License

[MIT](LICENSE).
