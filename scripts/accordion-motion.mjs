// Checks the accordion animates: samples panel heights during a Next click, and checks the opened step ends in view.
// usage: node scripts/accordion-motion.mjs [url]
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://127.0.0.1:5180/'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 800 } })
await page.goto(url, { waitUntil: 'networkidle' })

const panelHeight = (id) => page.locator(`#step-panel-${id}`).evaluate((el) => el.getBoundingClientRect().height)
const startOpen = await panelHeight('cameras')
assert.ok(startOpen > 400, `cameras panel open on load (${startOpen}px)`)
assert.ok((await page.locator('#step-cameras').getByRole('button', { name: /Increase/ }).count()) > 0, 'open panel is in the a11y tree')

await page.getByRole('button', { name: /Next: Choose your plan/ }).click()
const samples = []
for (let i = 0; i < 8; i++) {
  samples.push([Math.round(await panelHeight('cameras')), Math.round(await panelHeight('plan'))])
  await page.waitForTimeout(40)
}
await page.waitForTimeout(800)
const end = [await panelHeight('cameras'), await panelHeight('plan')]
console.log('samples [cameras, plan]:', JSON.stringify(samples), 'end:', end.map(Math.round))

const intermediate = samples.filter(([c, p]) => c > 0 && c < startOpen && p > 0 && p < end[1])
assert.ok(intermediate.length >= 2, 'heights pass through intermediate values (animated, not snapped)')
assert.equal(end[0], 0, 'cameras fully closed')
assert.ok(end[1] > 100, 'plan fully open')

const top = await page.locator('#step-plan').evaluate((el) => el.getBoundingClientRect().top)
assert.ok(top >= 0 && top < 800, `opened step is in view after Next (top=${Math.round(top)})`)

assert.equal(await page.locator('#step-panel-cameras').evaluate((el) => el.inert), true, 'closed panel is inert')
assert.equal(await page.locator('#step-cameras').getByRole('button', { name: /Increase/ }).count(), 0, 'closed panel hidden from a11y tree')

await browser.close()
console.log('accordion animates and scrolls correctly')
