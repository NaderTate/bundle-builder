# Bundle Builder

A React rebuild of the Wyze "build your security system" page from the Figma file: a four-step accordion of products and a live review panel.

## Running it

Node 20.19+ (22 recommended, see `.nvmrc`).

```bash
npm install
npm run dev        # http://127.0.0.1:5180
```

Production build: `npm run build && npm run preview` (same address).

## Checks

```bash
npm test           # unit tests: variants, limits, totals, save/restore
npm run lint
```

The browser checks run against the dev server:

```bash
npx playwright install chromium   # once
npm run check:e2e          # every interaction, in a real browser
npm run check:motion       # the accordion animates, and Next scrolls and moves focus correctly
npm run check:layout       # element boxes vs the Figma frame at 1440px
npm run check:diff         # pixel diff vs the Figma export in .figma/
npm run check:responsive   # 360–1920px, no horizontal overflow
```

## How it works

Everything renders from [`src/data/catalog.json`](src/data/catalog.json): steps, products, variants, prices, review categories, shipping, financing, the guarantee block and the initial state. Adding a product or a step is a JSON change.

State lives in one reducer ([`src/lib/bundle.ts`](src/lib/bundle.ts)). Quantities are keyed per line (`productId:variantId`, or just `productId`), so every color has its own count. A card's stepper edits the color selected on that card. The review lists every line above zero. Cards and review lines dispatch the same action, so they can't drift apart. Pricing, limits and ordering are plain functions in the same file, covered by unit tests.

"Save my system for later" writes a versioned snapshot to `localStorage`. On load it is checked against the current catalog: unknown products and colors are dropped, quantities are brought back within each product's limits, and anything unreadable falls back to the design's initial state. Only an explicit save persists anything.

Layout: the desktop frame from 1200px up. Below that the review moves under the builder, laid out in two columns from 1024px as in the second Figma frame. The mobile frame applies below 640px.

## Decisions

- Gilroy is a commercial font. The stack uses it when installed, otherwise Albert Sans, the closest free match by measured text width. It accounts for most of the remaining pixel difference: positions and widths match the frame, and heights are within a few pixels.
- The design's numbers don't fully agree. The Cam Pan v3 card says $34.98, but its review line and the system total ($187.89, with $238.81 before discount) only work at $23.99 each, so the card uses $23.99 / $28.99. The "Save N%" badges are computed from those prices, which gives the design's 22% on the other two cameras and an honest 17% here.
- "as low as $19.19/mo" matches no standard financing term, so it is a configurable `monthlyFactor`.
- Shipping is shown on its own struck-through row. The pre-discount total doesn't count that discount a second time.
- Disabled buttons come from data: `minQty` (Cam v4 can't drop below one, as in the design), `maxQty` (one plan) and `required` (the hub is locked).
- Color chips stay neutral until a product is in the system or a color is picked, as in the design. They are native radio buttons, so arrow keys work.
- A review line shows its color only when two colors of the same product are in the system. That keeps the initial view identical to the design.
- Steps 2–4 have no expanded design. They reuse the product card for the items already in the review. The descriptions on those cards are mine.
- No backend: the JSON is imported at build time, so a fresh clone runs with no extra process.

## Not done

- Checkout is a stub that shows a message.
- Cards stay horizontal at every width. The second 1440px frame's vertical cards are not built.
