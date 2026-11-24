// Amendment 09 §6: focused cartridge evidence; no external link is followed.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { launch, open, sharp, SOFTWARE } = require('./lib.cjs')
const { noOtherCapture } = require('./speed.cjs')
const { readFacts } = require('./facts.cjs')

async function capture() {
  noOtherCapture()
  const out = path.join(__dirname, '../captures/r27-stage-run3-contact-c')
  fs.mkdirSync(out, { recursive: true })
  const run = { base: 'http://localhost:3000', out, errors: [] }, lines = [], facts = readFacts().strings
  const check = (name, pass, detail = '') => { const line = `${pass ? 'PASS' : 'FAIL'} ${name} ${detail}`; lines.push(line); console.log(line) }
  const browser = await launch()
  let page
  const card = '[data-contact-card]'
  const load = async route => {
    noOtherCapture()
    await page.goto(run.base + route, { waitUntil: 'domcontentloaded', timeout: 120000 })
    await page.locator(`${card}[data-ready="true"]`).waitFor({ state: 'visible', timeout: 120000 })
    await page.evaluate(() => document.fonts.ready)
    await page.mouse.move(-100, -100); await page.waitForTimeout(1500)
  }
  const geometry = async label => {
    const m = await page.evaluate(() => {
      const card = document.querySelector('[data-contact-card]'), keys = [...card.querySelectorAll('[data-control]')]
      const box = n => { const r = n.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } }
      const words = [...card.querySelectorAll('[data-fact], [data-word], .copy-tag, .cartridge-key > .notes-han, .cartridge-eject span')]
      const luminance = color => { const rgb = color.match(/[\d.]+/g).slice(0, 3).map(n => { const s = Number(n) / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4 }); return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722 }
      const fields = words.map(node => {
        let parent = node, bg = getComputedStyle(parent).backgroundColor
        while (bg === 'rgba(0, 0, 0, 0)' && parent.parentElement) { parent = parent.parentElement; bg = getComputedStyle(parent).backgroundColor }
        const s = getComputedStyle(node), a = luminance(s.color), b = luminance(bg)
        return { text: node.textContent, ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05), flat: s.backgroundImage === 'none' && s.boxShadow === 'none' && s.filter === 'none' && s.textShadow === 'none', fits: node.scrollWidth <= node.clientWidth + 1 }
      })
      return { stack: card.dataset.stack === 'true', bounds: box(card), keys: keys.map(box), forms: keys.map(n => n.dataset.form), eject: card.querySelectorAll('[data-eject]').length, fields, facts: [...card.querySelectorAll('[data-fact]')].map(n => n.textContent), mist: [...document.querySelectorAll('[data-mist]')].some(n => getComputedStyle(n).display !== 'none' && n.dataset.open === 'true'), width: innerWidth, height: innerHeight }
    })
    check(`${label} five equal keys`, m.keys.length === 5 && m.forms.every(f => f === 'key') && m.eject === 1 && (m.stack || m.keys.every(k => Math.abs(k.top - m.keys[0].top) < 1 && Math.abs(k.height - m.keys[0].height) < 1)))
    check(`${label} targets and bounds`, m.bounds.left >= 0 && m.bounds.top >= 0 && m.bounds.right <= m.width + 1 && m.bounds.bottom <= m.height + 1 && m.keys.every(k => k.width >= 44 && k.height >= (m.stack ? 56 : 44)))
    check(`${label} flat words and contrast`, m.fields.every(f => f.flat && f.ratio >= 7 && f.fits), m.fields.filter(f => !f.flat || f.ratio < 7 || !f.fits).map(f => `${f.text}: contrast=${f.ratio.toFixed(2)} flat=${f.flat} fits=${f.fits}`).join('; '))
    check(`${label} exact facts and no mist`, m.facts.length === 6 && m.facts.every(f => facts.has(f)) && !m.mist)
  }
  try {
    for (const theme of ['dark', 'light']) {
      page = await open(run, browser, 'V16', theme)
      await load('/?contact=1')
      const renderer = await page.evaluate(() => { const gl = document.querySelector('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })
      assert(!SOFTWARE.test(renderer)); lines.push(`renderer=${renderer}`)
      for (const [name, width, height] of [['V16', 1920, 1080], ['V21', 2560, 1080], ['V32', 3840, 1080], ['1366', 1366, 768]]) {
        await page.setViewportSize({ width, height }); await page.waitForTimeout(1200)
        await geometry(`${name}-${theme}`)
        if (name === 'V16') {
          const file = path.join(out, `CONTACT-${name}-${theme}.png`)
          await page.screenshot({ path: file }); await sharp(file).resize(320).toFile(path.join(out, `CONTACT-${name}-${theme}-320.png`))
        }
      }
      await page.setViewportSize({ width: 1920, height: 1080 }); await page.waitForTimeout(1000)
      const first = page.locator('[data-control="1"]'), before = await first.boundingBox()
      await first.hover(); await geometry(`${theme}-hover`)
      await page.mouse.down(); await page.waitForTimeout(20)
      const pressed = await first.boundingBox()
      check(`${theme} cap press`, pressed.y - before.y >= 5 && pressed.y - before.y <= 7, `${(pressed.y - before.y).toFixed(1)}px`)
      // Cancel the press outside the control: never open a real destination.
      await page.mouse.move(1900, 1000); await page.mouse.up()
      await page.locator(card).focus(); await page.keyboard.press('Shift+Tab')
      check(`${theme} reverse Tab`, await page.locator('[data-eject]').evaluate(n => n === document.activeElement))
      await page.locator(card).focus()
      const focus = []
      for (let i = 0; i < 7; i++) { await page.keyboard.press('Tab'); focus.push(await page.evaluate(() => document.activeElement.dataset.control || (document.activeElement.hasAttribute('data-eject') ? 'eject' : 'outside'))) }
      check(`${theme} Tab trap`, focus.join(',') === '1,2,3,4,5,eject,1', focus.join(','))
      await page.evaluate(() => {
        window.__contactKeys = []
        document.querySelector('[data-contact-card]').addEventListener('click', event => { const key = event.target.closest('[data-control]'); if (key) { event.preventDefault(); event.stopImmediatePropagation(); window.__contactKeys.push(key.dataset.control) } }, true)
      })
      for (const key of ['1', '2', '3', '4', '5']) { await page.keyboard.press(key); await page.waitForTimeout(130) }
      check(`${theme} keys 1-5`, await page.evaluate(() => window.__contactKeys.join(',') === '1,2,3,4,5'))
      await page.mouse.click(1900, 1000)
      check(`${theme} room click inert`, await page.locator(card).getAttribute('data-ready') === 'true')
      await page.keyboard.press('Escape'); await page.waitForTimeout(1500)
      check(`${theme} Escape to MAIN`, await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'MAIN' && !new URL(page.url()).searchParams.has('contact'))
      await page.locator('[data-slot-hit]').focus(); await page.keyboard.press('Enter')
      await page.locator(`${card}[data-ready="true"]`).waitFor({ state: 'visible' })
      await page.keyboard.press('Escape'); await page.waitForTimeout(1500)
      check(`${theme} focus return`, await page.evaluate(() => document.activeElement.hasAttribute('data-slot-hit')))
      for (const [route, width, height] of [['/projects', 1920, 1080], ['/about', 390, 844], ['/summary', 1024, 768]]) {
        await page.setViewportSize({ width, height }); await load(route + '?contact=1'); await geometry(`${route}-${width}-${theme}`)
        const plain = await page.evaluate(() => ({ canvas: !!document.querySelector('canvas'), content: [...document.querySelectorAll('.notes-page > :not(.notes-topline)')].filter(n => n.getBoundingClientRect().width).map(n => ({ inert: n.inert, filter: getComputedStyle(n).filter })) }))
        check(`${route}-${width}-${theme} plain blur and inert`, !plain.canvas && plain.content.every(n => n.inert && n.filter.startsWith('blur(')))
        if (theme === 'dark') await page.screenshot({ path: path.join(out, `CONTACT-plain-${width}.png`) })
      }
      await page.context().close(); page = null
    }
    page = await open(run, browser, 'V16', 'dark', { noWebgl: true })
    await page.emulateMedia({ reducedMotion: 'reduce' }); await load('/?contact=1')
    await geometry('no-WebGL-reduced')
    check('no-WebGL no canvas', await page.locator('canvas').count() === 0)
    await page.evaluate(() => { navigator.clipboard.writeText = async text => { window.__copiedAddress = text } })
    const copy = page.locator('[data-control="4"]'), atRest = await copy.boundingBox()
    await copy.hover(); await page.mouse.down()
    check('reduced press does not travel', (await copy.boundingBox()).y === atRest.y)
    await page.mouse.up(); await page.waitForTimeout(200)
    check('copy exact address and announce', await page.evaluate(() => window.__copiedAddress === document.querySelector('[data-address]').textContent && document.querySelector('.copy-tag').textContent === 'COPIED'))
    await page.waitForTimeout(1250)
    check('copy restores after 1200ms', await page.locator('.copy-tag').innerText() === 'COPY')
    await page.mouse.move(-100, -100); await page.screenshot({ path: path.join(out, 'CONTACT-no-WebGL.png') })
    await page.context().close(); page = null
    const firstPaint = await browser.newContext({ viewport: { width: 1920, height: 1080 }, javaScriptEnabled: false })
    try {
      const staticPage = await firstPaint.newPage(); await staticPage.goto(run.base, { waitUntil: 'networkidle' })
      check('first paint no false disc', await staticPage.locator('.needle-loading svg').evaluate(n => getComputedStyle(n).display === 'none'))
      await staticPage.screenshot({ path: path.join(out, 'FIRST-PAINT-no-false-disc.png') })
    } finally { await firstPaint.close() }
    check('browser-errors', !run.errors.length, run.errors.map(e => `${e.type}: ${e.text}`).join(' | '))
    lines.push('UNVERIFIED scene focus-pass edge energy, unchanged pixels/frame counter over 3s, handoff outline, ASK/sleeve restoration. Clipboard API stubbed; no real clipboard touched. No score.')
  } catch (error) {
    check('capture aborted', false, error.message.split('\n')[0]); throw error
  } finally {
    if (page) await page.context().close()
    await browser.close(); fs.writeFileSync(path.join(out, 'checks.txt'), lines.join('\n') + '\n')
    console.log(`CLOSED contact browser; connected=${browser.isConnected()}`)
  }
  process.exitCode = lines.some(line => line.startsWith('FAIL')) ? 1 : 0
}
capture().catch(error => { console.error(error); process.exitCode = 1 })
