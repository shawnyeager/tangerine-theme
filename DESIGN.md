---
name: tangerine-theme
description: Shared design-system foundation for shawnyeager.com, shawnyeager-share, and gtm-map. Tinted neutrals, one earned accent, Satoshi/IBM Plex Sans, flat chrome. This is the canonical token layer; consuming projects reference it and document only their deltas.
colors:
  trust-revolution-orange: "light-dark(#d63900, #FF5733)"
  trust-revolution-orange-hover: "light-dark(#bf3300, #FF6B47)"
  text-primary: "light-dark(#1a1a1a, #f0f2f6)"
  text-secondary: "light-dark(#444444, #d7dae0)"
  text-meta: "light-dark(#666666, #a2a6ad)"
  text-subtle: "light-dark(#717171, #808891)"
  text-bold: "light-dark(#1a1a1a, #f5f8fc)"
  text-on-brand: "light-dark(#ffffff, #151b23)"
  highlight-bg: "light-dark(#fef3cd, #232932)"
  border-color: "light-dark(#d5d5d5, #32363a)"
  background-body: "light-dark(#fdfcfa, #151b23)"
  background-card: "light-dark(#f5f5f5, #1d232c)"
  overlay-scrim: "light-dark(color-mix(in srgb, var(--text-primary) 50%, transparent), color-mix(in srgb, var(--background-body) 85%, transparent))"
typography:
  display:
    fontFamily: "Satoshi, 'Satoshi Fallback', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "clamp(2.25rem, 1.55rem + 3vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Satoshi, 'Satoshi Fallback', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "clamp(1.625rem, 1.3rem + 1.37vw, 2.125rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Satoshi, 'Satoshi Fallback', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "clamp(1.25rem, 1.12rem + 0.55vw, 1.5rem)"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  body:
    fontFamily: "'IBM Plex Sans', 'IBM Plex Sans Fallback', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "clamp(1.125rem, 1.08rem + 0.2vw, 1.21875rem)"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "-0.003em"
  label:
    fontFamily: "Satoshi, 'Satoshi Fallback', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.05em"
rounded:
  sm: "2px"
  interactive: "4px"
  md: "8px"
  none: "0"
spacing:
  3xs: "2px"
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  3xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.trust-revolution-orange}"
    textColor: "{colors.text-on-brand}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "12px 24px"
  button-ghost-muted:
    backgroundColor: "transparent"
    textColor: "{colors.text-meta}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  input-email:
    backgroundColor: "transparent"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "8px 0"
---

# Design System Foundation: tangerine-theme

This is the **canonical, shared foundation** for every site that imports tangerine-theme:
`shawnyeager.com`, `shawnyeager-share`, and `gtm-map` (which syncs the tokens manually, as it
is a Next.js app rather than a Hugo consumer). Token values here are implemented in
`assets/css/_tokens.css` — that file is the machine source of truth; this document is the
human one. Keep the two in lockstep.

Consuming projects do **not** copy this document. Their own `DESIGN.md` opens with a one-line
pointer back to this file and then documents only what they add or override (their deltas).
Anything genuinely shared belongs here, not in a site doc.

## 1. Overview

### Creative North Star: "Calibrated, not decorated."

The system is a precision instrument shared across a reading site, a private portal, and a
diagnostic tool. The neutrals are tinted so nothing feels sterile; the typography carries the
hierarchy so no decoration has to; the single accent earns its presence by being rare. Structure
recedes so content advances. Every consumer inherits this posture before it adds anything of
its own.

**Key characteristics:**
- Tinted-neutral palette: warm in light mode, cool blue-charcoal in dark mode. Never pure black or white.
- One earned accent (Trust Revolution Orange) on ≤10% of any surface.
- Two-font hierarchy: Satoshi (geometric) for structure and UI, IBM Plex Sans (engineered neo-grotesk) for prose.
- Light and dark via CSS `light-dark()` and `color-scheme`. Never duplicate stylesheets.
- Flat chrome; a single tier of content elevation. Depth from tint and hairline borders, not shadow.
- WCAG 2.1 AA contrast as a baseline, verified in both modes.
- Motion limited to focus, hover, and instant feedback. Never layout-property animation.

## 2. Colors

A tinted-neutral palette anchored by a single accent.

### Primary

- **Trust Revolution Orange** (`#d63900` light / `#FF5733` dark): The brand bar, the home-square logo, the filled primary CTA, the link hover color, the focus-ring outline. Used on roughly 10% of any surface and never more. WCAG AA verified against both backgrounds.
- **Trust Revolution Orange (Hover)** (`#bf3300` light / `#FF6B47` dark): Hover state for the filled primary button and link treatments. One tier darker in light, one tier lighter in dark.

### Neutral

- **Reading Body / Primary** (`#1a1a1a` light / `#f0f2f6` dark): Headings, lead text, the canonical foreground. The dark value carries a whisper of the surface's cool hue so it reads as the same family as the blue-charcoal background, not warm grey on blue.
- **Reading Secondary** (`#444444` light / `#d7dae0` dark): Body paragraphs, descriptions, secondary information. The default body color.
- **Reading Meta** (`#666666` light / `#a2a6ad` dark): Dates, timestamps, footer nav. Carries information without competing with the writing.
- **Reading Subtle** (`#717171` light / `#808891` dark): Section labels, type labels, placeholder text.
- **Bold/Strong** (`#1a1a1a` light / `#f5f8fc` dark): Bold/strong emphasis. The dark value matches the heading near-white: cool rather than pure white, which avoids halation on the darker surface while still reading as the brightest text.
- **Manuscript Cream** (`#fdfcfa` light): Page background in light mode. A warm off-white tinted toward the brand hue. Pure white feels clinical; this feels like paper.
- **Press Charcoal** (`#151b23` dark): Page background in dark mode. A cool blue-charcoal in the GitHub-dark family (hue ~256°, chroma committed, not washed out).
- **Card Surface** (`#f5f5f5` light / `#1d232c` dark): The only secondary surface in the system. Used sparingly. The dark value sits one lightness step above the page background in the same blue-charcoal hue.
- **Hairline Border** (`#d5d5d5` light / `#32363a` dark): The single border color. Dividers use it at full strength. A half-opacity variant (`--border-subtle`) only outlines tinted boxes such as code and table cells; as a line on its own it is too faint to see.
- **Highlight Mark** (`#fef3cd` light / `#232932` dark): The `<mark>` background. Soft yellow in light, cool charcoal in dark.
- **On-Brand Text** (`#ffffff` light / `#151b23` dark): Text on top of a Trust Revolution Orange background (the filled primary button). The dark value tracks `--background-body` so the label reads as the page color punched out of the orange.
- **Overlay Scrim** (`--overlay-scrim`): Dim behind modal dialogs. Light is `--text-primary` at 50%; dark is `--background-body` at 85%. Never a raw black overlay.

### Named Rules

**The 90/10 Rule.** Trust Revolution Orange is used on no more than 10% of any rendered surface: the brand bar, the home-square, one filled CTA, link/focus accents. If the orange feels loud, the page has too much; remove until it punches again.

**The Tinted-Neutral Rule.** No `#000` or `#fff` anywhere. Every neutral carries a faint cast: warm in light mode (toward the brand hue), cool in dark mode (a blue-charcoal in the GitHub-dark family). Pure black and white feel like defaults; a chosen cast feels intentional. Each mode commits to its own direction.

**The Light-Dark Rule.** Mode switching is handled exclusively through CSS `light-dark()` and the `color-scheme` property. Never duplicate stylesheets. Never hardcode mode-specific values outside `_tokens.css`. A manual override (`html[data-theme="light|dark"]`) flips `color-scheme`; everything else follows.

## 3. Typography

**Display Font:** Satoshi (variable, 300–900) with metric-matched `'Satoshi Fallback'` and `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`.
**Body Font:** IBM Plex Sans (variable, 100–700, upright + italic) with metric-matched `'IBM Plex Sans Fallback'` and `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`.
**Mono Font:** system stack only (SF Mono / Monaco / Cascadia Code / Roboto Mono / Consolas / Courier New).

**Character:** Satoshi is geometric and bold, used for structure and UI. IBM Plex Sans is engineered and crisp, with unmistakable `I`/`l` disambiguation and true cursive italics for long-form prose. The pairing keeps modernist sharpness across reading and diagnostic surfaces.

The document root stays at browser default (`100%`, respecting user zoom and font-size settings). Fluidity lives on semantic role tokens via `clamp()` rather than scaling `html`, keeping `rem` spacing and `--content-max-width` (`43.75rem` = 700px) predictable across viewports.

### Hierarchy

- **Display** (Satoshi, 900 light / 800 dark on XL, 800 on LG/MD, tracking -0.04em XL / -0.03em LG/MD): Page openings and hero display.
- **Headline** (Satoshi, 800, fluid `26px → 34px` or capped `62px` in big-type, line-height 1.04–1.15, tracking -0.03em): Page, essay, and note H1.
- **Title** (Satoshi, 700, fluid `22px → 28px`, line-height 1.3, tracking -0.02em): H2 / section headings.
- **Prose** (IBM Plex Sans, 400 light / 375 dark, strong 600 light / 575 dark, fluid `18px → 19.5px` in big-type, line-height 1.65, tracking -0.003em light / 0 dark): Unified reading body across essays, notes, and pages. Line length stays inside ~68–74ch on desktop and ~45–51ch on modern phones.
- **Nav** (Satoshi, 500, active 600, fluid `16px → 18px`, line-height 1): Quiet header navigation that stays below prose size.
- **Label** (Satoshi, 500–600, 14px–16px, tracking +0.05em): Section labels, small UI text, ghost buttons.

### Named Rules

**The Two-Font Rule.** Satoshi for structure (headings, nav, UI labels, buttons, metadata). IBM Plex Sans for prose (body, lists, blockquotes, descriptions, captions). Never mix within an element; the contrast carries the hierarchy.

**The Tight-Tracking Rule.** Headings use scale-aware negative tracking (-0.04em on XL display, -0.03em on LG/MD and list titles, -0.02em on subheadings) for optical density; prose uses -0.003em in light mode and 0 in dark mode. Wide tracking (+0.05em) is reserved for labels and small uppercase. Never mix tracking strategies within one element.

## 4. Elevation

Flat by default, with **one tier of content elevation**. Page chrome (header, footer, nav, body) carries no shadow; depth is implied through tinted backgrounds and hairline borders. The single shadow vocabulary is reserved for content images.

- **Content Lift** (`0 1px 3px rgba(0,0,0,0.15)` light, adjusted for dark in `main.css`): Content images via the `{{< image >}}` shortcode. Token: `--shadow-content-light`.
- **Button Emphasis Ring** (`inset 0 0 0 1px var(--brand-orange-hover)`): Ghost-button hover. A 1px thicken with no layout shift. Token: `--shadow-button-emphasis`.

No `text-shadow`, glow, glassmorphism, or `backdrop-filter` anywhere. Drop-shadows on UI are forbidden.

### Named Rules

**The Flat-Chrome Rule.** Chrome is flat. Depth comes from tinted backgrounds (`--background-card`) and hairline borders, not elevation.

**The Content-Only-Lift Rule.** Shadows belong to content (images), not interface. UI separation uses a border or a tinted background; never invent a new shadow level.

## 5. Components (shared chrome)

These ship from the theme and render identically across every consumer. Sites add their own components in their own `DESIGN.md`; they do not redefine these.

### Brand Bar
A 3px-tall fixed strip of Trust Revolution Orange across the top of the viewport (z-index 9999). On reading pages it doubles as a scroll-progress indicator. The bar is the entire visual identity above the content; no wordmark needed.

### Home Square
A 24px solid orange square in the header, anchoring the home link. Hover steps opacity from 100% to 85%. The smallest possible logo that still functions as one.

### Buttons
Two voices: a single filled primary (loud) and a small set of ghost variants (quiet).
- **Primary** (`.btn-primary`): Orange background, on-brand text, Satoshi 500, square corners, padding 12px 24px, a trailing `→` that nudges 3px on hover. Background shifts to hover-orange via `--transition-instant`. Conversion CTA only.
- **Ghost-Muted** (`.btn-ghost--muted`): Transparent, meta-colored border and text, 2px corners. Border and text shift to orange on hover. The quiet voice (e.g. newsletter signup).
- **Ghost-Primary** (`.btn-ghost--primary`): Transparent, orange border and text, square corners. Inset emphasis ring thickens the border 1px on hover.

### Email Input
Underline-only (no box): `border-bottom` hairline, padding 8px 0, body font at the small label size. On focus the bottom border switches to orange. Used in the footer signup where enabled (`show_email_signup`).

### Prose Inline Links
Body links in essays, notes, pages, and intros inherit the surrounding text color. At rest they carry a hairline underline of that same ink (`--underline-thickness-hairline`, `--underline-color-prose`: `currentColor` at 50% in light and 40% in dark). The line is findable on a scan and recedes during reading because it matches the letters, not because it is a third grey. Hover shifts the text and underline to Trust Revolution Orange. Never orange at rest in prose. Footnote and aside links use the same hairline so the reading column has one underline voice.

### Section Label, Contact Section & Editorial Spread
Utility and hub pages (such as About, Contact, Media, PGP, Subscribed, and Work With Me) divide major blocks with `{{< section-label "..." >}}` (an uppercase Satoshi label preceded by a short Trust Revolution Orange bar) and use `{{< section markdown="true" >}}` when markdown headings or lists sit inside a wrapper. Direct contact channels always sit inside `.contact-section`, which stacks `.info-pair` items one per row at every width (`row-gap: var(--space-md)`, or `var(--space-lg)` inside spreads), preferred channel first, with 48px `--tap-pad` hit areas on both `a.info-value` and `.cta-group .action-link`. Never fork `.contact-section` into page-specific variants.

Concise utility and action pages opt into `layout: spread` (`layouts/_default/spread.html`), which pairs a full-width LG opening with a `7fr/5fr` editorial grid (`--grid-split-wide`: `minmax(0, 7fr) minmax(0, 5fr)`) — lead copy left, `.contact-section` or supporting rail right — plus `.spread-band` for multi-row spreads, `.spread-full` for full-width closing lists (subtle `--border-subtle` dividers between rows only, no top rule), and `.spread-topics` for flush square-marked lists. Unordered lists use square markers theme-wide (`list-style-type: square` in `--text-subtle`). Bio/press cards use `{{< card heading="..." class="bio-text" >}}` so labels sit cleanly inside the card surface.

### Browser surfaces, print and forced colors
Text selection is `--brand-orange` at 18% under primary text, and the caret in every field is `--brand-orange`; both live in `main.css`, so sites never restyle them. In `big_type` mode, `.has-big-type > .container` is a `100svh` flex column so short pages anchor the footer cleanly to the bottom of the viewport without a dead void. Print resets that `100svh` height, drops the header, signup, footer and link rows, collapses `.page-spread` to one column, and starts big-type titles at the top of the sheet. In forced-colors mode the square, end mark, `.section-label::before`, `.spread-topics li::before`, and buttons keep a visible edge. Layouts hold with the browser's text size doubled: the Subscribe button drops under the field, the payment amounts stack in one column, spread copy hyphenates cleanly, and XL/LG titles shrink to keep whole words intact.

### Overlay scrim
`--overlay-scrim` is the dim behind modal dialogs (keyboard help). It is tinted from `--text-primary` in light and `--background-body` in dark. Never a raw black overlay.

### Editorial Index List
Unbulleted list with no dividers (`{{< index-list >}}` + `{{< index-item title="..." meta="..." url="..." >}}`, optional `event` for Plausible) styled in `_index-list.css`. Mirrors `.writing-item`: Satoshi title with no resting underline (shifts to `--brand-orange` on hover/focus), muted IBM Plex Sans metadata (`· <tail>` kept together), rows separated by space alone, and 48px full-row tap targets. Used for speaking appearances, routing links, and directory lists.

### List item meta
`partials/item-meta.html` renders the date + type line ("Oct 2026 · Essay") for every dated list: the writing stream, topic pages, and Keep reading. Pass the host list's class prefix (`writing-item`, `related-item`); both prefixes share one rule set in Satoshi 500 to match `.opening-caption`. `content-card.html` takes `(dict "page" . "meta" false)` where a list should stay undated.

### Big type (opt-in: `big_type = true`)
Pages open on a large Satoshi title (`partials/opening.html` — 900 light / 800 dark with -0.04em tracking on XL, optional `weight: "medium"` at Satoshi 500 with `--font-opening-xl-medium` and -0.03em tracking, 800 with -0.03em tracking on LG/MD and column-capped openings), left-aligned with whatever sits below it, with an optional line under it: above a text column the title keeps to the column, left and right, capped at `--font-opening-text` (62px, about 23 characters a line); above a full-width list (`.wide`), or alone on the page, it starts at the page gutter. The footer's signup and links follow the same edge as the title; the rule above them always spans the page. Pages differ only in type size (`--font-opening-xl` to `-md`). Reading text keeps its column, except an intro above a full-width list, which starts on the same edge as the title and the list; lists marked `.wide` run full width, title left and description right, separated by crisp 1px rules (`--border-list-rule`). The signup button and the home square use `--brand-orange-solid`. No ornament: hierarchy comes from the type alone. Vertical rhythm: titles start at the same height on every page (sized by width, never by screen height); titles use `--line-height-opening` (1.04) because a Satoshi g over an h or i collides below 1.01, and `--opening-trim` takes the extra leading back out above and below; multi-sentence intros and latest-essay summaries use IBM Plex Sans at `--font-reading` in `--text-secondary`, while a `.lead` statement keeps Satoshi at `--font-heading-h2` with `text-wrap: pretty` so it spans the full column; caption at least 16px under the title, growing with the title so it clears descenders; 48px between sections (including essay H2s); 24px paragraph rhythm (26px dark) and 24px from a label to its content; 64px above the footer rule, or 32px when the page closes on a link row. Supporting sizes by role: list titles use `--font-title-list`; signup headings (hero, post-essay, and footer) and section headings share `--font-title-featured`; the header is only the home square and the menu, square on the left edge and menu ending on the right edge, set in Satoshi 500 (600 active) at `--font-header` (16px on phones, 18px on desktop); footer links use `--font-menu`; reading text, quotes, service tier names and contact details `--font-reading` (18px on phones, 19.5px on desktop, ~72 characters a line); list descriptions, press bios and action/navigation links 18px; section labels, descriptions and buttons 16px; dates, roles and field labels 14px, the smallest size used; topic tags are Satoshi at 16px on desktop and 14px on phones, where the tap area extends halfway into the gaps around each tag. Shared values: `--page-start` (where every title begins), `--grid-split-wide` (`minmax(0, 7fr) minmax(0, 5fr)`, shared across the homepage intro, full-width lists, and editorial spreads), `--email-field-width` (the field, and the footer links under it), `--line-height-lead` (lead text — desktop `.home-intro` and `.page-spread` leads use Satoshi 400 at `--font-title-featured` in `--text-secondary`). File: `_big-type.css`.

## 6. Do's and Don'ts (universal)

These apply to every consumer. Sites add register-specific rules in their own doc.

### Do
- **Do** flow every visual value through the tokens in `assets/css/_tokens.css`. Comments may reference token names, never pixel values.
- **Do** use Satoshi for headings/nav/labels/buttons/metadata and IBM Plex Sans for body/lists/blockquotes/descriptions/captions.
- **Do** use `light-dark()` and `color-scheme` for all theme-aware values.
- **Do** keep Trust Revolution Orange to ≤10% of any surface.
- **Do** use the existing transition tokens: `--transition-instant` (0.15s), `--transition-fast` (0.3s), `--transition-base` (0.4s).
- **Do** ship variable fonts with `font-display: optional` and preload them. Layout shift is not acceptable.
- **Do** verify WCAG AA contrast for any new color pairing in both modes.

### Don't
- **Don't** use `#000` or `#fff` anywhere. The neutrals are tinted: warm in light, cool blue-charcoal in dark.
- **Don't** hardcode pixel values, hex colors, or font weights. If a value lacks a token, ask before creating one.
- **Don't** use `border-left`/`border-right` greater than 1px as a colored stripe accent. Use full borders, leading numbers, or nothing.
- **Don't** apply `background-clip: text` with a gradient. Gradient text is forbidden; emphasis comes from weight, size, or color.
- **Don't** invent new shadow levels. The system has Content Lift and Button Emphasis Ring.
- **Don't** use gradient heroes, hero-metric templates, feature-card grids, or glassmorphism.
- **Don't** add scroll-driven animations, parallax, view transitions, or fade-ins.
- **Don't** use em dashes anywhere in copy. Commas, colons, semicolons, periods, parentheses only.
