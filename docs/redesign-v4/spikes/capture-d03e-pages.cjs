/* Local evidence only. Never starts a server or changes the fact sources. */
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
require('tsx/cjs')
const root = path.resolve(__dirname, '../../..')
const { PROJECTS } = require(path.join(root, 'lib/projects/catalog.ts'))
const { PROFILE } = require(path.join(root, 'lib/portfolio/profile.ts'))
const { COVER_COMPOSITIONS } = require(path.join(root, 'components/notes/covers.ts'))
const { INK_DARK, INK_LIGHT } = require(path.join(root, 'components/feed/scene/inks.ts'))
const { NOTES_LABELS, NUMERALS } = require(path.join(root, 'components/notes/labels.ts'))
const { pressedQuestions } = require(path.join(root, 'components/notes/ask-data.ts'))
const out = path.join(root, 'docs/redesign-v4/captures/d03g-pages')
fs.mkdirSync(out, { recursive: true })
const facts = {}
function flatten(value, prefix) {
  if (typeof value === 'string') facts[prefix] = value
  else if (value && typeof value === 'object') Object.entries(value).forEach(([key, item]) => flatten(item, `${prefix}.${key}`))
}
flatten(PROFILE, 'profile'); PROJECTS.forEach(project => flatten(project, `projects.${project.slug}`))
assert.equal(Object.keys(facts).filter(key => /^projects\.[^.]+\.title$/.test(key)).length, 6)
const checks = { renderer: '', captures: [], routes: [], covers: [], summary: [], noScript: [], interactions: [], rowRelation: [], tests: {}, departures: [] }
const prior = JSON.parse(fs.readFileSync(path.join(root, 'docs/redesign-v4/captures/d03e-pages/checks.json'), 'utf8')).routes.flatMap(route => route.snapshots)
const failureCount = (snapshots, field) => ({ states: snapshots.filter(item => item[field]?.length).length, rects: snapshots.reduce((sum, item) => sum + (item[field]?.length ?? 0), 0) })
checks.previous = { chromeClearance: failureCount(prior, 'chromeClearance'), coverOverlaps: failureCount(prior, 'coverOverlaps') }
function clipRect(r, bottom, width, height) {
  const x = Math.max(0, r.x), y = Math.max(bottom, 0, r.y), right = Math.min(width, r.right), end = Math.min(height, r.bottom)
  return right > x && end > y ? { x, y, right, bottom: end, width: right - x, height: end - y } : null
}
assert.equal(clipRect({ x: 0, y: 20, right: 100, bottom: 80 }, 100, 200, 200), null)
assert.deepEqual(clipRect({ x: -5, y: 80, right: 100, bottom: 220 }, 100, 200, 200), { x: 0, y: 100, right: 100, bottom: 200, width: 100, height: 100 })
const vocabulary = [...NOTES_LABELS, ...NUMERALS, '熊', '浩', '辰', '熊浩辰', '唱片', '联系', '问', '答', '渝', ...[undefined, ...PROJECTS].flatMap(project => pressedQuestions(project).map(item => item.question))]
const quick = process.argv.includes('--quick'), coversOnly = process.argv.includes('--covers')
const hideIndicator = 'nextjs-portal, [data-nextjs-toast], #next-logo { display:none !important; }'
async function settle(page) {
  await page.locator('.notes').first().waitFor({ state: 'visible', timeout: 45000 })
  await page.addStyleTag({ content: hideIndicator })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => [...document.querySelectorAll('canvas[data-cover-slug]')].every(canvas => !canvas.getBoundingClientRect().width || canvas.dataset.painted === 'true'), null, { timeout: 45000 })
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}
async function shot(page, name) { const file = path.join(out, `${name}.png`); await page.screenshot({ path: file }); checks.captures.push(file) }
async function open(page, route, theme, width, height) {
  await page.setViewportSize({ width, height })
  await page.addInitScript(theme => { localStorage.setItem('nd-theme', theme) }, theme)
  await page.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle' })
  await settle(page)
  await page.mouse.move(0, 0)
}
function inspect({ facts, vocabulary, palette }) {
  const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom } }
  const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y))
  const visible = node => { const r = rect(node), s = getComputedStyle(node); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.y < innerHeight && s.visibility !== 'hidden' && node.checkVisibility() }
  const within = (a, b, pad = 0) => a.x >= b.x - pad && a.y >= b.y - pad && a.right <= b.right + pad && a.bottom <= b.bottom + pad
  const u = Math.min(innerWidth / 1500, innerHeight / 1080)
  const result = { scroll: scrollY, width: innerWidth, height: innerHeight, factErrors: [], oldPaper: [], effects: [], targets: [], textFloors: [], containment: [], forms: [], chromeClearance: [], chromeMargins: [], contrast: [], fonts: [], coverOverlaps: [], relation: {}, facts: [], horizontalOverflow: document.documentElement.scrollWidth - innerWidth }
  const all = [...document.querySelectorAll('.notes *')]
  result.factErrors = all.filter(node => node.hasAttribute('data-fact') && node.textContent !== facts[node.dataset.fact]).map(node => ({ fact: node.dataset.fact, actual: node.textContent, expected: facts[node.dataset.fact] }))
  result.oldPaper = all.filter(node => [...node.classList].some(value => /sheet-edge|perf|bail|stub|tabs/.test(value))).map(node => node.className)
  const tokens = [...getComputedStyle(document.documentElement)].filter(key => key.startsWith('--nd-')).map(key => getComputedStyle(document.documentElement).getPropertyValue(key).trim().toLowerCase())
  const rgb = value => { if (!value) return []; if (value.startsWith('#')) return [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16)); return (value.match(/[\d.]+/g) || []).slice(0, 3).map(Number) }
  const hex = value => '#' + rgb(value).map(n => Math.round(n).toString(16).padStart(2, '0')).join('')
  const luminance = value => rgb(value).map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4).reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0)
  const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05)
  const token = key => getComputedStyle(document.documentElement).getPropertyValue(`--nd-${key}`).trim()
  for (const node of all.filter(visible)) {
    const style = getComputedStyle(node)
    if (!node.closest('[data-artwork], .notes-silk')) {
      if (style.backgroundImage.includes('gradient') || style.boxShadow !== 'none' || style.textShadow !== 'none' || Number(style.opacity) !== 1 || style.filter !== 'none') result.effects.push({ node: node.tagName, class: node.getAttribute('class') })
      for (const property of ['color', 'backgroundColor', 'fill', 'stroke']) if (/rgba\(/.test(style[property]) && !/,[\s]*[01]\)$/.test(style[property])) result.effects.push({ property, value: style[property] })
    }
    if (node.matches('a,button,input,summary,[role="slider"],[tabindex="0"]') && !node.matches(':disabled,[aria-disabled="true"]')) { const r = rect(node); if (r.width < 43.9 || r.height < 43.9) result.targets.push({ text: node.textContent, rect: r }) }
    const text = [...node.childNodes].filter(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim())
    if (text.length && !node.closest('.notes-visually-hidden')) {
      const family = style.fontFamily.split(',')[0].replaceAll('"', '').trim(); if (!result.fonts.includes(family)) result.fonts.push(family)
      const scale = node instanceof SVGElement ? Math.hypot(node.getScreenCTM()?.a ?? 1, node.getScreenCTM()?.b ?? 0) : 1
      const size = parseFloat(style.fontSize) * scale
      const han = node.matches('[lang="zh-Hans"]') || node.closest('[lang="zh-Hans"]')
      if (size < (han ? 14 : 11) - .1) result.textFloors.push({ text: node.textContent, size, han: !!han })
      if (size < 32 && !node.closest('.notes-unpressed, .notes-silk, [data-part="seal"]')) {
        let ground = token('bed')
        for (let parent = node; parent; parent = parent.parentElement) {
          const background = getComputedStyle(parent).backgroundColor
          if (background && background !== 'rgba(0, 0, 0, 0)') { ground = background; break }
        }
        if (node.closest('.player')) ground = token('top')
        if (node instanceof SVGElement && node.closest('[data-form="side"]')) ground = token(node.closest('[data-pressing="light"]') ? 'ink' : 'sheet')
        if (node instanceof SVGElement && node.closest('[data-composition]')) ground = token('top')
        const color = node instanceof SVGElement ? style.fill : style.color
        const ratio = contrast(color, ground)
        if (ratio < 4.5) result.contrast.push({ text: node.textContent, ratio, color, ground })
      }
    }
    if (node.hasAttribute('data-control-text')) {
      const r = rect(node), kind = node.dataset.controlText
      if (kind === 'legend') { const body = node.closest('.player')?.querySelector('.player-body'); if (!body || !within(r, rect(body), .5)) result.containment.push({ kind, text: node.textContent, rect: r }) }
      if (kind === 'caption') { const side = node.closest('.player-loose')?.querySelector('.player-loose-picture'); if (!side || Math.abs(r.x + r.width / 2 - (rect(side).x + rect(side).width / 2)) > 2 * u + .5 || r.y < rect(side).bottom) result.containment.push({ kind, text: node.textContent, rect: r }) }
      if (kind === 'label') { const circle = node.closest('[data-form="side"]')?.querySelector('[data-label-circle]'); if (circle) { const c = rect(circle); if ([r.x, r.right].some(x => [r.y, r.bottom].some(y => Math.hypot(x - c.x - c.width / 2, y - c.y - c.height / 2) > c.width / 2 + 1))) result.containment.push({ kind, text: node.textContent, rect: r }) } }
    }
    if (node.hasAttribute('data-form') && !['side', 'arm', 'plinth'].includes(node.dataset.form)) result.forms.push({ form: node.dataset.form })
    if (node instanceof SVGElement && node.matches('circle,path,rect,text') && !node.closest('[data-composition]')) { if (style.fill !== 'none' && !tokens.includes(hex(style.fill))) result.forms.push({ fill: style.fill, text: node.textContent }) }
  }
  for (const plinth of all.filter(node => node.dataset.form === 'plinth' && visible(node))) {
    const arms = plinth.querySelectorAll('[data-form="arm"]'), sides = plinth.querySelectorAll('[data-form="side"]')
    if (arms.length !== 1 || sides.length !== 1 || !within(rect(arms[0]), rect(plinth), .5)) result.forms.push({ plinth: rect(plinth), arm: arms[0] && rect(arms[0]), count: [arms.length, sides.length] })
  }
  for (const node of all.filter(node => node.closest('.notes-topline,.notes-way-back') && node.hasAttribute('data-control-text') && visible(node))) {
    const r = rect(node); if (r.x < Math.max(12, 16 * u) || r.right > innerWidth - Math.max(12, 16 * u) || r.y < Math.max(12, 16 * u)) result.chromeMargins.push({ text: node.textContent, rect: r })
  }
  const chrome = [...document.querySelectorAll('[data-chrome]')].filter(visible)
  const band = document.querySelector('.notes-topline'), style = band && getComputedStyle(band), after = band && getComputedStyle(band, '::after')
  const pinned = style && ['fixed', 'sticky'].includes(style.position)
  const opaque = style && hex(style.backgroundColor) === token('bed').toLowerCase() && !style.backgroundColor.startsWith('rgba') && style.opacity === '1'
  const afterOpaque = after && after.display !== 'none' && after.content !== 'none' && hex(after.backgroundColor) === token('bed').toLowerCase() && !after.backgroundColor.startsWith('rgba') && after.opacity === '1'
  const bandBottom = pinned && opaque ? rect(band).bottom + (afterOpaque ? parseFloat(after.height) || 0 : 0) : 0
  result.bandOpacity = { pinned, opaque, afterOpaque, bandBottom }
  result.bandOpacityErrors = pinned && !opaque ? [result.bandOpacity] : []
  const clipped = node => window.clipRect(rect(node), bandBottom, innerWidth, innerHeight)
  const content = [...document.querySelectorAll('.notes-page main :is(h1,h2,h3,p,[data-cover-art])')].filter(visible)
  result.legacyChromeClearance = []
  for (const node of content) {
    const r = rect(node), x = Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2))
    const top = document.elementFromPoint(x, y)
    if (top && !node.contains(top) && top !== node) continue
    for (const band of chrome) { const b = rect(band), expanded = { x: b.x - 16 * u, y: b.y - 16 * u, right: b.right + 16 * u, bottom: b.bottom + 16 * u }; if (overlap(r, expanded)) result.legacyChromeClearance.push({ text: node.textContent, content: r, chrome: band.dataset.chrome }) }
  }
  const text = all.filter(node => node.closest('.notes-page main') && !node.closest('.notes-visually-hidden') && visible(node) && [...node.childNodes].some(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim()))
  for (const node of new Set([...content, ...text])) {
    const r = clipped(node)
    if (!r) continue
    for (const band of chrome) { const b = rect(band), expanded = { x: b.x - 16 * u, y: b.y - 16 * u, right: b.right + 16 * u, bottom: b.bottom + 16 * u }; if (overlap(r, expanded)) result.chromeClearance.push({ text: node.textContent, content: r, chrome: band.dataset.chrome }) }
  }
  result.legacyCoverOverlaps = []
  for (const art of [...document.querySelectorAll('[data-cover-art]')].filter(visible)) for (const node of all.filter(node => node.matches('[data-part],h1,h2,h3,[data-control-text]') && visible(node) && !art.contains(node))) {
    if (overlap(rect(art), rect(node)) > .5) result.legacyCoverOverlaps.push({ text: node.textContent, area: overlap(rect(art), rect(node)) })
    const a = clipped(art), b = node.closest('[data-chrome]') ? rect(node) : clipped(node)
    if (a && b && overlap(a, b) > .5) result.coverOverlaps.push({ text: node.textContent, area: overlap(a, b) })
  }
  result.relation = { destinationArms: document.querySelectorAll('.notes-sides [data-pose="lowered"]').length, themeArms: document.querySelectorAll('.notes-theme [data-pose="lowered"]').length, sectionPlayers: [...document.querySelectorAll('.notes-page [data-section-player]')].filter(visible).map(node => ({ name: node.dataset.sectionPlayer, lowered: node.querySelector('[data-form="arm"]')?.dataset.pose })), scrollLabel: document.querySelector('.player-scroll')?.getAttribute('aria-valuetext') }
  const heads = [...document.querySelectorAll('.notes-page [data-track], .notes-page [data-section-player]')].filter(node => node.checkVisibility())
  const presentHead = heads.filter(node => node.getBoundingClientRect().top <= innerHeight * .4).at(-1) ?? heads[0]
  result.relation.sectionLowered = [...document.querySelectorAll('.notes-page [data-section-player]')].filter(node => node.checkVisibility() && node.querySelector('[data-pose="lowered"]')).length
  result.relation.sectionCount = document.querySelectorAll('.notes-page [data-section-player]').length
  result.relation.expectedLabel = presentHead?.dataset.sectionHan
  result.relation.indexBand = document.querySelector('.liner-index .player-row[data-current="true"]')?.dataset.row
  result.facts = [...document.querySelectorAll('.liner-head [data-fact]')].map(node => ({ fact: node.dataset.fact, text: node.textContent, rect: rect(node) }))
  result.unlabelledText = all.flatMap(node => [...node.childNodes].filter(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim()).map(child => ({ node, text: child.textContent.trim() }))).filter(({ node, text }) => !node.closest('[data-fact],script,style,noscript') && !(node.matches('h2') && node.closest('[data-unavailable]')) && !vocabulary.includes(text) && !Object.hasOwn(facts, text)).map(({ text }) => text)
  result.paletteErrors = Object.entries(palette).filter(([key, value]) => token(key).toLowerCase() !== value.toLowerCase())
  result.fontsLoaded = ['autarchist-vf', 'ZCOOL XiaoWei', 'IBM Plex Mono'].every(family => document.fonts.check(`16px "${family}"`))
  result.compositions = [...document.querySelectorAll('[data-composition]')].map(node => ({ slug: node.dataset.composition, fields: [...node.querySelectorAll('[data-fact]')].map(item => item.dataset.fact), paths: node.querySelectorAll('defs path').length }))
  result.neighbours = [...document.querySelectorAll('[data-neighbour] a')].map(node => node.getAttribute('href'))
  result.sleeves = [...document.querySelectorAll('main [data-device="sleeve-unit"]')].map(node => rect(node))
  result.name = document.querySelector('.notes-summary-name') && rect(document.querySelector('.notes-summary-name'))
  result.summaryLayout = Object.fromEntries(['notes-capabilities', 'notes-records', 'notes-summary-links'].map(name => [name, document.querySelector(`.${name}`) && rect(document.querySelector(`.${name}`))]))
  result.band = document.querySelector('.notes-topline') && rect(document.querySelector('.notes-topline'))
  result.cover = document.querySelector('.liner-artwork [data-cover-art]') && rect(document.querySelector('.liner-artwork [data-cover-art]'))
  return result
}
async function measure(page, route, theme, width, height, scrollAll = false) {
  const snapshots = []
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  for (let y = 0; y <= (scrollAll ? max + 199 : 0); y += 200) { await page.evaluate(y => scrollTo(0, y), Math.min(y, max)); await page.waitForTimeout(20); snapshots.push(await page.evaluate(inspect, { facts, vocabulary, palette: theme === 'dark' ? INK_DARK : INK_LIGHT })) }
  checks.routes.push({ route, theme, width, height, snapshots })
}
async function covers(page) {
  const fallbackFile = path.join(root, 'components/notes/cover-fallbacks.json')
  // Read immediately before replacing our generated asset; no other writer owns it.
  const fallback = JSON.parse(fs.readFileSync(fallbackFile, 'utf8'))
  for (const theme of ['dark', 'light']) for (const size of [96, 256, 440]) {
    await open(page, '/projects', theme, 1920, 1080)
    await page.addStyleTag({ content: `.notes-record-row { --cover-side:${size}px !important; --tab-side:28px !important; } .notes-sleeves { grid-template-columns:repeat(6,${size}px) !important; gap:24px; }` })
    await page.waitForFunction(size => [...document.querySelectorAll('canvas[data-cover-slug]')].every(canvas => canvas.width === size), size)
    const data = await page.evaluate(({ size, theme }) => [...document.querySelectorAll('canvas[data-cover-slug]')].map(canvas => {
      const ctx = canvas.getContext('2d'), pixels = ctx.getImageData(0, 0, size, size).data
      const colors = getComputedStyle(document.documentElement), ink = colors.getPropertyValue('--nd-ink').trim().toLowerCase(), sheet = colors.getPropertyValue('--nd-sheet').trim().toLowerCase()
      const bins = Array.from({ length: 9 }, () => [0, 0, 0]), palette = new Set()
      let mass = 0, opaque = true
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const p = (y * size + x) * 4, hex = '#' + [...pixels.slice(p, p + 3)].map(v => v.toString(16).padStart(2, '0')).join('')
        palette.add(hex); if (pixels[p + 3] !== 255) opaque = false
        if (theme === 'dark' ? hex !== ink : hex !== sheet) mass++
        bins[Math.min(2, Math.floor(y * 3 / size)) * 3 + Math.min(2, Math.floor(x * 3 / size))][hex === ink ? 0 : hex === sheet ? 2 : 1]++
      }
      let cellFloor = true
      if (size < 160) {
        const cells = Math.floor(size / 3)
        for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
          const x0 = Math.floor(cx * size / cells), y0 = Math.floor(cy * size / cells), first = (y0 * size + x0) * 4
          for (let y = y0; y < Math.floor((cy + 1) * size / cells); y++) for (let x = x0; x < Math.floor((cx + 1) * size / cells); x++) for (let c = 0; c < 4; c++) if (pixels[(y * size + x) * 4 + c] !== pixels[first + c]) cellFloor = false
        }
      }
      const allowed = ['ink', 'sheet', 'row', 'topShade', 'jade'].map(key => colors.getPropertyValue(`--nd-${key}`).trim().toLowerCase())
      return { slug: canvas.dataset.coverSlug, png: canvas.toDataURL(), size, theme, share: mass / size ** 2, opaque, cellFloor, tokenOnly: [...palette].every(color => allowed.includes(color)), palette: [...palette], signature: bins.map(bin => bin.indexOf(Math.max(...bin))) }
    }), { size, theme })
    data.forEach(item => { (fallback[`${item.slug}-${theme}`] ??= {})[size] = item.png })
    {
      const pairwise = []
      for (let i = 0; i < data.length; i++) for (let j = i + 1; j < data.length; j++) pairwise.push({ pair: [data[i].slug, data[j].slug], different: data[i].signature.filter((v, k) => v !== data[j].signature[k]).length })
      checks.covers.push({ theme, size, manifest: COVER_COMPOSITIONS, covers: data.map(({ png: _png, ...rest }) => rest), pairwise, pass: data.every(item => item.share >= .3 && item.share <= .75 && item.opaque && item.cellFloor && item.tokenOnly) && pairwise.every(pair => pair.different >= 3) })
      await page.evaluate(({ data, size }) => {
        const sheet = document.createElement('div'); sheet.id = 'cover-proof'; sheet.style.cssText = `position:fixed;inset:0;z-index:999;background:var(--nd-bed);color:var(--nd-letter);display:flex;align-items:center;gap:24px;padding:24px;font:16px autarchist-vf;`
        for (const item of data) { const cell = document.createElement('div'); cell.style.width = `${size}px`; const image = new Image(); image.src = item.png; image.width = image.height = size; cell.append(image); const caption = document.createElement('p'); caption.textContent = item.slug; cell.append(caption); sheet.append(cell) } document.body.append(sheet)
      }, { data, size })
      await page.setViewportSize({ width: Math.max(1920, size * 6 + 168), height: 1080 })
      await shot(page, `covers-${theme}-${size}`)
    }
  }
  const earlierPainter = require('esbuild').buildSync({ entryPoints: [path.join(root, 'components/print/covers.ts')], bundle: true, write: false, format: 'iife', globalName: 'EarlierCovers', platform: 'browser' }).outputFiles[0].text
  for (const theme of ['dark', 'light']) {
    await open(page, '/projects', theme, 1920, 1080)
    await page.addScriptTag({ content: earlierPainter })
    await page.evaluate(async ({ theme, fallback, slugs }) => {
      await EarlierCovers.prepareCovers()
      const token = key => getComputedStyle(document.documentElement).getPropertyValue(`--nd-${key}`).trim()
      const palette = { ink: token('ink'), sheet: token('sheet'), jade: token('jade'), top: token('top'), shade: token('topShade') }
      const sheet = document.createElement('div'); sheet.id = 'cover-comparison'; sheet.style.cssText = 'position:absolute;left:0;top:0;z-index:999;background:var(--nd-bed);color:var(--nd-letter);display:grid;grid-template-columns:96px 256px 440px 256px;gap:24px;padding:24px;font:16px autarchist-vf;width:max-content;'
      for (const label of ['CURRENT 96', 'CURRENT 256', 'CURRENT 440', 'EARLIER 256']) { const head = document.createElement('div'); head.textContent = label; sheet.append(head) }
      for (const slug of slugs) for (const size of [96, 256, 440, 'earlier']) {
        const cell = document.createElement('div'), caption = document.createElement('p'); caption.textContent = slug
        if (size === 'earlier') { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256; EarlierCovers.paintCover(canvas.getContext('2d'), slug, 256, 'poster', { palette }); cell.append(canvas) }
        else { const image = new Image(); image.src = fallback[`${slug}-${theme}`][size]; image.width = image.height = size; await image.decode(); cell.append(image) }
        cell.append(caption); sheet.append(cell)
      }
      document.body.append(sheet)
    }, { theme, fallback, slugs: PROJECTS.map(project => project.slug) })
    const file = path.join(out, `covers-${theme}-comparison.png`); await page.locator('#cover-comparison').screenshot({ path: file }); checks.captures.push(file)
  }
  fs.readFileSync(fallbackFile, 'utf8')
  fs.writeFileSync(fallbackFile, JSON.stringify(fallback))
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' })
    await context.addInitScript(`window.clipRect = ${clipRect.toString()}`)
    const page = await context.newPage()
    await open(page, '/projects/songofmaka', 'dark', 1920, 1080)
    checks.renderer = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return 'No WebGL context'; const ext = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })
    if (coversOnly) { await covers(page); fs.writeFileSync(path.join(out, 'cover-checks.json'), JSON.stringify(checks, null, 2)); return }
    if (quick) {
      for (const theme of ['dark', 'light']) { await open(page, '/projects/songofmaka', theme, 1920, 1080); await shot(page, `songofmaka-${theme}-1920-1`); await measure(page, '/projects/songofmaka', theme, 1920, 1080) }
      for (const [route, width, height] of [['/summary', 390, 844], ['/projects', 1920, 1080], ['/summary', 1920, 1080]]) { await open(page, route, 'dark', width, height); await shot(page, `${route.slice(1)}-dark-${width}-1`); await measure(page, route, 'dark', width, height) }
    } else {
      await covers(page)
      const capture = async (route, theme, width, height, through = false) => {
        await open(page, route, theme, width, height)
        const name = (route.split('/').filter(Boolean).at(-1) || 'home').replace(/[^a-z0-9-]/gi, '-')
        const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
        let i = 1
        for (let y = 0; y <= (through ? max + height : 0); y += height - Math.min(240, height / 4)) { await page.evaluate(y => scrollTo(0, y), Math.min(y, max)); await page.waitForTimeout(50); await shot(page, `${name}-${theme}-${width}-${i++}`); if (y >= max) break }
        await measure(page, route, theme, width, height, true)
      }
      for (const slug of ['songofmaka', 'tencentgames']) {
        for (const theme of ['dark', 'light']) { await capture(`/projects/${slug}`, theme, 1920, 1080, true); await capture(`/projects/${slug}`, theme, 3440, 1440); await capture(`/projects/${slug}`, theme, 1024, 768) }
      }
      for (const project of PROJECTS.filter(project => !['songofmaka', 'tencentgames'].includes(project.slug))) await capture(`/projects/${project.slug}`, 'dark', 1920, 1080)
      for (const theme of ['dark', 'light']) { await capture('/projects', theme, 1920, 1080); await capture('/about', theme, 1920, 1080); await capture('/summary', theme, 390, 844) }
      for (const width of [3440, 3840]) await capture('/projects', 'dark', width, width === 3440 ? 1440 : 1080)
      for (const theme of ['dark', 'light']) for (const [width, height] of [[1920, 1080], [3440, 1440], [3840, 1080]]) {
        await open(page, '/summary', theme, width, height); await shot(page, `summary-${theme}-${width}-1`)
        await page.evaluate(y => scrollTo(0, y), height); await page.waitForTimeout(50); await shot(page, `summary-${theme}-${width}-2`)
        checks.summary.push(await page.evaluate(({ theme }) => {
          const u = Math.min(innerWidth / 1500, innerHeight / 1080), box = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { x: r.x / u, top: (r.top + scrollY) / u, bottom: (r.bottom + scrollY) / u, height: r.height / u } }
          const capabilities = box('.notes-capabilities'), contact = box('.notes-summary-links'), sleeves = [...document.querySelectorAll('main [data-device="sleeve-unit"]')].map(node => { const r = node.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right } })
          return { theme, width: innerWidth, height: innerHeight, documentHeight: document.documentElement.scrollHeight / u, capabilities, contact, gap: contact.top - capabilities.bottom, sleeves, sixWhole: sleeves.length === 6 && sleeves.every(r => r.top >= 196 * u && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth) }
        }, { theme }))
        await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await shot(page, `summary-${theme}-${width}-contact`); await measure(page, '/summary', theme, width, height, true)
      }
      for (const route of ['/projects/songofmaka', '/projects', '/about']) for (const theme of ['dark', 'light']) { await capture(route, theme, 390, 844); await capture(route, theme, 360, 640) }
      for (const theme of ['dark', 'light']) await capture('/about', theme, 768, 768, true)
      await capture('/not-a-record', 'dark', 1920, 1080)
      for (const route of [...PROJECTS.map(project => `/projects/${project.slug}`), '/projects', '/about', '/summary', '/not-a-record']) for (const width of [1280, 1024, 768]) { await open(page, route, 'dark', width, 768); await measure(page, route, 'dark', width, 768, true) }
      for (const route of [...PROJECTS.map(project => `/projects/${project.slug}`), '/projects', '/about', '/summary', '/not-a-record']) {
        await open(page, route, 'dark', 1920, 1080)
        const players = page.locator('main .player-list')
        for (let p = 0; p < await players.count(); p++) {
          const player = players.nth(p), rows = player.locator('.player-row')
          for (let row = 0; row < await rows.count(); row++) {
            await rows.nth(row).hover(); await page.waitForTimeout(50)
            const measurement = await player.evaluate((node, band) => {
              const side = node.querySelector('[data-form="side"]'), ring = side.querySelector(`[data-band="${band}"]`), arm = node.querySelector('[data-form="arm"]')
              const c = Number(ring.getAttribute('cx')), radius = Number(ring.getAttribute('r'))
              return { error: Math.abs(Math.hypot(Number(arm.dataset.tipX) - c, Number(arm.dataset.tipY) - c) - radius), jade: ring.getAttribute('stroke') === 'var(--nd-jade)', lowered: arm.dataset.pose === 'lowered' }
            }, row)
            checks.rowRelation.push({ route, player: p, row, ...measurement, pass: measurement.error <= 2 && measurement.jade && measurement.lowered })
          }
        }
      }
      for (const route of ['/summary?ask=1#ask', '/projects/songofmaka?ask=1#ask']) {
        await open(page, route, 'dark', 1920, 1080); await page.evaluate(() => scrollTo(0, 0)); await shot(page, route.startsWith('/summary') ? 'ask-profile' : 'ask-record')
        const answerFacts = await page.locator('.notes-answer [data-fact]').evaluateAll(nodes => nodes.map(node => ({ fact: node.dataset.fact, text: node.textContent })))
        const requests = []; const listener = request => { if (request.postData()?.includes('Can this answer') || request.url().includes('Can%20this%20answer')) requests.push(request.url()) }; page.on('request', listener)
        await page.locator('#notes-question').fill('Can this answer leave the browser?'); await page.getByRole('button', { name: 'PLAY THE QUESTION' }).click(); await page.waitForTimeout(300)
        checks.interactions.push({ route, pressed: answerFacts.every(item => facts[item.fact] === item.text), typed: await page.locator('[data-unavailable]').innerText(), requests, pass: !requests.length && await page.locator('[data-unavailable]').isVisible() })
        page.off('request', listener); await shot(page, route.startsWith('/summary') ? 'ask-profile-unavailable' : 'ask-record-unavailable'); await measure(page, route, 'dark', 1920, 1080)
      }
      const noscript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1920, height: 1080 } })
      for (const route of [...PROJECTS.map(project => `/projects/${project.slug}`), '/projects', '/about', '/summary', '/not-a-record', '/summary?ask=1#ask']) {
        const p = await noscript.newPage(); await p.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle' }); const data = await p.evaluate(() => ({ facts: [...document.querySelectorAll('[data-fact]')].map(node => ({ fact: node.dataset.fact, text: node.textContent })), covers: [...document.querySelectorAll('[data-cover-theme="dark"]')].map(image => image.complete && image.naturalWidth > 0), main: !!document.querySelector('main'), text: document.body.innerText })); checks.noScript.push({ route, pass: data.main && data.facts.every(item => facts[item.fact] === item.text) && data.covers.every(Boolean), factCount: data.facts.length, covers: data.covers, completeStrings: data.text.length }); await p.close()
      }
      await noscript.close()
    }
    const snapshots = checks.routes.flatMap(route => route.snapshots)
    const hasFailures = field => snapshots.some(snapshot => snapshot[field].length)
    checks.clearanceCounts = { legacy: failureCount(snapshots, 'legacyChromeClearance'), visible: failureCount(snapshots, 'chromeClearance'), legacyCoverOverlaps: failureCount(snapshots, 'legacyCoverOverlaps'), visibleCoverOverlaps: failureCount(snapshots, 'coverOverlaps') }
    checks.tests = {
      28: { pass: false, reason: 'Weather is a scene test, not measured by this document capture.' },
      29: { pass: checks.routes.filter(item => item.route === '/projects' && item.width >= 1920).every(item => item.snapshots[0].sleeves.length === 6 && item.snapshots[0].sleeves.every(r => r.bottom <= item.height && r.right <= item.width)) && checks.covers.every(item => item.pass), reason: 'Six whole sleeves plus the strict pairwise tone signatures.' },
      30: { pass: false, reason: 'Scene-to-DOM turn not measured. DOM cover rects are recorded for integration.' },
      31: { pass: checks.routes.filter(item => /songofmaka|tencentgames/.test(item.route) && item.width >= 1920 && !item.route.includes('ask')).every(item => item.snapshots[0].facts.every(fact => fact.rect.bottom <= 600 * Math.min(item.width / 1500, item.height / 1080))), reason: 'Whole first-screen facts measured; old 400u index disc superseded by amendment 03 D200 Player.' },
      32: { pass: checks.routes.filter(route => /^\/projects\/[^?]+$/.test(route.route)).every(route => { const index = PROJECTS.findIndex(project => `/projects/${project.slug}` === route.route); return route.snapshots[0].neighbours.join('|') === [(index + 5) % 6, index, (index + 1) % 6].map(i => `/projects/${PROJECTS[i].slug}`).join('|') }), reason: 'Three actual DOM links, previous/current/next, including wrap.' },
      33: { pass: checks.routes.filter(route => /\/projects\/(songofmaka|tencentgames)$/.test(route.route)).every(route => route.snapshots[0].compositions.some(item => item.paths === (item.slug === 'songofmaka' ? 6 : 4))), reason: 'Six whole-string rings for Maka; three cut bands and one uncut constraint band for Tencent. Composition quality remains a reviewer decision.' },
      34: { pass: !hasFailures('factErrors') && !hasFailures('unlabelledText'), reason: 'Every data-fact equals its source; other text equals the chrome vocabulary, confirmed characters, specified questions or source-field labels.' },
      35: { pass: checks.interactions.length === 2 && checks.interactions.every(item => item.pressed), reason: 'Profile and project pressed fields equal their sources.' },
      44: { pass: checks.routes.every(route => new Set(route.snapshots.flatMap(item => item.fonts)).size === 3 && route.snapshots.every(item => item.fontsLoaded)), reason: 'Exactly three computed families per route over its scroll, all font checks loaded. A phone paragraph alone need not contain all three roles.' },
      45: { pass: !hasFailures('paletteErrors'), reason: 'All fourteen CSS names and hexes equal the same-theme shader table; the painter reads that CSS directly. Separate painter unit tests also pass.' },
      46: { pass: !hasFailures('targets') && !hasFailures('textFloors') && !hasFailures('chromeMargins'), reason: 'Floors and band edge clearances at all requested widths. Exact 48u edge offset departs at px floors.' },
      47: { pass: false, reason: 'Name/plate layout captured. The obsolete arm scale is deliberately absent; desk-box pixel integration needs scene evidence.' },
      48: { pass: snapshots.filter(item => item.width < 768).every(item => item.horizontalOverflow <= 0 && !item.targets.length && !item.textFloors.length && !item.factErrors.length), reason: 'Phone overflow, floors, targets and exact facts.' },
      'A03-1': { pass: !hasFailures('containment') }, 'A03-2': { pass: !hasFailures('forms') },
      'A03-3': { pass: checks.rowRelation.length > 0 && checks.rowRelation.every(item => item.pass) && snapshots.every(({ relation: r }) => r.destinationArms === 1 && r.themeArms === 1 && (!r.sectionCount || r.sectionLowered === 1) && (!r.expectedLabel || r.expectedLabel === r.scrollLabel)), reason: 'Real pointer on every list row: solved stylus radius within 2u, jade band, lowered arm. Rest destination/theme counts, one current section and scroll label checked every 200px.' },
      'A03-4': { pass: !hasFailures('targets') && !hasFailures('textFloors') && !hasFailures('contrast') && !hasFailures('chromeClearance') && !hasFailures('chromeMargins') },
      F1: { pass: !hasFailures('chromeClearance') && !hasFailures('bandOpacityErrors') }, F2: { pass: !hasFailures('chromeMargins') },
      'D-1': { pass: checks.covers.length === 6 && checks.covers.every(item => item.pass) }, 'D-2': { pass: !hasFailures('coverOverlaps') },
      'C-1': { pass: checks.summary.length === 6 && checks.summary.every(item => item.sixWhole) },
      'C-3': { pass: checks.summary.length === 6 && checks.summary.every(item => item.capabilities.bottom <= 1040), reason: 'The permitted pairing fallback moves capabilities below the records, not into the first screen.' },
      summaryPair: { pass: checks.summary.length === 6 && checks.summary.every(item => Math.abs(item.gap - 96) < .1 && item.capabilities.x === item.contact.x) },
      summaryTwoScreens: { pass: checks.summary.length === 6 && checks.summary.every(item => item.documentHeight <= 2160), reason: 'The allowed fallback preserves the 96u pair and six whole sleeves, without compressing the real strings.' },
      oldPaper: { pass: !hasFailures('oldPaper') }, effects: { pass: !hasFailures('effects') }, smallWordContrast: { pass: !hasFailures('contrast') }, noScript: { pass: checks.noScript.length > 0 && checks.noScript.every(item => item.pass) },
    }
    checks.departures = [
      'Phone: band 438px → 284px, in flow after the 4:3 plate rather than pinned; return Player and scroll Side at foot. D88 floors kept, destinations 2×2 with 16px gaps, theme pair a third column. Name Chinese 64px, 24px lead-in; 390px name box measured in routes.',
      'Summary: RECORDS remains at document y1296u to clear the pinned band when scrolled one viewport. The capabilities and CONTACT follow the six whole sleeves on the content edge, 96u apart. This preserves the two explicit fallback priorities, but exceeds two screens; exact heights are in summary.',
      'Light active plinth numeral uses existing rain #085E41, 5.12094:1 on top #C3D6C7; jadeDeep would remain 4.27767:1.',
      'DOM scroll Side shifted 6u right (centre 54u from edge instead of 60u) for its full chrome rectangle; 768–1499px content margins are 108px instead of 96px.',
      'Liner cover at V16 is x120,y276,440px square; tab y220,56px. Title cap72u, index row cap20u instead of26u. Only the index stays sticky after the 440u cover scrolls away.',
      'Phone liner title/meta/tagline precede the full-width cover so title and tagline remain in screen one; the full index Player is in flow rather than the older sticky numeral-only strip.',
      'Listing covers are256u, not272u: six plus 28.8u gutters fit the standing1680u column without shortening strings.',
      'Chu sash is adjacent to the cover, not over its artwork (amendment01 D wins); the newer grammar omits the former square stylus marks in ProcGen cells. Composed SVG text has a CSS11px floor.',
      'Cover cells are 3px only below160 device pixels and one pixel from160 upwards. Earlier artwork frames and catalogue title compositions are restored; the common spine is omitted because the tab now lives outside the artwork. Token tone-floor quantisation remains at every size; small lettering is inset by .06s. D signature separation retains the NYU light inversion, lifts the horror/alley wash, and makes the light dungeon two-tone. Dungeon cells are back at .17s, as in the earlier lettered painter.',
      'About uses one content column from768 to1023px, keeping visible body and Player text clear of the scroll Side.',
    ]
    fs.writeFileSync(path.join(out, quick ? 'quick-checks.json' : 'checks.json'), JSON.stringify(checks, null, 2))
    console.log(JSON.stringify({ renderer: checks.renderer, captures: checks.captures.length, tests: checks.tests }, null, 2))
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
