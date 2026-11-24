// Focused run-27 stage evidence; no full-round capture and no scene readback in stillness checks.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { launch, open, sharp, SOFTWARE } = require('./lib.cjs')
const { readFacts } = require('./facts.cjs')
const { noOtherCapture } = require('./speed.cjs')

async function capture() {
  noOtherCapture()
  const out = path.join(__dirname, '../captures/r27-stage-run2c')
  fs.mkdirSync(out, { recursive: true })
  const run = { base: 'http://localhost:3000', out, errors: [] }, lines = [], strings = readFacts().strings
  const check = (name, pass, detail = '') => { const line = `${pass ? 'PASS' : 'FAIL'} ${name} ${detail}`; lines.push(line); console.log(line) }
  const browser = await launch()
  let page
  const measure = async label => {
    noOtherCapture()
    const m = await page.evaluate(() => {
      const block = document.querySelector('.notes-name-block'), h1 = block.querySelector('h1'), box = block.getBoundingClientRect()
      const u = Math.min(innerHeight / 1080, innerWidth / 1500), c = Math.min(1, u), text = document.createRange()
      text.selectNodeContents(h1)
      const cells = [...block.querySelectorAll('[data-fact]')]
      const objects = window.__nd?.scene.anchors().objects, a = objects?.crateMin, b = objects?.crateMax
      const crate = a && b ? { left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), right: Math.max(a.x, b.x), bottom: Math.max(a.y, b.y) } : null
      const clearance = crate ? (crate.top - box.bottom) / u : null
      const panel = block.closest('.notes-summary-name')?.getBoundingClientRect()
      const contained = !panel || box.left >= panel.left && box.right <= panel.right && box.top >= panel.top && box.bottom <= panel.bottom
      return {
        x: box.x / c, y: box.y / c, width: box.width / c, height: box.height / c, area: box.width * box.height / (innerWidth * innerHeight), clearance, contained,
        lines: text.getClientRects().length, font: parseFloat(getComputedStyle(h1).fontSize) / c, oneNode: h1.childNodes.length === 1 && h1.firstChild.nodeType === Node.TEXT_NODE,
        facts: cells.map(node => [node.dataset.fact, node.textContent]), overflow: cells.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.dataset.fact),
        greeting: block.querySelector('.name-block-greeting').textContent, greetingFact: block.querySelector('.name-block-greeting').hasAttribute('data-fact'),
        pointers: document.querySelectorAll('[data-pointer]').length,
      }
    })
    check(`${label} box`, Math.abs(m.width - 340) <= 1 && m.height <= 305 && m.area <= .055 && m.contained, `${m.width.toFixed(1)}x${m.height.toFixed(1)}c at ${m.x.toFixed(1)},${m.y.toFixed(1)}c area=${(m.area * 100).toFixed(2)}%`)
    check(`${label} name`, m.oneNode && m.lines === 2 && Math.abs(m.font - 92) < .1, `lines=${m.lines} font=${m.font.toFixed(1)}c oneNode=${m.oneNode}`)
    check(`${label} facts`, m.facts.length === 7 && m.facts.every(([, text]) => strings.has(text)), `count=${m.facts.length}`)
    check(`${label} line-A`, m.greeting === 'Hi! Welcome to my project player.' && !m.greetingFact)
    check(`${label} cells`, !m.overflow.length, `overflow=${m.overflow.join(',') || 'none'}`)
    if (m.clearance !== null) check(`${label} crate-clearance`, m.clearance >= 24, `${m.clearance.toFixed(1)}u vertically from crate anchor`)
    check(`${label} pointer`, m.pointers === 1, `count=${m.pointers}`)
  }
  try {
    for (const theme of ['dark', 'light']) {
      noOtherCapture()
      page = await open(run, browser, 'V16', theme)
      await page.goto(run.base, { waitUntil: 'domcontentloaded', timeout: 120000 })
      await page.waitForSelector('[data-nd-stage][data-ready="true"][data-busy="false"]', { timeout: 120000 })
      await page.evaluate(() => { window.__nd.scene.setWeather('clear', { instant: true }); return document.fonts.ready })
      const renderer = await page.evaluate(() => {
        const gl = document.querySelector('canvas').getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info')
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      })
      lines.push(`renderer=${renderer}`); assert(!SOFTWARE.test(renderer))
      for (const [size, width, height] of [['V16', 1920, 1080], ['V21', 2560, 1080], ['V32', 3840, 1080], ['1366', 1366, 768]]) {
        await page.setViewportSize({ width, height }); await page.waitForTimeout(2200)
        await measure(`${size}-${theme}`)
        if (size === 'V16') await page.screenshot({ path: path.join(out, `MAIN-${size}-${theme}.png`) })
      }
      if (theme === 'dark') {
        await page.setViewportSize({ width: 1920, height: 1080 }); await page.waitForTimeout(2200)
        for (const [name, route] of [['MAIN', '/'], ['TEA', '/?about=1'], ['CONTACT', '/?contact=1']]) {
          await page.goto(run.base + route, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('[data-nd-stage][data-ready="true"][data-busy="false"]', { timeout: 120000 })
          await page.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true })); await page.waitForTimeout(5500)
          const mutations = await page.evaluate(() => new Promise(resolve => {
            let count = 0
            const observer = new MutationObserver(records => { count += records.length })
            observer.observe(document.querySelector('[data-nd-stage]'), { subtree: true, attributes: true, attributeFilter: ['style', 'x1', 'y1', 'x2', 'y2'] })
            setTimeout(() => { observer.disconnect(); resolve(count) }, 5000)
          }))
          check(`${name} stage-layout-at-rest`, mutations === 0, `DOM geometry writes=${mutations}/5000ms`)
          if (name !== 'MAIN') {
            const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)
            check(`${name} DOM-animation-at-rest`, running === 0, `running=${running}`)
          }
        }
        await page.goto(run.base, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('[data-nd-stage][data-ready="true"][data-busy="false"]', { timeout: 120000 }); await page.waitForTimeout(2200)
        await page.keyboard.press('Enter'); await page.waitForSelector('[data-nd-stage][data-shot="CRATE"][data-busy="false"]')
        await page.keyboard.press('Enter'); await page.waitForSelector('[data-sleeve-insert][data-home="true"]'); await page.waitForTimeout(1500)
        check('crate-record-deck', new URL(page.url()).searchParams.has('record'))
        await page.keyboard.press('2'); await page.waitForTimeout(1500)
        check('sleeve-part', new URL(page.url()).searchParams.get('track') === '2')
        await page.keyboard.press('Escape'); await page.waitForSelector('[data-nd-stage][data-shot="CRATE"][data-busy="false"]')
        check('sleeve-return', new URL(page.url()).searchParams.get('view') === 'crate')
      }
      await page.context().close(); page = null
    }
    for (const [label, route, noWebgl] of [['summary', '/summary', false], ['no-WebGL', '/', true]]) {
      page = await open(run, browser, 'V16', 'dark', { noWebgl })
      await page.goto(run.base + route, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1000)
      await measure(label); await page.screenshot({ path: path.join(out, `${label}-V16-dark.png`) })
      const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)
      check(`${label} DOM-animation-at-rest`, running === 0, `running=${running}`)
      await page.context().close(); page = null
    }
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, javaScriptEnabled: false })
    try {
      page = await context.newPage(); await page.goto(run.base, { waitUntil: 'networkidle' })
      await measure('first-paint'); await page.screenshot({ path: path.join(out, 'first-paint-V16-dark.png') })
    } finally { await context.close(); page = null }
    const tiles = ['MAIN-V16-dark', 'MAIN-V16-light', 'first-paint-V16-dark', 'summary-V16-dark', 'no-WebGL-V16-dark']
    await sharp({ create: { width: 1920, height: 1620, channels: 3, background: '#0A1310' } }).composite(await Promise.all(tiles.map(async (name, i) => ({ input: await sharp(path.join(out, `${name}.png`)).resize(960, 540).toBuffer(), left: i % 2 * 960, top: Math.floor(i / 2) * 540 })))).png().toFile(path.join(out, 'NAME-sheet.png'))
    check('browser-errors', run.errors.length === 0, run.errors.map(error => `${error.type}: ${error.text}`).join(' | '))
    const caps = await require('./gate.cjs').capture({ ...run, slugs: readFacts().slugs }, browser)
    check('cap gate a-e', caps.pass)
    lines.push('UNVERIFIED worst-pixel contrast/flatness, emblem-glyph masks, subject/field edge energy and hidden-tab scene draws. No score.')
  } finally {
    if (page) await page.context().close()
    await browser.close()
    fs.writeFileSync(path.join(out, 'checks.txt'), lines.join('\n') + '\n')
    console.log(`CLOSED stage browser; connected=${browser.isConnected()}; checks=${out}`)
  }
  process.exitCode = lines.some(line => line.startsWith('FAIL')) ? 1 : 0
}
capture().catch(error => { console.error(error); process.exitCode = 1 })
