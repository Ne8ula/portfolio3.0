const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { launch, open, SOFTWARE, sharp } = require('./lib.cjs')

const root = path.resolve(__dirname, '../../..')
const base = 'http://localhost:3000'
const evidence = path.resolve(__dirname, '../captures/d18-ask')
const lock = path.join(evidence, '../.gpu-lock')
const phases = [0, 1.375, 2.75, 4.125, 5.5, 6.875, 8.25]

function productRevision() {
  const source = 'components/feed/scene/gourd.ts'
  const gitHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  const sha256 = createHash('sha256').update(fs.readFileSync(path.join(root, source))).digest('hex')
  return { gitHead, source, sha256 }
}

// Executed in the page before every sampled frame.
function readFrame() {
  const scene = window.__nd.scene
  const info = scene.info()
  const { figureMin, figureMax } = scene.anchors().objects
  const left = Math.max(0, Math.floor(figureMin.x) - 20)
  const top = Math.max(0, Math.floor(figureMin.y) - 20)
  const crop = {
    left,
    top,
    width: Math.min(innerWidth - left, Math.ceil(figureMax.x) - left + 20),
    height: Math.min(innerHeight - top, Math.ceil(figureMax.y) - top + 20),
  }
  const gl = document.querySelector('canvas.needle-canvas,.needle-canvas canvas').getContext('webgl2')
  const gpu = gl.getExtension('WEBGL_debug_renderer_info')
  return {
    time: performance.now(), shot: info.shot, camera: info.camera, crop,
    renderer: gpu && gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),
    clock: info.figure.clock, formed: info.figure.formed,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
}

function checkFrame(frame, start, reduced) {
  assert.equal(frame.shot, 'ASK')
  assert.equal(frame.formed, true)
  assert.equal(frame.reduced, reduced)
  assert.ok(frame.renderer && !SOFTWARE.test(frame.renderer), 'A hardware renderer is required')
  assert.equal(frame.renderer, start.renderer, 'Renderer changed')
  assert.ok(frame.camera?.position?.length === 3 && frame.camera.position.every(Number.isFinite))
  assert.deepEqual(frame.camera, start.camera, 'Camera changed')
  assert.ok(frame.crop.width > 0 && frame.crop.height > 0, 'Figure crop is empty')
  assert.deepEqual(frame.crop, start.crop, 'Figure crop changed')
}

async function recordLive(page, out, start, detail) {
  const live = []
  const buffers = []
  let width
  const count = detail ? 40 : 16
  for (let i = 0; i < count; i++) {
    const frame = await page.evaluate(readFrame)
    checkFrame(frame, start, false)
    live.push({ at: frame.time, phase: frame.clock })
    const pixels = await page.screenshot()
    const tile = await sharp(pixels).extract(start.crop).resize({ height: 480 })
      .removeAlpha().raw().toBuffer({ resolveWithObject: true })
    width = tile.info.width
    buffers.push(tile.data)
    if (i + 1 < count) await page.waitForTimeout(detail ? 100 : 320)
  }
  const delay = live.map((frame, i) => Math.round(live[i + 1] ? live[i + 1].at - frame.at : 400))
  const raw = { width, height: 480 * buffers.length, channels: 3, pageHeight: 480 }
  await sharp(Buffer.concat(buffers), { raw }).webp({ loop: 0, delay, lossless: true }).toFile(path.join(out, 'live.webp'))
  return live
}

async function recordStrip(page, out, start) {
  const frames = []
  const tiles = []
  let width = 0
  for (const [i, sec] of (start.reduced ? [null, null] : phases).entries()) {
    if (sec === null) await page.waitForTimeout(1250)
    else await page.evaluate(s => window.__nd.scene.holdFigure(s), sec)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const frame = await page.evaluate(readFrame)
    checkFrame(frame, start, start.reduced)
    if (sec !== null) assert.equal(frame.clock, sec)
    frames.push(frame)

    const full = await page.screenshot({ path: path.join(out, i + '-full.png') })
    const image = await sharp(full).extract(start.crop).png().toBuffer()
    fs.writeFileSync(path.join(out, i + '-crop.png'), image)
    const tile = await sharp(image).resize({ height: 360 }).png().toBuffer({ resolveWithObject: true })
    tiles.push({ input: tile.data, left: width, top: 0 })
    width += tile.info.width
  }
  const create = { width, height: 360, channels: 3, background: '#fff' }
  await sharp({ create }).composite(tiles).png().toFile(path.join(out, 'strip.png'))
  return frames
}

async function main() {
  const [variant, label, option, ...extra] = process.argv.slice(2)
  const detail = option === '--detail'
  assert.ok(!option || detail, 'Unknown option')
  assert.ok(['before', 'after', 'reduced'].includes(variant), 'Choose before, after or reduced')
  assert.ok(!extra.length && (label === undefined || /^[a-z0-9][a-z0-9-]{0,63}$/i.test(label)), 'Use one optional alphanumeric run label with hyphens')
  const parent = label ? path.join(evidence, 'runs', label) : evidence
  const out = path.join(parent, variant)
  if (fs.existsSync(out)) throw Error('Evidence directory already exists. Supply a fresh run label: ' + out)

  fs.mkdirSync(parent, { recursive: true })
  fs.mkdirSync(lock)
  let browser
  try {
    fs.mkdirSync(out)
    const revision = productRevision()
    browser = await launch()
    const run = { base, out, errors: [] }
    const page = await open(run, browser, 'V16', 'light')
    const reduced = variant === 'reduced'
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(base)
    await page.waitForSelector('[data-nd-stage][data-ready=true]')
    await page.locator('[data-bar-band=ask]').click()
    await page.mouse.move(0, 0)
    await page.waitForFunction(() => window.__nd?.scene?.info().figure.formed && !window.__nd.scene.busy(), null, { timeout: 90000 })

    const start = await page.evaluate(readFrame)
    checkFrame(start, start, reduced)
    const live = reduced ? [] : await recordLive(page, out, start, detail)
    const frames = await recordStrip(page, out, start)
    const detailFrames = []
    if (detail && !reduced) {
      const tiles = []
      // A registered 300 by 190 head crop within the same full figure frame.
      const crop = { left: start.crop.left + 15, top: start.crop.top + 8, width: 300, height: 190 }
      for (let i = 0; i <= 16; i++) {
        const sec = i * 0.4
        await page.evaluate(s => window.__nd.scene.holdFigure(s), sec)
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        const frame = await page.evaluate(readFrame)
        checkFrame(frame, start, false)
        assert.equal(frame.clock, sec)
        const pixels = await page.screenshot()
        const image = await sharp(pixels).extract(crop).png().toBuffer()
        fs.writeFileSync(path.join(out, 'head-' + i + '.png'), image)
        tiles.push({ input: image, left: (i % 6) * crop.width, top: Math.floor(i / 6) * crop.height })
        detailFrames.push({ phase: sec, crop })
      }
      const create = { width: 6 * crop.width, height: 3 * crop.height, channels: 3, background: '#e7e5d8' }
      await sharp({ create }).composite(tiles).png().toFile(path.join(out, 'head-strip.png'))
    }
    assert.deepEqual(productRevision(), revision, 'Product revision changed during capture')
    const shaderErrors = run.errors.filter(e => /Shader Error|VALIDATE_STATUS|WebGLProgram/i.test(e.text))
    assert.deepEqual(shaderErrors, [], 'Shader compilation failed')
    const result = {
      revision, renderer: start.renderer, crop: start.crop, url: page.url(), live, frames, detailFrames,
      inputs: 'ASK opened through band, pointer moved to upper left, no row hovered.',
    }
    fs.writeFileSync(path.join(out, 'capture.json'), JSON.stringify(result, null, 2), { flag: 'wx' })
  } finally {
    try { await browser?.close() } finally { fs.rmdirSync(lock) }
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
