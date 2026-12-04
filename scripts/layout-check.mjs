// Compares rendered geometry at 1440px against the Figma desktop frame (node 68:9663).
// usage: node scripts/layout-check.mjs [url]
// Tolerance: 1px horizontally. Vertically 6px, because the substitute font (Albert Sans) has slightly
// taller line boxes than Gilroy and 0.5px rules render as 1px at 1x density (see README).
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://127.0.0.1:5180/'
const TOLS = { x: 1, w: 1, y: 6, h: 6 }
// [label, selector, figma {x,y,w,h}] in frame coordinates
const expected = [
  ['builder', '[data-testid=builder]', { x: 122, y: 49.36, w: 768 }],
  ['step 1', '[data-testid=step-cameras]', { x: 122, y: 49.36, w: 768, h: 695 }],
  // Collapsed steps: height only; their y is the sum of the heights above, so it would re-count the same pixels.
  ['step 2', '[data-testid=step-plan]', { h: 82 }],
  ['step 3', '[data-testid=step-sensors]', { h: 81 }],
  ['step 4', '[data-testid=step-protection]', { h: 81 }],
  ['card cam-v4', '[data-product=cam-v4]', { x: 137, y: 142.36, w: 361.5, h: 159 }],
  ['card pan-v3', '[data-product=cam-pan-v3]', { x: 513.5, y: 142.36, w: 361.5, h: 159 }],
  ['card floodlight', '[data-product=cam-floodlight-v2]', { x: 137, y: 316.36, w: 361.5, h: 173 }],
  ['card doorbell', '[data-product=duo-doorbell]', { x: 513.5, y: 316.36, w: 361.5, h: 173 }],
  ['card battery', '[data-product=battery-cam-pro]', { x: 326, y: 504.36, w: 360, h: 166 }],
  ['review', '[data-testid=review]', { x: 919, y: 49.4, w: 399, h: 855 }],
]

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } })
await page.goto(url, { waitUntil: 'networkidle' })
let failed = 0
for (const [label, sel, exp] of expected) {
  const r = await page.locator(sel).first().boundingBox()
  if (!r) {
    console.log(`MISSING ${label} (${sel})`)
    failed++
    continue
  }
  const got = { x: r.x, y: r.y, w: r.width, h: r.height }
  const bad = Object.entries(exp).filter(([k, v]) => Math.abs(got[k] - v) > TOLS[k])
  const fmt = (o) => Object.entries(o).map(([k, v]) => `${k}=${(+v).toFixed(1)}`).join(' ')
  if (bad.length) failed++
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${label.padEnd(16)} figma ${fmt(exp)} | got ${fmt(Object.fromEntries(Object.keys(exp).map((k) => [k, got[k]])))}`)
}
await browser.close()
console.log(failed ? `${failed} failed` : 'all within tolerance')
process.exit(failed ? 1 : 0)
