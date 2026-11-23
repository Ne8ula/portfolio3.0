/* Amendment 09. Existing localhost only; measured failures remain failures. */
const fs = require('node:fs/promises')
const path = require('node:path')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const { chromium } = require('playwright')
const out = path.resolve(__dirname, '../captures/r9-stage')
const rgb = s => s.startsWith('#') ? s.slice(1).match(/../g).map(x => parseInt(x, 16)) : s.match(/[\d.]+/g).slice(0, 3).map(Number)
const lum = a => a.map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0)
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05)
const delta = (a, b) => Math.max(...['x', 'y', 'width', 'height'].map(k => Math.abs(a[k] - b[k])))
async function settle(page, url) {
  if (url) await page.goto('http://localhost:3000' + url)
  await page.evaluate(() => document.fonts.ready)
  await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' })
  if (await page.locator('[data-nd-stage]').count()) {
    await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.ready === 'true')
    await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.busy === 'false')
  }
  await page.waitForTimeout(300)
}
async function measure(page) {
  await page.locator('[data-bar]:visible').first().waitFor()
  return page.evaluate(() => {
    const bars = [...document.querySelectorAll('[data-bar]')].filter(n => n.checkVisibility()), bar = bars[0]
    if (!bar) throw Error('No visible record bar')
    const rect = n => n.getBoundingClientRect().toJSON(), c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
    const css = getComputedStyle(bar), words = Object.fromEntries([...bar.querySelectorAll('[data-bar-word]')].map(n => [n.dataset.barWord, rect(n)]))
    const head = bar.querySelector('[data-bar-head]'), place = bar.querySelector('[data-place]')
    const targets = [...bar.querySelectorAll('a,button')].filter(n => n.checkVisibility()).map(n => ({ id: n.dataset.barBand || n.getAttribute('aria-label'), ...rect(n) }))
    const overlaps = targets.flatMap((a, i) => targets.slice(i + 1).filter(b => Math.min(a.right, b.right) - Math.max(a.left, b.left) > .1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .1).map(b => [a.id, b.id]))
    const rings = [...bar.querySelectorAll('[data-bar-ring]')].map(n => ({ cx: n.cx.baseVal.value, cy: n.cy.baseVal.value, r: n.r.baseVal.value, weight: +n.getAttribute('stroke-width'), kind: n.dataset.barRing }))
    const fonts = [...bar.querySelectorAll('[lang],.notes-mono')].filter(n => n.checkVisibility()).map(n => ({ size: parseFloat(getComputedStyle(n).fontSize), han: !!n.lang }))
    const headRect = rect(head), numeralRects = [...bar.querySelectorAll('[data-part="numeral"]')].map(rect)
    let tiles = 0, badTiles = 0
    const xs = []; for (let x = 0; x + 400 < innerWidth; x += 200) xs.push(x); xs.push(innerWidth - 400)
    for (const x of xs) {
      if (!Object.values(words).some(r => Math.min(r.right, x + 400) - Math.max(r.left, x) >= 16 * c)) continue
      tiles++
      let ringLength = 0
      for (const r of rings) for (let y = 0; y < bar.clientHeight / c; y += .5) {
        const px = (r.cx + Math.sqrt(Math.max(0, r.r ** 2 - (y - r.cy) ** 2))) * c
        if (px >= x && px <= x + 400) ringLength += .5 * c * Math.sqrt(1 + ((y - r.cy) / ((px / c) - r.cx)) ** 2)
      }
      const hardware = [headRect, ...numeralRects].some(r => r.right > x && r.left < x + 400)
      if (ringLength < 24 * c && !hardware) badTiles++
    }
    const quiet = css.getPropertyValue('--notes-quiet').trim(), tokens = Object.fromEntries(['bed','letter','jade','warm'].map(k => [k, css.getPropertyValue('--nd-' + k).trim()]))
    const foot = bar.querySelector('.record-bar-ground'), footPoints = []
    for (let i = 0, length = foot.getTotalLength(); i < length; i += 8) { const p = foot.getPointAtLength(i); if (p.y > 100 && p.x < innerWidth / c) footPoints.push(p.y) }
    const scene = window.__nd?.scene.info(), unit = scene?.canvas.u ?? 1
    const boxes = scene && Object.fromEntries(Object.entries(scene.boxes).map(([key, b]) => [key, { ...b, left: b.left * unit, right: b.right * unit, top: b.top * unit, bottom: b.bottom * unit }]))
    return { width: innerWidth, height: innerHeight, c, count: bars.length, place: place?.dataset.place, placeCount: bar.querySelectorAll('[data-place]').length, headCount: bar.querySelectorAll('[data-bar-head]').length, head: { band: head.dataset.band, x: +head.dataset.postX, y: +head.dataset.postY }, words, back: !!bar.querySelector('.record-bar-return'), index: !!bar.querySelector('.notes-record-index'), targets, overlaps, fonts, rings, tokens: { ...tokens, quiet }, tiles, badTiles, foot: [Math.min(...footPoints), Math.max(...footPoints)], bar: rect(bar), header: document.querySelector('.needle-name') ? rect(document.querySelector('.needle-name')) : null, info: scene ? { boxes, discArea: scene.discShape.area * unit * unit, renderer: scene.renderer } : null }
  })
}
async function snap(page, name) { await page.screenshot({ path: path.join(out, name + '.png') }) }
async function pixelBounds(file, m) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const height = Math.min(info.height, Math.floor(m.bar.height)), mask = new Uint8Array(info.width * height)
  const bed = rgb(m.tokens.bed), jade = rgb(m.tokens.jade), warm = rgb(m.tokens.warm), quiet = rgb(m.tokens.quiet)
  const colors = Object.values(m.tokens).map(rgb), same = (a, b) => a.every((x, i) => x === b[i])
  let loud = 0, accent = 0, largest = 0, ringResidual = 0, nonTokenInterior = 0
  for (let y = 0; y < height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 3, color = [...data.subarray(i, i + 3)]
    if (contrast(color, bed) >= 3) { mask[y * info.width + x] = 1; loud++ }
    if (same(color, jade) || same(color, warm)) accent++
    if (y >= height - 12 * m.c) continue
    if (same(color, quiet)) {
      const radius = Math.hypot((x + .5) / m.c - m.rings[0].cx, (y + .5) / m.c - m.rings[0].cy)
      ringResidual = Math.max(ringResidual, Math.min(...m.rings.map(r => Math.max(0, Math.abs(radius - r.r) - r.weight / 2))))
    }
    if (!colors.some(t => same(t, color))) {
      let edge = false
      for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1 && !edge; dx++) {
        const j = ((y + dy) * info.width + x + dx) * 3
        if (j >= 0 && j + 2 < data.length && colors.some(t => t.every((v, k) => v === data[j + k]))) edge = true
      }
      if (!edge) nonTokenInterior++
    }
  }
  for (let i = 0; i < mask.length; i++) if (mask[i]) {
    let size = 0; const stack = [i]; mask[i] = 0
    while (stack.length) { const p = stack.pop(); size++; const x = p % info.width, y = Math.floor(p / info.width)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy, j = ny * info.width + nx; if (nx >= 0 && nx < info.width && ny >= 0 && ny < height && mask[j]) { mask[j] = 0; stack.push(j) } }
    }
    largest = Math.max(largest, size)
  }
  const small = await sharp(file).resize({ width: 320 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  let smallLoud = 0
  for (let y = 0; y < m.bar.height * 320 / m.width; y++) for (let x = 0; x < 320; x++) {
    const i = (Math.floor(y) * 320 + x) * 3
    if (contrast([...small.data.subarray(i, i + 3)], bed) >= 3) smallLoud++
  }
  return { loud, accent, largest, discArea: m.info?.discArea, loudShare: m.info ? loud / m.info.discArea : null, accentShare: m.info ? accent / m.info.discArea : null, ringResidual, nonTokenInterior, smallLoudShare: smallLoud / (small.info.width * small.info.height), quietContrast: contrast(quiet, bed) }
}
async function firstPaint(browser, size, theme, report, folder = out) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 })
  const pending = []
  await page.addInitScript(t => { localStorage.setItem('nd-theme', t); document.documentElement?.setAttribute('data-theme', t) }, theme)
  await page.clock.install({ time: new Date(0) }); await page.clock.pauseAt(new Date(1000))
  await page.route('**/*', route => { if (route.request().resourceType() === 'script') pending.push(route); else route.continue() })
  await page.goto('http://localhost:3000/', { waitUntil: 'commit' })
  await page.waitForSelector('[data-bar]')
  await page.evaluate(async t => {
    document.documentElement.dataset.theme = t
    await document.fonts.load('400 26px autarchist-vf')
    await document.fonts.load(`400 24px ${getComputedStyle(document.querySelector('.notes')).getPropertyValue('--font-nd-xiaowei')}`, '唱片联系问晴')
    await document.fonts.ready
  }, theme)
  await page.waitForTimeout(250)
  await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' })
  const before = await measure(page), tag = `${size.width}-${theme}`
  await page.screenshot({ path: path.join(folder, `E1-${tag}.png`) })
  await page.unroute('**/*')
  let ready = false
  for (let n = 0; n < 1500 && !ready; n++) {
    await page.clock.runFor(16)
    ready = await page.evaluate(() => !!window.__nd && document.querySelector('[data-nd-stage]')?.dataset.ready === 'true')
    if (!ready) await new Promise(r => setTimeout(r, 10))
  }
  if (!ready) throw Error('First frame did not reach READY')
  const after = await measure(page)
  await page.screenshot({ path: path.join(folder, `E2-first-${tag}.png`) })
  const lettering = Math.max(delta(before.header, after.header), ...Object.keys(before.words).map(k => delta(before.words[k], after.words[k])))
  const a = await sharp(path.join(folder, `E1-${tag}.png`)).removeAlpha().raw().toBuffer(), b = await sharp(path.join(folder, `E2-first-${tag}.png`)).removeAlpha().raw().toBuffer()
  let changed = 0
  for (let i = 0; i < a.length; i += 3) if (Math.max(...[0,1,2].map(k => Math.abs(a[i+k]-b[i+k]))) > 8) changed++
  report.firstPaint.push({ tag, lettering, changedShare: changed / (size.width * size.height), plateGone: await page.locator('.needle-arrive-plate').count() === 0 })
  report.measures.push({ tag: 'E1-' + tag, ...before }, { tag: 'E2-' + tag, ...after })
  if (size.width === 1920 && theme === 'dark') await sharp({ create: { width: 3840, height: 1080, channels: 3, background: '#000' } }).composite([{ input: path.join(folder, `E1-${tag}.png`), left: 0, top: 0 }, { input: path.join(folder, `E2-first-${tag}.png`), left: 1920, top: 0 }]).png().toFile(path.join(folder, 'E1-beside-E2.png'))
  await page.close()
}
async function motionCheck(page, report) {
  await settle(page, '/')
  await page.clock.install(); await page.clock.pauseAt(new Date(Date.now() + 500))
  await page.locator('[data-bar-band="contact"]').click()
  const read = () => page.locator('[data-bar-head]').evaluate(n => ({ x:+n.dataset.postX, y:+n.dataset.postY, band:n.dataset.band }))
  const frames = [await read()]
  for (let i = 0; i < 5; i++) { await page.clock.runFor(42); frames.push(await read()) }
  const xs = frames.slice(0,5).map(f=>f.x), landing = frames[5]
  report.interactions.push({ kind:'four-step-head', frames, pass:new Set(xs).size === 5 && frames.slice(0,5).every(f=>f.y === 64 && f.band === 'place') && landing.y === 72 && landing.band === 'contact' })
  await page.clock.resume(); await page.keyboard.press('Escape'); await settle(page)
  await page.emulateMedia({ reducedMotion:'reduce' }); await page.locator('[data-bar-band="contact"]').click()
  report.interactions.push({ kind:'reduced-motion-cut', pass:(await read()).band === 'contact' && (await read()).y === 72 })
  await page.keyboard.press('Escape'); await page.emulateMedia({ reducedMotion:'no-preference' }); await settle(page)
}
async function run() {
  assert.equal(contrast([0,0,0],[255,255,255]),21)
  await fs.mkdir(out, { recursive: true })
  const report = { renderer: '', measures: [], pixels: [], interactions: [], firstPaint: [], returns: [], errors: [], unverified: ['Round-6 object/header rects: its manifest contains counts, not geometry; pixel registration to that baseline is not implemented.', 'Projected disc ellipse area, not an occlusion-aware ID mask, is the loud-area denominator.'] }
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] })
  try {
    const sizes = [{ width:1920,height:1080 },{ width:3440,height:1440 },{ width:3840,height:1080 }]
    for (const size of sizes) for (const theme of ['dark','light']) {
      const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 }); page.setDefaultTimeout(15000)
      page.on('pageerror', e => report.errors.push(e.message))
      await page.addInitScript(t => localStorage.setItem('nd-theme', t), theme)
      await settle(page, '/')
      if (!report.renderer) report.renderer = await page.evaluate(() => { const gl = document.querySelector('.needle-canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL) })
      await page.mouse.move(-100,-100); await page.waitForTimeout(10000)
      const tag = `${size.width}-${theme}`, main = await measure(page)
      report.measures.push({ tag:'MAIN-'+tag, ...main }); await snap(page, 'MAIN-'+tag)
      report.pixels.push({ tag, ...await pixelBounds(path.join(out,'MAIN-'+tag+'.png'), main) })
      if (size.width === 1920) {
        const initial = JSON.stringify(main.head)
        for (const id of ['projects','about','contact','ask','weather','night','day']) {
          await page.locator(`[data-bar-band="${id}"]`).hover(); await page.evaluate(() => new Promise(requestAnimationFrame))
          const value = await page.evaluate(() => { const h = document.querySelector('[data-bar-head]'), g = document.querySelector('[data-bar-groove="hover"]'); return { head: {band:h.dataset.band,x:+h.dataset.postX,y:+h.dataset.postY}, groove:!!g } })
          report.interactions.push({ tag, id, kind:'hover', pass:value.groove && JSON.stringify(value.head) === initial })
          if (theme === 'dark' && id === 'projects') await snap(page,'hover-band')
        }
        await page.mouse.move(-100,-100); await page.locator('[data-bar-band="projects"]').focus(); await page.keyboard.press('Tab')
        report.interactions.push({ tag, kind:'focus', pass:await page.locator('[data-bar-focus]').count() === 1 && await page.locator('.notes-focus-ring [data-focus-ink]').count() === 0 })
        if (theme === 'dark') await snap(page,'focus-band')
        await page.evaluate(() => document.activeElement.blur())
        await page.locator('[data-bar-band="weather"]').click(); await page.waitForTimeout(100)
        const held = await page.locator('[data-bar-dot="weather"]').count()
        await page.locator('[data-bar-band="weather"]').click(); await page.waitForTimeout(100)
        report.interactions.push({ tag, kind:'weather', pass:held === 1 && await page.locator('[data-bar-dot="weather"]').count() === 0 })
        await page.locator('[data-bar-band="day"]').click(); const day = await page.evaluate(() => document.documentElement.dataset.theme)
        await page.locator('[data-bar-band="night"]').click(); const night = await page.evaluate(() => document.documentElement.dataset.theme)
        report.interactions.push({ tag, kind:'theme', pass:day === 'light' && night === 'dark' })
        await page.evaluate(t => { document.documentElement.dataset.theme = t; localStorage.setItem('nd-theme',t) }, theme)
      }
      for (const [place,url] of [['CRATE','/?view=crate'],['DECK','/?record=songofmaka'],['ASK','/?ask=1'],['NOTES','/projects/songofmaka'],['PROJECTS','/projects'],['ABOUT','/about'],['SUMMARY','/summary']]) {
        await settle(page,url); report.measures.push({ tag:place+'-'+tag, ...await measure(page) })
        if (size.width === 1920 && theme === 'dark' && ['CRATE','DECK','NOTES'].includes(place)) await snap(page,place)
      }
      await settle(page,'/'); await page.locator('[data-bar-band="contact"]').click(); await page.waitForTimeout(350)
      report.measures.push({ tag:'CONTACT-'+tag, ...await measure(page) })
      report.interactions.push({ tag, kind:'contact-one-click', pass:await page.locator('[data-contact-open]').count() === 1 })
      await page.keyboard.press('Escape'); await settle(page)
      report.interactions.push({ tag, kind:'contact-return', pass:await page.locator('[data-contact-open]').count() === 0 })
      await page.locator('[data-bar-band="projects"]').click(); await settle(page)
      report.interactions.push({ tag, kind:'projects-one-click', pass:new URL(page.url()).pathname === '/projects' })
      if (size.width === 1920 && theme === 'dark') {
        await motionCheck(page, report)
        for (const index of [1,3]) {
          await settle(page,'/'); await page.keyboard.press('Enter'); await settle(page); await page.keyboard.press(String(index)); await settle(page)
          await page.keyboard.press('f'); await settle(page)
          await page.locator('.needle-liner a.notes-way-back').click(); await settle(page)
          await page.keyboard.press('Escape'); await settle(page); await page.keyboard.press('Escape'); await settle(page)
          await snap(page, `return-record-${index}`)
          report.returns.push(await page.evaluate(index => ({ index, shot:document.querySelector('[data-nd-stage]').dataset.shot, cue:document.querySelector('.needle-cue')?.textContent, record:sessionStorage.getItem('nd-last-record'), sleeves:window.__nd.scene.info().sleeves }),index))
        }
        for (const [width,height] of [[1280,900],[1024,768],[768,1024]]) { await page.setViewportSize({width,height}); await settle(page,'/'); report.measures.push({tag:'fit-'+width,...await measure(page)}); await snap(page,'fit-'+width) }
      }
      await page.close()
      await firstPaint(browser,size,theme,report)
    }
  } finally { await browser.close() }
  const baseline = report.measures.find(m => m.tag === 'MAIN-1920-dark')
  const maxWordDelta = Math.max(...report.measures.filter(m => m.width >= 1920).flatMap(m => Object.keys(baseline.words).filter(k => k !== 'place' && m.words[k]).map(k => delta(baseline.words[k],m.words[k]))))
  const structureFailures = report.measures.filter(m => m.count !== 1 || m.placeCount !== 1 || m.headCount !== 1 || (m.place === 'DESK' ? m.back || m.index : !m.back) || m.head.band !== (['PROJECTS','ABOUT','CONTACT','ASK'].includes(m.place) ? m.place.toLowerCase() : 'place')).length
  const ringResidual = Math.max(...report.pixels.map(p => p.ringResidual)), quietContrast = Math.max(...report.pixels.map(p=>p.quietContrast))
  const footMisses = report.measures.reduce((n,m) => n + m.rings.filter(r => r.cx + Math.sqrt(Math.max(0, r.r ** 2 - (m.bar.height / m.c - 12 - r.cy) ** 2)) < 0).length, 0)
  const nonTokenInterior = report.pixels.reduce((n,p)=>n+p.nonTokenInterior,0)
  const minTarget = Math.min(...report.measures.flatMap(m=>m.targets.flatMap(t=>[t.width,t.height]))), overlaps = report.measures.reduce((n,m)=>n+m.overlaps.length,0)
  const minHan = Math.min(...report.measures.flatMap(m=>m.fonts.filter(f=>f.han).map(f=>f.size))), minMono = Math.min(...report.measures.flatMap(m=>m.fonts.filter(f=>!f.han).map(f=>f.size)))
  const minContrast = Math.min(...report.measures.map(m=>contrast(rgb(m.tokens.letter),rgb(m.tokens.bed)))), badTiles = report.measures.reduce((n,m)=>n+m.badTiles,0)
  const failedInteractions = report.interactions.filter(x=>!x.pass).length, loudShare = Math.max(...report.pixels.map(p=>p.loudShare)), accentShare = Math.max(...report.pixels.map(p=>p.accentShare)), largest = Math.max(...report.pixels.map(p=>p.largest)), smallShare = Math.max(...report.pixels.map(p=>p.smallLoudShare))
  report.tests = [
    { id:1, pass:!structureFailures && maxWordDelta <= 1, numbers:`${report.measures.length} screens; structural failures ${structureFailures}; max word drift ${maxWordDelta.toFixed(2)}px` },
    { id:2, pass:ringResidual <= .75 && quietContrast <= 2.6 && !nonTokenInterior && !footMisses, numbers:`ring residual beyond stroke ${ringResidual.toFixed(3)}c; Quiet contrast ${quietContrast.toFixed(3)}; non-token interiors beyond 1.414px ${nonTokenInterior}; rings leaving the left edge before foot ${footMisses}` },
    { id:3, pass:failedInteractions === 0, numbers:`${report.interactions.length} interactions; failures ${failedInteractions}` },
    { id:4, pass:minTarget >=43.99 && !overlaps && minHan>=14 && minMono>=11 && minContrast>=4.5 && !badTiles, numbers:`target min ${minTarget.toFixed(2)}px; overlaps ${overlaps}; Chinese ${minHan.toFixed(2)}px; mono ${minMono.toFixed(2)}px; contrast ${minContrast.toFixed(3)}; T17 bad tiles ${badTiles}` },
    { id:5, pass:false, numbers:`loud ${(100*loudShare).toFixed(2)}% (cap20); accent ${(100*accentShare).toFixed(2)}% (cap3); largest ${largest}px² (cap700); 320px chrome ${(100*smallShare).toFixed(3)}% (cap5); round-6 object/header registration unverified` }
  ]
  await fs.writeFile(path.join(out,'checks.json'),JSON.stringify(report,null,2)+'\n')
  const lines = report.tests.map(t=>`Test ${t.id} ${t.pass?'PASS':'FAIL'} — ${t.numbers}`)
  lines.push(`First paint — max lettering drift ${Math.max(...report.firstPaint.map(p=>p.lettering)).toFixed(3)}px; pixel-change share max ${(100*Math.max(...report.firstPaint.map(p=>p.changedShare))).toFixed(3)}%; ${report.firstPaint.length} pairs`, `Renderer — ${report.renderer}`, `Browser errors — ${report.errors.length}`)
  await fs.writeFile(path.join(out,'checks.txt'),lines.join('\n')+'\n')
  lines.forEach(line=>console.log(line))
}
module.exports = { run, settle, measure, pixelBounds, firstPaint, contrast, rgb, delta }
