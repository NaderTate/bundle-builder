// Full-page screenshots at several widths + horizontal-overflow check.
// usage: node scripts/responsive-shots.mjs [url] [outDir]
import fs from 'node:fs'
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'http://127.0.0.1:5180/'
const out = process.argv[3] ?? '.diff/responsive'
const widths = [360, 390, 768, 1024, 1280, 1440, 1920]
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
let bad = 0
for (const w of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } })
  await page.goto(url, { waitUntil: 'networkidle' })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  if (overflow > 0) bad++
  await page.screenshot({ path: `${out}/w${w}.png`, fullPage: true })
  console.log(`${w}px  horizontal overflow: ${overflow}px`)
  await page.close()
}
await browser.close()
process.exit(bad ? 1 : 0)
