/* Evidence, not scoring. Run against the existing localhost:3000 server. */
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { chromium } = require('playwright')
require('tsx/cjs')
const ROOT = path.resolve(__dirname, '../../..')
const OUT = path.join(ROOT, 'docs/redesign-v4/captures/d03-chrome-r1')
const { PROFILE } = require(path.join(ROOT, 'lib/portfolio/profile.ts'))
const { PROJECTS } = require(path.join(ROOT, 'lib/projects/catalog.ts'))
const { INK_DARK, INK_LIGHT } = require(path.join(ROOT, 'components/feed/scene/inks.ts'))
const vocabulary = require(path.join(ROOT, 'components/feed/stage/labels.ts'))
const strings = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []
const facts = [...new Set([...strings(PROFILE), ...strings(PROJECTS)])]
const labels = [...new Set([...strings(vocabulary), '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '问', '答', '渝', '熊浩辰', '熊', '浩', '辰', '晴', '雨', '唱片', '联系', '联', '系'])]
const expected = { dark: INK_DARK, light: INK_LIGHT }
const result = { generated: new Date().toISOString(), url: 'http://localhost:3000/summary', renderer: null, frames: [], crops: [], tests: {}, errors: [], unverified: [] }
if (fs.existsSync(path.join(OUT, 'checks.json'))) {
  const prior = JSON.parse(fs.readFileSync(path.join(OUT, 'checks.json'), 'utf8'))
  result.previousRuns = [...(prior.previousRuns || []), { generated: prior.generated, failedTests: Object.entries(prior.tests).filter(([, value]) => value.pass === false).map(([key]) => key), cropFailures: prior.tests['17']?.fails?.map(c => c.file), errors: prior.errors }]
}
const save = () => fs.writeFileSync(path.join(OUT, 'checks.json'), JSON.stringify(result, null, 2))
const rectInside = (a, b) => a.x >= b.x - .1 && a.y >= b.y - .1 && a.x + a.width <= b.x + b.width + .1 && a.y + a.height <= b.y + b.height + .1
const intersects = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
assert(rectInside({ x: 1, y: 1, width: 2, height: 2 }, { x: 0, y: 0, width: 4, height: 4 }))
assert(!rectInside({ x: -1, y: 0, width: 2, height: 2 }, { x: 0, y: 0, width: 4, height: 4 }))
assert(intersects({ x: 0, y: 0, width: 2, height: 2 }, { x: 1, y: 1, width: 2, height: 2 }))

async function measure(page) {
  return page.evaluate(({ facts, labels, expected }) => {
    const root = document.querySelector('.notes')
    if (!root) return { missing: true, title: document.title, text: document.body.innerText.slice(0, 500) }
    const box = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } }
    const shown = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none'
    const inView = el => { const r = el.getBoundingClientRect(); return shown(el) && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth }
    const textNodes = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode, el = node.parentElement, text = node.textContent.trim()
      if (text && shown(el)) textNodes.push({ el, text })
    }
    const all = [...root.querySelectorAll('*')].filter(shown)
    const styles = all.flatMap(el => {
      const style = getComputedStyle(el), bad = []
      if (['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].some(k => parseFloat(style[k]) !== 0)) bad.push('radius')
      if (style.boxShadow !== 'none' || style.textShadow !== 'none') bad.push('shadow')
      if (style.backdropFilter !== 'none') bad.push('backdrop-filter')
      if (/gradient/.test(style.backgroundImage)) bad.push('gradient')
      if (style.filter !== 'none' && !el.matches('.notes-glyph-copy')) bad.push('filter')
      if (parseFloat(style.opacity) !== 1) bad.push('opacity')
      if (style.textDecorationLine !== 'none') bad.push('text-decoration')
      return bad.length ? [{ node: el.className, bad }] : []
    })
    const contrast = (a, b) => {
      const lum = s => s.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0)
      const x = lum(a), y = lum(b)
      return (Math.max(x, y) + .05) / (Math.min(x, y) + .05)
    }
    const ground = el => { for (let p = el; p; p = p.parentElement) { const c = getComputedStyle(p).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c } return getComputedStyle(document.body).backgroundColor }
    const small = textNodes.filter(({ el }) => !el.closest('[aria-hidden="true"]') && !el.matches('.notes-han, .notes-numeral, .notes-glyph-real') && parseFloat(getComputedStyle(el).fontSize) < 34 * Math.min(innerHeight / 1080, innerWidth / 1500))
    const contrasts = small.map(({ el, text }) => { const css = getComputedStyle(el); return { text, color: css.color, background: ground(el), ratio: contrast(css.color, ground(el)) } })
    const allReading = textNodes.filter(({ el }) => !el.closest('[aria-hidden="true"]') && !el.matches('.notes-han, .notes-numeral, .notes-glyph-real'))
    const readingContrasts = allReading.map(({ el, text }) => { const css = getComputedStyle(el); return { text, color: css.color, background: ground(el), ratio: contrast(css.color, ground(el)) } })
    const factNodes = [...root.querySelectorAll('[data-fact]')].map(el => ({ key: el.dataset.fact, value: el.textContent, equal: facts.includes(el.textContent), transform: getComputedStyle(el).textTransform, tracking: getComputedStyle(el).letterSpacing }))
    const unknownLabels = textNodes.filter(({ el, text }) => !el.closest('[data-fact], [aria-hidden="true"]') && !labels.includes(text)).map(({ text }) => text)
    const families = [...new Set(textNodes.map(({ el }) => getComputedStyle(el).fontFamily.split(',')[0].replaceAll('"', '').trim()))]
    const fontRoles = [
      ['english', '500 32px "autarchist-vf"', 'Alex'],
      ['chinese', `400 34px ${getComputedStyle(root).getPropertyValue('--font-nd-xiaowei')}`, '熊浩辰壹'],
      ['labels', `500 13px ${getComputedStyle(root).getPropertyValue('--font-mono')}`, 'NIGHT'],
    ].map(([role, font, text]) => ({ role, font, check: document.fonts.check(font, text) }))
    const targets = [...root.querySelectorAll('a, button, input, select, textarea')].filter(shown).map(el => ({ label: el.getAttribute('aria-label') || el.textContent.trim(), ...box(el) }))
    const smallText = textNodes.filter(({ el }) => !el.closest('[aria-hidden="true"]')).map(({ el, text }) => ({ text, px: parseFloat(getComputedStyle(el).fontSize) })).filter(t => t.px < 11)
    const devices = all.filter(inView).filter(el => el.hasAttribute('data-device')).map(el => ({ type: el.dataset.device, tag: el.tagName, text: el.textContent.trim().slice(0, 80), ...box(el) }))
    const parts = all.filter(inView).filter(el => el.hasAttribute('data-part')).map(el => ({ type: el.dataset.part, device: el.dataset.device, className: el.className, ...box(el) }))
    const unmarkedChrome = all.filter(el => !el.hasAttribute('data-device') && !el.hasAttribute('data-fact')).map(el => el.tagName + '.' + el.className)
    const tokens = Object.fromEntries(Object.keys(expected).map(k => [k, getComputedStyle(document.documentElement).getPropertyValue(`--nd-${k}`).trim().toUpperCase()]))
    const glyphs = [...root.querySelectorAll('.notes-glyph')].filter(shown).map(el => ({ glyph: el.dataset.silkGlyph, cells: el.dataset.silkCells, realSelectable: getComputedStyle(el.querySelector('.notes-glyph-real')).userSelect !== 'none', bottomMasked: false, ...box(el) }))
    const images = [...root.querySelectorAll('.notes-plate img')].filter(el => shown(el.parentElement)).map(el => ({ src: el.currentSrc, loaded: el.complete && el.naturalWidth > 0, naturalWidth: el.naturalWidth, naturalHeight: el.naturalHeight, ...box(el) }))
    const u = Math.min(innerHeight / 1080, innerWidth / 1500)
    const top = box(root.querySelector('.notes-topline')), foot = box(root.querySelector('.notes-foot'))
    return { theme: document.documentElement.dataset.theme, viewport: { width: innerWidth, height: innerHeight }, scroll: scrollY, u, styles, squareBrackets: textNodes.filter(({ text }) => /[\[\]]/.test(text)).map(({ text }) => text), contrasts, readingContrasts, factNodes, unknownLabels: [...new Set(unknownLabels)], families, fontRoles, loadedFaces: [...document.fonts].filter(f => f.status === 'loaded').map(f => ({ family: f.family, weight: f.weight })), targets, smallText, devices, parts, unmarkedChrome, tokens, glyphs, images, top, foot, scrollWidth: document.documentElement.scrollWidth }
  }, { facts, labels, expected: expected[await page.getAttribute('html', 'data-theme')] })
}

async function cropGrid(page, name, measurement) {
  const regions = await page.locator('.notes-topline,.notes-arm,.notes-capabilities,.notes-record-row,.notes-summary-links,.notes-theme').evaluateAll(nodes => nodes.map(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, className: el.className } }))
  const used = new Set()
  for (const region of regions) {
    for (let y = 0; y + 300 <= 1080; y += 200) for (let x = 0; x + 400 <= 1920; x += 200) {
      const crop = { x, y, width: 400, height: 300 }, key = `${x}-${y}`
      if (used.has(key) || !intersects(region, crop)) continue
      used.add(key)
      const nodes = measurement.devices.filter(d => intersects(d, crop) && ['control', 'pair', 'legend', 'band-row', 'records-index', 'top-line', 'name-block'].includes(d.type))
      const wholeParts = measurement.parts.filter(p => rectInside(p, crop))
      const longLines = measurement.parts.filter(p => p.type === 'groove' && intersects(p, crop) && p.width > 240 * measurement.u + .1 && !['name-block', 'scroll-thumb', 'stylus-leader'].includes(p.device))
      const file = `${name}-crop-${key}.png`
      await page.screenshot({ path: path.join(OUT, file), clip: crop })
      result.crops.push({ file, region: region.className, ...crop, chromeNodes: nodes.length, wholeParts: wholeParts.length, longLines, pass: (!nodes.length || wholeParts.length > 0) && !longLines.length })
    }
  }
}

async function focusCheck(page) {
  await page.keyboard.press('Tab')
  return page.locator('.notes a,.notes button').evaluateAll(nodes => nodes.filter(el => el.getClientRects().length).map(el => {
    el.focus({ preventScroll: true })
    const style = getComputedStyle(el), probe = document.createElement('span')
    probe.style.color = 'var(--nd-jade)'; el.append(probe)
    const jade = getComputedStyle(probe).color; probe.remove()
    return { text: el.textContent.trim(), focusVisible: el.matches(':focus-visible'), outline: style.outline, pass: el.matches(':focus-visible') && style.outlineStyle === 'solid' && parseFloat(style.outlineWidth) >= 1 && style.outlineColor === jade && style.boxShadow === 'none' && parseFloat(style.borderRadius) === 0 }
  }))
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' })
    const page = await context.newPage()
    page.on('pageerror', error => result.errors.push(error.message))
    await page.goto(result.url, { waitUntil: 'networkidle' })
    result.renderer = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return 'WebGL unavailable'; const debug = gl.getExtension('WEBGL_debug_renderer_info'); return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) })
    const sizes = [[1920,1080], [3840,1080], [3440,1440], [1024,768], [390,844], [360,640]]
    for (const [width,height] of sizes) for (const theme of ['dark','light']) {
      await page.setViewportSize({ width, height })
      await page.evaluate(theme => { localStorage.setItem('nd-theme', theme); document.documentElement.dataset.theme = theme; window.scrollTo(0, 0) }, theme)
      await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await document.fonts.ready })
      const name = `summary-${width}x${height}-${theme}`
      const measurement = await measure(page)
      const file = `${name}-first.png`
      await page.screenshot({ path: path.join(OUT, file) })
      const frame = { file, measurement }; result.frames.push(frame); save()
      if (measurement.missing) continue
      if (width === 1920 && theme === 'dark') await cropGrid(page, `${name}-first`, measurement)
      if (width === 1920 || width === 3840) {
        for (const [state, selector] of [['records', '#records'], ['capabilities', '.notes-capabilities'], ['links', '.notes-summary-links']]) {
          await page.locator(selector).evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 80))
          const m = await measure(page), file = `${name}-${state}.png`
          await page.screenshot({ path: path.join(OUT, file) }); result.frames.push({ file, measurement: m })
          if (width === 1920 && theme === 'dark') await cropGrid(page, `${name}-${state}`, m)
        }
      }
    }
    await page.setViewportSize({ width: 1920, height: 1080 })
    for (const theme of ['dark','light']) {
      await page.evaluate(theme => { document.documentElement.dataset.theme = theme; window.scrollTo(0,0) }, theme)
      result.tests[`19-${theme}`] = await focusCheck(page)
      await page.locator('a[href="#contact"]').click()
      await page.waitForSelector('[aria-modal="true"]')
      const measurement = await measure(page), file = `insert-card-${theme}.png`
      await page.screenshot({ path: path.join(OUT,file) }); result.frames.push({ file, measurement })
      const focused = await page.evaluate(() => document.querySelector('#contact').contains(document.activeElement))
      await page.keyboard.press('Escape'); await page.waitForSelector('.notes:not([data-contact-open])')
      await page.locator('a[href="#contact"]').click(); await page.waitForSelector('[aria-modal="true"]')
      await page.goBack(); await page.waitForSelector('.notes:not([data-contact-open])')
      result.tests[`contact-${theme}`] = { focusInside: focused, escapeCloses: true, browserBackCloses: true }
    }
    await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; window.scrollTo(0,0) })
    await page.keyboard.press('t')
    const themeChanges = await page.getAttribute('html','data-theme') === 'light'
    await page.reload({ waitUntil: 'networkidle' })
    result.tests.theme = { keyT: themeChanges, persistence: await page.getAttribute('html','data-theme') === 'light', firstVisit: [] }
    for (const colorScheme of ['dark', 'light']) {
      const fresh = await browser.newContext({ colorScheme })
      const visit = await fresh.newPage(); await visit.goto(result.url, { waitUntil: 'networkidle' })
      result.tests.theme.firstVisit.push({ prefers: colorScheme, actual: await visit.getAttribute('html', 'data-theme'), pass: await visit.getAttribute('html', 'data-theme') === colorScheme })
      await fresh.close()
    }
    const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
    const nojs = await plain.newPage(); await nojs.goto(`${result.url}#contact`, { waitUntil: 'networkidle' })
    result.tests.noScript = { contactSection: await nojs.locator('section#contact').isVisible(), facts: await nojs.locator('[data-fact]').count() }
    await plain.close()
    const measures = result.frames.map(f => f.measurement).filter(m => !m.missing)
    const flat = key => measures.flatMap(m => m[key] || [])
    const factDiff = execFileSync('git',['diff','main','--','lib/projects/catalog.ts','lib/portfolio/profile.ts'],{cwd:ROOT,encoding:'utf8'})
    const coverSource = fs.readFileSync(path.join(ROOT,'components/print/covers.ts'),'utf8')
    const baseMatch = coverSource.match(/const BASE = (\{[^\n]+\})/)
    const coverBase = baseMatch ? Object.fromEntries([...baseMatch[1].matchAll(/(\w+): '(#[0-9A-Fa-f]{6})'/g)].map(m=>[m[1],m[2].toUpperCase()])) : null
    const palettes = measures.map(m => ({theme:m.theme, mismatches:Object.keys(expected[m.theme]).filter(k => m.tokens[k] !== expected[m.theme][k].toUpperCase())}))
    const coverParity = ['dark','light'].map(theme => ({theme, mismatches:Object.keys(expected[theme]).filter(k => coverBase?.[k === 'topShade' ? 'shade' : k] !== expected[theme][k].toUpperCase())}))
    const cropFails = result.crops.filter(c => !c.pass)
    result.tests['17'] = { pass: result.crops.length > 0 && cropFails.length === 0 && !flat('unmarkedChrome').length, crops: result.crops.length, fails: cropFails, unmarkedChrome: [...new Set(flat('unmarkedChrome'))] }
    result.tests['18'] = { pass: !flat('styles').length && !flat('squareBrackets').length, styles: flat('styles'), squareBrackets: flat('squareBrackets') }
    result.tests['19'] = { pass: ['dark','light'].every(t => result.tests[`19-${t}`].every(c => c.pass)), detail: ['19-dark','19-light'] }
    result.tests['20'] = { pass: false, geometry: flat('glyphs'), reason: 'Cell masks and selectable real copies measured; four disconnected 熊 dot blobs require pixel/visual validation, not inferred from CSS.' }
    result.tests['21'] = { pass: false, summaryRects: measures.map(m => ({ viewport:m.viewport, top:m.top })), reason: 'Other routes still use the previous chrome in rollout pass 1; cross-route equality not established.' }
    result.tests['34'] = { pass: flat('factNodes').every(f => f.equal && f.transform === 'none' && ['normal','0px'].includes(f.tracking)) && !flat('unknownLabels').length && !factDiff, factFailures: flat('factNodes').filter(f => !f.equal || f.transform !== 'none' || !['normal','0px'].includes(f.tracking)), unknownLabels: [...new Set(flat('unknownLabels'))], canonicalDiffEmpty: !factDiff }
    result.tests['44'] = { pass: measures.length > 0 && measures.every(m => m.families.length === 3 && m.fontRoles.every(f => f.check)), fonts: measures.map(m => ({theme:m.theme,viewport:m.viewport,families:m.families,checks:m.fontRoles,loadedFaces:m.loadedFaces})), scope: 'Summary and insert card only; other routes and scene canvas not certified.' }
    result.tests['45'] = { pass: palettes.every(p => !p.mismatches.length) && coverParity.every(p => !p.mismatches.length), cssVersusShader: palettes, coverPainter: coverParity, coverBase }
    const targetFails = flat('targets').filter(t => t.width < 43.9 || t.height < 43.9)
    const marginFails = measures.filter(m => { const side = m.viewport.width < 768 ? 20 : 48*m.u; return Math.abs(m.top.x-side)>.6 || Math.abs(m.viewport.width-m.top.x-m.top.width-side)>.6 })
    result.tests['46'] = { pass: !targetFails.length && !flat('smallText').length && !marginFails.length, targets:targetFails, smallText:flat('smallText'), margins:marginFails.map(m=>({viewport:m.viewport,top:m.top})), foot: '40u desktop / 40px phone bottom padding measured by CSS; document footer is not pinned to viewport.' }
    result.tests.contrast = { pass: flat('readingContrasts').every(c=>c.ratio>=4.5), minimum: Math.min(...flat('readingContrasts').map(c=>c.ratio)), failures: flat('readingContrasts').filter(c=>c.ratio<4.5) }
    result.tests['47'] = { pass: false, imagesAvailable: flat('images').length > 0 && flat('images').every(i=>i.loaded), plates:flat('images'), reason:'Image availability measured. Rendered desk bounds require the scene engineer’s plate manifest; not inferred from image bounds.' }
    result.tests['48'] = { pass: measures.filter(m=>m.viewport.width<768).every(m=>m.scrollWidth<=m.viewport.width), phones:measures.filter(m=>m.viewport.width<768).map(m=>({viewport:m.viewport,scrollWidth:m.scrollWidth})), scope:'Summary; other routes not yet rebuilt.' }
    if (measures.length !== result.frames.length) result.errors.push('Some requested frames contain no summary component.')
    result.unverified.push('Visual judgment remains with the reviewer.', 'Cross-route tests 21, 44, 46, 48 are not certified in this first-page pass.', 'The name stays Alex Xiong, exactly as the canonical profile, rather than re-casing the fact to ALEX XIONG.')
    await page.setViewportSize({width:1600,height:1200})
    await page.setContent(`<html><body style="margin:0;background:#0A1310;display:grid;grid-template-columns:repeat(4,400px)">${result.crops.map(c=>`<img width="400" height="300" src="data:image/png;base64,${fs.readFileSync(path.join(OUT,c.file)).toString('base64')}">`).join('')}</body></html>`)
    await page.screenshot({path:path.join(OUT,'crop-grid.png'),fullPage:true})
  } catch (error) { result.errors.push(error.stack || String(error)) }
  finally { save(); await browser.close() }
  console.log(JSON.stringify({out:OUT,renderer:result.renderer,frames:result.frames.length,crops:result.crops.length,tests:Object.fromEntries(Object.entries(result.tests).filter(([,v])=>typeof v.pass==='boolean').map(([k,v])=>[k,v.pass])),errors:result.errors},null,2))
  if (result.errors.length) process.exitCode=1
}
main()
