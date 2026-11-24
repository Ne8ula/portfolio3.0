const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')
const root = path.resolve(__dirname, '../../..')
const out = path.join(root, 'docs/redesign-v4/captures/b5-stage-run7')
const base = 'http://localhost:3000'

exports.run = async () => {
  await fs.mkdir(out, { recursive: true })
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  const lines = []
  const check = (name, pass, detail = '') => { const line = `${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ' ' + detail : ''}`; lines.push(line); console.log(line) }
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' })
    const page = await context.newPage()
    page.on('pageerror', error => check('pageerror', false, error.message))
    await page.goto(base + '/?contact=1', { waitUntil: 'domcontentloaded', timeout: 120000 })
    await page.locator('[data-contact-card][data-ready="true"]').waitFor({ state: 'visible', timeout: 120000 })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1000)
    const renderer = await page.evaluate(() => { const gl = document.querySelector('canvas')?.getContext('webgl2'); if (!gl) return 'unavailable'; const ext = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })
    console.log('RENDERER ' + renderer); await fs.writeFile(path.join(out, 'renderer.txt'), renderer + '\n')
    await page.screenshot({ path: path.join(out, 'E8-contact-dark-V16.png') })
    const shape = await page.evaluate(() => {
      const card = document.querySelector('[data-contact-card]'), controls = [...card.querySelectorAll('[data-control], [data-eject]')]
      const boxes = controls.map(n => { const b = n.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height } })
      return { count: controls.length, forms: new Set(controls.map(n => n.dataset.form)).size, transform: getComputedStyle(card).transform, raster: !!card.querySelector('img, canvas'), boxes, shot: document.querySelector('[data-nd-stage]')?.dataset.shot, focused: document.activeElement === card }
    })
    check('04.2 direct contact query ready', shape.shot === 'CONTACT' && shape.focused)
    check('09.6 five keys and eject; full-resolution DOM', shape.count === 6 && shape.forms === 2 && shape.boxes.slice(0, 5).every(b => Math.abs(b.top - shape.boxes[0].top) < 1 && Math.abs(b.height - shape.boxes[0].height) < 1) && shape.transform === 'none' && !shape.raster)
    check('04.3 targets 44px; no overlapping controls', shape.boxes.every((a, i) => a.width >= 44 && a.height >= 44 && shape.boxes.every((b, j) => i === j || a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)))
    await page.keyboard.press('Shift+Tab')
    check('04.3 reverse Tab from the dialog reaches EJECT', await page.evaluate(() => document.activeElement.hasAttribute('data-eject')))
    await page.locator('[data-contact-card]').focus()
    const focus = []
    for (let i = 0; i < 7; i++) { await page.keyboard.press('Tab'); focus.push(await page.evaluate(() => document.activeElement.dataset.control || (document.activeElement.hasAttribute('data-eject') ? 'eject' : 'outside'))) }
    check('04.3 Tab order and trap', focus.join(',') === '1,2,3,4,5,eject,1', focus.join(','))
    await page.evaluate(() => {
      window.__contactKeys = []
      document.querySelector('[data-contact-card]').addEventListener('click', event => { const control = event.target.closest('[data-control]'); if (control) { event.preventDefault(); event.stopImmediatePropagation(); window.__contactKeys.push(control.dataset.control) } }, true)
    })
    for (const key of ['1', '2', '3', '4', '5']) { await page.keyboard.press(key); await page.waitForTimeout(130) }
    check('04.3 keys 1 to 5 activate distinct controls', await page.evaluate(() => window.__contactKeys.join(',') === '1,2,3,4,5'))
    await page.keyboard.press('Escape'); await page.waitForTimeout(1000)
    check('04.2 direct-load Escape restores MAIN and clears query', await page.evaluate(() => !location.search.includes('contact') && document.querySelector('[data-nd-stage]').dataset.shot === 'MAIN'))
    const slot = page.locator('[data-slot-hit]')
    await slot.focus(); await page.waitForTimeout(250)
    await page.screenshot({ path: path.join(out, 'E8-slot-hover-dark-V16.png') })
    check('04.1 slot focus names CONTACT', await slot.getAttribute('aria-label') === 'CONTACT')
    await page.keyboard.press('Enter'); await page.waitForTimeout(400); await page.keyboard.press('x')
    const cutReady = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve(document.querySelector('[data-contact-card]').dataset.ready === 'true'))))
    check('04.2 key cuts flight within one frame', cutReady, `key at 400ms; ready=${cutReady} on next animation frame`)
    await page.locator('[data-contact-card][data-ready="true"]').waitFor({ state: 'visible', timeout: 5000 })
    await page.goBack(); await page.waitForTimeout(1000)
    check('04.2 Back closes and returns focus to slot', await page.evaluate(() => !location.search.includes('contact') && document.activeElement.hasAttribute('data-slot-hit')))
    await page.locator('[data-gourd-hit]').hover(); await page.waitForTimeout(250)
    await page.screenshot({ path: path.join(out, 'E8-gourd-hover-dark-V16.png') })
    await page.clock.install()
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100))
    await page.evaluate(() => document.querySelector('a[href="#contact"]').click())
    let elapsed = 0
    for (const ms of [0, 600, 1000, 1100, 1400, 2000]) {
      await page.clock.runFor(ms - elapsed); elapsed = ms
      await page.screenshot({ path: path.join(out, `SEQ-contact-${ms}.png`) })
    }
    await page.clock.resume(); await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(out, 'E8-contact-flight-dark-V16.png') })
    await page.locator('.record-bar-panes').click(); await page.waitForTimeout(500)
    const themed = await page.evaluate(() => ({ shot: window.__nd.scene.info().shot, busy: window.__nd.scene.busy(), ready: document.querySelector('[data-contact-card]').dataset.ready }))
    check('04.2 theme switch keeps CONTACT at rest', themed.shot === 'CONTACT' && !themed.busy && themed.ready === 'true', `at 500ms: shot=${themed.shot}; busy=${themed.busy}; ready=${themed.ready}`)
    await page.screenshot({ path: path.join(out, 'E8-contact-light-V16.png') })
    for (const theme of ['dark', 'light']) {
      await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme)
      const contrast = await page.evaluate(() => {
        const luminance = color => { const rgb = color.match(/[\d.]+/g).slice(0, 3).map(n => { const s = Number(n) / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4 }); return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722 }
        return [...document.querySelectorAll('[data-contact-card] [data-fact], [data-contact-card] [data-word], .cartridge-eject > span')].map(node => {
          let ground = node, bg = getComputedStyle(ground).backgroundColor
          while (bg === 'rgba(0, 0, 0, 0)' && ground.parentElement) { ground = ground.parentElement; bg = getComputedStyle(ground).backgroundColor }
          if (bg === 'rgba(0, 0, 0, 0)') bg = getComputedStyle(document.querySelector('.cartridge-label')).backgroundColor
          const a = luminance(getComputedStyle(node).color), b = luminance(bg)
          return { name: node.dataset.fact || node.textContent, ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05) }
        })
      })
      check(`04.3 ${theme} word contrast 7:1`, contrast.every(row => row.ratio >= 7), contrast.filter(row => row.ratio < 7).map(row => `${row.name}=${row.ratio.toFixed(2)}`).join('; '))
    }
    await page.goto(base + '/?ask=1', { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__nd?.scene.askReady?.() && !window.__nd.scene.busy()); await page.waitForTimeout(500)
    await page.evaluate(() => document.querySelector('a[href="#contact"]').click()); await page.waitForTimeout(3500)
    check('04.2 contact from ASK drains and hands off', await page.locator('[data-contact-card]').getAttribute('data-ready') === 'true')
    await page.keyboard.press('Escape'); await page.waitForTimeout(1100)
    check('04.2 returns to ASK', await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'ASK')
    await page.goto(base + '/?record=songofmaka', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(2000)
    await page.locator('a[href="#contact"]').first().click(); await page.waitForTimeout(2300)
    check('04.2 contact from sleeve', await page.locator('[data-contact-card]').getAttribute('data-ready') === 'true')
    await page.keyboard.press('Escape'); await page.waitForTimeout(1100)
    const returned = await page.evaluate(() => ({ shot: document.querySelector('[data-nd-stage]').dataset.shot, home: window.__nd.scene.insertHome(), busy: window.__nd.scene.busy() }))
    check('04.2 returns to sleeve and insert within 1100ms', returned.shot === 'SLEEVE' && returned.home, `at 1100ms: shot=${returned.shot}; insertHome=${returned.home}; busy=${returned.busy}`)
    await page.waitForTimeout(2500)
    check('04.2 eventual sleeve restoration', await page.evaluate(() => window.__nd.scene.insertHome()))
    for (const route of ['/projects', '/summary', '/projects/songofmaka']) {
      await page.goto(base + route + '?contact=1', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(600)
      check(`04.5 ${route} same card; no canvas`, await page.locator('[data-contact-card][data-ready="true"]').isVisible() && await page.locator('canvas').count() === 0)
    }
    for (const width of [1366, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 768 })
      await page.goto(base + '/about?contact=1', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(700)
      const card = page.locator('[data-contact-card]'); const b = await card.boundingBox()
      check(`04.5 plain about ${width}px cartridge bounds`, !!b && b.x >= 0 && b.y >= 0 && b.x + b.width <= width + 1 && b.y + b.height <= (width === 390 ? 844 : 768) + 1)
      check(`04.5 plain about ${width}px no canvas`, await page.locator('canvas').count() === 0)
      await page.screenshot({ path: path.join(out, `E8-${width === 390 ? 'stack' : 'fallback'}-about-${width}.png`) })
    }
    await context.close()
    const off = await browser.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark', reducedMotion: 'reduce' })
    await off.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return /^webgl/.test(kind) ? null : get.call(this, kind, ...args) } })
    const fallback = await off.newPage(); await fallback.goto(base + '/?contact=1', { waitUntil: 'domcontentloaded', timeout: 120000 })
    await fallback.locator('[data-contact-card][data-ready="true"]').waitFor({ state: 'visible', timeout: 30000 })
    check('04.5 no-WebGL direct query', await fallback.locator('canvas').count() === 0)
    await fallback.screenshot({ path: path.join(out, 'E8-fallback-nowebgl-V16.png') })
    await off.close()
  } finally {
    await fs.writeFile(path.join(out, 'contact-checks.txt'), lines.join('\n') + '\n')
    await browser.close()
    console.log('CLOSED capture browser; connected=' + browser.isConnected())
  }
  if (lines.some(line => line.startsWith('FAIL'))) process.exitCode = 1
}
