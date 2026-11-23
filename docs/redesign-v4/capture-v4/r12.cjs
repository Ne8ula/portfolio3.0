// Amendment 11 §3. Existing localhost only; failures are evidence, never waived.
const fs = require('node:fs/promises')
const path = require('node:path')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const { chromium } = require('playwright')
const { settle, measure, contrast, rgb, delta } = require('./r9.cjs')
const { readFacts } = require('./facts.cjs')
const out = path.resolve(__dirname, '../captures/r12-checks')
const probe = path.resolve(__dirname, '../captures/r12-bar-probe')
const launch = { channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }
const sizes = [{ width: 1920, height: 1080 }, { width: 3440, height: 1440 }, { width: 3840, height: 1080 }]
const steps = (size, span) => { const a = []; for (let n = 0; n + span < size; n += 200) a.push(n); a.push(Math.max(0, size - span)); return a }
async function inspect(page) {
  const m = await measure(page)
  return { ...m, ...await page.evaluate(() => {
    const bar = document.querySelector('[data-bar]'), c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
    const rect = n => n.getBoundingClientRect().toJSON()
    const words = [...bar.querySelectorAll('[data-bar-word],.record-bar-return,.notes-index-label,[data-part="numeral"]')].filter(n => n.checkVisibility()).map(n => ({ text: n.textContent, ...rect(n) }))
    const marks = [...bar.querySelectorAll('[data-bar-ring],[data-bar-groove],[data-bar-label],[data-bar-hole],[data-bar-dead-wax]')].map(n => ({ kind: n.dataset.barRing || n.dataset.barGroove || (n.hasAttribute('data-bar-label') ? 'label' : n.hasAttribute('data-bar-hole') ? 'hole' : 'dead-wax'), cx: n.cx.baseVal.value, cy: n.cy.baseVal.value, r: n.r.baseVal.value, weight: parseFloat(getComputedStyle(n).strokeWidth), stroke: getComputedStyle(n).stroke, fill: getComputedStyle(n).fill }))
    const boxes = [...bar.querySelectorAll('[data-bar-word],.record-bar-return,[data-part="numeral"],[data-bar-head]')].filter(n => n.checkVisibility()).map(n => {
      const range = document.createRange(); range.selectNodeContents(n)
      return { ...(n.hasAttribute('data-bar-head') ? rect(n) : range.getBoundingClientRect().toJSON()), hardware: n.hasAttribute('data-bar-head') || n.hasAttribute('data-part') }
    })
    const ringPoints = [], foot = bar.querySelector('.record-bar-ground')
    for (const mark of marks.filter(m => !['label', 'hole'].includes(m.kind))) {
      const count = Math.ceil(2 * Math.PI * mark.r * c * 2)
      for (let i = 0; i < count; i++) {
        const a = i / count * Math.PI * 2, x = mark.cx + Math.cos(a) * mark.r, y = mark.cy + Math.sin(a) * mark.r
        if (x >= 0 && x * c <= innerWidth && y >= 0 && foot.isPointInFill(new DOMPoint(x, y))) ringPoints.push([x * c, y * c, mark.weight * c / 2])
      }
    }
    const label = bar.querySelector('[data-bar-label]')
    const palette = ['bed', 'ink', 'letter', 'sheet', 'row', 'rule', 'top', 'topShade', 'jade', 'jadeDeep', 'glass', 'warm', 'glow', 'rain'].map(k => getComputedStyle(bar).getPropertyValue('--nd-' + k).trim())
    return { wordRects: words, marks, boxes, ringPoints, label: label ? rect(label) : null, palette, top: getComputedStyle(bar).getPropertyValue('--nd-top').trim(), gap: +bar.dataset.gap, headRect: rect(bar.querySelector('[data-bar-head]')) }
  }) }
}
function tiles(m) {
  return steps(m.height, 300).flatMap(y => steps(m.width, 400).map(x => {
    const ring = m.ringPoints.some(([px, py, half]) => px + half > x && px - half < x + 400 && py + half > y && py - half < y + 300)
    const label = m.label && x === 0 && y === 0
    const evidence = label || m.boxes.some(b => b.bottom > y && b.top < y + 300 && (b.hardware ? b.left >= x && b.right <= x + 400 && b.top >= y && b.bottom <= y + 300 : Math.min(b.right, x + 400) - Math.max(b.left, x) >= 16 * m.c))
    const word = m.boxes.some(b => !b.hardware && b.bottom > y && b.top < y + 300 && Math.min(b.right, x + 400) - Math.max(b.left, x) >= 16 * m.c)
    const ringLength = m.ringPoints.filter(([px, py]) => px >= x && px <= x + 400 && py >= y && py <= y + 300).length * .5
    const hardware = label || m.boxes.some(b => b.hardware && b.left >= x && b.right <= x + 400 && b.top >= y && b.bottom <= y + 300)
    return { x, y, ring, evidence: !!evidence, pass: !ring || !!evidence, reverse: !word || ringLength >= 24 * m.c || !!hardware, ink: ring || !!evidence }
  }))
}
async function walk(browser, visit, baseline = false) {
  const slug = readFacts().slugs[2]
  for (const size of sizes) for (const theme of ['dark', 'light']) {
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 })
    await page.addInitScript(t => localStorage.setItem('nd-theme', t), theme)
    for (const [name, url] of [['E3', '/'], ['E5c', '/?record=' + slug], ['E6-songofmaka', '/projects/songofmaka'], ['E6-tencentgames', '/projects/tencentgames']]) {
      await settle(page, url); await page.mouse.move(-100, -100)
      if (name === 'E3' && !baseline) await page.waitForTimeout(10000)
      await visit(page, `${name}-${size.width}-${theme}`)
      if (name.startsWith('E6') && size.width === 1920) {
        await page.locator('#element').evaluate(n => n.scrollIntoView({ block: 'start', behavior: 'instant' })); await page.waitForTimeout(150)
        await visit(page, `${name}-scrolled-${size.width}-${theme}`)
      }
    }
    if (size.width === 1920) {
      await settle(page, '/')
      await visit(page, `E11-rest-1920-${theme}`)
      await page.keyboard.press('q'); await page.locator('[data-shot="ASK"][data-busy="false"]').waitFor()
      await visit(page, `E11-open-1920-${theme}`)
      await page.keyboard.press('Enter'); await page.waitForTimeout(800)
      await visit(page, `E11-answer-1920-${theme}`)
      await settle(page, '/summary'); await visit(page, `EX-summary-1920-${theme}`)
      await page.locator('#records').evaluate(n => n.scrollIntoView({ block: 'start' })); await page.waitForTimeout(100)
      await visit(page, `EX-summary-scrolled-1920-${theme}`)
    }
    await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...args) { return /^webgl2?$/.test(k) ? null : get.call(this, k, ...args) } })
    await page.goto('http://localhost:3000/'); await page.locator('.notes-renderer-failure').waitFor()
    await page.evaluate(() => document.fonts.ready); await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await page.waitForTimeout(500)
    await visit(page, `E9-${size.width}-${theme}`)
    await page.locator('#records').evaluate(n => n.scrollIntoView({ block: 'start' })); await page.waitForTimeout(100)
    await visit(page, `E9-scrolled-${size.width}-${theme}`)
    await page.close()
  }
}
async function captureBaseline() {
  await fs.mkdir(out, { recursive: true })
  const browser = await chromium.launch(launch), frames = {}
  try { await walk(browser, async (page, id) => { const m = await inspect(page); frames[id] = { wordRects: m.wordRects, header: m.header, info: m.info, foot: m.foot } }, true) } finally { await browser.close() }
  await fs.writeFile(path.join(out, 'before.json'), JSON.stringify(frames))
  console.log(`PASS baseline: ${Object.keys(frames).length} frames before geometry changes`)
}
async function pixels(frame, m) {
  const { data, info } = await sharp(frame).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const height = Math.floor(m.bar.height), mask = new Uint8Array(info.width * height), bed = rgb(m.tokens.bed), jade = rgb(m.tokens.jade), warm = rgb(m.tokens.warm)
  let loud = 0, accent = 0, labelArea = 0
  const same = (a, b) => a.every((v, k) => v === b[k])
  for (let y = 0; y < height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 3, color = [...data.subarray(i, i + 3)]
    if (contrast(color, bed) >= 3) { mask[y * info.width + x] = 1; loud++ }
    if (same(color, jade) || same(color, warm)) accent++
    if (Math.hypot((x + .5) / m.c - 16, (y + .5) / m.c - 16) <= 44 && same(color, rgb(m.top))) labelArea++
  }
  let largest = { area: 0 }
  for (let i = 0; i < mask.length; i++) if (mask[i]) {
    const box = { area: 0, left: info.width, right: 0, top: height, bottom: 0 }, stack = [i]; mask[i] = 0
    while (stack.length) {
      const p = stack.pop(), x = p % info.width, y = Math.floor(p / info.width)
      box.area++; box.left = Math.min(box.left, x); box.right = Math.max(box.right, x); box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy, j = ny * info.width + nx; if (nx >= 0 && nx < info.width && ny >= 0 && ny < height && mask[j]) { mask[j] = 0; stack.push(j) } }
    }
    if (box.area > largest.area) largest = box
  }
  const small = await sharp(frame).resize({ width: 320 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  let smallLoud = 0
  for (let y = 0; y < height * 320 / info.width; y++) for (let x = 0; x < 320; x++) { const i = (y * 320 + x) * 3; if (contrast([...small.data.subarray(i, i + 3)], bed) >= 3) smallLoud++ }
  return { loud, accent, largest, labelArea, discArea: m.info.discArea, loudShare: loud / m.info.discArea, accentShare: accent / m.info.discArea, chromeShare: smallLoud / (small.info.width * small.info.height) }
}
async function raster(frame, m) {
  const { data, info } = await sharp(frame).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const quiet = rgb(m.tokens.quiet), bed = rgb(m.tokens.bed)
  const palette = [...m.palette.map(rgb), quiet], token = i => palette.some(color => color.every((v, k) => v === data[i + k]))
  let residual = 0, samples = 0, nonTokenInterior = 0
  for (let y = 0; y < m.bar.height - 12 * m.c; y++) for (let x = 0; x < m.width; x++) {
    const i = (y * info.width + x) * 3
    if (!token(i)) {
      let edge = false
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < info.width && y + dy >= 0 && token(((y + dy) * info.width + x + dx) * 3)) edge = true
      if (!edge) nonTokenInterior++
    }
    // Unavailable index numerals use Quiet too; their glyph pixels are not grooves.
    if (quiet.every((v, k) => v === data[i + k]) && !m.wordRects.some(b => x + .5 >= b.left && x + .5 <= b.right && y + .5 >= b.top && y + .5 <= b.bottom)) {
      const radius = Math.hypot((x + .5) / m.c - 16, (y + .5) / m.c - 16)
      residual = Math.max(residual, Math.min(...m.marks.map(r => Math.max(0, Math.abs(radius - r.r) - r.weight / 2)))); samples++
    }
  }
  const word = m.wordRects.reduce((a, b) => b.right > a.right ? b : a), rim = m.rings.filter(r => r.kind === 'rim').at(-1)
  let lastInk = -1
  for (let y = Math.max(0, Math.ceil(word.top)); y < word.bottom; y++) for (let x = Math.ceil(word.left); x < word.right; x++) {
    const i = (y * info.width + x) * 3
    if (bed.some((v, k) => Math.abs(v - data[i + k]) > 12)) lastInk = Math.max(lastInk, x + 1)
  }
  return { residual, samples, nonTokenInterior, rimGap: (16 + rim.r + rim.weight / 2) * m.c - lastInk }
}
async function interactions(browser) {
  const page = await browser.newPage({ viewport: sizes[0] }), result = []
  try {
    await settle(page, '/')
    const head = await page.locator('[data-bar-head]').getAttribute('transform')
    for (const band of ['projects', 'about', 'contact', 'ask', 'weather', 'night', 'day']) {
      await page.locator(`[data-bar-band="${band}"]`).hover()
      await page.evaluate(() => new Promise(requestAnimationFrame))
      const hover = await page.locator('[data-bar-groove="hover"]').count() === 1 && await page.locator('[data-bar-head]').getAttribute('transform') === head
      await page.keyboard.press('Tab'); await page.locator(`[data-bar-band="${band}"]`).focus()
      const focus = await page.locator('[data-bar-focus]').evaluate(n => { const r = n.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && n.querySelectorAll('circle').length === 4 })
      result.push({ band, hover, focus })
    }
    await page.locator('[data-bar-band="weather"]').click(); const held = await page.locator('[data-bar-dot="weather"]').count() === 1
    await page.locator('[data-bar-band="weather"]').click(); const released = await page.locator('[data-bar-dot="weather"]').count() === 0
    await page.locator('[data-bar-band="contact"]').click(); await page.locator('[data-contact-open]').waitFor(); await page.keyboard.press('Escape')
    await page.locator('[data-bar-band="projects"]').click(); await page.waitForURL('**/projects')
    result.push({ destinations: true, weather: held && released })
    await settle(page, '/'); await page.locator('.needle-cue a').click(); await page.locator('[data-shot="CRATE"][data-busy="false"]').waitFor()
    await page.keyboard.press('3'); await page.locator('[data-shot="DECK"][data-busy="false"]').waitFor()
    result.push({ vinyl: true })
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.locator('[data-bar-band="contact"]').click(); await page.locator('[data-contact-open]').waitFor()
    result.push({ reduced: await page.locator('[data-bar-head]').getAttribute('data-band') === 'contact' })
  } finally { await page.close() }
  return result
}
async function run() {
  assert.deepEqual(steps(1920, 400), [0, 200, 400, 600, 800, 1000, 1200, 1400, 1520])
  const unsupported = tiles({ width: 1920, height: 1080, c: 1, ringPoints: [[1401, 16, .75]], boxes: [{ left: 1326, right: 1366, top: 51, bottom: 77 }], label: null })
  assert.deepEqual(unsupported.filter(t => !t.pass).map(t => t.x), [1400])
  await fs.mkdir(out, { recursive: true }); await fs.mkdir(probe, { recursive: true })
  const before = JSON.parse(await fs.readFile(path.join(out, 'before.json'), 'utf8'))
  const browser = await chromium.launch(launch), frames = [], tests = [], bounds = []
  const check = (name, pass, numbers) => { tests.push({ name, pass, numbers }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(numbers)}`) }
  let renderer, input
  try {
    await walk(browser, async (page, id) => {
      const m = await inspect(page), grid = tiles(m), prior = before[id]
      const wordDrift = prior && prior.wordRects.length === m.wordRects.length ? Math.max(0, ...m.wordRects.map((r, i) => r.text === prior.wordRects[i].text ? delta(r, prior.wordRects[i]) : Infinity)) : Infinity
      if (!renderer && m.info) renderer = m.info.renderer
      const frame = await page.screenshot({ path: path.join(out, id + '.png') })
      m.raster = await raster(frame, m)
      if (id.startsWith('E3-')) bounds.push({ id, ...await pixels(frame, m) })
      if (/^E3-1920-/.test(id)) await sharp(frame).extract({ left: 0, top: 0, width: 1920, height: 128 }).toFile(path.join(probe, `bar-${id.endsWith('dark') ? 'dark' : 'light'}.png`))
      if (/^(E3|E9)-1920-/.test(id)) for (const t of grid.filter(t => t.ink)) await sharp(frame).extract({ left: t.x, top: t.y, width: 400, height: 300 }).toFile(path.join(probe, `tile-${id.split('-')[0]}-${t.x}-${t.y}-${id.endsWith('dark') ? 'dark' : 'light'}.png`))
      const geometryDrift = m.info && prior.info ? Math.max(...Object.keys(prior.info.boxes).flatMap(k => ['left', 'right', 'top', 'bottom'].map(edge => Math.abs(m.info.boxes[k][edge] - prior.info.boxes[k][edge]))), m.header && prior.header ? delta(m.header, prior.header) : m.header === prior.header ? 0 : Infinity) : 0
      delete m.ringPoints
      frames.push({ id, ...m, grid, wordDrift, geometryDrift })
    })
    input = await interactions(browser)
    const max = fn => Math.max(...frames.map(fn))
    check('renderer', !/swiftshader|llvmpipe|software|unavailable/i.test(renderer), renderer)
    check('09.1 one bar, place, head; native back; E3 no index', frames.every(m => m.count === 1 && m.placeCount === 1 && m.headCount === 1 && (m.place === 'DESK' || m.back) && (!m.id.startsWith('E3-') || !m.index)), { frames: frames.length })
    const circleFailures = frames.filter(m => m.marks.some(r => r.cx !== 16 || r.cy !== 16) || m.rings.some(r => r.r <= m.bar.height / m.c - 16))
    check('09.2 circles about C and top-to-foot rings; fixed brushed foot; rim; token raster', !circleFailures.length && max(m => m.raster.residual) <= .75 && max(m => m.raster.rimGap / m.c) <= 30 && max(m => m.raster.nonTokenInterior) === 0 && frames.every(m => JSON.stringify(m.foot) === JSON.stringify(before[m.id].foot)), { failures: circleFailures.map(m => m.id), circleResidual: max(m => m.raster.residual), maxRimGap: max(m => m.raster.rimGap / m.c), rasterSamples: frames.reduce((n, m) => n + m.raster.samples, 0), nonTokenInterior: frames.reduce((n, m) => n + m.raster.nonTokenInterior, 0) })
    check('09.3 hover, keyboard, weather, destinations, vinyl, reduced motion', input.every(i => Object.values(i).every(v => v !== false)), input)
    const target = Math.min(...frames.flatMap(m => m.targets.flatMap(t => [t.width, t.height])))
    const targetOverlap = frames.reduce((n, m) => n + m.overlaps.length, 0), reverse = frames.flatMap(m => m.grid.filter(t => !t.reverse).map(t => ({ id: m.id, x: t.x, y: t.y })))
    check('09.4 targets, type, contrast, word-bearing tiles', target >= 44 && !targetOverlap && !reverse.length && frames.every(m => contrast(rgb(m.tokens.letter), rgb(m.tokens.bed)) >= 4.5 && m.fonts.every(f => f.size >= (f.han ? 14 : 11))), { minTarget: target, targetOverlap, reverse })
    check('09.5 quiet and scene/header unchanged', bounds.every(m => m.loudShare <= .21 && m.accentShare <= .03 && m.largest.area <= 700 && m.chromeShare <= .05) && max(m => m.geometryDrift) <= 2, { bounds, maxGeometryDrift: max(m => m.geometryDrift) })
    const quiet = frames.flatMap(m => m.marks.map(r => ({ id: m.id, kind: r.kind, contrast: contrast(rgb(r.stroke), rgb(m.tokens.bed)) })))
    const labelContrast = max(m => contrast(rgb(m.top), rgb(m.tokens.bed)))
    check('hole, label, three dead-wax arcs and quiet ink', frames.every(m => m.marks.some(r => r.kind === 'hole' && r.r === 5 && r.weight === 1) && m.marks.some(r => r.kind === 'label' && r.r === 44 && r.weight === 1.5) && JSON.stringify(m.marks.filter(r => r.kind === 'dead-wax').map(r => r.r)) === '[48,53,60]') && labelContrast <= 2 && bounds.every(m => m.labelArea <= 3400) && quiet.every(q => q.contrast <= 2.6), { maxQuietContrast: Math.max(...quiet.map(q => q.contrast)), labelContrast, maxLabelArea: Math.max(...bounds.map(m => m.labelArea)), activeGrooveContrast: max(m => contrast(rgb(m.marks.find(r => r.kind === 'present').stroke), rgb(m.tokens.bed))) })
    const failures = frames.flatMap(m => m.grid.filter(t => !t.pass).map(t => ({ id: m.id, x: t.x, y: t.y })))
    check('T17 ring-bearing tiles, 200px stride', failures.length === 0, { ringTiles: frames.reduce((n, m) => n + m.grid.filter(t => t.ring).length, 0), failures })
    check('word rects unchanged from before', max(m => m.wordDrift) <= 1, { maxPx: max(m => m.wordDrift), frames: frames.length })
  } finally { await browser.close(); await fs.writeFile(path.join(out, 'checks.json'), JSON.stringify({ renderer, tests, frames, bounds, input }, null, 2)) }
  if (tests.some(t => !t.pass)) process.exitCode = 1
}
module.exports = { captureBaseline, run, steps, tiles, inspect, walk, pixels, interactions }
