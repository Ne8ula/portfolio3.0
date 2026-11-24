// --only=SPEED: one page at a time, no screenshots/readbacks during timed windows.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { tmpdir } = require('node:os')
const { chromium } = require('playwright')
const { open, SOFTWARE } = require('./lib.cjs')

function noOtherCapture() {
  if (process.platform !== 'win32') return
  const other = execFileSync('powershell.exe', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.ProcessId -ne ${process.pid} -and $_.CommandLine -match 'capture|make-plate' } | ForEach-Object { $_.CommandLine }`], { encoding: 'utf8' }).trim()
  assert.equal(other, '', `competing capture detected; discard this run and repeat when quiet: ${other}`)
}
const VIEWS = [
  ['MAIN-idle', '/', 'clear'], ['MAIN-rain', '/', 'rain'], ['CRATE', '/?view=crate', 'clear'],
  ['SLEEVE', '/?record=songofmaka', 'clear'], ['TEA', '/?about=1', 'clear'],
  ['ASK-ready', '/?ask=1', 'clear'], ['CONTACT', '/?contact=1', 'clear'],
]
const MOVES = [
  ['MAIN-CRATE', 0, { key: 'Enter', target: '[data-nd-stage][data-shot="CRATE"][data-busy="false"]' }],
  ['CRATE-SLEEVE', 2, { key: 'Enter', target: '[data-sleeve-insert][data-home="true"]' }],
  ['SLEEVE-part', 3, { key: '2', target: '[data-sleeve-insert][data-home="true"]' }],
  ['SLEEVE-record', 3, { key: 'ArrowRight', target: '[data-sleeve-insert][data-home="true"]' }],
  ['MAIN-TEA', 0, { selector: '[data-tea-hit]', target: '[data-nd-stage][data-shot="TEA"][data-busy="false"]' }],
  ['TEA-MAIN', 4, { key: 'Escape', target: '[data-nd-stage][data-shot="MAIN"][data-busy="false"]' }],
  ['MAIN-ASK', 0, { key: 'q', target: '[data-nd-stage][data-ask-phase="ready"][data-shot="ASK"]' }],
  ['ASK-MAIN', 5, { key: 'Escape', target: '[data-nd-stage][data-shot="MAIN"][data-busy="false"]' }],
  ['MAIN-CONTACT', 0, { key: 'c', target: '[data-contact-card][data-ready="true"]' }],
]
const percentile = (sorted, p) => sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)]
function summarize(intervals) {
  assert(intervals.length > 0, 'no animation frames sampled')
  const sorted = [...intervals].sort((a, b) => a - b), mid = sorted.length >> 1
  return { median: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2, p95: percentile(sorted, .95), over33: intervals.filter(ms => ms > 33).length }
}
// A 60 Hz refresh is 16.67 ms; rAF timestamps jitter by a tenth of a millisecond.
const withinBudget = stats => stats.p95 <= 17 && stats.over33 === 0
function selfCheck() {
  assert.deepEqual(summarize([50, 10, 30, 20]), { median: 25, p95: 50, over33: 1 })
  assert.deepEqual(summarize([16, 33, 34]), { median: 33, p95: 34, over33: 1 })
  assert.throws(() => summarize([]), /no animation frames/)
  assert(withinBudget(summarize([16.6, 16.7])))
  assert(withinBudget(summarize([16.7, 16.8, 17])))
  assert(!withinBudget(summarize([17.01])))
  assert(!withinBudget(summarize([...Array(99).fill(16), 34])))
}
async function instrument(page) {
  await page.addInitScript(() => {
    const probe = window.__ndSpeed = { ready: null, active: false, draws: 0 }
    const ready = new MutationObserver(() => {
      if (document.querySelector('[data-nd-stage]')?.dataset.ready === 'true') { probe.ready = performance.now(); ready.disconnect() }
    })
    ready.observe(document, { attributes: true, attributeFilter: ['data-ready'], childList: true, subtree: true })
    // info() can itself render/read pixels; count GL submissions without calling it.
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const original = WebGL2RenderingContext.prototype[name]
      WebGL2RenderingContext.prototype[name] = function (...args) {
        if (probe.active) probe.draws++
        return original.apply(this, args)
      }
    }
  })
}
async function enter(page, base, [name, route, weather]) {
  noOtherCapture()
  const response = await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 120000 })
  assert(response?.ok(), `${route}: HTTP ${response?.status()}`)
  await page.waitForFunction(() => window.__ndSpeed?.ready != null && document.querySelector('[data-nd-stage]')?.dataset.ready === 'true', null, { timeout: 120000 })
  const ready = await page.evaluate(() => window.__ndSpeed.ready)
  await page.evaluate(weather => window.__nd.scene.setWeather(weather, { instant: true }), weather)
  await page.waitForSelector('[data-nd-stage][data-busy="false"]', { timeout: 120000 })
  if (name === 'SLEEVE') await page.waitForSelector('[data-sleeve-insert][data-home="true"]', { timeout: 120000 })
  if (name === 'ASK-ready') await page.waitForSelector('[data-nd-stage][data-ask-phase="ready"]', { timeout: 120000 })
  if (name === 'CONTACT') await page.waitForSelector('[data-contact-card][data-ready="true"]', { timeout: 120000 })
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.move(-100, -100)
  await page.waitForTimeout(4500)
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  return ready
}
async function sample(page, duration, action = null) {
  noOtherCapture()
  const result = await page.evaluate(({ duration, action }) => new Promise((resolve, reject) => {
    const probe = window.__ndSpeed, intervals = [], tasks = []
    const observer = new PerformanceObserver(list => tasks.push(...list.getEntries()))
    observer.observe({ type: 'longtask', buffered: false })
    let start, previous, draws = 0, renderedIntervals = 0, moveReady = null, firstFrame = null
    const tick = now => {
      if (start === undefined) {
        start = previous = now; probe.draws = 0; probe.active = true
        firstFrame = window.__nd?.scene.frames?.() ?? null
        if (action?.key) window.dispatchEvent(new KeyboardEvent('keydown', { key: action.key, bubbles: true }))
        if (action?.selector) {
          const node = document.querySelector(action.selector)
          if (!node) { probe.active = false; observer.disconnect(); reject(new Error(`missing move input ${action.selector}`)); return }
          node.click()
        }
      } else {
        intervals.push(now - previous); previous = now
        if (probe.draws > draws) renderedIntervals++
        draws = probe.draws
        if (action && moveReady === null && document.querySelector(action.target)) moveReady = now - start
      }
      if (now - start < duration) return requestAnimationFrame(tick)
      probe.active = false; tasks.push(...observer.takeRecords()); observer.disconnect()
      const lastFrame = window.__nd?.scene.frames?.() ?? null
      resolve({ intervals, elapsed: now - start, draws, renderedIntervals, moveReady, frames: firstFrame === null || lastFrame === null ? null : lastFrame - firstFrame, longTasks: tasks.filter(t => t.startTime >= start && t.startTime < now && t.duration > 50).length })
    }
    requestAnimationFrame(tick)
  }), { duration, action })
  noOtherCapture()
  return result
}
async function renderer(page, run) {
  const name = await page.evaluate(() => {
    const gl = document.querySelector('[data-nd-stage] canvas').getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info')
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  })
  run.renderer = name; run.software = SOFTWARE.test(name)
  assert(!run.software, `software renderer: ${name}`)
  return name
}
async function capture(run, browser) {
  selfCheck()
  const lines = [
    `SPEED ${new Date().toISOString()} | ${run.base} | 1920x1080 DPR1 night | dev server`,
    'ready=first data-ready from navigation start; three NEW browser processes, each with a NEW empty user-data directory removed in finally; worst kept against 3000ms. Warm reload separate. OS/driver cache and dev-server compilation are not cleared.',
    '10000ms rAF intervals (not GPU duration); moves include their transition, views settle 4500ms. 60 Hz refresh rule: p95 <=17.0ms AND no interval >33ms; raw median/p95/count printed. Every miss retained.',
    'rest probes count both GL submissions and scene.frames() over 5s, without readback. Reduced probes count GL submissions.',
    'Contention: abort if another node capture/make-plate is present before navigation or before/after a sample. Other GPU application load is not measured.',
  ]
  const file = path.join(run.out, 'SPEED.txt'), write = () => fs.writeFileSync(file, lines.join('\n') + '\n')
  const record = line => { lines.push(line); write(); console.log(line) }
  const readyTakes = []
  let page
  try {
    for (let take = 1; take <= 3; take++) {
      noOtherCapture()
      const profile = fs.mkdtempSync(path.join(tmpdir(), 'nd-speed-cold-'))
      let cold
      try {
        assert.equal(fs.readdirSync(profile).length, 0, 'cold profile must be empty')
        cold = await chromium.launchPersistentContext(profile, { channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
        page = await open(run, cold.browser(), 'V16', 'dark'); await instrument(page)
        const ready = await enter(page, run.base, VIEWS[0]); readyTakes.push(ready)
        record(`${ready <= 3000 ? 'PASS' : 'FAIL'} cold-ready-${take}=${ready.toFixed(1)}ms | renderer=${await renderer(page, run)}`)
        if (take === 3) record(`WARM ready=${(await enter(page, run.base, VIEWS[0])).toFixed(1)}ms (reload in take 3's process; not a cold take)`)
      } finally {
        try { if (cold) await cold.close() }
        finally { page = null; fs.rmSync(profile, { recursive: true, force: true }) }
      }
    }
    const worst = Math.max(...readyTakes)
    record(`${worst <= 3000 ? 'PASS' : 'FAIL'} cold-ready-worst=${worst.toFixed(1)}ms (3 takes)`)
    page = await open(run, browser, 'V16', 'dark'); await instrument(page)
    for (const view of VIEWS) {
      const ready = await enter(page, run.base, view), result = await sample(page, 10000), stats = summarize(result.intervals)
      const still = ['TEA', 'CONTACT'].includes(view[0]) ? await sample(page, 5000) : null
      record(`${withinBudget(stats) ? 'PASS' : 'FAIL'} view ${view[0]} | ready=${ready.toFixed(1)}ms median=${stats.median.toFixed(2)}ms p95=${stats.p95.toFixed(2)}ms >33ms=${stats.over33} longtasks>50ms=${result.longTasks} | draws=${result.draws} rendered-intervals=${result.renderedIntervals} | rest-draws=${still ? `${still.draws}/5000ms ${still.draws === 0 ? 'PASS' : 'FAIL'}` : 'motion allowed'} | renderer=${run.renderer}`)
      if (still) record(`${still.draws === 0 && still.frames === 0 ? 'PASS' : 'FAIL'} rest ${view[0]} draws=${still.draws}/5000ms frames=${still.frames ?? 'MISSING'}/5000ms | renderer=${run.renderer}`)
    }
    for (const [name, from, action] of MOVES) {
      const ready = await enter(page, run.base, VIEWS[from]), result = await sample(page, 10000, action), stats = summarize(result.intervals)
      record(`${withinBudget(stats) && result.moveReady !== null ? 'PASS' : 'FAIL'} move ${name} | ready=${ready.toFixed(1)}ms target=${result.moveReady?.toFixed(1) ?? 'MISSING'}ms median=${stats.median.toFixed(2)}ms p95=${stats.p95.toFixed(2)}ms >33ms=${stats.over33} longtasks>50ms=${result.longTasks} draws=${result.draws} | renderer=${run.renderer}`)
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const view of VIEWS) {
      await enter(page, run.base, view)
      const still = await sample(page, 5000)
      record(`${still.draws === 0 ? 'PASS' : 'FAIL'} reduced ${view[0]} draws=${still.draws}/5000ms | renderer=${run.renderer}`)
    }
    record('UNVERIFIED hidden-tab scene frame-counter; shader slots/chars against 2686/1430/53501; tea-sip/pour-back and projects-record/deal moves await those implementations.')
    assert.equal(run.errors.length, 0, 'console, page or HTTP errors: see SPEED.txt')
  } catch (error) {
    record(`FAIL SPEED aborted: ${error.message}`)
  } finally {
    if (run.errors.length) lines.push(...run.errors.map(error => `ERROR ${error.type}: ${error.text}`))
    run.speed = { pass: !lines.some(line => /^(FAIL|UNVERIFIED|ERROR)/.test(line)), lines }
    record(`${run.speed.pass ? 'PASS' : 'FAIL'} SPEED total (independent of rubric caps)`)
    if (page) await page.context().close()
  }
  console.log(`SPEED saved ${file}`)
}
module.exports = { capture, selfCheck, noOtherCapture }
