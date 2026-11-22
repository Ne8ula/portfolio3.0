const { chromium } = require('@playwright/test')
const sharp = require('sharp')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const out = path.resolve(__dirname, '../../../public/v4')
const evidence = path.resolve(__dirname, '../captures/d03-scene-r1')
const GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']

// Native scene renders only. Keep the old plate-desk assets for the old page.
async function renderPlates(browser) {
  fs.mkdirSync(out, { recursive: true })
  fs.mkdirSync(evidence, { recursive: true })
  const checks = {}
  for (const theme of ['dark', 'light']) for (const [kind, shot, width, height, dpr, target] of [
    ['summary', 'PLATE', 3840, 560, 1, [1380, 40, 2460, 520]],
    ['summary', 'PLATE', 3840, 560, 2, [1380, 40, 2460, 520]],
    ['phone', 'PLATE-P', 1560, 1170, 1, [125, 140, 1435, 1030]],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    try {
      const response = await page.goto(`http://localhost:3000/v4-scene?look=ink&labels=0&rm=1&weather=clear&record=0&shot=${shot}&theme=${theme}`, { waitUntil: 'networkidle', timeout: 120000 })
      assert.equal(response.status(), 200)
      await page.waitForFunction(() => window.__feedScene?.ready)
      await page.evaluate(() => document.fonts.ready)
      const info = await page.evaluate(() => window.__feedScene.info())
      assert(!/swiftshader|software|llvmpipe/i.test(info.renderer), `Real GPU required: ${info.renderer}`)
      const u = Math.min(height / 1080, width / 1500)
      const boxes = Object.values(info.boxes)
      const bounds = [Math.min(...boxes.map(b => b.left)), Math.min(...boxes.map(b => b.top)), Math.max(...boxes.map(b => b.right)), Math.max(...boxes.map(b => b.bottom))].map(n => n * u)
      const file = `plate-${kind}-${theme}${dpr === 2 ? '@2x' : ''}.png`
      const png = await page.locator('main > canvas').screenshot({ path: path.join(out, file), type: 'png', style: 'nextjs-portal{display:none!important}' })
      const meta = await sharp(png).metadata()
      assert.equal(meta.width, width * dpr)
      assert.equal(meta.height, height * dpr)
      fs.copyFileSync(path.join(out, file), path.join(evidence, file))
      checks[file] = { renderer: info.renderer, size: [meta.width, meta.height], boundsCssPx: bounds, targetCssPx: target, boxes: info.boxes, pose: info.look.pose, disc: info.disc, errors,
        result: bounds[0] >= target[0] && bounds[1] >= target[1] && bounds[2] <= target[2] && bounds[3] <= target[3] && !errors.length ? 'pass' : 'FAIL' }
      fs.writeFileSync(path.join(evidence, 'plates.json'), JSON.stringify(checks, null, 2))
      console.log(file, checks[file].result, JSON.stringify(bounds), info.renderer)
    } finally { await page.close() }
  }
  return checks
}

module.exports = { renderPlates }
if (require.main === module) (async () => {
  const browser = await chromium.launch({ headless: true, args: GPU })
  try { await renderPlates(browser) } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
