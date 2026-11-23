// Targeted cap regressions; existing localhost server only, no scores or waived failures.
const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')
const { chromium } = require('playwright')
const out = path.resolve(__dirname, '../captures/r11-checks')
const launch = { channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }
const tests = []
function check(name, pass, numbers) {
  tests.push({ name, pass, numbers })
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(numbers)}`)
}
async function ready(page) {
  await page.evaluate(() => document.fonts.ready)
  await page.addStyleTag({ content: 'nextjs-portal { display:none!important }' })
  await page.waitForTimeout(500)
}
function maxRun(values) {
  let last = null, run = 0, max = 0
  for (const value of values) { run = value !== null ? value === last ? run + 1 : 1 : 0; last = value; max = Math.max(max, run) }
  return max
}
async function plate(page, size, theme) {
  await page.setViewportSize(size)
  await page.evaluate(theme => { document.documentElement.dataset.theme = theme; scrollTo(0, 0) }, theme)
  await page.waitForTimeout(200)
  const geometry = await page.evaluate(theme => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect().toJSON()
    return { box: rect('.notes-plate'), name: rect('.notes-summary-name'), image: rect(`[data-plate-theme="${theme}"] img`), bar: rect('[data-bar]'), background: getComputedStyle(document.querySelector('.notes')).backgroundColor.match(/\d+/g).map(Number) }
  }, theme)
  const frame = await page.screenshot({ path: path.join(out, `E9-${size.width}-${theme}.png`) })
  const { data, info } = await sharp(frame).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const ink = (x, y) => {
    const i = (y * info.width + x) * 3
    return geometry.background.some((v, k) => Math.abs(v - data[i + k]) > 2)
  }
  const { box, bar } = geometry, left = [], foot = []
  for (let y = Math.ceil(bar.bottom); y < Math.min(size.height, Math.floor(box.bottom)); y++) {
    let edge = null
    for (let x = Math.ceil(box.x); x < Math.ceil(box.x) + 14; x++) if (ink(x, y)) { edge = x; break }
    left.push(edge)
  }
  for (let x = Math.ceil(box.x) + 14; x < size.width; x++) {
    let edge = null
    for (let y = Math.min(size.height - 1, Math.ceil(box.bottom) - 1); y >= Math.floor(box.bottom) - 14; y--) if (ink(x, y)) { edge = y; break }
    foot.push(edge)
  }
  const rightInk = Array.from({ length: Math.floor(box.bottom - bar.bottom) }, (_, i) => ink(size.width - 1, Math.ceil(bar.bottom) + i)).filter(Boolean).length
  check(`plate ${size.width} ${theme}`, box.right === size.width && geometry.image.right >= size.width && maxRun(left) <= 140 && maxRun(foot) <= 140 && rightInk > 0,
    { right: box.right, leftRun: maxRun(left), footRun: maxRun(foot), rightInk })
  if (size.width === 1920 && theme === 'dark') {
    // Round 8, before this patch: exact desk-face ink in its isolated ROI, not the floor shadow.
    let min = 1920, max = -1
    for (let y = 500; y < 850; y++) for (let x = 1100; x < 1820; x++) {
      const i = (y * info.width + x) * 3
      if (data[i] === 67 && data[i + 1] === 90 && data[i + 2] === 77) { min = Math.min(min, x); max = Math.max(max, x) }
    }
    const name = ['x', 'y', 'width', 'height'].map(k => geometry.name[k])
    check('V16 round-8 size and name', max - min + 1 === 565 && name.every((v, i) => Math.abs(v - [120, 192, 560, 315.21875][i]) < .02) && geometry.image.width === 8064,
      { deskFaceMaskWidth: max - min + 1, name, imageWidth: geometry.image.width })
  }
}
async function bar(page, name) {
  const tiles = await page.evaluate(() => {
    const bar = [...document.querySelectorAll('[data-bar]')].find(n => n.checkVisibility())
    const c = Math.min(1, innerHeight / 1080, innerWidth / 1500), bottom = bar.getBoundingClientRect().bottom
    const boxes = [...bar.querySelectorAll('[data-bar-word], [data-part="numeral"], [data-bar-head]')].filter(n => n.checkVisibility()).map(n => {
      const range = document.createRange(); range.selectNodeContents(n)
      const r = n.hasAttribute('data-bar-head') ? n.getBoundingClientRect() : range.getBoundingClientRect()
      return { x: r.x, right: r.right, y: r.y, bottom: r.bottom, head: n.hasAttribute('data-bar-head'), numeral: n.hasAttribute('data-part') }
    })
    return [0, 200, 400, 600, 800, 1000, 1200, 1400, 1520].map(x => {
      const rings = [...bar.querySelectorAll('[data-bar-ring]')].filter(n => {
        const r = Number(n.getAttribute('r')) * c, cx = -320 * c, cy = -900 * c
        for (let y = 0; y < bottom - 12 * c; y++) { const at = cx + Math.sqrt(r * r - (y - cy) ** 2); if (at >= x && at <= x + 400) return true }
        return false
      }).length
      const evidence = boxes.some(b => b.y >= 0 && b.bottom <= 300 && (b.head || b.numeral ? b.x >= x && b.right <= x + 400 : Math.min(b.right, x + 400) - Math.max(b.x, x) >= 16 * c))
      return { x, rings, evidence, pass: !rings || evidence }
    })
  })
  const words = await page.locator('[data-bar-word]').evaluateAll(ns => Object.fromEntries(ns.map(n => { const r = n.getBoundingClientRect(); return [n.dataset.barWord, [r.x, r.y]] })))
  return { name, tiles, words, pass: tiles.every(t => t.pass) }
}
async function barThemes(page, name) {
  const frames = []
  for (const theme of ['dark', 'light']) {
    await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme)
    frames.push(await bar(page, `${name} ${theme}`))
  }
  await page.evaluate(() => document.documentElement.dataset.theme = 'dark')
  return frames
}
async function heading(page, selector) {
  return page.locator(selector).evaluate(node => {
    const r = node.getBoundingClientRect(), bar = document.querySelector('[data-bar]').getBoundingClientRect(), c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
    const section = node.closest('[data-track]')
    const active = [...document.querySelectorAll('.liner-index .player-row')].findIndex(n => n.getAttribute('aria-current') === 'true' || n.dataset.current === 'true')
    return { gap: (r.top - bar.bottom) / c, whole: r.top >= bar.bottom && r.bottom <= innerHeight, track: section?.dataset.track, active }
  })
}
async function run() {
  await fs.mkdir(out, { recursive: true })
  const browser = await chromium.launch(launch), bars = [], headings = [], errors = []
  let renderer
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(() => localStorage.setItem('nd-theme', 'dark'))
    await page.goto('http://localhost:3000/summary'); await ready(page)
    renderer = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return 'unavailable'; const e = gl.getExtension('WEBGL_debug_renderer_info'); const result = gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER); gl.getExtension('WEBGL_lose_context')?.loseContext(); return result })
    check('renderer', !/swiftshader|llvmpipe|software|unavailable/i.test(renderer), renderer)
    const fallback = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    fallback.on('pageerror', e => errors.push(e.message))
    await fallback.addInitScript(() => {
      localStorage.setItem('nd-theme', 'dark')
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return /^webgl2?$/.test(kind) ? null : get.call(this, kind, ...args) }
    })
    await fallback.goto('http://localhost:3000/'); await fallback.locator('.notes-renderer-failure').waitFor(); await ready(fallback)
    for (const [width, height] of [[1920, 1080], [3440, 1440], [3840, 1080]]) for (const theme of ['dark', 'light']) await plate(fallback, { width, height }, theme)
    const widths = []
    for (let width = 1920; width <= 3840; width += 160) {
      await fallback.setViewportSize({ width, height: 1080 })
      widths.push(await fallback.locator('.notes-plate').evaluate(n => ({ width: innerWidth, right: n.getBoundingClientRect().right, imageRight: n.querySelector('[data-plate-theme="light"] img').getBoundingClientRect().right })))
    }
    check('plate intermediate widths', widths.every(n => n.right === n.width && n.imageRight >= n.width), { samples: widths.length, maxRightError: Math.max(...widths.map(n => Math.abs(n.right - n.width))) })
    await fallback.setViewportSize({ width: 1920, height: 1080 })
    for (const theme of ['dark', 'light']) {
      await fallback.evaluate(theme => { document.documentElement.dataset.theme = theme; scrollTo(0, 0) }, theme)
      bars.push(await bar(fallback, `E9 first ${theme}`))
      await fallback.locator('#records').evaluate(n => n.scrollIntoView({ block: 'start' }))
      bars.push(await bar(fallback, `E9 scrolled ${theme}`))
    }
    for (const slug of ['songofmaka', 'tencentgames']) {
      await page.goto(`http://localhost:3000/projects/${slug}`); await ready(page)
      bars.push(...await barThemes(page, `E6 ${slug} first`))
      const links = page.locator('.liner-index a')
      for (let i = 0; i < await links.count(); i++) {
        await links.nth(i).click(); await page.waitForTimeout(80)
        headings.push({ slug, input: `index ${i + 1}`, ...await heading(page, `#track-${i + 1} h2`) })
      }
      await page.goto(`http://localhost:3000/projects/${slug}#element`); await ready(page)
      headings.push({ slug, input: 'direct #element', ...await heading(page, '.liner-track:has(#element) h2') })
      await page.evaluate(() => { scrollTo(0, 0); document.querySelector('#element').scrollIntoView({ block: 'start', behavior: 'instant' }) })
      headings.push({ slug, input: 'capture scroll', ...await heading(page, '.liner-track:has(#element) h2') })
      bars.push(...await barThemes(page, `E6 ${slug} scrolled`))
    }
    check('whole active headings below bar', headings.every(h => h.whole && h.gap >= 24 && h.active === Number(h.track)), { samples: headings.length, minGap: Math.min(...headings.map(h => h.gap)), failures: headings.filter(h => !h.whole || h.gap < 24 || h.active !== Number(h.track)) })
    await page.goto('http://localhost:3000/'); await page.locator('[data-nd-stage][data-ready="true"][data-busy="false"]').waitFor({ timeout: 60000 }); await ready(page)
    const words = () => page.locator('[data-bar-word]').evaluateAll(ns => Object.fromEntries(ns.map(n => { const r = n.getBoundingClientRect(); return [n.dataset.barWord, [r.x, r.y]] })))
    const rest = await words()
    bars.push(...await barThemes(page, 'E3 MAIN'))
    await page.locator('.needle-cue a').hover(); await page.locator('.needle-cue a').click()
    await page.locator('[data-shot="CRATE"][data-busy="false"]').waitFor()
    const crate = await words()
    await page.keyboard.press('3')
    const cues = []
    for (let i = 0; i < 20; i++) {
      cues.push(await page.evaluate(() => ({ shot: document.querySelector('[data-nd-stage]').dataset.shot, cue: document.querySelector('.needle-notes-side')?.textContent ?? '' })))
      await page.waitForTimeout(25)
    }
    await page.locator('[data-shot="DECK"][data-busy="false"]').waitFor()
    const deck = await words()
    bars.push(...await barThemes(page, 'E5c DECK'))
    check('E5b cue follows shot', cues.some(n => n.shot === 'DECK') && cues.every(n => n.shot !== 'DECK' || !n.cue.includes('CRATE · OPEN')), { samples: cues.length, stale: cues.filter(n => n.shot === 'DECK' && n.cue.includes('CRATE · OPEN')).length })
    await page.keyboard.press('q'); await page.locator('[data-shot="ASK"][data-busy="false"]').waitFor()
    bars.push(...await barThemes(page, 'E11 open'))
    const ask = await words()
    await page.keyboard.press('Enter'); await page.waitForTimeout(800)
    bars.push(...await barThemes(page, 'E11 answer'))
    await page.keyboard.press('Escape'); await page.waitForTimeout(600)
    await page.keyboard.press('Escape'); await page.waitForTimeout(600)
    await page.keyboard.press('Escape'); await page.waitForTimeout(600)
    await page.keyboard.press('Escape')
    await page.locator('[data-shot="MAIN"][data-busy="false"]').waitFor()
    bars.push(...await barThemes(page, 'E11 rest'))
    const drift = Math.max(...[crate, deck, ask, ...bars.map(b => b.words)].flatMap(pose => Object.keys(rest).filter(key => pose[key]).flatMap(key => rest[key].map((v, i) => Math.abs(v - pose[key][i])))))
    check('bar word drift', drift === 0, { maxPx: drift, frames: bars.length + 3 })
    check('T17 bar ring tiles carry evidence', bars.every(b => b.pass), { frames: bars.length, tiles: bars.reduce((n, b) => n + b.tiles.filter(t => t.rings).length, 0), failures: bars.filter(b => !b.pass).map(b => ({ frame: b.name, x: b.tiles.filter(t => !t.pass).map(t => t.x) })) })
    check('browser exceptions', errors.length === 0, errors)
    await fs.writeFile(path.join(out, 'checks.json'), JSON.stringify({ renderer, tests, bars, headings, cues, errors }, null, 2) + '\n')
  } finally { await browser.close() }
  if (tests.some(t => !t.pass)) process.exitCode = 1
}
module.exports = { run }
