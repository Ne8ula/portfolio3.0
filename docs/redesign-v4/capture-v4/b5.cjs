const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const vm = require('node:vm')
const { chromium } = require('playwright')
const root = path.resolve(__dirname, '../../..')
const out = path.join(root, 'docs/redesign-v4/captures/b5-stage-run7')
const base = 'http://localhost:3000'

exports.run = async ({ source }) => {
  if (process.argv.includes('--only=amendment07')) return require('./b5-amendment07.cjs').run({ source })
  if (process.argv.includes('--only=chrome')) return require('./b5-chrome.cjs').run()
  if (process.argv.includes('--only=contact')) return require('./b5-contact.cjs').run()
  if (process.argv.includes('--only=tea')) return require('./b5-tea.cjs').run({ source })
  if (process.argv.includes('--only=summary')) return require('./b5-summary.cjs').run()
  await fs.mkdir(out, { recursive: true })
  const lines = [], errors = [], snapshots = {}
  const check = async (id, fn) => { try { await fn(); lines.push(`PASS ${id}`) } catch (error) { lines.push(`FAIL ${id} ${error.message.split('\n')[0]}`) }; console.log(lines.at(-1)) }
  const projects = await source('lib/projects/catalog.ts', 'PROJECTS')
  const profile = await source('lib/portfolio/profile.ts', 'PROFILE')
  vm.runInNewContext(await fs.readFile(path.join(root, 'tests/unit/__snapshots__/project-insert.test.ts.snap'), 'utf8'), { exports: snapshots })
  const encode = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark', reducedMotion: 'reduce' })
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => localStorage.setItem('nd-theme', 'dark'))
    const home = () => page.waitForFunction(() => document.querySelector('[data-sleeve-insert][data-home="true"]') && window.__nd?.scene.insertHome?.(), null, { timeout: 120000, polling: 250 })
    const go = async route => { await page.goto(base + route); await page.evaluate(() => document.fonts.ready) }
    const shot = name => page.screenshot({ path: path.join(out, `${name}.png`) })
    await go('/?record=songofmaka'); await home()
    const renderer = await page.evaluate(() => { const gl = document.querySelector('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })
    console.log('RENDERER ' + renderer)
    await fs.writeFile(path.join(out, 'renderer.txt'), renderer + '\n')
    for (const project of projects) await check(`sleeve-frozen-facts-${project.slug}`, async () => {
      await go(`/?record=${project.slug}`); await home()
      const facts = await page.locator('[data-fact]').evaluateAll(nodes => nodes.map(node => [node.dataset.fact, node.textContent]))
      const actual = [...new Set(facts.map(([key, text]) => `${key}=${encode(text)}`))].sort()
      const key = Object.keys(snapshots).find(key => key.includes(`> ${project.slug} retains`))
      // Match the unit suite: the cartridge adds only the two approved profile names.
      const expected = [...Array.from(vm.runInNewContext(snapshots[key])), `profile.chineseName=${encode(profile.chineseName)}`, `profile.name=${encode(profile.name)}`].sort()
      assert.deepEqual(actual, expected)
      assert.equal(await page.locator('[role="tabpanel"]').count(), 5)
      assert.equal(await page.locator('[role="tabpanel"]:visible').count(), 1)
    })
    for (const project of projects) {
      await go(`/?record=${project.slug}`); await home()
      for (let part = 1; part <= 5; part++) await check(`sleeve-whole-text-lines-${project.slug}-${part}`, async () => {
        await page.keyboard.press(String(part)); await page.waitForTimeout(180)
        const m = await require('./insert-lines.cjs').measure(page)
        assert(m.lines > 0); assert.equal(m.scroll, 0); assert.equal(m.cut.length, 0, `${m.cut.length} cut lines: ${m.cut.map(row => row.text).join('; ')}`)
        if (project.slug === 'tencentgames' && part === 3) await shot('E5d-tencentgames-part3')
      })
    }
    await go('/?record=songofmaka'); await home(); await shot('E5c-sleeve-dark-V16')
    await check('sleeve-anchors-sheet-and-leader', async () => {
      const result = await page.evaluate(() => {
        const box = document.querySelector('[data-sleeve-insert]'), r = box.getBoundingClientRect(), o = window.__nd.scene.anchors().objects
        const u = Math.min(innerWidth / 1500, innerHeight / 1080)
        return { inset: r.left - Math.min(o.insertMin.x, o.insertMax.x), u, color: getComputedStyle(box).backgroundColor, sheet: window.__nd.scene.info().sleeve.sheetHex, leader: getComputedStyle(box.querySelector('.sleeve-leader-stub')).width, focus: document.activeElement.getAttribute('role') }
      })
      assert(Math.abs(result.inset - 3 * result.u) < 1); assert.equal(result.color, 'rgb(27, 42, 36)'); assert.equal(result.sheet.toUpperCase(), '#1B2A24'); assert(parseFloat(result.leader) > 0); assert.equal(result.focus, 'tab')
    })
    await check('sleeve-parts-replace-history-and-needle', async () => {
      const length = await page.evaluate(() => history.length)
      await page.keyboard.press('3'); await page.waitForTimeout(160)
      assert(page.url().endsWith('&track=3')); assert.equal(await page.evaluate(() => history.length), length)
      assert.equal(await page.locator('[role="tabpanel"]:visible').getAttribute('data-track'), '2')
      assert.equal(await page.evaluate(() => window.__nd.scene.part()), 2)
      assert.equal(await page.locator('text=LINER NOTES').count(), 0)
      const before = page.url(); await page.keyboard.press('f'); assert.equal(page.url(), before)
    })
    await shot('E5d-sleeve-work-dark-V16')
    await check('sleeve-roving-tabs-and-focus-order', async () => {
      await page.keyboard.press('ArrowDown'); await page.waitForTimeout(160)
      assert.equal(await page.locator(':focus').getAttribute('id'), 'insert-tab-3')
      await page.keyboard.press('Tab')
      const focus = await page.locator(':focus').evaluate(node => node.closest('[data-sleeve-insert]') !== null)
      assert(focus)
      await page.keyboard.press('Escape'); await page.waitForTimeout(100)
      await page.keyboard.press('1'); await home()
      await page.keyboard.press('5'); await page.waitForTimeout(160)
      const length = await page.evaluate(() => history.length)
      await page.keyboard.press('1'); await page.waitForTimeout(160)
      assert.equal(await page.evaluate(() => history.length), length)
      await page.goBack(); await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.shot === 'CRATE')
    })
    await check('sleeve-part-scroll-keeps-head-index-foot', async () => {
      await go('/?record=tencentgames&track=3'); await home()
      const fixed = () => page.locator('.sleeve-insert .insert-head,.sleeve-insert .insert-index,.sleeve-insert .insert-foot').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()))
      const before = await fixed(), panel = page.locator('[role="tabpanel"]:visible')
      await panel.evaluate(node => node.scrollTop = 300)
      assert((await panel.evaluate(node => node.scrollTop)) > 0)
      assert.deepEqual(await fixed(), before)
      await shot('E6-tencent-work-scrolled-dark-V16')
    })
    await check('sleeve-wheel-over-insert-does-not-step-band', async () => {
      await page.locator('[role="tabpanel"]:visible').hover(); await page.mouse.wheel(0, 180); await page.waitForTimeout(100)
      assert.equal(await page.evaluate(() => window.__nd.scene.part()), 2)
    })
    await check('sleeve-wheel-right-steps-band', async () => {
      await page.mouse.move(1800, 900); await page.mouse.wheel(0, 180); await page.waitForTimeout(150)
      assert.equal(await page.evaluate(() => window.__nd.scene.part()), 3)
    })
    await check('sleeve-next-record-keeps-one-history-entry', async () => {
      const before = await page.evaluate(() => history.length)
      await page.keyboard.press('ArrowRight'); await home()
      assert.equal(await page.evaluate(() => history.length), before)
      assert.equal(await page.locator('[data-sleeve-insert]').getAttribute('data-insert'), projects[3].slug)
      assert.equal(await page.evaluate(() => window.__nd.scene.part()), 0)
    })
    await check('sleeve-escape-crate-main-restores-record', async () => {
      await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.shot === 'CRATE')
      await shot('E5a-return-crate-dark-V16')
      await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.shot === 'MAIN')
    })
    await check('sleeve-two-input-road-and-opening-skip', async () => {
      await page.emulateMedia({ reducedMotion: 'no-preference' }); await go('/'); await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.ready === 'true')
      await page.keyboard.press('Enter'); await page.waitForTimeout(1000); await page.keyboard.press('3')
      await page.waitForTimeout(500); assert(page.url().includes('record=tencentgames'))
      assert.equal(await page.locator('[data-sleeve-insert]').getAttribute('data-home'), 'false')
      await page.keyboard.press('x'); await home(); await page.waitForTimeout(450)
      assert.equal(await page.locator('[data-sleeve-insert]').getAttribute('data-insert'), 'tencentgames')
    })
    await check('record-change-hides-dom-in-input-task', async () => {
      await page.clock.install()
      try {
        await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100))
        await page.evaluate(() => window.addEventListener('keydown', () => {
          const face = document.querySelector('[data-sleeve-insert]')
          window.__swap = { home: face.dataset.home, visibility: getComputedStyle(face).visibility, sceneHome: window.__nd.scene.insertHome() }
        }, { once: true }))
        await page.keyboard.press('ArrowRight')
        assert.deepEqual(await page.evaluate(() => window.__swap), { home: 'false', visibility: 'hidden', sceneHome: false })
        for (const [ms, label] of [[0, '0000'], [150, '0150'], [2700, '2850']]) {
          if (ms) await page.clock.runFor(ms)
          await shot(`r23-record-next-${label}`)
        }
        assert.equal(await page.locator('[data-sleeve-insert]').getAttribute('data-home'), 'true')
        assert.equal(await page.locator('[data-sleeve-insert]').getAttribute('data-insert'), 'nyuwelcome')
      } finally { await page.clock.resume() }
    })
    await go('/?record=songofmaka'); await home(); await page.waitForTimeout(450)
    for (const [width, height, name] of [[1920, 1080, 'V16'], [3440, 1440, 'V21'], [3840, 1080, 'V32'], [1366, 768, '1366']]) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(150)
      for (const theme of ['dark', 'light']) {
        await page.evaluate(theme => { document.documentElement.dataset.theme = theme }, theme); await page.waitForTimeout(250)
        await shot(`E5c-sleeve-${theme}-${name}`)
        await check(`sleeve-whole-${theme}-${name}`, async () => {
          const r = await page.locator('[data-sleeve-insert]').boundingBox()
          assert(r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height)
          const overflow = await page.locator('.sleeve-insert').evaluate(node => node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight)
          assert(!overflow)
        })
      }
    }
    await check('plain-project-link-enters-sleeve', async () => {
      await page.setViewportSize({ width: 1920, height: 1080 }); await go('/projects')
      await page.locator('.notes-record-row').first().click(); await home(); assert(page.url().includes('/?record='))
    })
    const plain = await browser.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' })
    await plain.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/.test(type) ? null : get.call(this, type, ...args) } })
    await check('no-webgl-record-is-complete-plain-insert', async () => {
      await plain.goto(base + '/?record=songofmaka'); await plain.waitForSelector('.liner-printed')
      assert.equal(await plain.locator('canvas').count(), 0); assert.equal(await plain.locator('.insert-part-title').count(), 5)
      await plain.screenshot({ path: path.join(out, 'EX-nowebgl-record.png') })
      await plain.goto(base + '/projects'); await plain.locator('.notes-record-row').first().click()
      assert(plain.url().includes('/projects/')); assert.equal(await plain.locator('canvas').count(), 0)
    })
    await check('browser-exceptions', () => assert.deepEqual(errors, []))
    lines.push('PARTIAL item-6 full manifest and corrected panda frames; DOM checks follow')
  } catch (error) {
    lines.push(`FAIL capture-run ${error.message.split('\n')[0]}`)
    throw error
  } finally {
    await browser.close(); await fs.appendFile(path.join(out, 'checks.txt'), `RUN ${new Date().toISOString()}\n` + lines.join('\n') + '\n')
  }
  await require('./b5-amendment07.cjs').run({ source })
  await require('./b5-summary.cjs').run()
  await require('./b5-tea.cjs').run({ source })
  await require('./b5-contact.cjs').run()
  await require('./b5-chrome.cjs').run()
  if (lines.some(line => line.startsWith('FAIL'))) process.exitCode = 1
}
