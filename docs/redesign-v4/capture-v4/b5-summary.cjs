const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')
const out = path.resolve(__dirname, '../captures/r23-summary')

exports.run = async () => {
  await fs.mkdir(out, { recursive: true })
  const lines = []
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1920, height: 1080 } })
    for (const theme of ['dark', 'light']) {
      await page.goto('http://localhost:3000/projects')
      await page.evaluate(async theme => { document.documentElement.dataset.theme = theme; await document.fonts.ready }, theme)
      await page.locator('img[data-cover-slug="nyuwelcome"][data-painted="true"]').waitFor()
      await page.waitForTimeout(150)
      const ratios = await page.locator('img[data-cover-slug="nyuwelcome"]').evaluate(async image => {
        await image.decode()
        const canvas = document.createElement('canvas'), size = image.naturalWidth
        canvas.width = canvas.height = size
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0)
        const luminance = rgb => rgb.split(',').map(Number).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0)
        return [[.1, .42], [.82, .99]].map(([top, bottom]) => {
          const data = ctx.getImageData(0, Math.floor(size * top), size, Math.floor(size * (bottom - top))).data, colors = new Map()
          for (let i = 0; i < data.length; i += 4) { const rgb = `${data[i]},${data[i + 1]},${data[i + 2]}`; colors.set(rgb, (colors.get(rgb) || 0) + 1) }
          const tones = [...colors].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([rgb]) => luminance(rgb)).sort((a, b) => b - a)
          return tones.length === 2 ? (tones[0] + .05) / (tones[1] + .05) : 0
        })
      })
      lines.push(`${ratios.every(ratio => ratio >= 4.5) ? 'PASS' : 'FAIL'} nyu-title-${theme} ${ratios.map(n => n.toFixed(2)).join(', ')}:1`)
      console.log(lines.at(-1))
      await page.screenshot({ path: path.join(out, `projects-${theme}.png`) })
    }
    for (const fallback of [false, true]) {
      if (fallback) await page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/.test(type) ? null : getContext.call(this, type, ...args) }
      })
      for (const [view, width, height] of [['V16', 1920, 1080], ['V21', 3440, 1440], ['V32', 3840, 1080], ['phone', 390, 844]]) {
        await page.setViewportSize({ width, height })
        for (const theme of ['dark', 'light']) {
          await page.goto(`http://localhost:3000/${fallback ? '' : 'summary'}`)
          await page.locator('.notes-summary').waitFor()
          await page.evaluate(async theme => { document.documentElement.dataset.theme = theme; await document.fonts.ready }, theme)
          for (const screen of ['first', 'scrolled']) {
            await page.evaluate(screen => scrollTo(0, screen === 'first' ? 0 : document.querySelector('.notes-records').getBoundingClientRect().top + scrollY - 180), screen)
            const id = `${fallback ? 'fallback' : 'summary'}-${view}-${theme}-${screen}`
            const result = await page.evaluate(() => {
              const failures = []; let rects = 0
              for (const panel of document.querySelector('.notes-summary').children) {
                const box = panel.getBoundingClientRect(), style = getComputedStyle(panel)
                const bounds = { left: box.left + parseFloat(style.paddingLeft), right: box.right - parseFloat(style.paddingRight), top: box.top + parseFloat(style.paddingTop), bottom: box.bottom - parseFloat(style.paddingBottom) }
                const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT)
                while (walker.nextNode()) {
                  const node = walker.currentNode
                  if (!node.textContent.trim() || node.parentElement.closest('.notes-visually-hidden')) continue
                  const range = document.createRange(); range.selectNodeContents(node)
                  for (const r of range.getClientRects()) {
                    if (!r.width || !r.height) continue
                    rects++
                    if (r.left < bounds.left - 1 || r.right > bounds.right + 1 || r.top < bounds.top - 1 || r.bottom > bounds.bottom + 1) failures.push(`${panel.className}: ${node.textContent.trim().slice(0, 50)} (${[r.left - bounds.left, bounds.right - r.right, r.top - bounds.top, bounds.bottom - r.bottom].map(n => n.toFixed(1)).join(',')})`)
                  }
                }
              }
              return { rects, failures }
            })
            try { assert(result.rects > 0); assert.deepEqual(result.failures, []); lines.push(`PASS ${id} ${result.rects} text rects`) }
            catch { lines.push(`FAIL ${id} ${result.failures.join('; ')}`) }
            console.log(lines.at(-1))
            await page.screenshot({ path: path.join(out, `${id}.png`) })
          }
        }
      }
    }
  } finally {
    await browser.close()
    console.log(`CLOSED summary browser; connected=${browser.isConnected()}`)
    await fs.appendFile(path.join(out, 'checks.txt'), `RUN ${new Date().toISOString()}\n${lines.join('\n')}\n`)
  }
  if (lines.some(line => line.startsWith('FAIL'))) process.exitCode = 1
}
