const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')
const { chromium } = require('playwright')
const out = path.resolve(__dirname, '../captures/r27-stage-run5-tea')
const base = 'http://localhost:3000'

exports.run = async ({ source }) => {
  await fs.mkdir(out, { recursive: true })
  const lines = [], errors = [], profile = await source('lib/portfolio/profile.ts', 'PROFILE')
  const check = async (id, fn) => { try { await fn(); lines.push(`PASS ${id}`) } catch (error) { const values = ['number', 'string'].includes(typeof error.actual) ? ` actual=${String(error.actual).slice(0, 80)} expected=${String(error.expected).slice(0, 80)}` : ''; lines.push(`FAIL ${id} ${error.message.split('\n')[0]}${values}`) }; console.log(lines.at(-1)) }
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark', reducedMotion: 'reduce' })
    page.setDefaultTimeout(120000)
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => localStorage.setItem('nd-theme', 'dark'))
    const go = async route => { await page.goto(base + route, { timeout: 120000 }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(450) }
    const home = () => page.waitForFunction(() => document.querySelector('[data-tea-text][data-home="true"]') && window.__nd?.scene.roundHome?.())
    const shot = async name => { const file = path.join(out, `${name}.png`); await page.screenshot({ path: file }); return file }
    const textFacts = () => page.locator('[data-tea-text] [data-fact], [data-about-sheet] [data-fact]').evaluateAll(nodes => nodes.map(node => `${node.dataset.fact}=${node.textContent}`).sort())
    await go('/?about=1'); await home()
    const renderer = await page.evaluate(() => { const gl = document.querySelector('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })
    console.log('RENDERER ' + renderer); await fs.writeFile(path.join(out, 'renderer.txt'), renderer + '\n')
    const teaFacts = await textFacts()
    await check('tea-facts-exact-and-name-once', async () => {
      for (const [i, text] of profile.about.entries()) assert(teaFacts.includes(`profile.about.${i}=${text}`))
      for (const key of ['name', 'chineseName', 'targetRole']) { assert.equal(await page.locator(`[data-tea-text] [data-fact="profile.${key}"]`).count(), 1); assert.equal(await page.locator(`[data-fact="profile.${key}"]:visible`).count(), 1) }
      assert.equal(await page.locator('[data-bar-word="place"]').innerText(), 'ABOUT')
      assert.equal(await page.locator('[data-pointer]').getAttribute('data-band'), 'about')
    })
    for (const [width, height, name] of [[1920, 1080, 'V16'], [3440, 1440, 'V21'], [3840, 1080, 'V32'], [1366, 768, '1366']]) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(200)
      for (const theme of ['dark', 'light']) {
        await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme); await page.waitForTimeout(250)
        await page.locator('[data-tea-select="0"]').click(); await page.waitForTimeout(250)
        const file = await shot(`E8-about-${theme}-${name}`)
        if (width === 1920) await sharp(file).resize({ width: 320 }).toFile(path.join(out, `E8-about-${theme}-320.png`))
        await check(`09 four layers, flat field and fit ${theme}-${name}`, async () => {
          const buttons = await page.locator('[data-tea-select]').all()
          assert.equal(buttons.length, 4)
          for (const [i, button] of buttons.entries()) {
            await button.click()
            await page.waitForFunction(i => document.querySelector('[data-tea-text]').dataset.layer === String(i + 1) && window.__nd.scene.tea().layer === i && !window.__nd.scene.busy(), i)
            await page.waitForTimeout(250)
            const m = await page.locator('[data-tea-text]').evaluate(box => {
              const o = window.__nd.scene.anchors().objects, c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
              const layers = [...box.querySelectorAll('[data-tea-layer]')], shown = layers.filter(n => getComputedStyle(n).visibility === 'visible')
              const text = [...shown[0].querySelectorAll('[data-fact]')], tea = window.__nd.scene.tea()
              const lum = color => { const rgb = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722 }
              const fields = [...shown[0].children], bg = getComputedStyle(fields[0]).backgroundColor
              const expected = 'rgb(' + tea.fieldHex.slice(1).match(/../g).map(v => parseInt(v, 16)).join(', ') + ')'
              const radius = Math.max(...fields.map(n => { const r = n.getBoundingClientRect(); return Math.hypot(Math.max(o.roundCentre.x - r.left, r.right - o.roundCentre.x) / c, Math.max(o.roundCentre.y - r.top, r.bottom - o.roundCentre.y) / c) }))
              const contrast = text.every(n => { const a = lum(getComputedStyle(n).color), b = lum(bg); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 7 })
              return { shown: shown.length, inert: layers.filter(n => n.inert).length, layer: tea.layer, bands: tea.bands, ground: fields.every(n => getComputedStyle(n).backgroundColor === expected), radius, contrast, scroll: box.scrollTop || scrollY, overflow: text.some(n => n.scrollWidth > n.clientWidth + 1), head: parseFloat(getComputedStyle(box.querySelector('h1')).fontSize) / c, pointers: document.querySelectorAll('[data-pointer]').length }
            })
            assert.equal(m.shown, 1, 'one visible layer'); assert.equal(m.inert, 3, 'three inert layers'); assert.equal(m.layer, i, 'scene layer matches selection'); assert(m.bands === 3 - i, `layer ${i + 1}: bands=${m.bands}, expected=${3 - i}`)
            assert(m.ground, 'flat scene fieldHex'); assert(m.radius <= 268, `text radius ${m.radius.toFixed(2)}c`)
            assert(m.contrast, 'facts 7:1'); assert.equal(m.scroll, 0); assert(!m.overflow); assert(Math.abs(m.head - 72) < .1); assert.equal(m.pointers, 1)
            await shot(`E8-about-layer-${i + 1}-${theme}-${name}`)
          }
          await buttons[0].click()
        })
      }
    }
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => document.documentElement.dataset.theme = 'dark')
    await check('09 tea-layers-and-sip-wheel', async () => {
      await page.locator('[data-tea-select="0"]').click(); await page.waitForTimeout(250)
      const box = page.locator('[data-tea-text]'), before = await box.boundingBox()
      await box.focus(); await page.keyboard.press('PageDown'); await page.waitForTimeout(300)
      assert.equal(await box.getAttribute('data-layer'), '2'); assert(await box.evaluate(node => node.scrollTop === 0)); assert.deepEqual(await box.boundingBox(), before)
      await page.waitForTimeout(650)
      await box.hover(); await page.mouse.wheel(0, 300); await page.waitForTimeout(100); assert.equal(await box.getAttribute('data-layer'), '3')
      for (const button of await page.locator('[data-tea-select]').all()) {
        await button.click(); assert(await box.evaluate(node => node.scrollHeight === node.clientHeight && node.scrollWidth === node.clientWidth))
      }
      await page.locator('[data-tea-select]').first().click()
      assert.equal(await page.evaluate(() => scrollY), 0); await shot('E8-about-scroll-dark-V16')
    })
    await check('tea-escape-main-and-two-input-vinyl-road', async () => {
      await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.shot === 'MAIN')
      await page.keyboard.press('Enter'); await page.keyboard.press('3')
      await page.waitForSelector('[data-sleeve-insert][data-home="true"]'); assert(page.url().includes('record=tencentgames'))
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape')
      await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.shot === 'MAIN')
      const raised = await page.evaluate(() => history.state.nd.state.raised)
      await page.locator('[data-bar-band="about"]').click(); await home()
      await page.goBack(); await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.shot === 'MAIN')
      assert.equal(await page.evaluate(() => history.state.nd.state.raised), raised)
    })
    await check('tea-target-hover-focus-and-click', async () => {
      await page.locator('[data-tea-hit]').waitFor({ state: 'visible' }); await page.keyboard.press('Tab'); await page.locator('[data-tea-hit]').focus(); await shot('E8-about-focus-target')
      assert.equal(await page.locator('[data-tea-hit] span').innerText(), 'ABOUT', 'focused tea target must show ABOUT')
      await page.locator('[data-tea-hit]').click(); await home()
      await page.locator('[data-bar-band="desk"]').click(); await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.shot === 'MAIN')
    })
    await check('tea-opening-whole-words-and-any-key-cut', async () => {
      await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.locator('[data-bar-band="about"]').click()
      await page.waitForTimeout(400); assert.equal(await page.locator('[data-tea-text]').getAttribute('data-home'), 'false')
      await shot('SEQ-tea-open-0400'); await page.keyboard.press('x'); await home()
      assert.equal(await page.evaluate(() => window.__nd.scene.busy()), false)
      await shot('SEQ-tea-open-cut'); await page.waitForTimeout(450)
      assert.deepEqual(await textFacts(), teaFacts)
      await page.keyboard.press('Escape'); assert.equal(await page.locator('[data-tea-text]').count(), 0)
    })
    for (const theme of ['dark', 'light']) {
      await go('/about'); await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme)
      await shot(`E8p-about-${theme}-V16`)
      await check(`plain-about-shared-text-no-canvas-${theme}`, async () => {
        assert.deepEqual(await textFacts(), teaFacts); assert.equal(await page.locator('canvas').count(), 0)
        assert.equal(await page.locator('.about-pane').count(), 3)
        assert(await page.locator('.about-pane').evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1)))
        assert.equal(await page.locator('[data-bar-band="about"]').getAttribute('href'), '/?about=1')
      })
    }
    await page.setViewportSize({ width: 390, height: 844 }); await go('/about'); await shot('E8p-about-stack-390')
    await check('plain-about-stack-no-horizontal-overflow', async () => {
      assert(await page.locator('.about-pane').evaluateAll(nodes => nodes.length === 3 && nodes.every(node => node.clientHeight === node.scrollHeight)))
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    })
    const plain = await browser.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' }); plain.setDefaultTimeout(120000)
    await plain.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/.test(type) ? null : get.call(this, type, ...args) } })
    await check('no-webgl-about-is-the-plain-panes', async () => {
      await plain.goto(base + '/?about=1', { timeout: 120000 }); await plain.waitForSelector('[data-about-sheet]')
      assert.equal(await plain.locator('canvas').count(), 0); assert.equal(await plain.locator('[data-bar-band="about"]').getAttribute('href'), '/about')
      await plain.screenshot({ path: path.join(out, 'EX-nowebgl-about.png') })
    })
    await check('browser-exceptions', () => assert.deepEqual(errors, []))
    console.log('CAPTURES ' + out)
  } finally {
    await browser.close(); await fs.appendFile(path.join(out, 'checks.txt'), `RUN ${new Date().toISOString()}\n` + lines.join('\n') + '\n')
  }
  if (lines.some(line => line.startsWith('FAIL'))) process.exitCode = 1
}
