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
// --r3fix: amendment 04 sections 1 and 2 on the DOM pages (see r3fix() below); writes captures/r3fix-pages.
const r3fixMode = process.argv.includes('--r3fix'), r6Mode = process.argv.includes('--r6')
const out = path.join(root, 'docs/redesign-v4/captures', r6Mode ? 'r6-pages' : r3fixMode ? 'r3fix-pages' : 'd03g-pages')
fs.mkdirSync(out, { recursive: true })
const facts = {}
function flatten(value, prefix) {
  if (typeof value === 'string') facts[prefix] = value
  else if (value && typeof value === 'object') Object.entries(value).forEach(([key, item]) => flatten(item, `${prefix}.${key}`))
}
flatten(PROFILE, 'profile'); PROJECTS.forEach(project => flatten(project, `projects.${project.slug}`))
assert.equal(Object.keys(facts).filter(key => /^projects\.[^.]+\.title$/.test(key)).length, 6)
const checks = { renderer: '', captures: [], routes: [], covers: [], summary: [], noScript: [], interactions: [], rowRelation: [], tests: {}, departures: [] }
const prior = r6Mode ? [] : JSON.parse(fs.readFileSync(path.join(root, 'docs/redesign-v4/captures/d03e-pages/checks.json'), 'utf8')).routes.flatMap(route => route.snapshots)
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
  result.neighbours = [...document.querySelectorAll('.liner-foot [data-neighbour] a')].map(node => node.getAttribute('href'))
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
// ── --r3fix: amendment 04 §1 (words never leave their record) and §2 (the project page) ──────────
const sharp = require('sharp')
/** In the page: every control's text, the marks a window may hold, the legends, the rules. */
function a04Scan() {
  const u = Math.min(innerWidth / 1500, innerHeight / 1080)
  const band = document.querySelector('.notes-topline'), bandStyle = band && getComputedStyle(band), after = band && getComputedStyle(band, '::after')
  const bandBottom = band && bandStyle.position === 'fixed' ? band.getBoundingClientRect().bottom + (after.content !== 'none' ? parseFloat(after.height) || 0 : 0) : 0
  const chrome = node => !!node.closest('.notes-topline, .notes-way-back, .notes-scroll, .notes-contact')
  const shown = node => node.checkVisibility({ visibilityProperty: true })
  // What the band covers is not on screen.
  const clip = (r, node) => { const y = chrome(node) ? r.y : Math.max(r.y, bandBottom), x = Math.max(0, r.x), right = Math.min(innerWidth, r.right), bottom = Math.min(innerHeight, r.bottom); return right - x > 0 && bottom - y > 0 ? { x, y, right, bottom, width: right - x, height: bottom - y } : null }
  const rectOf = node => clip(node.getBoundingClientRect(), node)
  const textRects = node => { const range = document.createRange(); range.selectNodeContents(node); return [...range.getClientRects()].map(r => clip(r, node.parentElement)).filter(Boolean) }
  const kindOf = node => node.closest('.player-scroll') ? 'scroll-side' : node.closest('[data-form="side"]') ? 'label' : node.closest('[data-control-text="caption"]') ? 'caption' : node.closest('.player-legends') ? 'legend' : node.closest('.notes-band') ? 'numbered-row' : node.closest('.notes-record-row, .liner-artwork summary') ? 'sleeve-unit' : node.closest('.notes-answer, p') ? 'link-in-running-text' : 'bare'
  const controlText = []
  const walker = document.createTreeWalker(document.querySelector('.notes'), NodeFilter.SHOW_TEXT)
  for (let text; (text = walker.nextNode());) {
    const parent = text.parentElement
    if (!text.textContent.trim() || !shown(parent) || parent.closest('.notes-visually-hidden, script, style, noscript')) continue
    if (!parent.closest('a[href], button, summary, input, [role="slider"], [data-control-text], .player-row')) continue
    // A numeral is the mark a window may hold whole, not a control's words.
    if (parent.closest('[data-part="numeral"], .player-number, .notes-tab')) continue
    for (const r of textRects(text)) controlText.push({ ...r, kind: kindOf(parent), text: text.textContent.trim().slice(0, 48) })
  }
  const plinths = [...document.querySelectorAll('[data-form="plinth"]')].filter(shown).map(node => {
    const r = rectOf(node); if (!r) return null
    const player = node.closest('.player'), arm = node.querySelector('[data-form="arm"]'), side = node.querySelector('[data-form="side"]')
    const glyphs = [...player.querySelectorAll('.player-legends [data-control-text="legend"]')].filter(shown).flatMap(legend => { const out = [], w = document.createTreeWalker(legend, NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) if (t.textContent.trim()) out.push(...textRects(t).map(g => ({ ...g, text: t.textContent.trim().slice(0, 32) }))); return out })
    return { ...r, arm: rectOf(arm), side: rectOf(side), glyphs }
  }).filter(Boolean)
  const sides = [...document.querySelectorAll('[data-form="side"]')].filter(shown).map(node => { const vinyl = node.querySelector('.player-vinyl').getBoundingClientRect(); return { cx: vinyl.x + vinyl.width / 2, cy: vinyl.y + vinyl.height / 2, r: vinyl.width / 2, top: chrome(node) ? 0 : bandBottom } })
  const arms = [...document.querySelectorAll('[data-form="arm"]')].filter(shown).map(node => { const m = node.getScreenCTM(), tip = node.querySelector('[data-stylus]').getBoundingClientRect(); return { x0: m.a * 32 + m.c * 22 + m.e, y0: m.b * 32 + m.d * 22 + m.f, x1: tip.x + tip.width / 2, y1: tip.y + tip.height / 2, top: chrome(node) ? 0 : bandBottom } })
  const numerals = [...document.querySelectorAll('[data-part="numeral"], .player-number, .notes-tab')].filter(shown).map(rectOf).filter(r => r && r.height > 8)
  const token = key => getComputedStyle(document.documentElement).getPropertyValue(`--nd-${key}`).trim()
  // Each rule with the line it underlines: the line's text rects and its ink colours.
  const lineOf = nodes => { const rects = [], colours = new Set(); for (const node of nodes) { const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) if (t.textContent.trim() && shown(t.parentElement)) { rects.push(...textRects(t)); colours.add(getComputedStyle(t.parentElement).color) } } return rects.length ? { x: Math.min(...rects.map(r => r.x)), y: Math.min(...rects.map(r => r.y)), right: Math.max(...rects.map(r => r.right)), bottom: Math.max(...rects.map(r => r.bottom)), colours: [...colours] } : null }
  const rules = []
  const add = (name, ruleRect, nodes) => { const line = lineOf(nodes); if (ruleRect && line) rules.push({ name, rule: ruleRect, line }) }
  document.querySelectorAll('.player-title-rule').forEach(rule => { if (shown(rule)) add(`head: ${rule.previousElementSibling.textContent}`, rectOf(rule), [rule.previousElementSibling]) })
  document.querySelectorAll('.liner-title-block > .notes-title-rule').forEach(rule => { if (shown(rule)) add('project title and seal', rectOf(rule), [rule.previousElementSibling]) })
  document.querySelectorAll('.notes-ask h1 > .notes-title-rule').forEach(rule => { if (shown(rule)) add('ASK', rectOf(rule), [rule.parentElement]) })
  document.querySelectorAll('.notes-document-frame .notes-name').forEach(name => { if (!shown(name)) return; const r = name.getBoundingClientRect(), pseudo = getComputedStyle(name, '::after'), h = parseFloat(pseudo.height); add('name (header b)', clip({ x: r.x, y: r.bottom - h, right: r.right, bottom: r.bottom }, name), [name]) })
  const dividers = [...document.querySelectorAll('.notes hr, .notes-title-rule, .player-title-rule')].filter(shown).length
  return { u, bandBottom, width: innerWidth, height: innerHeight, controlText, plinths, sides, arms, numerals, rules, dividers, tokens: { top: token('top'), topShade: token('topShade'), bed: token('bed'), jade: token('jade') } }
}
const rgbOf = value => value.startsWith('#') ? [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16)) : value.match(/[\d.]+/g).slice(0, 3).map(Number)
/** Tests 1 to 3 of amendment 04 §1 on one frame's pixels and its scan. */
function a04Section1(frame, scan) {
  const { data, width, height } = frame, u = scan.u
  const top = rgbOf(scan.tokens.top), axis = rgbOf(scan.tokens.topShade).map((v, i) => v - top[i]), len2 = axis.reduce((sum, v) => sum + v * v, 0)
  const pixel = (x, y) => { const i = (y * width + x) * 3; return [data[i], data[i + 1], data[i + 2]] }
  // An arc pixel is topShade (or its antialiased half) inside a plinth, away from the outline, the Side, the Arm and the glyphs.
  const arcAt = (x, y) => { const d = pixel(x, y).map((v, i) => v - top[i]), t = (d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2]) / len2; return t >= .5 && t <= 1.3 && Math.hypot(...d.map((v, i) => v - t * axis[i])) < 14 }
  const inside = (x, y, r, pad = 0) => r && x >= r.x - pad && x < r.right + pad && y >= r.y - pad && y < r.bottom + pad
  const arc = new Uint8Array(width * height)
  for (const p of scan.plinths) for (let y = Math.ceil(p.y + 3); y < p.bottom - 3; y++) for (let x = Math.ceil(p.x + 3); x < p.right - 3; x++) {
    if (inside(x, y, p.side, 3) || inside(x, y, p.arm, 2) || p.glyphs.some(g => inside(x, y, g, 1))) continue
    if (arcAt(x, y)) arc[y * width + x] = 1
  }
  const sat = new Int32Array((width + 1) * (height + 1))
  for (let y = 0; y < height; y++) for (let x = 0, row = 0; x < width; x++) { row += arc[y * width + x]; sat[(y + 1) * (width + 1) + x + 1] = sat[y * (width + 1) + x + 1] + row }
  const arcPixels = (x0, y0, x1, y1) => { const a = Math.max(0, Math.floor(x0)), b = Math.max(0, Math.floor(y0)), c = Math.min(width, Math.ceil(x1)), d = Math.min(height, Math.ceil(y1)); return c > a && d > b ? sat[d * (width + 1) + c] - sat[b * (width + 1) + c] - sat[d * (width + 1) + a] + sat[b * (width + 1) + a] : 0 }
  // Test 1: a 400 x 300 window stepped 20u.
  const step = Math.round(20 * u), kinds = {}, examples = {}
  let holding = 0, failing = 0
  for (let y = 0; y + 300 <= height; y += step) for (let x = 0; x + 400 <= width; x += step) {
    const held = scan.controlText.filter(t => Math.min(t.right, x + 400) - Math.max(t.x, x) >= 16 * u && Math.min(t.bottom, y + 300) - Math.max(t.y, y) >= Math.min(8 * u, t.height))
    if (!held.length) continue
    holding++
    // 24u of a 1.5u arc is 36 square units of topShade.
    if (arcPixels(x, y, x + 400, y + 300) >= 36 * u * u || scan.numerals.some(n => n.x >= x && n.right <= x + 400 && n.y >= y && n.bottom <= y + 300)) continue
    const rim = scan.sides.some(s => { let n = 0; for (let k = 0; k < 720; k++) { const px = s.cx + s.r * Math.cos(k * Math.PI / 360), py = s.cy + s.r * Math.sin(k * Math.PI / 360); if (px >= x && px < x + 400 && py >= Math.max(y, s.top) && py < y + 300) n++ } return n * s.r * Math.PI / 360 >= 24 * u })
    const arm = scan.arms.some(a => { let n = 0; for (let k = 0; k <= 100; k++) { const px = a.x0 + (a.x1 - a.x0) * k / 100, py = a.y0 + (a.y1 - a.y0) * k / 100; if (px >= x && px < x + 400 && py >= Math.max(y, a.top) && py < y + 300) n++ } return n * Math.hypot(a.x1 - a.x0, a.y1 - a.y0) / 100 >= 24 * u })
    if (rim || arm) continue
    failing++
    for (const t of held) { kinds[t.kind] = (kinds[t.kind] ?? 0) + 1; examples[`${t.kind}: ${t.text}`] ??= { x, y } }
  }
  // Test 2: nothing of an arc within 8u of a legend's glyph box.
  const near = []
  for (const p of scan.plinths) for (const g of p.glyphs) {
    let count = 0
    for (let y = Math.max(Math.ceil(p.y + 3), Math.floor(g.y - 8 * u)); y < Math.min(p.bottom - 3, g.bottom + 8 * u); y++) for (let x = Math.max(Math.ceil(p.x + 3), Math.floor(g.x - 8 * u)); x < Math.min(p.right - 3, g.right + 8 * u); x++) count += arc[y * width + x]
    if (count) near.push({ text: g.text, arcPixels: count })
  }
  // Test 3: the rule's width against the ink of its line, both read from the pixels.
  const jade = rgbOf(scan.tokens.jade), close = (a, b, d) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < d
  const rules = scan.rules.map(({ name, rule, line }) => {
    const y = Math.min(height - 1, Math.round((rule.y + rule.bottom) / 2)), colours = line.colours.map(rgbOf)
    // Half coverage counts: a pixel is ink (or rule) when it is nearer that colour than the ground beside the line.
    const ground = pixel(Math.max(0, Math.floor(line.x - 24)), Math.round((line.y + line.bottom) / 2)), nearer = (p, c) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < Math.hypot(p[0] - ground[0], p[1] - ground[1], p[2] - ground[2])
    let r0 = Infinity, r1 = -Infinity, i0 = Infinity, i1 = -Infinity
    for (let x = Math.max(0, Math.floor(rule.x - 40)); x < Math.min(width, rule.right + 40); x++) if (close(pixel(x, y), jade, 120) && nearer(pixel(x, y), jade)) { r0 = Math.min(r0, x); r1 = Math.max(r1, x) }
    // From 30% down the line box: clear of the Chinese name's feet above the Latin name, and every extreme of the line's ink is below it.
    for (let yy = Math.max(0, Math.floor(line.y + .3 * (line.bottom - line.y))); yy < Math.min(height, line.bottom, rule.y - 1); yy++) for (let x = Math.max(0, Math.floor(line.x - 30)); x < Math.min(width, line.right + 30); x++) if (colours.some(c => close(pixel(x, yy), c, 160) && nearer(pixel(x, yy), c))) { i0 = Math.min(i0, x); i1 = Math.max(i1, x) }
    const ruleWidth = r1 - r0 + 1, inkWidth = i1 - i0 + 1
    return { name, ruleWidth, inkWidth, difference: ruleWidth - inkWidth, leftOffset: r0 - i0, rightOffset: r1 - i1, pass: Math.abs(ruleWidth - inkWidth) <= 2 * u }
  })
  return {
    test1: { pass: failing === 0, windowsHoldingControlText: holding, failingWindows: failing, failingByKind: kinds, examples },
    test2: { pass: near.length === 0, legendsChecked: scan.plinths.reduce((sum, p) => sum + p.glyphs.length, 0), arcWithin8u: near },
    test3: { pass: rules.every(rule => rule.pass), rules, jadeRulesAndOtherDividers: scan.dividers },
    bareControls: [...new Set(scan.controlText.filter(t => ['bare', 'link-in-running-text'].includes(t.kind)).map(t => `${t.kind}: ${t.text}`))],
  }
}
/** In the page: amendment 04 §2 on a project page. */
function a04Project({ slug, project, titles, slugs }) {
  const u = Math.min(innerWidth / 1500, innerHeight / 1080), main = document.querySelector('main.liner')
  const band = document.querySelector('.notes-topline').getBoundingClientRect().bottom
  const whole = node => { const r = node.getBoundingClientRect(); return r.width > 0 && r.y >= band && r.bottom <= innerHeight && r.x >= 0 && r.right <= innerWidth }
  const first = document.querySelector('.liner-neighbours-first'), index = slugs.indexOf(slug), expected = [(index + slugs.length - 1) % slugs.length, index, (index + 1) % slugs.length]
  const group = [...first.querySelectorAll('[data-neighbour]')].map((node, i) => { const link = node.querySelector('a'), caption = node.querySelector('[data-control-text="caption"]'), picture = node.querySelector('.player-loose-picture').getBoundingClientRect(); return { caption: caption.textContent, captionIsTitle: caption.textContent === titles[expected[i]], href: link.getAttribute('href'), linksToProject: link.getAttribute('href') === `/projects/${slugs[expected[i]]}`, whole: whole(link) && whole(caption), diameterU: picture.width / u, centreU: (picture.x + picture.width / 2) / u, topU: picture.y / u } })
  const cover = document.querySelector('.liner-artwork [data-cover-art]').getBoundingClientRect(), indexTop = document.querySelector('.liner-index').getBoundingClientRect().top, groupBottom = Math.max(...[...first.querySelectorAll('.player-loose')].map(node => node.getBoundingClientRect().bottom))
  // Rotated or curved text anywhere in main.
  const turned = []
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
  for (let text; (text = walker.nextNode());) {
    if (!text.textContent.trim()) continue
    for (let node = text.parentElement; node && node !== main.parentElement; node = node.parentElement) {
      const style = getComputedStyle(node), matrix = node instanceof SVGGraphicsElement ? node.getScreenCTM() : style.transform !== 'none' ? new DOMMatrix(style.transform) : null
      if (matrix && Math.abs(matrix.b) > 1e-6 || style.rotate && style.rotate !== 'none' || !/^horizontal/.test(style.writingMode) || node.tagName.toLowerCase() === 'textpath') { turned.push(text.textContent.trim().slice(0, 40)); break }
    }
  }
  const rows = {}
  for (const field of ['constraints', 'contributions', 'outcomes', 'tools', 'skills']) {
    const shown = [...main.querySelectorAll(`.liner-body [data-fact^="projects.${slug}.${field}."]`)].map(node => node.textContent)
    rows[field] = { count: shown.length, equalInOrder: JSON.stringify(shown) === JSON.stringify(project[field] ?? []) }
  }
  const row = main.querySelector('.liner-rows li'), rowStyle = row && getComputedStyle(row), list = row && getComputedStyle(row.parentElement)
  const fold = document.querySelector('#element'), art = fold.querySelector('canvas'), string = fold.querySelector('.liner-gatefold-string'), f = fold.getBoundingClientRect(), a = art.getBoundingClientRect(), s = string.getBoundingClientRect(), style = getComputedStyle(string)
  const lines = Math.round(s.height / parseFloat(style.lineHeight)), long = string.hasAttribute('data-long'), capU = parseFloat(style.fontSize) * .69 / u, weight = style.fontWeight
  // The getComputedStyle object is live: read everything before trying the string at cap 34u.
  string.removeAttribute('data-long'); const linesAtCap34 = Math.round(string.getBoundingClientRect().height / parseFloat(style.lineHeight)); if (long) string.setAttribute('data-long', '')
  return {
    neighbours: { group, underCoverU: (group[0].topU * u - cover.bottom) / u, centresApartU: [group[1].centreU - group[0].centreU, group[2].centreU - group[1].centreU], indexFollowsU: (indexTop - groupBottom) / u, pass: group.length === 3 && group.every(item => item.whole && item.captionIsTitle && item.linksToProject), footGroupStays: document.querySelectorAll('.liner-foot [data-neighbour] a').length === 3 },
    text: { textPaths: main.querySelectorAll('textPath').length, turned, rows, rowMeasure: row && { fontU: parseFloat(rowStyle.fontSize) / u, lineU: parseFloat(rowStyle.lineHeight) / u, gapU: parseFloat(list.rowGap) / u, widthU: row.getBoundingClientRect().width / u, marker: rowStyle.listStyleType }, pass: !main.querySelectorAll('textPath').length && !turned.length && Object.values(rows).every(item => item.equalInOrder) },
    gatefold: { widthU: f.width / u, heightU: f.height / u, apertureU: [a.width / u, a.height / u], gapU: (s.x - a.right) / u, top: f.y, bottom: f.bottom, band, wholeUnderBand: f.y >= band && f.bottom <= innerHeight, heads: fold.closest('[data-track]')?.querySelector('h2')?.textContent, string: string.textContent, stringInCatalogue: string.textContent === project.outcomes[0], capU, weight, lines, linesAtCap34, capRuleHeld: Math.abs(capU - (linesAtCap34 > 4 ? 26 : 34)) < .5, png: art.toDataURL() },
  }
}
async function r3fix(browser, page) {
  const report = { model: 'see the final report', renderer: checks.renderer, captures: [], section1: [], section2: {}, apertures: {}, standing: {}, notes: [] }
  const frame = async name => { const file = path.join(out, `${name}.png`), buffer = await page.screenshot({ path: file }); report.captures.push(`${name}.png`); const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { file, data, width: info.width, height: info.height } }
  const standing = []
  const palette = theme => theme === 'dark' ? INK_DARK : INK_LIGHT
  // The earlier probe asks each family for a space; ZCOOL XiaoWei's Latin subset is never fetched, so it reads false though the characters shown are loaded. Both are recorded.
  const usedFaces = () => [['autarchist-vf', 'A'], ['ZCOOL XiaoWei', '唱'], ['IBM Plex Mono', 'A']].every(([family, sample]) => document.fonts.check(`16px "${family}"`, sample))
  const snap = async (state, theme) => standing.push({ state, theme, ...await page.evaluate(inspect, { facts, vocabulary, palette: palette(theme) }), facesForShownCharacters: await page.evaluate(usedFaces) })
  const section1 = async (state, theme, shot) => { const result = a04Section1(shot, await page.evaluate(a04Scan)); report.section1.push({ state, theme, ...result }) }
  const toTrack = async () => { await page.evaluate(() => { const track = document.querySelector('#element').closest('[data-track]'), band = document.querySelector('.notes-topline').getBoundingClientRect().bottom; scrollTo(0, track.getBoundingClientRect().top + scrollY - band - 40) }); await page.waitForTimeout(150) }
  const cropSheet = async (name, shot) => {
    const steps = (size, span) => { const list = []; for (let v = 0; v + span < size; v += 200) list.push(v); list.push(Math.max(0, size - span)); return list }
    const layers = [], gap = 8, cols = 8; let i = 0
    for (const y of steps(shot.height, 300)) for (const x of steps(shot.width, 400)) {
      const left = gap + (i % cols) * (400 + gap), top = gap + Math.floor(i / cols) * (300 + gap); i++
      layers.push({ input: await sharp(shot.file).extract({ left: x, top: y, width: 400, height: 300 }).png().toBuffer(), left, top })
      const label = `x ${x} y ${y}`, w = Math.ceil(label.length * 8 + 16)
      layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="25"><rect width="${w}" height="25" fill="#E9E5D6"/><text x="8" y="16" font-family="Consolas, 'Courier New', monospace" font-size="13" fill="#13251E">${label}</text></svg>`), left, top })
    }
    await sharp({ create: { width: gap + cols * (400 + gap), height: gap + Math.ceil(i / cols) * (300 + gap), channels: 3, background: '#13251E' } }).composite(layers).png().toFile(path.join(out, `${name}.png`))
    report.captures.push(`${name}.png`)
  }
  const slugs = PROJECTS.map(project => project.slug), titles = PROJECTS.map(project => project.title)
  const projectChecks = async (slug, theme) => page.evaluate(a04Project, { slug, project: PROJECTS.find(item => item.slug === slug), titles, slugs })
  const pngs = { dark: {}, light: {} }

  // The recruiter sheet: both screens, both themes; its crops in dark.
  for (const theme of ['dark', 'light']) {
    await open(page, '/summary', theme, 1920, 1080)
    const first = await frame(`summary-first-V16-${theme}`); await snap('summary first', theme); await section1('summary first', theme, first)
    await page.evaluate(() => scrollTo(0, innerHeight)); await page.waitForTimeout(150)
    const scrolled = await frame(`summary-scrolled-V16-${theme}`); await snap('summary scrolled', theme); await section1('summary scrolled', theme, scrolled)
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(150)
    await snap('summary foot', theme); await section1('summary foot', theme, await frame(`summary-foot-V16-${theme}`))
    if (theme === 'dark') { await cropSheet('crops-summary-first-V16-dark', first); await cropSheet('crops-summary-scrolled-V16-dark', scrolled) }
  }
  // The project pages: first screen and the gatefold.
  for (const slug of slugs) for (const theme of ['dark', 'light']) {
    const both = ['songofmaka', 'tencentgames'].includes(slug)
    await open(page, `/projects/${slug}`, theme, 1920, 1080)
    const first = both || theme === 'dark' ? await frame(`${slug}-first-V16-${theme}`) : null
    await snap(`${slug} first`, theme)
    if (first) await section1(`${slug} first`, theme, first)
    const atFirst = await projectChecks(slug, theme)
    if (slug === 'songofmaka' && theme === 'dark') await cropSheet('crops-songofmaka-first-V16-dark', first)
    await toTrack()
    const atFold = await projectChecks(slug, theme)
    pngs[theme][slug] = atFold.gatefold.png; delete atFold.gatefold.png; delete atFirst.gatefold.png
    if (both || theme === 'dark') { const fold = await frame(`${slug}-gatefold-V16-${theme}`); await section1(`${slug} gatefold`, theme, fold) }
    await snap(`${slug} gatefold`, theme)
    report.section2[`${slug} ${theme}`] = { firstScreenNeighbours: atFirst.neighbours, text: atFold.text, gatefold: atFold.gatefold }
    if (theme === 'dark') { await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(150); await snap(`${slug} foot`, theme); await section1(`${slug} foot`, theme, await frame(`${slug}-foot-V16-${theme}`)) }
  }
  // Six apertures, pairwise, in each theme.
  for (const theme of ['dark', 'light']) {
    const raw = {}
    for (const slug of slugs) raw[slug] = await sharp(Buffer.from(pngs[theme][slug].split(',')[1], 'base64')).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const pairs = []
    for (let i = 0; i < slugs.length; i++) for (let j = i + 1; j < slugs.length; j++) {
      const a = raw[slugs[i]], b = raw[slugs[j]]; let different = 0
      assert.equal(a.info.width, b.info.width)
      for (let p = 0; p < a.data.length; p += 4) if (a.data[p + 3] !== b.data[p + 3] || a.data[p + 3] && (a.data[p] !== b.data[p] || a.data[p + 1] !== b.data[p + 1] || a.data[p + 2] !== b.data[p + 2])) different++
      pairs.push({ pair: [slugs[i], slugs[j]], differ: +(different / (a.data.length / 4)).toFixed(4) })
    }
    const alpha = Object.fromEntries(slugs.map(slug => { const d = raw[slug].data; let partial = 0, clear = 0; for (let p = 3; p < d.length; p += 4) { if (d[p] === 0) clear++; else if (d[p] !== 255) partial++ } return [slug, { size: raw[slug].info.width, clearShare: +(clear / (d.length / 4)).toFixed(4), partlyClearPixels: partial }] }))
    report.apertures[theme] = { pairs, apertures: alpha, pass: pairs.every(pair => pair.differ > .3) }
    // One sheet of the six apertures as painted, on the bed.
    const size = raw[slugs[0]].info.width
    await sharp({ create: { width: 6 * size + 7 * 24, height: size + 48, channels: 3, background: palette(theme).bed } }).composite(slugs.map((slug, i) => ({ input: Buffer.from(pngs[theme][slug].split(',')[1], 'base64'), left: 24 + i * (size + 24), top: 24 }))).png().toFile(path.join(out, `apertures-V16-${theme}.png`))
    report.captures.push(`apertures-V16-${theme}.png`)
  }
  // The other document pages, dark.
  for (const [route, name] of [['/projects', 'projects'], ['/about', 'about'], ['/summary?ask=1#ask', 'ask'], ['/projects/songofmaka?ask=1#ask', 'ask-record'], ['/not-a-record', 'not-found']]) {
    await open(page, route, 'dark', 1920, 1080); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(100)
    await snap(name, 'dark'); await section1(name, 'dark', await frame(`${name}-V16-dark`))
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    for (let y = 600; y < max + 600; y += 600) { await page.evaluate(y => scrollTo(0, y), Math.min(y, max)); await page.waitForTimeout(60); await snap(`${name} y${Math.min(y, max)}`, 'dark'); const file = path.join(out, `.scratch.png`), buffer = await page.screenshot(); const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true }); report.section1.push({ state: `${name} y${Math.min(y, max)}`, theme: 'dark', unsaved: true, ...a04Section1({ file, data, width: info.width, height: info.height }, await page.evaluate(a04Scan)) }) }
  }
  // The recruiter sheet at 3440 x 1440 and on a phone; phones for every page's width.
  await open(page, '/summary', 'dark', 3440, 1440); await frame('summary-first-V21-dark'); await snap('summary first 3440', 'dark')
  await open(page, '/summary', 'dark', 390, 844); await frame('summary-first-phone-dark'); await snap('summary first 390', 'dark')
  for (const route of ['/summary', '/projects', '/about', '/summary?ask=1#ask', '/not-a-record', ...slugs.map(slug => `/projects/${slug}`)]) for (const width of [390, 360]) {
    await open(page, route, 'dark', width, width === 390 ? 844 : 640)
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    for (let y = 0; y <= max + 599; y += 600) { await page.evaluate(y => scrollTo(0, y), Math.min(y, max)); await page.waitForTimeout(30); await snap(`${route} ${width} y${Math.min(y, max)}`, 'dark') }
    if (route === '/projects/songofmaka' && width === 390) { await page.evaluate(() => document.querySelector('#element').scrollIntoView()); await page.waitForTimeout(100); await frame('songofmaka-gatefold-phone-dark') }
  }
  // Scripts off: every fact present and equal, the pressings loaded.
  const noscript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1920, height: 1080 } })
  for (const route of [...slugs.map(slug => `/projects/${slug}`), '/projects', '/about', '/summary', '/not-a-record', '/summary?ask=1#ask']) {
    const p = await noscript.newPage(); await p.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle' })
    const data = await p.evaluate(() => ({ facts: [...document.querySelectorAll('[data-fact]')].map(node => ({ fact: node.dataset.fact, text: node.textContent })), covers: [...document.querySelectorAll('[data-cover-theme="dark"]')].map(image => image.complete && image.naturalWidth > 0), main: !!document.querySelector('main'), leadIn: document.querySelectorAll('[data-lead-in] circle').length, plinths: document.querySelectorAll('[data-form="plinth"]').length }))
    checks.noScript.push({ route, pass: data.main && data.facts.length > 0 && data.facts.every(item => facts[item.fact] === item.text) && data.covers.every(Boolean) && (!data.plinths || data.leadIn > 0), factCount: data.facts.length, covers: data.covers.length, plinths: data.plinths, leadInArcs: data.leadIn }); await p.close()
  }
  await noscript.close()
  fs.rmSync(path.join(out, '.scratch.png'), { force: true })
  // Verdicts. A fail stays a fail; the lists say where.
  const failing = field => standing.filter(item => item[field]?.length).map(item => ({ state: item.state, theme: item.theme, count: item[field].length, first: item[field][0] }))
  const verdict = field => ({ pass: !failing(field).length, failing: failing(field) })
  const each = test => report.section1.filter(item => !item[test].pass).map(item => ({ state: item.state, theme: item.theme, ...item[test] }))
  const families = [...new Set(standing.flatMap(item => item.fonts))]
  report.tests = {
    'A04 §1 test 1 (a window holding 16u of a control\'s text holds 24u of arc, Side rim or Arm, or a whole numeral)': { pass: !each('test1').length, statesChecked: report.section1.length, windowsHoldingControlText: report.section1.reduce((sum, item) => sum + item.test1.windowsHoldingControlText, 0), failingWindows: report.section1.reduce((sum, item) => sum + item.test1.failingWindows, 0), failingStates: each('test1').map(({ state, theme, failingWindows, failingByKind, examples }) => ({ state, theme, failingWindows, failingByKind, examples })) },
    'A04 §1 test 2 (no arc within 8u of a glyph box)': { pass: !each('test2').length, legendsChecked: report.section1.reduce((sum, item) => sum + item.test2.legendsChecked, 0), failingStates: each('test2') },
    'A04 §1 test 3 (the rule is its line\'s ink width within 2u)': { pass: !each('test3').length && report.section1.some(item => item.test3.rules.length), rulesMeasured: report.section1.reduce((sum, item) => sum + item.test3.rules.length, 0), rules: report.section1.flatMap(item => item.test3.rules.map(rule => ({ state: item.state, theme: item.theme, ...rule }))) },
    'A04 §1 no bare control (every control\'s words a label, a caption, a legend or a numbered row)': { bare: [...new Set(report.section1.flatMap(item => item.bareControls.map(text => `${item.state}: ${text}`)))], pass: !report.section1.some(item => item.bareControls.length) },
    'A04 §2 test 1 (first screen: the group whole, captions the catalogue titles, each linked)': { pass: Object.values(report.section2).every(item => item.firstScreenNeighbours.pass), failing: Object.entries(report.section2).filter(([, item]) => !item.firstScreenNeighbours.pass).map(([key]) => key) },
    'A04 §2 test 2 (no textPath or turned text in main; rows equal the catalogue arrays in order)': { pass: Object.values(report.section2).every(item => item.text.pass), failing: Object.entries(report.section2).filter(([, item]) => !item.text.pass).map(([key]) => key) },
    'A04 §2 test 3 (gatefold whole under the band; string verbatim; six apertures differ pairwise in over 30% of pixels)': { pass: Object.values(report.section2).every(item => item.gatefold.wholeUnderBand && item.gatefold.stringInCatalogue) && report.apertures.dark.pass && report.apertures.light.pass, wholeAndVerbatim: Object.values(report.section2).every(item => item.gatefold.wholeUnderBand && item.gatefold.stringInCatalogue), leastDifference: { dark: Math.min(...report.apertures.dark.pairs.map(pair => pair.differ)), light: Math.min(...report.apertures.light.pairs.map(pair => pair.differ)) }, pairsAtOrUnder30: [...report.apertures.dark.pairs.filter(pair => pair.differ <= .3).map(pair => ({ theme: 'dark', ...pair })), ...report.apertures.light.pairs.filter(pair => pair.differ <= .3).map(pair => ({ theme: 'light', ...pair }))] },
    'gatefold measures (992 x 480u, aperture 480u, 48u off, cap 34u or 26u past four lines, weight 450)': { pass: Object.values(report.section2).every(({ gatefold: g }) => Math.abs(g.widthU - 992) <= 1 && Math.abs(g.heightU - 480) <= 1 && Math.abs(g.apertureU[0] - 480) <= 1 && Math.abs(g.gapU - 48) <= 1 && g.capRuleHeld && g.weight === '450') },
    'facts equal their sources': { ...verdict('factErrors'), unlabelledText: verdict('unlabelledText') },
    'no gradient, shadow or alpha outside the aperture and the silk masks': verdict('effects'),
    'three families': { pass: families.length === 3 && standing.every(item => item.facesForShownCharacters), families, facesLoadedForTheCharactersShown: standing.every(item => item.facesForShownCharacters), earlierSpaceProbe: { pass: standing.every(item => item.fontsLoaded), statesFailing: standing.filter(item => !item.fontsLoaded).length, why: 'document.fonts.check with a space against ZCOOL XiaoWei, whose Latin subset is not fetched; it failed the same way on all 77 routes of the previous run (d03g test 44)' } },
    'small-word contrast 4.5:1': verdict('contrast'),
    'targets 44 px': verdict('targets'),
    'text floors (mono 11 px, Chinese 14 px)': verdict('textFloors'),
    'F1 on visible rects': { pass: !failing('chromeClearance').length && !failing('bandOpacityErrors').length, failing: [...failing('chromeClearance'), ...failing('bandOpacityErrors')] },
    'F2': verdict('chromeMargins'),
    'A03 containment and forms': { pass: !failing('containment').length && !failing('forms').length, failing: [...failing('containment'), ...failing('forms')] },
    'no horizontal scroll on phones': { pass: standing.filter(item => item.width < 768).every(item => item.horizontalOverflow <= 0), states: standing.filter(item => item.width < 768).length, failing: standing.filter(item => item.width < 768 && item.horizontalOverflow > 0).map(item => ({ state: item.state, overflow: item.horizontalOverflow })) },
    'no old-paper node': verdict('oldPaper'),
    'palette equals the shader table': verdict('paletteErrors'),
    'each page complete with scripts off': { pass: checks.noScript.every(item => item.pass), routes: checks.noScript },
  }
  report.notes = [
    'Test 1 is measured at 1920 x 1080 on every saved frame and on unsaved frames every 600 px down /projects, /about, the two Asks and the not-found page. The text of a control is every text rect inside a link, button, summary, slider, plinth row or [data-control-text] node; numerals are counted as marks, not as words. Arc is counted from the pixels (topShade inside a plinth, 36 square units for 24u of a 1.5u line); Side rim and Arm from their geometry.',
    'Test 1 fails and is kept as a fail. By kind: sleeve-unit text (the standing sleeve unit, whose words are none of the four kinds of amendment 04), captions (a window whose top edge falls in the 20u between a loose Side and its caption holds the caption and no rim), and a few plinth legends whose 32u tail after the last glyph holds no arc because the gaps are held at 88u.',
    'Test 2 reads the pixels within 8u of the glyph box of each legend (the text range rect) inside its plinth. Test 3 reads the extents of the rule and of the line from the pixels at half coverage.',
    'Section 2 is measured on all six records in both themes, not two.',
    'The canvas-free Ask no longer takes a typed question: the control is a Side not yet pressed, so nothing is sent anywhere.',
  ]
  report.statesMeasured = standing.length
  fs.writeFileSync(path.join(out, 'checks.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify({ renderer: report.renderer, captures: report.captures.length, tests: Object.fromEntries(Object.entries(report.tests).map(([key, value]) => [key, value.pass])) }, null, 2))
}
// ── --r6: amendment 06 §§5–6. --baseline records the unchanged first screens before work. ──
function r6FirstScreen() {
  const rect = node => { const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height] }
  return [...document.querySelectorAll('.liner-head [data-fact], .liner-neighbours-first a')].map(node => ({ fact: node.dataset.fact, text: node.textContent, href: node.getAttribute('href'), rect: rect(node) }))
}
function r6Inspect({ facts, project }) {
  const main = document.querySelector('main'), own = main.querySelector('[data-own]')
  const factErrors = [...document.querySelectorAll('[data-fact]')].filter(node => node.textContent !== facts[node.dataset.fact]).map(node => ({ fact: node.dataset.fact, text: node.textContent, expected: facts[node.dataset.fact] }))
  const rows = Object.fromEntries(['constraints', 'contributions', 'outcomes', 'tools', 'skills'].map(field => [field, JSON.stringify([...main.querySelectorAll(`.liner-body [data-fact^="projects.${project.slug}.${field}."]`)].map(node => node.textContent)) === JSON.stringify(project[field] ?? [])]))
  const result = { factErrors, h1: document.querySelectorAll('h1').length, count: main.querySelectorAll('[data-own]').length, rows, own: null }
  if (!own) return result
  const r = own.getBoundingClientRect(), u = Math.min(innerWidth / 1500, innerHeight / 1080)
  const band = document.querySelector('.notes-topline').getBoundingClientRect().bottom
  const textErrors = [], turned = [], walker = document.createTreeWalker(own, NodeFilter.SHOW_TEXT)
  for (let node; (node = walker.nextNode());) {
    const text = node.textContent.trim(), parent = node.parentElement
    if (!text || parent.closest('[aria-hidden="true"]')) continue
    if (!parent.closest('[data-fact]') && !['壹', '贰', '叁', '肆', '伍'].includes(text)) textErrors.push(text)
    for (let p = parent; p && p !== own.parentElement; p = p.parentElement) {
      const s = getComputedStyle(p), m = p instanceof SVGGraphicsElement ? p.getScreenCTM() : s.transform !== 'none' ? new DOMMatrix(s.transform) : null
      if (Math.abs(m?.b ?? 0) > 1e-6 || s.rotate && s.rotate !== 'none' || !s.writingMode.startsWith('horizontal') || p.tagName.toLowerCase() === 'textpath') { turned.push(text); break }
    }
  }
  result.own = { kind: own.dataset.own, track: own.closest('[data-track]').dataset.track, whole: r.y >= band && r.bottom <= innerHeight && r.x >= 0 && r.right <= innerWidth, rect: [r.x, r.y, r.width, r.height], sides: own.querySelectorAll('[data-form="side"]').length, diameters: [...own.querySelectorAll('[data-form="side"] .player-vinyl')].map(node => (2 * Number(node.getAttribute('r')) + 1.5) * Math.abs(node.getScreenCTM().a) / u), covers: own.querySelectorAll('[data-cover-art]').length, display: own.querySelectorAll('[data-display]').length, displayLines: [...own.querySelectorAll('[data-display]')].reduce((sum, node) => { const range = document.createRange(); range.selectNodeContents(node.matches('[data-fact]') ? node : node.querySelector('[data-fact]')); return sum + range.getClientRects().length }, 0), textErrors, turned, fields: [...own.querySelectorAll('[data-fact]')].map(node => node.dataset.fact), parked: own.querySelectorAll('[data-pose="parked"]').length, bands: own.querySelectorAll('[data-band]').length }
  return result
}
async function r6Name(page, name, theme, report) {
  const leaf = page.locator('.notes-header-b .notes-silk').first()
  const data = await leaf.evaluate(node => {
    const r = node.getBoundingClientRect(), s = getComputedStyle(node), u = Math.min(innerWidth / 1500, innerHeight / 1080), tokens = getComputedStyle(document.documentElement)
    return { text: node.textContent, fact: node.closest('[data-fact]')?.dataset.fact, color: s.color, letter: tokens.getPropertyValue('--nd-letter').trim(), ground: tokens.getPropertyValue(node.closest('.notes-summary-name') ? '--nd-top' : '--nd-bed').trim(), clip: { x: Math.floor(r.x - 16 * u), y: Math.floor(r.y - 16 * u), width: Math.ceil(r.width + 32 * u), height: Math.ceil(r.height + 32 * u) }, silkNodes: document.querySelectorAll('[data-silk-glyph], .notes-glyph-copy, .notes-silk-edge').length, filter: s.filter, mask: s.maskImage }
  })
  const file = path.join(out, `${name}-name-${theme}.png`), buffer = await page.screenshot({ path: file, clip: data.clip })
  const { data: pixels, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const ground = rgbOf(data.ground), letter = rgbOf(data.letter), axis = letter.map((v, i) => v - ground[i]), len2 = axis.reduce((s, v) => s + v * v, 0)
  const coverage = [], foreign = [], soft = []
  for (let p = 0; p < pixels.length; p += 3) {
    const d = [0, 1, 2].map(i => pixels[p + i] - ground[i]), t = d.reduce((s, v, i) => s + v * axis[i], 0) / len2
    coverage.push(t)
    if (t < -.02 || t > 1.02 || Math.hypot(...d.map((v, i) => v - t * axis[i])) > 2) foreign.push(p / 3)
  }
  // Measure to the half-coverage contour, not to the far side of the antialias fringe.
  for (let p = 0; p < coverage.length; p++) {
    if (coverage[p] <= .01 || coverage[p] >= .99) continue
    const x = p % info.width, y = Math.floor(p / info.width)
    let distance = Infinity
    for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 1; dx++) for (const [sx, sy] of [[1, 0], [0, 1]]) {
      const xx = x + dx, yy = y + dy
      if (xx < 0 || yy < 0 || xx + sx >= info.width || yy + sy >= info.height) continue
      const a = coverage[yy * info.width + xx], b = coverage[(yy + sy) * info.width + xx + sx]
      if ((a < .5) === (b < .5)) continue
      const t = (.5 - a) / (b - a)
      distance = Math.min(distance, Math.hypot(dx + sx * t, dy + sy * t))
    }
    if (distance > 1.5) soft.push(p)
  }
  const zoom = path.join(out, `${name}-name-${theme}-200.png`)
  await sharp(buffer).resize(info.width * 2, info.height * 2, { kernel: 'nearest' }).toFile(zoom)
  report.captures.push(file, zoom)
  report.names.push({ name, theme, ...data, foreignPixels: foreign.length, offContourPixels: soft.length, examples: { foreign: foreign.slice(0, 8), offContour: soft.slice(0, 8) }, pass: data.text === PROFILE.chineseName && data.fact === 'profile.chineseName' && !data.silkNodes && data.filter === 'none' && data.mask === 'none' && !foreign.length && !soft.length })
}
async function r6(browser, page) {
  const report = { renderer: checks.renderer, captures: [], projects: [], names: [], listing: [], tests: {} }
  const baselineFile = path.join(out, 'before-first.json'), baseline = fs.existsSync(baselineFile) ? JSON.parse(fs.readFileSync(baselineFile, 'utf8')) : {}
  const frame = async (p, name) => { const file = path.join(out, `${name}.png`); await p.screenshot({ path: file }); report.captures.push(file) }
  if (process.argv.includes('--baseline')) {
    assert.equal(fs.existsSync(baselineFile), false, 'Never overwrite the before-work baseline')
    for (const project of PROJECTS) for (const theme of ['dark', 'light']) {
      await open(page, `/projects/${project.slug}`, theme, 1920, 1080)
      baseline[`${project.slug}-${theme}`] = await page.evaluate(r6FirstScreen)
      await frame(page, `before-${project.slug}-first-${theme}`)
    }
    fs.writeFileSync(baselineFile, JSON.stringify(baseline, null, 2)); return
  }
  for (const theme of ['dark', 'light']) {
    for (const route of ['/summary', '/about']) {
      await open(page, route, theme, 1920, 1080); await frame(page, `${route.slice(1)}-first-${theme}`)
      await r6Name(page, route.slice(1), theme, report)
    }
    // E9 is the actual fallback, not a status label injected into /summary.
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    await context.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return /webgl/i.test(kind) ? null : original.call(this, kind, ...args) } })
    const fallback = await context.newPage()
    await open(fallback, '/', theme, 1920, 1080)
    await fallback.locator('.notes-renderer-failure').waitFor({ state: 'visible' })
    await frame(fallback, `E9-summary-failure-first-${theme}`); await r6Name(fallback, 'E9-summary-failure', theme, report)
    await context.close()
  }
  if (!process.argv.includes('--names')) {
    for (const project of PROJECTS) for (const theme of ['dark', 'light']) {
      await open(page, `/projects/${project.slug}`, theme, 1920, 1080)
      const first = await page.evaluate(r6FirstScreen), before = baseline[`${project.slug}-${theme}`]
      await frame(page, `${project.slug}-first-${theme}`)
      if (await page.locator('[data-own]').count()) {
        await page.locator('[data-own]').evaluate(node => { const band = document.querySelector('.notes-topline').getBoundingClientRect().bottom, song = node.dataset.own === 'songofmaka', target = song ? node : node.closest('[data-track]'); scrollTo(0, scrollY + target.getBoundingClientRect().top - band - (song ? 32 : 40)) })
        await page.waitForTimeout(100)
      }
      await frame(page, `${project.slug}-own-${theme}`)
      const measured = await page.evaluate(r6Inspect, { facts, project })
      report.projects.push({ slug: project.slug, theme, firstScreenUnchanged: before ? JSON.stringify(before) === JSON.stringify(first) : null, first, ...measured })
      if (project.slug === 'procgendungeon') {
        const leader = []
        for (let i = 0; i < project.contributions.length; i++) {
          await page.locator('[data-own] .notes-band').nth(i).evaluate(node => scrollTo(0, scrollY + node.getBoundingClientRect().top + node.getBoundingClientRect().height / 2 - innerHeight / 2))
          await page.waitForTimeout(70)
          leader.push(await page.evaluate(() => { const row = document.querySelector('[data-own] .notes-band[data-current="true"]'), tip = document.querySelector('.notes-scroll [data-stylus]')?.getBoundingClientRect(), line = document.querySelector('[data-own-leader]'); return { current: row?.closest('[data-own-row]')?.getAttribute('data-own-row'), line: line ? ['x1', 'y1', 'x2', 'y2'].map(key => Number(line.getAttribute(key))) : null, target: row && (() => { const r = row.getBoundingClientRect(); return [r.right + 8, r.y + r.height / 2] })(), tip: tip && [tip.x + tip.width / 2, tip.y + tip.height / 2] } }))
        }
        report.projects.at(-1).leader = leader
      }
    }
    for (const theme of ['dark', 'light']) {
      await open(page, '/projects', theme, 1920, 1080); await frame(page, `projects-first-${theme}`)
      report.listing.push({ theme, headings: await page.locator('h1').allTextContents() })
    }
  }
  const expected = { songofmaka: [0, 1, 1], chuyuhong: [1, 0, 1], tencentgames: [3, 0, 0], nyuwelcome: [2, 0, 0], shanghainoir: [1, 0, 1], procgendungeon: [0, 0, 5] }
  report.tests = {
    flatNames: report.names.length === 6 && report.names.every(item => item.pass),
    oneOwn: report.projects.length === 12 && report.projects.every(item => item.count === 1),
    silhouettes: report.projects.length === 12 && report.projects.every(item => item.own && JSON.stringify([item.own.sides, item.own.covers, item.own.display]) === JSON.stringify(expected[item.slug])),
    sixDistinct: ['dark', 'light'].every(theme => new Set(report.projects.filter(item => item.theme === theme && item.own).map(item => JSON.stringify([item.own.sides, item.own.covers, item.own.displayLines]))).size === 6),
    sizes: report.projects.length === 12 && report.projects.every(item => item.own && item.own.diameters.every(diameter => Math.abs(diameter - ({ chuyuhong: 200, tencentgames: 280, nyuwelcome: 320, shanghainoir: 400 })[item.slug]) < .1)),
    wholeOwn: report.projects.length === 12 && report.projects.every(item => item.own?.whole),
    facts: report.projects.length === 12 && report.projects.every(item => !item.factErrors.length && Object.values(item.rows).every(Boolean) && !item.own?.textErrors.length),
    upright: report.projects.length === 12 && report.projects.every(item => item.own && !item.own.turned.length),
    firstScreens: report.projects.length === 12 && report.projects.every(item => item.firstScreenUnchanged === true),
    h1: report.projects.length === 12 && report.projects.every(item => item.h1 === 1) && report.listing.length === 2 && report.listing.every(item => JSON.stringify(item.headings) === '["RECORDS"]'),
    leader: report.projects.filter(item => item.slug === 'procgendungeon').length === 2 && report.projects.filter(item => item.slug === 'procgendungeon').every(item => item.leader?.every((row, i) => Number(row.current) === i && row.line && row.tip && row.target && Math.hypot(row.line[0] - row.tip[0], row.line[1] - row.tip[1]) < 2 && Math.hypot(row.line[2] - row.target[0], row.line[3] - row.target[1]) < 2)),
  }
  fs.writeFileSync(path.join(out, process.argv.includes('--names') ? 'names-checks.json' : 'checks.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify({ renderer: report.renderer, tests: report.tests, names: report.names.map(({ name, theme, foreignPixels, offContourPixels }) => ({ name, theme, foreignPixels, offContourPixels })) }, null, 2))
  assert.ok(process.argv.includes('--names') ? report.tests.flatNames : Object.values(report.tests).every(Boolean), 'R6 failures are retained in checks.json')
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' })
    await context.addInitScript(`window.clipRect = ${clipRect.toString()}`)
    const page = await context.newPage()
    await open(page, '/projects/songofmaka', 'dark', 1920, 1080)
    checks.renderer = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return 'No WebGL context'; const ext = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })
    if (r6Mode) { await r6(browser, page); return }
    if (r3fixMode) { await r3fix(browser, page); return }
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
        // Amendment 04 retired the typed question on the canvas-free Ask: it is a Side not yet pressed.
        if (!await page.locator('#notes-question').count()) { checks.interactions.push({ route, pressed: answerFacts.every(item => facts[item.fact] === item.text), typed: null, requests, pass: await page.locator('.notes-ask-new [data-state="unavailable"]').isVisible() }); page.off('request', listener); await measure(page, route, 'dark', 1920, 1080); continue }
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
