---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/login/page.tsx","app/flights/flight-form.tsx","app/privacy/page.tsx"]
---

# Surface brief: Flightlog app (home, flight edit pages, login, privacy)

Scope: `/` (home), `/flights/new`, `/flights/[id]`, `/login`, `/privacy`. Mode: Operate. Phone first, desktop as wide.

Job: glance at the next flight and the history; show the map with pride; correct a flight on its own page.
Constraints: bilingual (en/it from the browser), dates and numbers by locale. Not an airline app, not a SaaS dashboard, not cold or technical (user, 2026-10-29). Delete always confirms.

## Direction contract

THESIS: Flightlog as soft boarding passes laid on a warm sky: the next flight is one ticket card, the history a stack of quiet translucent cards. Refuses the dark-globe-plus-stat-tiles arrangement of every flight app.

OWN-WORLD: fixed sky gradient ground (cool grey-blue at the top, peach in the middle, faint rose at the foot). Translucent white cards (frosted, 28px radius, long soft offset shadow, hairline white edge). Warm near-black ink, warm grey secondary text. One accent, leaf green: the plane in its circle, the lit route, status badges. Primary action is a black pill; chips and fields are pills or 16px-rounded. Routes drawn as dotted lines with the plane circle in the middle. Geometric sans (Outfit), medium/semibold, never heavy.

STORY: he sees where he goes next on a ticket, then where he has been on a pale globe; he hands the phone across on the map; he fixes a wrong flight by opening its card.

FIRST VIEWPORT: phone 390: transparent top bar, mark (green plane circle) and wordmark left, black Add pill right. Next flight within 7 days: ticket card with airline and countdown badge, `BLQ ···(plane)··· BCN` at 48px, cities under, perforated rule, then date / departure / gate cells. Then the light globe in a card, the figures in one card (2 cols phone, 3 wide), the list in one card per year. Desktop: ticket full width, then globe and figures in a sticky left column, list on the right.

FORM: seed: none (pinned). "non mi piace il design dell'app. voglio che lo modifichi seguendo questi stili" with three reference images (cream/green booking UI, pastel gradient boarding pass UI, frosted glass flight list), then "Mix" (structure and glass of image 3, warm gradient of image 2, green of image 1), "Globo chiaro", "Tutte". Signature: hovering or focusing a list row lights its route green on the globe.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
