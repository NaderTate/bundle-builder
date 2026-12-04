# Bundle Builder

A React prototype of the Wyze "build your security system" page: a 4-step accordion builder with a live review panel, rebuilt from the Figma design.

## Run it

Requires Node 20.19+ (22 recommended, see `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:5180
```

Production build: `npm run build && npm run preview`.

## Checks

```bash
npm test               # unit tests: variants, sync, limits, totals, save/restore
npm run lint
```

With the dev server running:

```bash
npx playwright install chromium   # once
npm run check:e2e         # clicks through every interaction in a real browser
npm run check:layout      # element positions/sizes vs the Figma frame at 1440px
npm run check:diff        # pixel diff vs the Figma export (.figma/desktop.png)
npm run check:responsive  # screenshots at 360–1920px + horizontal-overflow check
```

## How it works

- **Data-driven.** Everything renders from [`src/data/catalog.json`](src/data/catalog.json): steps, products, variants, prices, badges, the shipping row, financing, and the seed state. No per-product markup.
- **State.** One reducer ([`src/lib/bundle.ts`](src/lib/bundle.ts)). Quantities are keyed per line, `productId:variantId` (or `productId` for products without variants), so each color has its own count. The card stepper is bound to the selected color; the review panel lists every line above zero. Cards and review lines dispatch the same action, so they always stay in sync.
- **Seed.** The app loads in the exact state of the design: Cam v4 ×1, Cam Pan v3 ×2, the motion sensors, hub, microSD card and plan pre-populated, step 1 open.
- **Save my system for later.** Writes a versioned snapshot (quantities, selected colors, open step) to `localStorage`. On load, a saved system is restored, otherwise the seed is used. Restore is validated against the catalog: unknown products or colors are dropped, and corrupt data falls back to the seed. Only an explicit save persists; other edits do not.
- **Responsive.** At 1200px and up it matches the desktop frame. From 640 to 1199px the review panel moves below the builder (two-column summary from 1024px, following the second Figma frame). Below 640px it follows the mobile frame.
- **Accessibility.** Step headers are buttons with `aria-expanded` and `aria-controls`. Color chips are a radio group. Steppers have labelled buttons and announce quantities. Save and checkout feedback goes through a live status region.

## Decisions and tradeoffs

- **Font.** The design uses Gilroy, a commercial font I can't redistribute. The font stack uses Gilroy if it's installed, otherwise **Albert Sans** (self-hosted). It was picked by measuring text widths against the Figma layers: about 2.7% average difference, the closest of 15 free candidates. Most of the remaining pixel diff comes from this.
- **Pixel accuracy at 1440px.** Columns, card positions and widths match the Figma frame to the pixel. Heights are within 1–6px: Albert Sans line metrics differ from Gilroy's, and the 0.5px rules render as 1px at 1× density. The pixel diff against the Figma export is about 4.5%, mostly anti-aliasing and font differences.
- **Figma inconsistencies, resolved toward the review panel:**
  - The Cam Pan v3 card shows $39.98 / $34.98, but its review line shows $57.98 / $47.98 for 2. The design's total ($187.89), pre-discount total ($238.81) and savings ($50.92) only add up with a unit price of $23.99 / $28.99, so the card shows $28.99 / $23.99. The "Save 12%" badge text is kept from the design.
  - "as low as $19.19/mo" doesn't follow from any standard term. Financing is a `monthlyFactor` in the JSON (total × 0.10213), which reproduces the design and keeps it configurable.
  - The pre-discount total excludes shipping (shipping has its own struck-through line), which is what makes the design's numbers add up.
- **Disabled steppers come from data.** `minQty`, `maxQty` and `required` live in the catalog. Cam v4 has `minQty: 1`, which is why its minus button is disabled at 1, as in the design. The hub is required and locked. The plan is capped at 1.
- **Color chips** use the design's highlighted style once a product is in the system or a color has been picked. Unselected products show neutral chips, as in the design.
- **Steps 2–4** have no expanded design. They reuse the same card for the plan, the sensors and the microSD card, the items already in the review panel. The descriptions on those cards are my copy.
- **Variant naming in the review.** A line shows its color only when more than one color of the same product is in the system. This keeps the seeded view identical to the design while staying unambiguous.
- **No backend.** The JSON is imported directly, so a clean clone runs with no extra process. The API bonus was skipped in favour of tests.

## Not done

- No real checkout. The button shows a confirmation message.
- The alternative 1440px frame with vertical cards in a single row is used only for the tablet review layout. Cards stay horizontal at every width.
- Hover and focus states that aren't in the design are minimal and my own.
