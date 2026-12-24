# Kitschscape: effect pool

Every site gets a random sample of these, usually 4 to 7 effects. Picks are saved per domain (subdomains share them) until the browser closes, so every page on a site matches. The next browser session rolls new ones.

The base 90s look (grey page, Times New Roman, blue links, square buttons) is always on. Effects only add to it.

## How picks are made

Each category has a chance of being used and a max number of picks. Some categories can give 2 effects.

| Category | Chance used | Max picks |
|---|---|---|
| Backgrounds | 85% | 1 |
| Fonts | 45% | 1 |
| Headings | 85% | 2 |
| Links and text | 70% | 1 |
| Mouse | 75% | 2 |
| Badges and bars | 85% | 2 |
| Falling stuff | 35% | 1 |
| Frame and images | 70% | 2 |
| Popup | 20% | 1 |
| Tab title | 50% | 1 |

At least 4 effects are always picked.

## The 47 effects

### Backgrounds (6)
- `bg-stars`: blue and pink stars on pale lavender
- `bg-checker`: grey checkerboard
- `bg-stripes`: yellow diagonal stripes
- `bg-polka`: white polka dots on pink
- `bg-sky`: light blue sky fading to white
- `bg-graph`: graph paper

### Fonts (3)
- `font-comic`: Comic Sans everywhere
- `font-type`: Courier typewriter
- `font-fancy`: Papyrus / Impact

### Headings (9)
- `h-rainbow`: rainbow gradient text
- `h-wobble`: headings wobble side to side
- `h-new`: blinking red "NEW!" after the main heading
- `h-cursor`: blinking "_" after subheadings
- `h-caps`: ALL CAPS, spaced out
- `h-center`: centered main heading
- `h-wavy`: pink wavy underline
- `h-hardhat`: construction signs around the main heading
- `h-dropcap`: big red drop cap on the first paragraph

### Links and text (5)
- `l-wavy`: wavy underlined links
- `l-hover`: links turn red on yellow when hovered
- `l-blinkbold`: bold text blinks
- `l-pink`: visited links are hot pink
- `l-highlight`: bold text gets a yellow highlighter

### Mouse (4)
- `m-hourglass`: hourglass cursor over text
- `m-sparkle`: sparkle trail behind the mouse
- `m-follower`: an emoji (spider, alien, unicorn, snail, ghost or UFO) chases the cursor
- `m-boom`: clicks pop 💥, POW!, ZAP! or 🎆

### Badges and bars (5)
- `b-stripe`: "UNDER CONSTRUCTION" hazard stripe along the bottom
- `b-netscape`: "Best viewed in Netscape 4" badge
- `b-counter`: fake visitor counter
- `b-ticker`: scrolling marquee with the domain name
- `b-webring`: webring footer line

### Falling stuff (5)
- `p-snow`, `p-stars`, `p-hearts`, `p-pizza`, `p-confetti`

### Frame and images (6)
- `f-frame`: ridged window frame
- `f-crt`: CRT scanlines
- `f-256`: oversaturated images
- `f-ridge`: ridge borders on images
- `f-tilt`: images tilted a little
- `f-zebra`: striped table rows

### Popup (1)
- `x-visitor`: "You are the 1,000,000th visitor" dialog after 3.5 seconds, once per site per session. Close it with OK.

### Tab title (3)
- `t-tilde`: `~*~ Title ~*~`
- `t-star`: `★ Title ★`
- `t-netscape`: `Title - Best Viewed in Netscape 4`

## Adding an effect

Add an entry to the `FX` object in `content.js`. Use `css` for style-only effects and `run()` for effects that add elements or listen to the mouse. Give it a `cat` that matches a category in `RULES`.
