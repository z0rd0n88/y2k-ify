# Y2K-ify

A Chrome extension (Manifest V3). It restyles every web page as a 90s page and adds random 90s decorations.

## Read first

- `docs/TRANSLATION_MAP.md`: every translation rule, its strength level, and the backlog.
- `docs/HANDOFF.md`: history, current state, open decisions and open work. It stays on the owner's machine until he decides to publish it, so it can be missing in a fresh clone.
- `README.md`: what the extension does and how to configure it.

## Layout

- `manifest.json`: one permission (`storage`), one content script on all URLs.
- `content.js`: translation rules (`RULES`), decorations (`FX`), on/off handling.
- `background.js`: toolbar toggle, YAML reader, saved settings, picks per site.
- `options.html`, `options.js`, `catalog.js`: the settings page.
- `effects.yaml`: default settings.
- `tests/`: three scripts. `tools/make_icons.py`: icon generator.

## Commands

The tests need Playwright. The repo has no `package.json`, so install it first:

```
npm install playwright && npx playwright install chromium
node --check content.js && node --check background.js && node --check options.js
node tests/fixes.test.js
node tests/map-and-settings.test.js
node tests/real-extension.test.js
```

Each test prints `ALL PASSED` or the failing lines.

## Rules

1. **Do what the owner asked and stop.** Ask before you rename anything, change the default look, or push to `main`.
2. **Work on a branch and open a pull request.** Review it before the merge.
3. **Pages must keep working.** Links, forms, buttons, menus and video behave as before. Leave `display`, `visibility` and page animations alone. The full principles are in the map, section 2.
4. **Translation is fixed. Decorations are random.** Keep the two apart.
5. **A translation rule lives in two places:** `RULES` in `content.js` and section 5 of the map, with the same id and level.
6. **A decoration lives in four places:** `FX` in `content.js`, `catalog.js`, `effects.yaml`, and section 8 of the map.
7. **Keep the Netscape wording.** The owner decided this.
8. **Keep permissions at `storage`.** Read no page text. Make no network requests.
9. **Say which browser a test ran in.** The owner reloads the extension by hand at `chrome://extensions`; nothing can script that page.
