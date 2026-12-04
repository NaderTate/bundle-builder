// End-to-end click-through of every interaction in a real (headless) Chromium.
// usage: node scripts/e2e.mjs [url]
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://127.0.0.1:5180/'
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await context.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto(url, { waitUntil: 'networkidle' })

const step = (id) => page.locator(`[data-testid=step-${id}]`)
const card = (id) => page.locator(`[data-product=${id}]`)
const line = (key) => page.locator(`[data-testid=review] [data-line="${key}"]`)
const total = async () => (await page.locator('[data-testid=total]').innerText()).replace(/\s+/g, ' ')
let n = 0
const check = async (name, fn) => {
  await fn()
  n++
  console.log(`ok  ${name}`)
}

await check('loads like the design', async () => {
  assert.match(await step('cameras').innerText(), /2 selected/)
  assert.equal(await step('cameras').locator('button[aria-expanded]').getAttribute('aria-expanded'), 'true')
  assert.equal(await step('plan').locator('button[aria-expanded]').getAttribute('aria-expanded'), 'false')
  assert.match(await total(), /\$238\.81\s*(Total )?\$187\.89/)
  assert.equal(await page.locator('[data-testid=review] [data-line]').count(), 6)
})

await check('variant: add 2 White floodlights, switch to Black -> stepper 0, White x2 stays in review', async () => {
  const c = card('cam-floodlight-v2')
  await c.getByRole('radio', { name: 'White' }).click()
  await c.getByRole('button', { name: /Increase/ }).click()
  await c.getByRole('button', { name: /Increase/ }).click()
  assert.match(await c.innerText(), /\n2\n/)
  await c.getByRole('radio', { name: 'Black' }).click()
  assert.equal(await c.getByRole('radio', { name: 'Black' }).isChecked(), true)
  assert.match(await c.innerText(), /\n0\n/)
  assert.match(await line('cam-floodlight-v2:white').innerText(), /2/)
  assert.equal(await line('cam-floodlight-v2:black').count(), 0)
  assert.match(await step('cameras').innerText(), /3 selected/)
  assert.match(await total(), /\$327\.85/) // 187.89 + 2 x 69.98
})

await check('color chips are a native radio group: arrow keys change the color', async () => {
  const c = card('cam-v4')
  await c.getByRole('radio', { name: 'White' }).focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await c.getByRole('radio', { name: 'Grey' }).isChecked(), true)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await c.getByRole('radio', { name: 'White' }).isChecked(), true)
})

await check('both variants as separate review lines, labelled by color', async () => {
  await card('cam-floodlight-v2').getByRole('button', { name: /Increase/ }).click()
  assert.match(await line('cam-floodlight-v2:black').innerText(), /Black/)
  assert.match(await line('cam-floodlight-v2:white').innerText(), /White/)
  assert.match(await step('cameras').innerText(), /3 selected/)
})

await check('review stepper drives the card (sync)', async () => {
  await line('cam-pan-v3:white').getByRole('button', { name: /Increase/ }).click()
  assert.match(await card('cam-pan-v3').innerText(), /\n3\n/)
  await card('cam-pan-v3').getByRole('button', { name: /Decrease/ }).click()
  assert.match(await line('cam-pan-v3:white').innerText(), /\n2\n/)
})

await check('selected border follows quantity', async () => {
  const d = card('duo-doorbell')
  const border = () => d.evaluate((el) => getComputedStyle(el).borderTopWidth)
  assert.equal(await border(), '0px')
  await d.getByRole('button', { name: /Increase/ }).click()
  assert.equal(await border(), '2px')
  await line('duo-doorbell').getByRole('button', { name: /Decrease/ }).click()
  assert.equal(await border(), '0px')
  assert.equal(await line('duo-doorbell').count(), 0)
})

await check('disabled steppers: required hub locked, Cam v4 minimum', async () => {
  const hub = line('sense-hub')
  assert.equal(await hub.getByRole('button', { name: /Decrease/ }).isDisabled(), true)
  assert.equal(await hub.getByRole('button', { name: /Increase/ }).isDisabled(), true)
  assert.equal(await card('cam-v4').getByRole('button', { name: /Decrease/ }).isDisabled(), true)
})

await check('accordion: Next opens the following step, headers toggle', async () => {
  await step('cameras').getByRole('button', { name: /Next: Choose your plan/ }).click()
  assert.equal(await step('plan').locator('button[aria-expanded]').getAttribute('aria-expanded'), 'true')
  assert.equal(await step('cameras').locator('button[aria-expanded]').getAttribute('aria-expanded'), 'false')
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'step-header-plan', 'focus follows Next')
  assert.match(await step('plan').innerText(), /1 selected/)
  await step('plan').getByRole('button', { name: /Next: Choose your sensors/ }).click()
  assert.match(await step('sensors').innerText(), /2 selected/)
  await step('sensors').locator('button[aria-expanded]').click()
  assert.equal(await step('sensors').locator('button[aria-expanded]').getAttribute('aria-expanded'), 'false')
  await step('protection').locator('button[aria-expanded]').click()
  assert.match(await step('protection').innerText(), /1 selected/)
})

await check('plan can be removed from the review via its card', async () => {
  await step('plan').locator('button[aria-expanded]').click()
  await card('cam-unlimited').getByRole('button', { name: /Decrease/ }).click()
  assert.equal(await line('cam-unlimited').count(), 0)
  await card('cam-unlimited').getByRole('button', { name: /Increase/ }).click()
  assert.equal(await card('cam-unlimited').getByRole('button', { name: /Increase/ }).isDisabled(), true)
})

let before
await check('save, reload -> restored exactly (quantities, variants, open step)', async () => {
  before = {
    total: await total(),
    lines: await page.locator('[data-testid=review] [data-line]').evaluateAll((els) => els.map((e) => e.innerText)),
  }
  await page.getByRole('button', { name: 'Save my system for later' }).click()
  assert.match(await page.getByRole('status').innerText(), /Saved/)
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await total(), before.total)
  const lines = await page.locator('[data-testid=review] [data-line]').evaluateAll((els) => els.map((e) => e.innerText))
  assert.deepEqual(lines, before.lines)
  assert.equal(await step('plan').locator('button[aria-expanded]').getAttribute('aria-expanded'), 'true')
})

await check('unsaved changes are not persisted; a fresh visitor gets the design seed', async () => {
  await line('microsd-256').getByRole('button', { name: /Increase/ }).click()
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await total(), before.total)
  const fresh = await (await browser.newContext()).newPage()
  await fresh.goto(url, { waitUntil: 'networkidle' })
  assert.match(await fresh.locator('[data-testid=total]').innerText(), /\$187\.89/)
})

await check('checkout gives a confirmation', async () => {
  await page.getByRole('button', { name: 'Checkout' }).click()
  assert.match(await page.getByRole('status').innerText(), /Checkout/)
})

await check('no console errors', async () => assert.deepEqual(errors, []))
await browser.close()
console.log(`${n} checks passed`)
