---
name: Flightlog
description: A personal flight diary laid out as soft boarding passes on a warm daylight sky.
colors:
  ink: "#1d1b19"
  muted: "#6a625c"
  line: "rgb(29 27 25 / 0.09)"
  leaf: "#4d8c2c"
  leaf-deep: "#2f6516"
  leaf-soft: "#e2eed6"
  alert: "#b8323f"
  alert-soft: "#f8e0e2"
  paper: "#f3ece6"
  sky-top: "#dfe6ea"
  sky-high: "#ece7e2"
  sky-low: "#f6e4d6"
  sky-foot: "#f4d8da"
  card-surface: "rgb(255 255 255 / 0.72)"
  card-edge: "rgb(255 255 255 / 0.75)"
  field-surface: "rgb(255 255 255 / 0.9)"
  white: "#ffffff"
  ocean: "#cddbe5"
  land: "#fbfaf7"
typography:
  display:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.025em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
  body-strong:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.55
  body:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  label:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
  badge:
    fontFamily: "Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
rounded:
  field: "16px"
  card: "28px"
  pill: "9999px"
spacing:
  xs: "6px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "28px"
components:
  card:
    backgroundColor: "{colors.card-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "20px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "16px"
  button-primary-hover:
    backgroundColor: "rgb(29 27 25 / 0.85)"
  button-primary-compact:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "10px 16px"
  button-delete:
    backgroundColor: "transparent"
    textColor: "{colors.alert}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-delete-hover:
    backgroundColor: "{colors.alert-soft}"
  button-delete-confirm:
    backgroundColor: "{colors.alert}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  back-link-disc:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "44px"
  field:
    backgroundColor: "{colors.field-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "11px 14px"
  badge-active:
    backgroundColor: "{colors.leaf-soft}"
    textColor: "{colors.leaf-deep}"
    typography: "{typography.badge}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  badge-cancelled:
    backgroundColor: "{colors.alert-soft}"
    textColor: "{colors.alert}"
    typography: "{typography.badge}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  badge-countdown:
    backgroundColor: "{colors.leaf-deep}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
  plate:
    backgroundColor: "{colors.leaf}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    size: "36px"
  list-row:
    textColor: "{colors.ink}"
    padding: "14px 20px"
  list-row-hover:
    backgroundColor: "rgb(226 238 214 / 0.7)"
  notice-error:
    backgroundColor: "{colors.alert-soft}"
    textColor: "{colors.alert}"
    rounded: "{rounded.field}"
    padding: "12px 16px"
---

# Design System: Flightlog

## Overview

**Creative North Star: "Boarding Passes on a Daylight Sky"**

Every surface is a soft paper ticket laid on a warm sky that never moves. The sky is a fixed gradient from cool grey-blue at the top through peach to a faint rose at the foot; over it float translucent white cards, frosted so the sky tints them, with a hairline white edge and a long, warm shadow that lifts them a few millimetres off the ground. The next flight is one ticket, perforated, its route drawn as a dotted line with a green plane disc flying toward the destination. The history is a stack of quieter cards, one per year.

The palette is warm near-black ink, warm grey secondary text, and a single leaf green that marks everything that belongs to flying: the mark, the routes on the globe, the countdown, active status, focus. The globe is pale (white land, misted blue ocean), so the green routes are the brightest thing on it. Type is one geometric sans, Outfit, at medium and semibold; the airport codes carry the weight and the rest stays calm.

Density is relaxed on a phone and comfortable on a desktop: cards stack with generous gaps, rows are tall enough to tap, and figures sit in one shared card rather than a ring of tiles. Nothing is square, nothing is heavy, nothing is dark.

**Key Characteristics:**
- Fixed sky gradient ground; content lives only in frosted white cards.
- One accent, leaf green, for the plane, the routes, and status.
- Outfit at 500/600 only, tabular figures throughout.
- Three radii: 28px cards, 16px fields, full pills and discs for everything small and interactive.
- Long soft warm shadows; no hard edges, no offsets.
- Light only, bilingual (English and Italian) from the same layouts.

## Colors

A daylight palette: warm ink on frosted white over a pastel sky, with one green that means "flight" and one red that means "stop".

### Primary
- **Leaf Green** (leaf): the mark's disc (the Plate), the drawn route lines and arcs on the map and globe, the dotted route line in tickets and headings, the focus ring, the caret. Never used for body text (it is a mark and line colour).
- **Deep Leaf** (leaf-deep): green that has to carry text. The countdown badge fill (white text on it), the "Upcoming" card heading, the text of active status badges.
- **Leaf Mist** (leaf-soft): text selection, the active status badge fill, and the hover/focus wash on list rows (at 70%).

### Tertiary
- **Brick Red** (alert): cancelled status text, error notices, the delete button outline and text, the confirm-delete fill.
- **Blush** (alert-soft): the fill under every alert-red message and the delete button's hover.

### Neutral
- **Warm Ink** (ink): all primary text, the primary pill buttons (filled), airport dots' outline on the maps.
- **Warm Grey** (muted): secondary text: dates, city names under codes, field labels, the arrow inside a written route, footer links, map attribution.
- **Hairline** (line): row dividers, field borders, the ticket's dashed perforation.
- **Sky** (sky-top, sky-high, sky-low, sky-foot): the four stops of the fixed background gradient (0%, 32%, 68%, 100%). Sky-top is also the browser theme colour and the manifest background; sky-top to sky-low is the app icon's ground.
- **Paper** (paper): the body fallback behind the sky layer.
- **Frost** (card-surface, card-edge, field-surface): the translucent white of cards, their 1px edge, and the near-opaque well of fields.
- **Globe Mist and Chalk** (ocean, land): the pale globe. The flat fallback map uses the same chalk land on a slightly lighter blue water.

### Named Rules
**The One Leaf Rule.** Leaf green is the only accent and it always means flight: the plane, a route, a live status, focus. No second hue joins it, and green is never used as decoration or a background wash.

**The Red Means Stop Rule.** Alert red appears only for cancelled flights, failed saves and deletion. It is never a highlight.

**The Daylight Rule.** One light scheme (`color-scheme: light`). The sky never turns to night; there is no dark mode.

## Typography

**Display Font:** Outfit (with ui-sans-serif, system-ui, sans-serif)
**Body Font:** Outfit
**Label Font:** Outfit

**Character:** One round geometric sans throughout. Airport codes in semibold with tight tracking do the shouting; labels and secondary text stay at medium in warm grey. Every number is tabular so dates, times and figures line up.

### Hierarchy
- **Display** (600, 3rem phone / 3.75rem from 640px / 4.5rem from 1024px, line-height 1, -0.025em): the route on the next-flight ticket only.
- **Headline** (600, 2.25rem, line-height 1, -0.025em; 3rem from 640px on the flight page): page titles (the route on a flight page, "Flightlog" on login, the privacy title) and the figures' values (line-height 1.25).
- **Title** (600, 1.25rem): the heading of each list card (the year, or "Upcoming" in deep leaf).
- **Body strong** (600, 1.125rem): airport codes in list rows, ticket stub values, privacy section headings; the large CTA label uses the same size at 500.
- **Body** (400, 1rem, line-height 1.5; prose 1.625 at max 68ch): running text, city names, notices.
- **Label** (500, 0.875rem, muted): field labels, figure captions, ticket stub captions, footer links, compact pill buttons.
- **Badge** (500, 0.75rem): status badges inside list rows.

Fields set their text at 1.0625rem so iOS does not zoom on focus.

### Named Rules
**The Never Heavy Rule.** Weights are 400, 500 and 600. Nothing is bold beyond semibold, and nothing is uppercase except IATA codes, flight numbers and booking codes typed into fields.

**The Tabular Figures Rule.** `font-variant-numeric: tabular-nums` is set on the body; dates, times and counts always align.

## Layout

A single column of stacked cards on the phone (16px side gutter, 16px between cards), widening to 24px gutters and 20px gaps from 640px. The home page caps at 80rem; the flight page at 64rem; prose pages at 48rem.

The top bar is transparent, 64px tall plus the safe-area inset: the mark and wordmark on the left, the black Add pill on the right. On inner pages the bar holds only the back link.

From 1024px the home page splits 5fr / 7fr: the globe and the figures card sit in a sticky left column sized to fit a laptop screen, so a route lit from the list stays in view; the list cards run on the right. The flight page splits into two equal columns from 1024px: form card left, map card right.

Card padding is 20px on the phone and 24-28px wider; list rows are 14px by 20px. The figures card is 2 columns on a phone, 3 from 640px.

**The Fixed Columns Rule.** List rows are a fixed grid: date (4.5-5rem), route, airline; plus flight number and booking code from 640px. Columns never reflow or wrap; on narrow screens they drop by priority.

## Elevation & Depth

Depth is atmospheric: the sky is the ground, cards are frosted glass above it. Cards blur what is behind them (`backdrop-filter: blur(20px) saturate(1.2)`) and cast one long, warm, tightly-spread shadow that reads as lift rather than a drop. The one exception is the next-flight pass: 78% white, no blur, and a `drop-shadow` that follows its notches.

### Shadow Vocabulary
- **Card lift** (`box-shadow: 0 24px 48px -28px rgb(92 64 52 / 0.28)`): every card.
- **Ticket pass** (`filter: drop-shadow(0 22px 22px rgb(92 64 52 / 0.14))`, hovered `drop-shadow(0 26px 26px rgb(92 64 52 / 0.22))`): the notched next-flight pass, so the shadow follows the notches.
- **Disc** (`box-shadow: 0 10px 24px -12px rgb(92 64 52 / 0.45)`): the white back-link disc.
- **Pin** (`box-shadow: 0 6px 16px -8px rgb(92 64 52 / 0.4)`): the airport-code pill on the globe.

### Named Rules
**The Warm Shadow Rule.** Shadows are brown-tinted (rgb 92 64 52), long and negatively spread. Never grey, never black, never a hard offset.

**The Sky Stays Put Rule.** The sky gradient is a fixed layer behind the page (`body::before`, since iOS ignores `background-attachment: fixed`). Content scrolls over it; no surface paints an opaque full-width band over the sky.

## Shapes

Soft and round everywhere. Cards have 28px corners, fields and inline notices 16px, and everything small and interactive is a full pill (buttons, badges, the filters summary, the delete button) or a circle (the Plate mark, the back-link disc, airport dots). The ticket's only straight line is its dashed perforation (2px dashed hairline) between the route and the stub, with a 14px half-circle notch bitten out of each edge at the tear line. Routes are drawn as dotted leaf lines (2px, leaf at 45%) with the Plate in the middle, in tickets, headings and list rows alike; city pairs under a route use the drawn arrow pictogram in muted grey.

**The Three Radii Rule.** 28px, 16px, or fully round. No square corners and no in-between radii.

## Components

### Buttons
Calm, black, round.
- **Shape:** full pill.
- **Primary:** warm ink fill, white text, 500 weight. Full-width form CTA at 1.125rem with 16px vertical padding and a trailing drawn arrow; the compact top-bar Add pill at 0.875rem with a leading plus.
- **Hover:** fill fades to 85% ink. Focus is the global 2px leaf outline at 3px offset.
- **Text links:** muted grey, turning ink on hover; underlined at 4px offset where they stand alone (Clear, Privacy on login).
- **Delete:** a pill outlined in 40% alert with alert text, blush on hover; it only opens a disclosure. The confirm button inside is solid alert with white text.

### Badges
- **Active status** (booked, checked in, flown): leaf mist fill, deep leaf text, pill.
- **Delayed:** white fill, hairline border, ink text, pill: neither a stop (red) nor business as usual (green). The scheduled time stays beside the new one, struck through in muted grey at 400.
- **Cancelled:** blush fill, brick text, pill; the row's route line turns muted grey (codes, dots and a grey Plate).
- **Countdown** ("in 3 days"): solid deep leaf, white text, top right of the ticket.

### Cards / Containers
- **Corner Style:** 28px.
- **Background:** 72% white over the sky, blurred; 1px 75% white edge.
- **Shadow Strategy:** card lift (see Elevation & Depth).
- **Internal Padding:** 20px phone, 24-28px wider; list cards are edge-to-edge rows with hairline dividers under a 20px-inset title. Map cards have no padding and clip the map to the corners.

### Inputs / Fields
- **Style:** 90% white well, 1px hairline border, 16px radius, 11px by 14px padding, 1.0625rem text. Labels sit above in muted 500 at 0.875rem; "(optional)" in the same label at 400.
- **Hover:** border darkens to 20% ink.
- **Focus:** border turns leaf, plus the global leaf outline; caret is leaf.
- **Error:** a blush notice with 16px corners and brick text at the top of the form (`role="alert"`).

### Navigation
- **Top bar:** transparent, 64px; mark (36px leaf Plate with white plane) and wordmark at 1.25rem/600 on the left; the Add pill on the right.
- **Back link:** a 44px white disc with a chevron and the destination's name beside it; the disc nudges 2px left on hover.
- **Footer:** two muted 0.875rem links, right aligned.

### Ticket (signature)
The next departure, shown only in the week before it. Airline and flight number in muted text with the countdown badge opposite; the route at display size as `BLQ ····(plane)···· BCN`, the Plate at 44-52px with the plane turned toward the destination; city names under each code; then a dashed perforation with a half-circle notch at each edge and a stub of caption/value cells (date, departure, gate) laid out left, centre, right. The pass is two halves (route and stub) masked at the tear line; its shadow is a `drop-shadow` on the whole pass so it follows the notches, and it carries no backdrop blur.

### Globe and the lit route (signature)
A pale globe in a card: chalk land, misted blue ocean, white airport dots outlined in ink, routes as leaf great-circle arcs. Hovering or focusing a list row lights its route (full leaf, thicker) and dims the others; on a flight page that flight's route is lit and the rest fade to pale leaf. Airport codes appear in small white pills with the pin shadow.

### Filters disclosure
A card at the top of the list column holding a pill summary (chevron that turns 90 degrees when open, white wash on hover). Inside: a search field (submits on Enter, keeps the other filters as hidden inputs), then one row of pill chips each for When, Year and Airline. Each chip is a plain link that sets its value in the URL and keeps the others; the current value is an ink pill with white text, the rest are white pills with a hairline edge. Rows wrap so every option stays visible. Closed by default; open while a filter is active.

## Do's and Don'ts

### Do:
- **Do** put every piece of content in a frosted card (28px, 72% white, warm card-lift shadow) over the fixed sky; only the next-flight pass is the notched, unblurred variant.
- **Do** keep leaf green for the plane, routes, live status and focus; use deep leaf whenever green carries text.
- **Do** draw routes: the dotted line with the Plate for headings, tickets and list rows; the drawn arrow pictogram in muted grey for city pairs.
- **Do** make primary actions black pills with white text, and put any arrow or plus as a drawn 24-unit SVG pictogram.
- **Do** keep list columns fixed and drop the lowest-priority column on narrow screens instead of reflowing.
- **Do** keep delete alone and far from Save: an outlined pill that opens a disclosure, then a solid red confirm.
- **Do** size every layout for both English and Italian strings; all copy comes from the i18n dictionaries.

### Don't:
- **Don't** add a dark mode or darken the sky; the app is daylight only.
- **Don't** use square corners or any radius other than 28px, 16px or full round.
- **Don't** use grey or black shadows, or hard offset shadows; shadows are long, soft and warm.
- **Don't** introduce a second accent hue, or use green or red as decoration.
- **Don't** set anything heavier than 600 or set prose in uppercase.
- **Don't** ring the globe with separate stat tiles; the figures share one card.
- **Don't** type arrow characters into routes; use the drawn pictogram.
