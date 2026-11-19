const { chromium } = require('@playwright/test')
const sharp = require('sharp')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const out = path.resolve(__dirname, '../../../public/v4')

// Capture the live v1 camera, not a retouched mock. The continuous sheet meets
// the bottom crop; the desk, feet and shadow remain above it. Never resize pixels.
async function bounds(buffer) {
  const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const bed = [233, 229, 214]
  let left = info.width, right = 0, top = info.height, bottom = 0
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const offset = (y * info.width + x) * 3
    if (!bed.some((value, channel) => Math.abs(data[offset + channel] - value) > 3)) continue
    left = Math.min(left, x); right = Math.max(right, x)
    top = Math.min(top, y); bottom = Math.max(bottom, y)
  }
  assert(right > left && bottom > top, 'The plate must contain a rendered desk')
  return { left, right, top, bottom, width: right - left + 1 }
}

async function main() {
  fs.mkdirSync(out, { recursive: true })
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    let displayHeight
    for (const width of [400, 800]) {
      const scale = width / 400, margin = 12 * scale
      let height = Math.round(410 * scale), image, box, info
      const page = await browser.newPage({ viewport: { width: Math.round(height * 5 / 3), height }, deviceScaleFactor: 1 })
      const response = await page.goto('http://localhost:3000/v4-scene?v=1', { waitUntil: 'networkidle', timeout: 120000 })
      assert.equal(response.status(), 200)
      await page.waitForFunction(() => window.__feedScene?.ready)
      for (let attempt = 0; attempt < 5; attempt++) {
        await page.setViewportSize({ width: Math.round(height * 5 / 3), height })
        await page.waitForFunction(h => window.__feedScene?.info().canvas.h === h, height)
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        image = await page.locator('main > canvas').screenshot({ type: 'png', style: 'nextjs-portal { display: none !important; }' })
        box = await bounds(image)
        info = await page.evaluate(() => window.__feedScene.info())
        if (Math.abs(box.width - (width - 2 * margin)) <= 2) break
        height = Math.round(height * (width - 2 * margin) / box.width)
      }
      assert(!/swiftshader|software|llvmpipe/i.test(info.renderer), `Real GPU required: ${info.renderer}`)
      assert(box.width <= width - margin, 'Desk/shadow must have side margins')
      const left = Math.floor((box.left + box.right + 1 - width) / 2)
      if (width === 400) displayHeight = box.bottom - Math.max(0, box.top - margin) + 1
      const top = box.bottom + 1 - displayHeight * scale
      assert(top >= 0 && top < box.top, 'The native crop must retain a top margin')
      assert(left >= 0 && left + width <= info.canvas.w, 'Crop must stay inside the native render')
      assert(info.anchors.plate.bottom < box.bottom, 'Feet must remain above the sheet crop')
      const file = path.join(out, `plate-desk-${width}.png`)
      await sharp(image).extract({ left, top, width, height: box.bottom - top + 1 }).png().toFile(file)
      const saved = await sharp(file).metadata()
      assert.equal(saved.width, width)
      console.log(JSON.stringify({ file, renderer: info.renderer, viewport: info.canvas, camera: info.camera, crop: { left, top, width, height: saved.height } }))
      await page.close()
    }
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
