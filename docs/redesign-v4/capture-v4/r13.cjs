// Round 7 geometry, measured against the untouched word/contact baseline.
const fs = require('node:fs/promises')
const path = require('node:path')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const { chromium } = require('playwright')
const { inspect, walk, pixels, interactions, steps, tiles } = require('./r12.cjs')
const { contrast, rgb, delta } = require('./r9.cjs')
const out = path.resolve(__dirname, '../captures/r13-checks')
const launch = { channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }
async function contact(page) {
  await page.locator('[data-bar-band="contact"]').click()
  await page.locator('[data-contact-open]').waitFor()
  await page.waitForTimeout(350)
  const result = await page.evaluate(() => {
    const card = document.querySelector('[data-contact-step]'), word = document.querySelector('[data-bar-word="contact"]')
    return { card: card.getBoundingClientRect().toJSON(), word: word.getBoundingClientRect().toJSON() }
  })
  await page.keyboard.press('Escape'); await page.waitForTimeout(350)
  return result
}
async function captureBaseline() {
  await fs.mkdir(out, { recursive: true })
  const browser = await chromium.launch(launch), frames = {}
  try {
    await walk(browser, async (page, id) => {
      const m = await inspect(page)
      frames[id] = { wordRects: m.wordRects, words: m.words, foot: m.foot, header: m.header, info: m.info, contact: id.startsWith('E3-') ? await contact(page) : null }
    }, true)
  } finally { await browser.close() }
  await fs.writeFile(path.join(out, 'before.json'), JSON.stringify(frames))
  console.log(`PASS baseline: ${Object.keys(frames).length} frames before restore`)
}
async function rimGap(frame, m) {
  const { data, info } = await sharp(frame).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const word = m.wordRects.reduce((a, b) => b.right > a.right ? b : a), bed = rgb(m.tokens.bed)
  let lastInk = -1
  for (let y = Math.max(0, Math.ceil(word.top)); y < word.bottom; y++) for (let x = Math.ceil(word.left); x < word.right; x++) {
    const i = (y * info.width + x) * 3
    if (bed.some((v, k) => Math.abs(v - data[i + k]) > 12)) lastInk = Math.max(lastInk, x + 1)
  }
  const right = Math.max(...m.rings.filter(r => r.kind === 'rim').map(r => r.cx + Math.sqrt((r.r + r.weight / 2) ** 2 - r.cy ** 2)))
  return right - lastInk / m.c
}
async function run() {
  if (process.argv.includes('--baseline')) return captureBaseline()
  assert.deepEqual(steps(1920, 400), [0, 200, 400, 600, 800, 1000, 1200, 1400, 1520])
  assert.deepEqual(tiles({ width: 1920, height: 1080, c: 1, ringPoints: [[1401, 16, .75]], boxes: [{ left: 1326, right: 1366, top: 51, bottom: 77 }], label: null }).filter(t => !t.pass).map(t => t.x), [1400])
  const before = JSON.parse(await fs.readFile(path.join(out, 'before.json'), 'utf8'))
  const browser = await chromium.launch(launch), frames = [], tests = [], bounds = []
  const check = (name, pass, numbers) => { tests.push({ name, pass, numbers }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(numbers)}`) }
  let renderer, input
  try {
    await walk(browser, async (page, id) => {
      const m = await inspect(page), prior = before[id], grid = tiles(m)
      const wordDrift = prior.wordRects.length === m.wordRects.length ? Math.max(0, ...m.wordRects.map((r, i) => r.text === prior.wordRects[i].text ? delta(r, prior.wordRects[i]) : Infinity)) : Infinity
      renderer ||= m.info?.renderer
      const frame = await page.screenshot({ path: path.join(out, id + '.png') })
      const gap = await rimGap(frame, m)
      if (id.startsWith('E3-')) bounds.push({ id, ...await pixels(frame, m) })
      const card = id.startsWith('E3-') ? await contact(page) : null
      const contactDrift = card ? Math.max(delta(card.card, prior.contact.card), delta(card.word, prior.contact.word)) : 0
      const geometryDrift = m.info && prior.info ? Math.max(...Object.keys(prior.info.boxes).flatMap(k => ['left', 'right', 'top', 'bottom'].map(edge => Math.abs(m.info.boxes[k][edge] - prior.info.boxes[k][edge]))), m.header && prior.header ? delta(m.header, prior.header) : m.header === prior.header ? 0 : Infinity) : 0
      delete m.ringPoints
      frames.push({ id, ...m, grid, wordDrift, contactDrift, geometryDrift, rimGap: gap, card })
    })
    input = await interactions(browser)
    const max = fn => Math.max(...frames.map(fn))
    check('hardware renderer', !!renderer && !/swiftshader|llvmpipe|software|unavailable/i.test(renderer), renderer)
    const geometry = frames.every(m => m.count === 1 && m.headCount === 1 && !m.label && m.marks.every(r => r.cx === -320 && r.cy === -260 && !['label', 'hole', 'dead-wax'].includes(r.kind)) && m.headRect.left > 0 && m.headRect.top > 0 && m.headRect.right < m.width && m.headRect.bottom < m.bar.bottom && m.marks.find(r => r.kind === 'present').stroke === `rgb(${rgb(m.tokens.jade).join(', ')})`)
    check('round 7 centre, no emblem, contained head, jade present groove', geometry, { frames: frames.length, centre: [-320, -260] })
    const stateDrift = max(m => Math.max(...Object.entries(m.words).filter(([key]) => key !== 'place').map(([key, rect]) => delta(rect, frames.find(f => f.width === m.width && f.height === m.height && f.id.startsWith('E3-')).words[key]))))
    check('word rects, one gap, brushed foot, contact placement unchanged', max(m => m.wordDrift) === 0 && stateDrift === 0 && max(m => m.contactDrift) === 0 && frames.every(m => m.gap === 48 && JSON.stringify(m.foot) === JSON.stringify(before[m.id].foot)), { baselineDriftPx: max(m => m.wordDrift), stateDriftPx: stateDrift, contactDriftPx: max(m => m.contactDrift), gap: 48 })
    check('rim beside last ink', max(m => m.rimGap) <= 30 && frames.every(m => m.rimGap >= 0), { minC: Math.min(...frames.map(m => m.rimGap)), maxC: max(m => m.rimGap) })
    const required = frames.filter(m => m.width === 1920 && /^(E3|E5c|E6|E9|E11)-/.test(m.id)), misses = required.flatMap(m => m.grid.filter(t => !t.pass).map(t => ({ id: m.id, x: t.x, y: t.y })))
    check('T17 ring/rim tiles, 400x300 at 200px stride', !misses.length, { frames: required.length, ringTiles: required.reduce((n, m) => n + m.grid.filter(t => t.ring).length, 0), failures: misses })
    const quiet = max(m => Math.max(...m.marks.filter(r => !['present', 'hover'].includes(r.kind)).map(r => contrast(rgb(r.stroke), rgb(m.tokens.bed)))))
    const loud = Math.max(...bounds.map(m => m.loudShare)), largest = Math.max(...bounds.map(m => m.largest.area)), chrome = Math.max(...bounds.map(m => m.chromeShare))
    check('MAIN quiet bounds', loud <= .21 && largest <= 700 && quiet <= 2.6 && chrome <= .05, { loudPercent: loud * 100, largestPx2: largest, ringContrast: quiet, chrome320Percent: chrome * 100 })
    check('scene and header unchanged', max(m => m.geometryDrift) === 0, { maxPx: max(m => m.geometryDrift) })
    check('hover, focus record, dots, contact, navigation, crate-record-deck, reduced motion', input.every(i => Object.values(i).every(v => v !== false)), input)
  } finally { await browser.close(); await fs.writeFile(path.join(out, 'checks.json'), JSON.stringify({ renderer, tests, frames, bounds, input }, null, 2)) }
  if (tests.some(t => !t.pass)) process.exitCode = 1
}
module.exports = { run }
