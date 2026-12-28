# Translation map

How the extension turns a modern web page into a 90s web page.

This file is the single reference. Every translation rule in `content.js` has an id, and every id is listed here with the strength level that turns it on. A test checks that this file and the code list the same rules at the same levels, so the two cannot drift apart.

- Section 5 is the map of what is built today.
- Section 6 is the backlog: modern patterns we have a 90s answer for but have not built.
- Section 7 is what we never touch, and why.

## 1. Translation and decoration are two different things

| | Translation | Decoration |
|---|---|---|
| What it is | A fixed answer to "what would this modern thing have looked like in 1997?" | Extra 90s kitsch added on top: sparkles, counters, falling pizza |
| Random? | Never. The same page always translates the same way. | Yes. Each site gets a random set, kept until the browser closes. |
| Controlled by | Strength: Low, Medium or High | The Decorations settings: on/off, how many, which ones |
| Where it lives | `RULES` in `content.js` | `FX` in `content.js`, listed in `catalog.js` and `effects.yaml` |
| Documented in | Sections 3 to 7 | Section 8 |

A page with decorations turned off is still fully translated. Decorations never change what a translation rule does.

## 2. Principles

Every rule must follow these. If a new rule breaks one, it does not go in.

1. **Translate, do not invent.** A rule replaces a modern look with the look the same thing had in the 90s. A rule that adds something the page did not have is a decoration, not a translation.
2. **Same in, same out.** No randomness and no per-site special cases. A rule is a CSS selector and a fixed result.
3. **The page must keep working.** Links, forms, buttons, menus, video and logins behave exactly as before. A rule may change how something looks, never whether it can be seen, clicked or typed into.
4. **Never change `display`, `visibility` or page animations.** Many sites reveal content with an animation or a class swap. Turning those off can leave content hidden for good.
5. **Media is content.** Images, video, canvas and SVG are never recoloured or hidden. Rules may put a frame around them, nothing more.
6. **Levels stack.** Medium is Low plus more rules. High is Medium plus more rules. No rule is switched off by a higher level.
7. **CSS first.** A rule is plain CSS. JavaScript is allowed only to tag elements that CSS cannot find by itself (today: five rules, `color.button`, `color.overlay`, `layout.unstick`, `list.bullets` and `nav.brackets`), and the tag must be removed when the extension is turned off.
8. **Nothing leaves the page.** Rules never read page text, forms or cookies.

## 3. The three strengths

| Strength | In one line | Rules | What changes | What stays modern | Risk to layout |
|---|---|---|---|---|---|
| **Low** | Paint job | 12 | Colours, fonts, links, text selection | Shapes, corners, shadows, spacing, layout, sizes | None: no sizes or positions change, except thin borders on buttons and text boxes |
| **Medium** (default) | The classic look | 12 + 10 | Low, plus buttons, text boxes, square corners, no shadows or blur, dividers, table borders, scrollbars | Layout, heading sizes, image shapes, sticky bars | Small: buttons and text boxes change size, scrollbars get wider |
| **High** | Full 1997 | 22 + 11 | Medium, plus page structure: heading sizes, rules between sections, bullets, bracketed nav links, square images, top bars that scroll away | Columns and grids (see section 6) | Real: text reflows because headings shrink, and fixed top bars scroll away with the page |

The strength is set on the settings page. The default comes from `strength:` in `effects.yaml`.

## 4. What we translate to: the 90s reference

These values are the target. Rules use them and nothing else.

**Colours**

| Use | Value | Where it comes from |
|---|---|---|
| Page and control grey | `#c0c0c0` | Default page background in early Netscape and Mosaic; Windows 95 button face |
| Text | `#000000` | Default text |
| Unvisited link | `#0000ee` | Default link colour |
| Visited link | `#551a8b` | Default visited colour |
| Link while pressed | `#ff0000` | Default active colour |
| Text box fill | `#ffffff` | Windows 95 edit field |
| Selection | white on `#000080` | Windows 95 highlight |
| Bevel light / bevel dark | `#ffffff` / `#808080` | Windows 95 3D edges |
| Scrollbar track | `#dfdfdf` | Windows 95 scrollbar |

**Fonts**

| Use | Font |
|---|---|
| All text | Times New Roman |
| Code, and text typed into boxes (Medium and up) | Courier New |
| Button labels (Medium and up) | Arial 13px |

**Borders**

| Border | Meaning |
|---|---|
| `2px outset` | Raised: something you press |
| `2px inset` | Sunken: something you type in |
| `2px groove` | A divider line |
| `ridge` | A frame around media |

## 5. The map: rules built today

How to read a row: the rule id is the same string used in `content.js`. Level is the lowest strength that turns the rule on.

### 5.1 Colour

| Rule id | Level | Modern web | 90s translation | How we find it |
|---|---|---|---|---|
| `color.page` | Low | Any page background: white, dark mode, brand colour, gradient | Flat grey `#c0c0c0`, black text | `html`, `body` |
| `color.text` | Low | Text in brand colours, greys, light-on-dark, syntax-coloured code | Black | Every element in `body` except media |
| `color.surface` | Low | Coloured panels, cards, hero bands, gradients, background photos behind text | Transparent, so the page grey shows through. Background images behind text are removed. | Every non-empty element in `body` except media. Empty elements are skipped because they are usually icons or bars drawn with a background. |
| `color.overlay` | Low | Headers, nav bars, dialogs, menus and listboxes that float over other content | Solid grey, so text under them cannot show through | `header`, `nav`, `dialog`, `[role=dialog]`, `[role=menu]`, `[role=listbox]`, `[aria-modal=true]`. JavaScript also tags what the site itself draws solid in a layer over the page (`absolute`, `fixed` or `sticky`, and up to six levels into it), so menus and popups without a role are found. Nearly solid (90%) counts as solid; layers the site leaves more see-through stay that way, and so does the layer that holds the main page. Checked at load, 0.8s and 2.5s, when something is added to the page, and when a layer's attributes or inline background change. Tagged elements are also checked every second, so the grey goes when the site clears a layer in any other way. |
| `color.button` | Low | Brand-coloured buttons with white labels | Black label on a grey face, thin grey border, no gradient | `button`, button-type inputs, `select`, `[role=button]`. The grey face goes only on buttons JavaScript tags as ordinary: at most 240 by 48px, not `absolute` or `fixed` (nor is their parent), and not overlapping a neighbour in the same parent. Other buttons with content in them stay see-through, so a click area over a card does not hide the card. Checked at load, 0.8s and 2.5s. |
| `color.input` | Low | Text boxes styled to match the site theme | White box, black text, thin grey border | Text-like `input` types and `textarea` |
| `color.selection` | Low | Brand-coloured text selection | White on navy | `::selection` |

### 5.2 Typography

| Rule id | Level | Modern web | 90s translation | How we find it |
|---|---|---|---|---|
| `type.body` | Low | Web fonts and system sans-serif | Times New Roman | Every element in `body` except code, and except anything whose class looks like an icon font (`icon`, `fa-`, `material`, `glyph`, `symbol`, `emoji`), so icon fonts keep working |
| `type.code` | Low | Designer monospace fonts | Courier New | `code`, `pre`, `kbd`, `samp` |
| `type.metrics` | Medium | Large base text with airy line spacing | 16px text, 1.35 line height on `body` | `body` |
| `type.heading` | Medium | Thin or light headings with tight or wide letter spacing | Bold, normal letter spacing | `h1` to `h6` |
| `type.heading-size` | High | Giant hero headings (60px and up) | Browser default sizes: h1 2em, h2 1.5em, h3 1.17em, h4 to h6 1em, with 1.2 line height on h1 to h4 | `h1` to `h6` |

### 5.3 Links

| Rule id | Level | Modern web | 90s translation | How we find it |
|---|---|---|---|---|
| `link.unvisited` | Low | Links styled as plain text, buttons or brand colour, no underline | Blue `#0000ee`, underlined | `a:link` and everything inside it |
| `link.visited` | Low | Visited links look the same as new ones | Purple `#551a8b` | `a:visited` and everything inside it |
| `link.active` | Low | Subtle press states | Red `#ff0000` while pressed | `a:active` and everything inside it |

### 5.4 Shape, depth and motion

| Rule id | Level | Modern web | 90s translation | How we find it |
|---|---|---|---|---|
| `shape.flat` | Medium | Rounded corners, drop shadows, glows, frosted glass, CSS filters | Square corners, no shadow, no blur, no filter | Every element in `body` except media. Option buttons (`input[type=radio]`, the empty element drawn right after one, and `[role=radio]` with what is inside it) keep their round shape, so they do not look like tick boxes. |
| `motion.transitions` | Medium | Hover fades, sliding menus, colour transitions | Instant changes | Every element in `body` except media. Only `transition` is turned off. Page animations are left alone (principle 4). |
| `shape.media-square` | High | Round avatars, rounded photos and video | Square | `img`, `video` |

### 5.5 Controls

| Rule id | Level | Modern web | 90s translation | How we find it |
|---|---|---|---|---|
| `control.button` | Medium | Flat or pill buttons | Raised button: `2px outset` border, 13px Arial label, tight padding | Same as `color.button` |
| `control.button-press` | Medium | Colour change on press | Border flips to `inset` while pressed | `:active` on buttons |
| `control.input` | Medium | Borderless or underlined text boxes | Sunken box: `2px inset` border, Courier New 13px, 2px of space above and below. The space left and right stays, because icons often sit there; one-character boxes get 2px all round. | Same as `color.input` |

### 5.6 Dividers and tables

| Rule id | Level | Modern web | 90s translation | How we find it |
|---|---|---|---|---|
| `rule.hr` | Medium | Hairline or invisible `<hr>` | Grooved 3D line | `hr` |
| `table.cell` | Medium | Borderless tables | 1px grey border on every cell | `td`, `th` |

### 5.7 Browser chrome

| Rule id | Level | Modern web | 90s translation | How we find it |
|---|---|---|---|---|
| `chrome.scrollbar` | Medium | Thin overlay scrollbars | 16px grey scrollbar with raised thumb and arrow buttons | `::-webkit-scrollbar` parts |

### 5.8 Page structure

| Rule id | Level | Modern web | 90s translation | How we find it |
|---|---|---|---|---|
| `layout.heading-center` | High | Left-aligned hero heading | Main heading centered | `h1` |
| `layout.heading-rule` | High | Section headings set apart by white space | Grooved line under each section heading | `h2` |
| `layout.section-rule` | High | Sections set apart by background bands or white space | Grooved line between neighbours and above the footer | `section + section`, `article + article`, `footer` |
| `layout.footer-center` | High | Multi-column footer text | Centered | `footer` |
| `layout.unstick` | High | Top bar that stays on screen while you scroll | Scrolls away with the page | JavaScript tags elements that are `fixed` or `sticky`, sit at the top of the window or (sticky, in the top third) at the spot where they stick, so a second bar below the first counts, are visible, are at least 80% of the window wide and less than 35% tall. CSS then sets a fixed bar to `position: absolute`, so it stays at the top of the page and nothing else moves, and a sticky bar to `position: relative`. Left alone: bars that are hidden or parked off screen, dialogs, pages that cannot scroll, and a bar that would move or change size (the tag is tried, measured, and taken back). Checked at load, 0.8s and 2.5s, and only while the page is at the top, so a header the site fixes only after scrolling is left alone. When the window width changes, every bar is given back to the site until the next load. |
| `nav.brackets` | High | Nav links as spaced words or pills | `[ Home ] [ About ]` | JavaScript tags the element that holds the words of each `nav a`, so the brackets sit on the same line. Links with an icon or a picture, links built from several blocks, and words with a separate badge get none. Checked at load, 0.8s and 2.5s. Not forced: if the site already uses `::before` or `::after` on the link, it gets no brackets. |
| `list.bullets` | High | Lists with bullets removed | Bullets and numbers back | JavaScript tags `ul` and `ol` lists the site still lays out as plain lists: the list is a block and its first item is an unfloated list item. Lists inside `nav` or anything with a `role` are skipped. Menus built from lists (flex, grid, floated or inline items) are not tagged, so they get no bullets. Checked at load, 0.8s and 2.5s; a list that turns into a menu loses its tag at the next check. |

### 5.9 Media

| Rule id | Level | Modern web | 90s translation | How we find it |
|---|---|---|---|---|
| `media.link-border` | High | Linked images with no sign they are links | 2px link-coloured border (blue, or purple when visited), drawn as an outline so nothing moves | `a:link img`, `a:visited img` |
| `media.video-frame` | High | Borderless video | 3px ridged frame, drawn as an outline so nothing moves | `video` |

## 6. Backlog: modern patterns not built yet

Each row has a 90s answer and the level it would belong to. "Will not do" rows are decisions, with the reason.

### 6.1 Layout

| Modern web | 90s translation | Target | Status and notes |
|---|---|---|---|
| Multi-column grid and flex layouts | One column, top to bottom | High | **Will not do.** Needs `display` changes, which breaks menus, carousels and apps (principle 4). |
| Centered narrow column with wide margins | Full-width text from the left edge | High | Planned. Needs a safe way to find the main column. |
| Card grids | A bordered table, one card per cell | High | Planned. Borders on `[class*=card]` are possible; real table layout is not (same reason as above). |
| Hero section with full-screen photo | Centered heading, a line, then the text | High | Partly done by `color.surface`, `type.heading-size`, `layout.heading-center`. Full-height spacing is left alone. |
| Generous white space and padding | Tight spacing | High | Planned. Risky: can overlap absolutely positioned parts. |
| Sidebars that stick while scrolling | Scroll with the page | High | Planned. `layout.unstick` only handles top bars today. |
| Fixed bottom bars and floating action buttons | In the page flow, or left alone | High | Not decided. |

### 6.2 Navigation

| Modern web | 90s translation | Target | Status and notes |
|---|---|---|---|
| Hamburger menu | The links written out in a row | High | **Will not do** by forcing it open: depends on each site's script. |
| Tabs | A row of links with the current one in bold | High | Planned for `[role=tab]`. |
| Breadcrumbs with chevron icons | `Home > Products > Shoes` | High | Planned. |
| Pagination buttons | `[Prev] 1 2 3 [Next]` | High | Planned. |
| Dropdown and mega menus | A plain bordered list | Medium | Partly done: `color.overlay` gives the solid background. The border is planned. |
| "Skip to content" and other hidden helpers | Leave hidden | n/a | **Will not do.** Never reveal hidden content. |

### 6.3 Controls and forms

| Modern web | 90s translation | Target | Status and notes |
|---|---|---|---|
| Toggle switches | A check box | Medium | Planned for `[role=switch]`. |
| Custom check boxes and radio buttons | The browser's own | Medium | Planned. Hard: sites hide the real input and draw a fake one. |
| Custom select menus | The browser's own drop-down | Medium | Partly done: real `select` is restyled by `control.button`. Fake ones made from `div`s are not. |
| Sliders | Grooved track with a raised block | Medium | Planned. |
| Placeholder text | Grey text | Low | Planned. |
| Focus glow | 1px dotted black box | Medium | Planned. Must stay clearly visible for keyboard users. |
| Disabled controls | Greyed, embossed label | Medium | Planned. |
| Floating labels | A plain label above the box | High | **Will not do.** Needs layout changes. |

### 6.4 Overlays and messages

| Modern web | 90s translation | Target | Status and notes |
|---|---|---|---|
| Modal dialog with dimmed backdrop | A Windows 95 window: navy title bar, raised grey body | High | Partly done: `color.overlay` gives the grey body. Title bar and raised edge are planned. |
| Toast messages | A status line | High | Planned. |
| Tooltips | Pale yellow `#ffffe1` box with a black border | Medium | Planned for `[role=tooltip]`. |
| Cookie banners | A plain grey box | Medium | Partly done by `color.surface`. Not found specifically. |
| Dimmed backdrop behind dialogs | None | Medium | Done for non-empty backdrops by `color.surface`. Empty backdrop elements keep their dimming (they are skipped as "empty"). |

### 6.5 Feedback and status

| Modern web | 90s translation | Target | Status and notes |
|---|---|---|---|
| Spinners | An hourglass | High | Planned. Today only the `m-hourglass` decoration does anything like it. |
| Skeleton loading blocks | "Loading..." | High | Planned. |
| Progress bars | Chunky navy blocks in a sunken track | Medium | Planned for `progress` and `[role=progressbar]`. |
| Badges, chips and pills | Plain text in brackets | High | Planned. |
| Opacity used to dim text | Full-strength text | Medium | Planned. This is why some sites keep pale grey text. |

### 6.6 Media and icons

| Modern web | 90s translation | Target | Status and notes |
|---|---|---|---|
| SVG and icon-font icons | Left as they are | n/a | **Will not do.** They are often the only label on a button. |
| Icons drawn as CSS backgrounds on elements that also hold text | Kept | Low | Known gap: `color.surface` removes them. |
| Lazy-loaded and responsive images | Left as they are | n/a | **Will not do.** |
| Image carousels | The first image, then the rest below it | High | **Will not do.** Needs `display` changes and breaks the site's script. |
| Embedded maps, players, payment and login frames | Left as they are | n/a | **Will not do.** Nothing is injected into frames. See section 7. |
| Emoji | Text smileys such as `:-)` | High | Not decided. Would change page text, which principle 8 leans against. |

### 6.7 Text

| Modern web | 90s translation | Target | Status and notes |
|---|---|---|---|
| Syntax-coloured code | Black Courier | Low | Done as a side effect of `color.text` and `type.code`. |
| Pull quotes and styled block quotes | Indented text | High | Planned. |
| Small grey helper text | Normal black text | Low | Colour done by `color.text`. Size is left alone. |
| ALL-CAPS labels with wide spacing | Normal case | High | Planned. |
| `<details>` disclosure widgets | Left as they are | n/a | They already look plain. |

## 7. Out of bounds: what translation never touches

| Thing | Why |
|---|---|
| Inside frames (`iframe`) | The content script is not injected into frames, so payment, login and ad frames are untouched. |
| Image, video and canvas pixels | Media is content (principle 5). |
| `display`, `visibility`, `opacity`, page animations | Changing them can hide content or freeze a page (principle 4). |
| Page text and form values | Nothing is read or rewritten (principle 8). The tab title is changed only by a decoration. |
| Non-HTML documents | PDFs, images and XML are skipped completely. |
| Shadow DOM | Our stylesheet is attached to the document and does not reach inside web components. Parts of sites built from web components stay modern. This is a limit, not a choice. See section 11. |

## 8. Decorations

Decorations are the random kitsch. They are not part of the translation and the strength setting does not change them.

- Each site gets a random set, between `min_effects` and `max_effects` (default 4 to 7).
- The set is picked the first time a site is opened and kept until the browser closes or settings are saved.
- For each category, `chance` is how often it is used and `max` is the most decorations it can add.
- All of this is on the settings page. `effects.yaml` holds the defaults.
- Decoration styles sit in their own stylesheet layer, so they win over both the page and the translation rules.

| Decoration id | Category | What it adds |
|---|---|---|
| `bg-stars` | Backgrounds | Blue and pink stars on pale lavender |
| `bg-checker` | Backgrounds | Grey checkerboard |
| `bg-stripes` | Backgrounds | Yellow diagonal stripes |
| `bg-polka` | Backgrounds | White polka dots on pink |
| `bg-sky` | Backgrounds | Light blue sky fading to white |
| `bg-graph` | Backgrounds | Graph paper |
| `font-comic` | Fonts | Comic Sans everywhere |
| `font-type` | Fonts | Courier typewriter |
| `font-fancy` | Fonts | Papyrus / Impact |
| `h-rainbow` | Headings | Rainbow gradient text |
| `h-wobble` | Headings | Headings wobble side to side |
| `h-new` | Headings | Blinking red NEW! after the main heading |
| `h-cursor` | Headings | Blinking underscore after subheadings |
| `h-caps` | Headings | ALL CAPS, spaced out |
| `h-center` | Headings | Centered main heading |
| `h-wavy` | Headings | Pink wavy underline |
| `h-hardhat` | Headings | Construction signs around the main heading |
| `h-dropcap` | Headings | Big red drop cap on the first paragraph |
| `l-wavy` | Links and text | Wavy underlined links |
| `l-hover` | Links and text | Links turn red on yellow when hovered |
| `l-blinkbold` | Links and text | Bold text blinks |
| `l-pink` | Links and text | Visited links are hot pink |
| `l-highlight` | Links and text | Bold text gets a yellow highlighter |
| `m-hourglass` | Mouse | Hourglass cursor over text |
| `m-sparkle` | Mouse | Sparkle trail behind the mouse |
| `m-follower` | Mouse | An emoji chases the cursor |
| `m-boom` | Mouse | Clicks pop a POW! |
| `b-stripe` | Badges and bars | UNDER CONSTRUCTION stripe along the bottom |
| `b-netscape` | Badges and bars | "Best viewed in Netscape" badge |
| `b-counter` | Badges and bars | Fake visitor counter |
| `b-ticker` | Badges and bars | Scrolling marquee with the site name |
| `b-webring` | Badges and bars | Webring footer line |
| `p-snow` | Falling stuff | Falling snow |
| `p-stars` | Falling stuff | Falling stars |
| `p-hearts` | Falling stuff | Falling hearts |
| `p-pizza` | Falling stuff | Falling pizza |
| `p-confetti` | Falling stuff | Falling confetti |
| `f-frame` | Frame and images | Ridged window frame |
| `f-crt` | Frame and images | CRT scanlines |
| `f-256` | Frame and images | Oversaturated images |
| `f-ridge` | Frame and images | Ridge borders on images |
| `f-tilt` | Frame and images | Images tilted a little |
| `f-zebra` | Frame and images | Striped table rows |
| `x-visitor` | Popup | "You are the 1,000,000th visitor" joke dialog |
| `t-tilde` | Tab title | Tildes and stars around the tab title |
| `t-star` | Tab title | Stars around the tab title |
| `t-netscape` | Tab title | "Best Viewed in Netscape 4" after the tab title |

Where a decoration and a High rule do the same thing (`h-center` and `layout.heading-center`), the result is the same and nothing conflicts.

## 9. How rules are applied

1. **One stylesheet for translation.** The rules for the chosen strength are joined in the order they appear in `RULES`: all Low rules, then Medium, then High. When two rules tie, the later one wins, so a higher level can refine a lower one.
2. **Almost every translation value is `!important`**, so it beats the site's normal styles. The exceptions are the scrollbar parts, the pointer cursor on buttons, outline offsets, and `nav.brackets`, which is left weak on purpose (see its row).
3. **A second stylesheet for decorations**, inside a CSS layer. A layered `!important` beats an unlayered one, so decorations always win over translation and over the page.
4. **Both sheets are attached to the document directly** (`adoptedStyleSheets`), not as `<style>` tags. Sites that rebuild their `<head>` cannot remove them.
5. **First paint.** The page reads the saved strength from storage and applies it straight away. If the full settings (which include the `effects.yaml` default) disagree, the sheet is swapped once.
6. **Settings changes are live.** Saving on the settings page makes every open tab remove everything and translate again with the new settings.
7. **Off means off.** The toolbar button removes both sheets, every decoration element, and the tags that `color.button`, `color.overlay`, `layout.unstick`, `list.bullets` and `nav.brackets` add.

## 10. Changing the map

To add, move or remove a rule:

1. Add or edit the row in section 5. Pick the id as `area.thing` (areas so far: `color`, `type`, `link`, `shape`, `motion`, `control`, `rule`, `table`, `chrome`, `layout`, `nav`, `list`, `media`). Pick the level.
2. Make the same change in `RULES` in `content.js`: `["area.thing", level, css]`, inside the block for that level.
3. Check the rule against the principles in section 2. If it needs to find elements CSS cannot select, copy the `layout.unstick` pattern: tag with a `data-dus-` attribute, and remove the tag in the cleanup.
4. Update the rule counts in section 3.
5. Run the tests (`node tests/map-and-settings.test.js`, needs Playwright). They fail if this file and the code list different rules or levels.
6. If a backlog row in section 6 is now built, delete it there.

To move a rule between levels, change the level in both places. Nothing else depends on it.

## 11. Known gaps

These are places where the page today does not match the map.

1. **Empty buttons laid over content.** A button with nothing inside it (only an `aria-label`) always gets the grey face, so it hides what it covers.
2. **Mixed button faces.** Wide, tall, placed or late buttons have no grey face, so on a patterned background they look different from the ones beside them. A selected tab drawn as a shape behind the tab's label can be hidden by the face.
3. **Text boxes with text in them.** `color.input` asks for a white fill and `control.input` for Courier. Both lose to stronger rules (`color.surface` and `type.body`) on a `textarea` that holds text, so it has a see-through fill and Times New Roman text.
4. **Web components.** Rules do not reach inside shadow DOM, so parts of some sites stay modern.
5. **Strong site styles.** A site rule that is `!important` and more specific than ours still wins.
6. **Background icons on elements with text** are removed by `color.surface`.
7. **Dimmed text.** Text faded with `opacity` stays faded.
8. **`layout.unstick` and `list.bullets` timing.** A top bar that turns sticky more than 2.5 seconds after load is missed. It also stays on screen if the page loads already scrolled down, if scrolling is locked for those 2.5 seconds (a cookie wall), or after the window width changes. So is a list, or a nav link's brackets, added to the page after that. A button added after that has no grey face. A menu stays see-through if it becomes solid or starts to float only because a class changes on an element around it (`color.overlay`).
9. **Heading sizes are relative.** `type.heading-size` uses `em`, so a heading inside an oversized container is still larger than 32px.
