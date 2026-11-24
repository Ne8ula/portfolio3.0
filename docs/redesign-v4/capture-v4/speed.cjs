// --only=SPEED: real clocks, one page, no screenshots/readbacks during the timed windows.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { open, SOFTWARE } = require('./lib.cjs')

function noOtherCapture() {
  if (process.platform !== 'win32') return
  const other = execFileSync('powershell.exe', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.ProcessId -ne ${process.pid} -and $_.CommandLine -match 'capture|make-plate' } | ForEach-Object { $_.CommandLine }`], { encoding: 'utf8' }).trim()
  assert.equal(other, '', `competing capture detected; discard this run and repeat when quiet: ${other}`)
}

const VIEWS = [
  ['MAIN-idle', '/', 'clear'],
  ['MAIN-rain', '/', 'rain'],
  ['SLEEVE', '/?record=songofmaka', 'clear'],
  ['TEA', '/?about=1', 'clear'],
  ['ASK-ready', '/?ask=1', 'clear'],
  ['CONTACT', '/?contact=1', 'clear'],
]
const percentile = (sorted, p) => sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)]
function summarize(intervals) {
  assert(intervals.length > 0, 'no animation frames sampled')
  const sorted = [...intervals].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return { median: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2, p95: percentile(sorted, .95), over33: intervals.filter(ms => ms > 33).length }
}
function selfCheck() {
  assert.deepEqual(summarize([50, 10, 30, 20]), { median: 25, p95: 50, over33: 1 })
  assert.deepEqual(summarize([16, 33, 34]), { median: 33, p95: 34, over33: 1 })
  assert.throws(() => summarize([]), /no animation frames/)
}

async function enter(page, base, view) {
  noOtherCapture()
  const [name, route, weather] = view
  const response = await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 120000 })
  assert(response?.ok(), `${route}: HTTP ${response?.status()}`)
  await page.waitForFunction(() => window.__ndSpeed?.ready !== null && document.querySelector('[data-nd-stage]')?.dataset.ready === 'true', null, { timeout: 120000 })
  const ready = await page.evaluate(() => window.__ndSpeed.ready)
  await page.evaluate(weather => window.__nd.scene.setWeather(weather, { instant: true }), weather)
  await page.waitForSelector('[data-nd-stage][data-busy="false"]', { timeout: 120000 })
  if (name === 'SLEEVE') await page.waitForSelector('[data-sleeve-insert][data-home="true"]', { timeout: 120000 })
  if (name === 'ASK-ready') await page.waitForSelector('[data-nd-stage][data-ask-phase="ready"]', { timeout: 120000 })
  if (name === 'CONTACT') await page.waitForSelector('[data-contact-card][data-ready="true"]', { timeout: 120000 })
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.move(-100, -100)
  await page.waitForTimeout(3000)
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
  return ready
}

async function sample(page, duration) {
  noOtherCapture()
  const result = await page.evaluate(duration => new Promise(resolve => {
    const probe = window.__ndSpeed
    const intervals = [], tasks = []
    const observer = new PerformanceObserver(list => tasks.push(...list.getEntries()))
    observer.observe({ type: 'longtask', buffered: false })
    let start, previous, draws = 0, renderedIntervals = 0
    const tick = now => {
      if (start === undefined) { start = previous = now; probe.draws = 0; probe.active = true }
      else {
        intervals.push(now - previous); previous = now
        if (probe.draws > draws) renderedIntervals++
        draws = probe.draws
      }
      if (now - start < duration) return requestAnimationFrame(tick)
      probe.active = false
      tasks.push(...observer.takeRecords()); observer.disconnect()
      resolve({ intervals, elapsed: now - start, draws, renderedIntervals, longTasks: tasks.filter(t => t.startTime >= start && t.startTime < now && t.duration > 50).length })
    }
    requestAnimationFrame(tick)
  }), duration)
  noOtherCapture()
  return result
}

async function capture(run, browser) {
  selfCheck()
  const lines = [
    `SPEED ${new Date().toISOString()} | ${run.base} | 1920x1080 DPR1 night | dev server`,
    'fresh=empty browser context; warm=same context/cache after all fresh views. ready=MAIN navigation start to first data-ready=true (MutationObserver).',
    'Each normal-motion sample: 10000ms after ready/busy/target checks and 3000ms settling; rAF intervals, not GPU frame duration. No input during sampling.',
    'static=separate 1000ms reduced-motion probe after the same settling (rain held); counts WebGL draw submissions, not rAF callbacks. Zero is no render; >0 means static path still submits.',
    process.platform === 'win32' ? 'Contention: no other node capture/make-plate command before navigation and before/after each sample (otherwise this run aborts). Other GPU application load is not measured.' : 'Contention: capture processes not checked on this platform; other GPU application load is not measured.',
  ]
  const file = path.join(run.out, 'SPEED.txt')
  const write = () => fs.writeFileSync(file, lines.join('\n') + '\n')
  const page = await open(run, browser, 'V16', 'dark')
  try {
    await page.addInitScript(() => {
      const probe = window.__ndSpeed = { ready: null, active: false, draws: 0 }
      const ready = new MutationObserver(() => {
        if (document.querySelector('[data-nd-stage]')?.dataset.ready === 'true') { probe.ready = performance.now(); ready.disconnect() }
      })
      ready.observe(document, { attributes: true, attributeFilter: ['data-ready'], childList: true, subtree: true })
      // Count real GL submissions without calling scene.info(), which can itself render/read pixels.
      for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
        const original = WebGL2RenderingContext.prototype[name]
        WebGL2RenderingContext.prototype[name] = function (...args) {
          if (probe.active) probe.draws++
          return original.apply(this, args)
        }
      }
    })
    for (const profile of ['fresh', 'warm']) {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const rows = []
      let ready
      for (const view of VIEWS) {
        const navigationReady = await enter(page, run.base, view)
        if (view[0] === 'MAIN-idle') ready = navigationReady
        if (!run.renderer) {
          run.renderer = await page.evaluate(() => {
            const gl = document.querySelector('[data-nd-stage] canvas').getContext('webgl2')
            const ext = gl.getExtension('WEBGL_debug_renderer_info')
            return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
          })
          lines.push(`renderer=${run.renderer}`); write()
          run.software = SOFTWARE.test(run.renderer)
          assert(!run.software, `software renderer: ${run.renderer}`)
        }
        const result = await sample(page, 10000)
        rows.push({ name: view[0], result, stats: summarize(result.intervals) })
        console.log(`SPEED sampled ${profile} ${view[0]}`)
      }
      await page.emulateMedia({ reducedMotion: 'reduce' })
      for (const [i, view] of VIEWS.entries()) {
        await enter(page, run.base, view)
        const still = await sample(page, 1000)
        const { name, result, stats } = rows[i]
        const line = `${profile} ${name} | ready=${ready.toFixed(1)}ms | n=${result.intervals.length} duration=${result.elapsed.toFixed(1)}ms | median=${stats.median.toFixed(2)}ms p95=${stats.p95.toFixed(2)}ms >33ms=${stats.over33} longtasks>50ms=${result.longTasks} | rendered-intervals=${result.renderedIntervals} draws=${result.draws} | static-renders=${still.draws > 0 ? 'YES' : 'NO'} draws=${still.draws}/${still.elapsed.toFixed(1)}ms`
        lines.push(line); write(); console.log(line)
      }
    }
    assert.equal(run.errors.length, 0, 'console, page or HTTP errors: see SPEED.txt')
  } catch (error) {
    lines.push(`ABORTED ${error.message}`)
    throw error
  } finally {
    if (run.errors.length) lines.push(...run.errors.map(error => `ERROR ${error.type}: ${error.text}`))
    write()
    await page.context().close()
  }
  console.log(`SPEED saved ${file}`)
}

module.exports = { capture, selfCheck }
