// Screenshot a served page at a fixed width with Playwright, diff vs a Figma PNG export.
//
// Usage:
//   node scripts/figma-diff.mjs --url http://127.0.0.1:3100/e2e/leads-v2 --ref .figma/section.png --width 1440 [--threshold 0.05] [--selector "#node"]
//
// Exits non-zero when the mismatch ratio exceeds --threshold. Writes an annotated diff PNG to .diff/.

import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i !== -1 ? process.argv[i + 1] : fallback
}

const url = arg('url')
const ref = arg('ref')
const width = Number(arg('width', '1440'))
const threshold = Number(arg('threshold', '0.05'))
const selector = arg('selector') // optional: screenshot just one element

if (!url || !ref) {
  console.error('Required: --url <served-url> --ref <figma-png-path>')
  process.exit(2)
}
if (!fs.existsSync(ref)) {
  console.error(`Reference PNG not found: ${ref}`)
  process.exit(2)
}

const refPng = PNG.sync.read(fs.readFileSync(ref))

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width, height: Math.max(refPng.height, 900) }, deviceScaleFactor: 1 })
await page.goto(url, { waitUntil: 'networkidle' })

// Hide the Next.js dev-tools indicator/overlay so it never pollutes the screenshot.
await page
  .addStyleTag({
    content:
      'nextjs-portal, [data-next-badge-root], [data-nextjs-dev-tools-button], #__next-build-watcher { display: none !important; }',
  })
  .catch(() => {})

const target = selector ? page.locator(selector).first() : page
const shotBuf = await target.screenshot(selector ? {} : { fullPage: true })
await browser.close()

let shot = PNG.sync.read(shotBuf)

// Align to the reference dimensions so pixelmatch can compare (crop/pad, top-left anchored).
const w = refPng.width
const h = refPng.height
if (shot.width !== w || shot.height !== h) {
  const resized = new PNG({ width: w, height: h })
  PNG.bitblt(shot, resized, 0, 0, Math.min(w, shot.width), Math.min(h, shot.height), 0, 0)
  shot = resized
}

const diff = new PNG({ width: w, height: h })
const mismatched = pixelmatch(refPng.data, shot.data, diff.data, w, h, { threshold: 0.1 })
const ratio = mismatched / (w * h)

fs.mkdirSync('.diff', { recursive: true })
const base = path.basename(ref, '.png')
const out = path.join('.diff', `${base}.diff.png`)
fs.writeFileSync(out, PNG.sync.write(diff))
fs.writeFileSync(path.join('.diff', `${base}.actual.png`), PNG.sync.write(shot))

const pass = ratio <= threshold
console.log(
  `${pass ? 'PASS' : 'FAIL'}  diff: ${(ratio * 100).toFixed(2)}%  (${mismatched} px of ${w}x${h})  threshold: ${(threshold * 100).toFixed(1)}%  → ${out}`,
)
process.exit(pass ? 0 : 1)
