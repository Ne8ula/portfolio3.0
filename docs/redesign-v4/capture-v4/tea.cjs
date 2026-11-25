// Focused DOM tea checks; missing scene bands/level/fieldHex remain failures, not substitutes.
const fs = require('node:fs')
const path = require('node:path')
const { launch, open, sharp, SOFTWARE } = require('./lib.cjs')
const { noOtherCapture } = require('./speed.cjs')
const { readFacts } = require('./facts.cjs')
async function capture() {
  noOtherCapture()
  const out = path.join(__dirname, '../captures/r27-tea-run3'), lines = [], strings = readFacts().strings
  fs.mkdirSync(out, { recursive: true })
  const run = { base: 'http://localhost:3000', out, errors: [] }
  const check = (name, pass, detail = '') => { const line = `${pass ? 'PASS' : 'FAIL'} ${name} ${detail}`; lines.push(line); console.log(line) }
  const browser = await launch()
  let page
  const layer = async n => {
    await page.locator(`[data-tea-select="${n - 1}"]`).click()
    await page.waitForFunction(n => document.querySelector('[data-tea-text]').dataset.layer === String(n), n)
    await page.waitForTimeout(250)
  }
  try {
    for (const theme of ['dark', 'light']) {
      page = await open(run, browser, 'V16', theme)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(run.base + '/?about=1', { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('[data-nd-stage][data-ready="true"] [data-tea-text][data-home="true"]', { timeout: 120000 })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(1500)
      const renderer = await page.evaluate(() => {
        const gl = document.querySelector('canvas').getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info')
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      })
      lines.push(`renderer=${renderer}`); check('hardware renderer', !SOFTWARE.test(renderer), renderer)
      check('scene tea layer contract', await page.evaluate(() => typeof window.__nd.scene.setTeaLayer === 'function' && typeof window.__nd.scene.tea === 'function'), 'setter and readback')
      for (const [size, width, height] of [['V16', 1920, 1080], ['V21', 2560, 1080], ['V32', 3840, 1080], ['1366', 1366, 768]]) {
        noOtherCapture()
        await page.setViewportSize({ width, height }); await page.waitForTimeout(1100)
        for (let n = 1; n <= 4; n++) {
          await layer(n)
          const m = await page.evaluate(() => {
            const root = document.querySelector('[data-tea-text]'), c = Math.min(innerHeight / 1080, innerWidth / 1500, 1)
            const b = root.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2
            const layers = [...root.querySelectorAll('[data-tea-layer]')], shown = layers.filter(node => getComputedStyle(node).visibility === 'visible')
            const radius = pad => Math.max(...[...shown[0].children].map(node => { const r = node.getBoundingClientRect(); return Math.hypot(Math.max(cx - r.left, r.right - cx) / c + pad, Math.max(cy - r.top, r.bottom - cy) / c + pad) }))
            const tea = window.__nd.scene.tea?.(), probe = document.createElement('i')
            probe.style.backgroundColor = tea?.fieldHex ?? 'transparent'; root.append(probe)
            const expected = getComputedStyle(probe).backgroundColor; probe.remove()
            return { sceneLayer: tea?.layer, level: tea?.level, bands: tea?.bands, fieldRadius: tea?.fieldRadius, ground: [...shown[0].children].every(n => getComputedStyle(n).backgroundColor === expected), c, layer: Number(root.dataset.layer), shown: shown.length, inert: layers.filter(node => node.inert).length, radius: radius(0), grown: radius(16), scroll: root.scrollTop || document.documentElement.scrollTop, facts: [...root.querySelectorAll('[data-fact]')].map(node => [node.dataset.fact, node.textContent]), overflow: [...shown[0].querySelectorAll('[data-fact]')].some(node => node.scrollWidth > node.clientWidth + 1) }
          })
          check(`${size}-${theme} layer-${n}`, m.layer === n && m.shown === 1 && m.inert === 3 && !m.overflow && !m.scroll && m.radius <= 268 && m.grown <= 284, `shown=${m.shown} inert=${m.inert} radius=${m.radius.toFixed(1)}c grown=${m.grown.toFixed(1)}c overflow=${m.overflow} scroll=${m.scroll}`)
          check(`${size}-${theme} facts-${n}`, m.facts.length === 10 && m.facts.every(([, value]) => strings.has(value)))
          check(`${size}-${theme} liquid-${n}`, m.sceneLayer === n - 1 && Math.abs(m.level - [0.85, 0.567, 0.283, 0][n - 1]) < .001 && m.bands === 4 - n && m.ground && m.grown * m.c <= m.fieldRadius, `scene=${m.sceneLayer} level=${m.level} bands=${m.bands} ground=${m.ground} fieldRadius=${m.fieldRadius}`)
          if (size === 'V16') await page.screenshot({ path: path.join(out, `TEA-${n}-${theme}.png`) })
        }
      }
      await page.setViewportSize({ width: 1920, height: 1080 }); await layer(1)
      for (const [key, expected] of [['ArrowDown', 2], ['ArrowRight', 3], ['PageUp', 2], ['ArrowLeft', 1], ['PageDown', 2], ['Space', 3], ['Enter', 4], ['ArrowUp', 3]]) {
        await page.locator(['Space', 'Enter'].includes(key) ? `[data-tea-select="${expected - 1}"]` : '[data-tea-select][aria-current="true"]').focus(); await page.keyboard.press(key)
        check(`key ${key}`, await page.locator('[data-tea-text]').getAttribute('data-layer') === String(expected))
      }
      await layer(1); await page.waitForTimeout(650)
      await page.mouse.wheel(0, 200); await page.waitForTimeout(50); await page.mouse.wheel(0, 200); await page.waitForTimeout(100)
      check('wheel gesture locked; no scroll', await page.evaluate(() => document.querySelector('[data-tea-text]').dataset.layer === '2' && scrollY === 0))
      await page.waitForTimeout(650); await page.mouse.wheel(0, -200); await page.waitForTimeout(100)
      check('wheel pour-back', await page.locator('[data-tea-text]').getAttribute('data-layer') === '1')
      await page.locator('[data-tea-layer="1"] .tea-paragraph').click()
      check('field click sips', await page.locator('[data-tea-text]').getAttribute('data-layer') === '2')
      const sceneFacts = await page.locator('[data-tea-text] [data-fact]').evaluateAll(nodes => nodes.map(node => `${node.dataset.fact}=${node.textContent}`).sort())
      await layer(4); await page.locator('[data-tea-layer="4"] button').focus(); await page.keyboard.press('Enter')
      await page.waitForSelector('[data-nd-stage][data-shot="MAIN"]')
      check('empty cup step returns', new URL(page.url()).search === '')
      await page.goto(run.base + '/about', { waitUntil: 'networkidle' })
      const plain = await page.locator('[data-about-sheet] [data-fact]').evaluateAll(nodes => nodes.map(node => `${node.dataset.fact}=${node.textContent}`).sort())
      check('plain panes equal scene facts', JSON.stringify(plain) === JSON.stringify(sceneFacts))
      check('plain about no canvas; three panes', await page.locator('canvas').count() === 0 && await page.locator('.about-pane').count() === 3)
      await page.screenshot({ path: path.join(out, `ABOUT-${theme}.png`), fullPage: true })
      if (theme === 'dark') {
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await page.goto(run.base + '/?about=1', { waitUntil: 'domcontentloaded' })
        await page.waitForSelector('[data-tea-text][data-home="true"]', { timeout: 120000 })
        await page.locator('[data-tea-select][aria-current="true"]').focus(); await page.keyboard.press('ArrowDown')
        await page.waitForTimeout(200)
        check('sip hides whole layers', await page.locator('[data-tea-layer]').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).visibility === 'hidden')))
        await page.keyboard.press('ArrowDown')
        check('second key finishes sip without skipping a layer', await page.evaluate(() => document.querySelector('[data-tea-text]').dataset.layer === '2' && getComputedStyle(document.querySelector('[data-tea-layer="2"]')).visibility === 'visible' && window.__nd.scene.tea().layer === 1 && !window.__nd.scene.busy()))
        await page.keyboard.press('ArrowDown'); await page.waitForTimeout(1300)
        check('sip settles on next layer with no DOM animation', await page.evaluate(() => document.querySelector('[data-tea-text]').dataset.layer === '3' && window.__nd.scene.tea().layer === 2 && document.querySelector('[data-tea-text]').getAnimations({ subtree: true }).filter(a => a.playState === 'running').length === 0))
        await page.keyboard.press('ArrowUp'); await page.waitForTimeout(750)
        check('pour-back busy does not reset the DOM', await page.evaluate(() => document.querySelector('[data-tea-text]').dataset.layer === '2' && window.__nd.scene.tea().layer === 1 && !window.__nd.scene.busy()))
        await page.locator('.record-bar-panes').click(); await page.waitForTimeout(2000)
        check('theme keeps the current sip', await page.evaluate(() => document.querySelector('[data-tea-text]').dataset.layer === '2' && window.__nd.scene.tea().layer === 1))
      }
      await page.context().close(); page = null
    }
    check('browser-errors', run.errors.length === 0, run.errors.map(e => e.text).join(' | '))
    lines.push('UNVERIFIED 2300ms opening/pour timing, exact 950/450ms word reveal, fieldHex pixels, contrast, band masks, identical frames at rest and hidden-tab draws.')
    const tiles = ['TEA-1-dark', 'TEA-2-dark', 'TEA-3-dark', 'TEA-4-dark', 'ABOUT-dark', 'ABOUT-light']
    await sharp({ create: { width: 1920, height: 1620, channels: 3, background: '#0A1310' } }).composite(await Promise.all(tiles.map(async (name, i) => ({ input: await sharp(path.join(out, `${name}.png`)).resize(960, 540, { fit: 'contain', background: '#0A1310' }).toBuffer(), left: i % 2 * 960, top: Math.floor(i / 2) * 540 })))).png().toFile(path.join(out, 'TEA-ABOUT-sheet.png'))
  } finally {
    if (page) await page.context().close()
    await browser.close()
    fs.writeFileSync(path.join(out, 'checks.txt'), lines.join('\n') + '\n')
    console.log('CLOSED tea browser; connected=' + browser.isConnected())
  }
  process.exitCode = lines.some(line => line.startsWith('FAIL')) ? 1 : 0
}
capture().catch(error => { console.error(error); process.exitCode = 1 })
