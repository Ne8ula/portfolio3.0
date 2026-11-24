const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')
const { chromium } = require('playwright')
const out = path.resolve(__dirname, '../captures/r24-stage-tea')
const base = 'http://localhost:3000'

exports.run = async ({ source }) => {
  await fs.mkdir(out, { recursive: true })
  const lines = [], errors = [], profile = await source('lib/portfolio/profile.ts', 'PROFILE')
  const check = async (id, fn) => { try { await fn(); lines.push(`PASS ${id}`) } catch (error) { lines.push(`FAIL ${id} ${error.message.split('\n')[0]}`) }; console.log(lines.at(-1)) }
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark', reducedMotion: 'reduce' })
    page.setDefaultTimeout(120000)
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => localStorage.setItem('nd-theme', 'dark'))
    const go = async route => { await page.goto(base + route, { timeout: 120000 }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(450) }
    const home = () => page.waitForFunction(() => document.querySelector('[data-tea-text][data-home="true"]') && window.__nd?.scene.roundHome?.())
    const shot = async name => { const file = path.join(out, `${name}.png`); await page.screenshot({ path: file }); return file }
    const textFacts = () => page.locator('[data-tea-text] [data-fact], .about-continuation [data-fact]').evaluateAll(nodes => nodes.map(node => `${node.dataset.fact}=${node.textContent}`).sort())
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
        const file = await shot(`E8-about-${theme}-${name}`)
        if (width === 1920) await sharp(file).resize({ width: 320 }).toFile(path.join(out, `E8-about-${theme}-320.png`))
        await check(`06.T3-T4 all pages ${theme}-${name}`, async () => {
          const buttons = await page.locator('[data-tea-page]').all()
          for (const button of buttons) {
            await button.click()
            const m = await page.locator('[data-tea-text]').evaluate(box => {
              const b = box.getBoundingClientRect(), ancestors = []; let node = box
              while (node) { const s = getComputedStyle(node); ancestors.push(Math.abs(node.scrollHeight - node.clientHeight) <= 1 && Math.abs(node.scrollWidth - node.clientWidth) <= 1 && !/(auto|scroll)/.test(s.overflow)); if (node.matches('[data-nd-stage]')) break; node = node.parentElement }
              const text = [...box.querySelectorAll('[data-fact], [data-tea-page]')].filter(n => n.getClientRects().length)
              const lum = color => { const c = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return c[0] * .2126 + c[1] * .7152 + c[2] * .0722 }
              const bg = lum(getComputedStyle(box.querySelector('.tea-head p')).backgroundColor)
              return { ancestors: ancestors.every(Boolean), rects: text.every(n => { const r = n.getBoundingClientRect(); return r.left >= b.left - 1 && r.right <= b.right + 1 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1 }), contrast: text.every(n => { const fg = lum(getComputedStyle(n).color); return (Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05) >= (n.hasAttribute('data-tea-page') ? 4.5 : 7) }) }
            })
            assert(m.ancestors, 'scroll dimensions/overflow on box ancestors'); assert(m.rects, 'text outside box'); assert(m.contrast, 'body 7:1 / numerals 4.5:1')
          }
          await buttons[0].click()
        })
        await check(`tea-round-text-ground-${theme}-${name}`, async () => {
          const b = await page.evaluate(() => {
            const o = window.__nd.scene.anchors().objects, node = document.querySelector('[data-tea-text]'), r = node.getBoundingClientRect(), c = Math.min(innerHeight / 1080, innerWidth / 1500, 1)
            const rects = [...node.querySelectorAll('[data-fact], [data-tea-page]')].flatMap(n => { const range = document.createRange(); range.selectNodeContents(n); return [...range.getClientRects()].filter(r => r.width && r.height) })
            const farthest = Math.max(...rects.flatMap(r => [Math.hypot(r.left-o.roundCentre.x,r.top-o.roundCentre.y),Math.hypot(r.right-o.roundCentre.x,r.bottom-o.roundCentre.y),Math.hypot(r.right-o.roundCentre.x,r.top-o.roundCentre.y),Math.hypot(r.left-o.roundCentre.x,r.bottom-o.roundCentre.y)]))
            return { x: o.roundCentre.x, y: o.roundCentre.y, radius: o.roundRadius.y, c, farthest, head: parseFloat(getComputedStyle(node.querySelector('h1')).fontSize), rect: r.toJSON(), background: getComputedStyle(node.querySelector('.tea-head p')).backgroundColor, expected: window.__nd.scene.info().tea.fieldHex, overflow: node.scrollWidth > node.clientWidth, count: document.querySelectorAll('[data-pointer]').length }
          })
          assert(b.x - b.radius >= -1 && b.y - b.radius >= -1 && b.x + b.radius <= width + 1 && b.y + b.radius <= height + 1)
          assert(Math.abs(b.rect.x + b.rect.width / 2 - b.x) < 1 && Math.abs(b.rect.y - (b.y - 296*b.c)) < 1)
          assert(Math.abs(b.head - 80*b.c) < .1, '80c name'); assert(b.farthest <= 340*b.c, `text radius ${b.farthest/b.c}`)
          const rgb = b.expected.replace('#', '').match(/../g).map(hex => parseInt(hex, 16))
          assert.equal(b.background, `rgb(${rgb.join(', ')})`); assert(!b.overflow); assert.equal(b.count, 1)
        })
      }
    }
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => document.documentElement.dataset.theme = 'dark')
    await check('06.T4 tea-pages-and-unbound-wheel', async () => {
      const box = page.locator('[data-tea-text]'), before = await box.boundingBox()
      await box.focus(); await page.keyboard.press('PageDown'); await page.waitForTimeout(300)
      assert.equal(await box.getAttribute('data-page'), '2'); assert(await box.evaluate(node => node.scrollTop === 0)); assert.deepEqual(await box.boundingBox(), before)
      await box.hover(); await page.mouse.wheel(0, 300); assert.equal(await box.getAttribute('data-page'), '2')
      for (const button of await page.locator('[data-tea-page]').all()) {
        await button.click(); assert(await box.evaluate(node => node.scrollHeight === node.clientHeight && node.scrollWidth === node.clientWidth))
      }
      await page.locator('[data-tea-page]').first().click()
      assert.equal(await page.evaluate(() => scrollY), 0); await shot('E8-about-scroll-dark-V16')
    })
    await check('06.T-fit one page at 20c', async () => { assert.equal(await page.locator('[data-tea-text]').getAttribute('data-fit'), 'pass') })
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
        const round = await page.locator('[data-about-round]').boundingBox(), text = await page.locator('[data-tea-text]').boundingBox()
        assert(Math.hypot(text.width / 2, text.height / 2) < round.width / 2 - 22)
        assert.equal(await page.locator('[data-bar-band="about"]').getAttribute('href'), '/?about=1')
      })
    }
    await page.setViewportSize({ width: 390, height: 844 }); await go('/about'); await shot('E8p-about-stack-390')
    await check('plain-about-stack-no-horizontal-overflow', async () => {
      assert(await page.locator('[data-tea-text]').evaluate(node => node.clientHeight === node.scrollHeight))
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    })
    const plain = await browser.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' }); plain.setDefaultTimeout(120000)
    await plain.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/.test(type) ? null : get.call(this, type, ...args) } })
    await check('no-webgl-about-is-the-plain-round', async () => {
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
