const { chromium, expect } = require('@playwright/test')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const root = path.resolve(__dirname, '../../..')
const out = path.join(root, 'docs/redesign-v4/captures/stage5')
const slugs = ['songofmaka', 'chuyuhong', 'tencentgames', 'nyuwelcome', 'shanghainoir', 'procgendungeon']
fs.mkdirSync(out, { recursive: true })

// Exercise the exported pure helper without mounting React or adding a test dependency.
const source = fs.readFileSync(path.join(root, 'components/print/run-head.tsx'), 'utf8')
const compiled = require('typescript').transpileModule(source, { compilerOptions: { module: 1, jsx: 4 } }).outputText
const exported = {}
require('node:vm').runInNewContext(compiled, { exports: exported, require: () => ({}) })
for (const u of [1, 2 / 3]) {
  assert.deepEqual([0, 1, 24, 25, 48, 49, 72, 73, 96, 120].map(p => exported.getRunHeadRows(448 * u - p * u, 448 * u, u)), [0, 1, 1, 2, 2, 3, 3, 4, 4, 4])
  assert.equal(exported.getRunHeadRows(447 * u, 448 * u, u, true), 4)
}
assert.equal(exported.getRunHeadRows(0, 1, 0), 0)

async function main() {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    const page = await context.newPage()
    const errors = [], measurements = []
    page.on('pageerror', error => errors.push(error.message))
    const visit = async route => {
      const response = await page.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle', timeout: 120000 })
      assert.equal(response.status(), 200, route)
      await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(img => img.decode().catch(() => {}))) })
      await page.waitForFunction(() => [...document.querySelectorAll('.cover-plate canvas')].every(c => c.dataset.painted === 'true'))
      await page.waitForFunction(() => !document.querySelector('.print-sheet > .route-reveal.is-printing'))
    }
    const capture = (name, options = {}) => page.screenshot({ path: path.join(out, `b-${name}.jpg`), type: 'jpeg', quality: 80, style: 'nextjs-portal { display: none !important; }', ...options })
    const record = (kind, data) => { measurements.push({ kind, ...data }); console.log(kind, JSON.stringify(data)) }
    const checkContact = async name => {
      await page.locator('.bail [aria-haspopup="dialog"]').click()
      await page.getByRole('dialog').waitFor()
      await page.evaluate(() => Promise.all(document.querySelector('dialog').getAnimations().map(a => a.finished)))
      const rect = await page.evaluate(() => {
        const d = document.querySelector('dialog').getBoundingClientRect(), t = document.querySelector('.bail [aria-haspopup="dialog"]').getBoundingClientRect()
        return { x: d.x, y: d.y, width: d.width, height: d.height, right: d.right, bottom: d.bottom, anchor: t.left, viewport: [innerWidth, innerHeight] }
      })
      record('CONTACT', { name, ...rect })
      assert.equal(rect.y, 48)
      assert.equal(rect.x, rect.anchor)
      assert(rect.right <= rect.viewport[0] && rect.bottom <= rect.viewport[1])
      if (name) await capture(`contact-${name}`)
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'detached' })
      await expect(page.locator('.bail [aria-haspopup="dialog"]')).toBeFocused()
      await page.locator('.bail [aria-haspopup="dialog"]').click()
      await page.getByRole('button', { name: 'Tear off', exact: true }).click()
      await page.getByRole('dialog').waitFor({ state: 'detached' })
      await expect(page.locator('.bail [aria-haspopup="dialog"]')).toBeFocused()
    }
    await visit('/projects/tencentgames')
    const renderer = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl')
      const ext = gl?.getExtension('WEBGL_debug_renderer_info')
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'WebGL unavailable'
    })
    console.log('RENDERER', renderer)
    assert(!/swiftshader|llvmpipe|software|unavailable|basic render/i.test(renderer), 'Hardware renderer required')
    await capture('crop-bail-left', { clip: { x: 0, y: 0, width: 400, height: 300 } })
    for (const width of [1920, 1280, 3840]) {
      await page.setViewportSize({ width, height: width === 1280 ? 720 : 1080 })
      await visit('/projects/tencentgames')
      record('BAIL', await page.evaluate(() => ({ width: innerWidth, height: document.querySelector('.bail').getBoundingClientRect().height, blanks: [...document.querySelectorAll('.bail-blanks .bail-cell')].map(e => e.getBoundingClientRect().width), cells: [...document.querySelectorAll('.bail-left > *, .bail-nav > *')].filter(e => e.getClientRects().length).map(e => ({ text: e.textContent, x: e.getBoundingClientRect().x, width: e.getBoundingClientRect().width, overflow: e.scrollWidth > e.clientWidth })) })))
      await capture(`bail-${width}`, { clip: { x: 0, y: 0, width, height: 80 } })
      if (width === 3840) {
        assert.equal(await page.locator('.bail-blanks .bail-cell').count(), 11)
        await capture('crop-bail-mid', { clip: { x: 1000, y: 0, width: 400, height: 300 } })
      }
    }
    await page.setViewportSize({ width: 1920, height: 1080 })
    for (const compact of [false, true]) {
      await visit(`/v4-print?tabs=${compact ? 'compact' : '1'}`)
      const tabs = page.locator('.sheet-tab')
      assert.equal(await tabs.count(), 7)
      const geometry = await tabs.evaluateAll(els => els.map(el => ({ width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height, overflow: el.querySelector('.tab-title').getBoundingClientRect().right > el.querySelector('.tab-number').getBoundingClientRect().left - 2 })))
      assert.deepEqual(geometry.map(g => g.width), Array.from({ length: 7 }, (_, i) => (compact ? 108 + 18 * i : 120 + 24 * i)))
      assert(geometry.every(g => !g.overflow))
      record('TABS', { compact, geometry })
      await page.getByRole('button', { name: 'Scene highlight' }).click()
      await expect(tabs.nth(1)).toHaveClass(/is-highlighted/)
      await tabs.nth(2).click()
      await expect(tabs.nth(2)).toHaveAttribute('aria-current', 'page')
      await page.mouse.move(0, 400)
      await tabs.nth(4).focus()
      await capture(`tabs-${compact ? 'compact-' : ''}focus-1920x1080`)
      await tabs.nth(4).evaluate(el => el.blur())
      const box = await page.locator('.sheet-tabs').boundingBox()
      await capture(`crop-tabs${compact ? '-compact' : ''}`, { clip: { x: Math.floor(box.x - 40), y: Math.floor(box.y - 8), width: 400, height: 300 } })
    }
    const catalog = {}
    const catalogSource = require('typescript').transpileModule(fs.readFileSync(path.join(root, 'lib/projects/catalog.ts'), 'utf8'), { compilerOptions: { module: 1, target: 7 } }).outputText
    require('node:vm').runInNewContext(catalogSource, { exports: catalog, require: () => ({ isNonEmptyString: value => typeof value === 'string' && value.trim().length > 0 }) })
    const canonical = { projects: catalog.PROJECTS }
    for (const slug of slugs) {
      await visit(`/projects/${slug}`)
      const text = await page.locator('.project-sheet').textContent()
      const project = canonical.projects.find(p => p.slug === slug)
      for (const key of ['title', 'category', 'date', 'tagline', 'summary', 'role', 'problem', 'team']) if (project[key]) assert(text.includes(project[key]), `${slug} ${key}`)
      for (const key of ['contributions', 'outcomes', 'tools', 'skills', 'constraints']) for (const value of project[key] ?? []) assert(text.includes(value), `${slug} ${key}`)
      assert.equal(await page.locator('h1').count(), 1)
      const forms = await page.evaluate(() => ({
        heights: [...document.querySelectorAll('[data-form="02"], [data-form="03"], [data-form="04"]')].map(f => ({ form: f.dataset.form, total: f.getBoundingClientRect().height, content: f.querySelector('.form-content').getBoundingClientRect().height })),
        largestType: Math.max(...[...document.querySelectorAll('[data-form="02"] *, [data-form="03"] *, [data-form="04"] *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => parseFloat(getComputedStyle(e).fontSize))),
        forms03to04: document.querySelector('[data-form="04"]').getBoundingClientRect().bottom - document.querySelector('[data-form="03"]').getBoundingClientRect().top,
        largestMinimum: Math.max(...[...document.querySelectorAll('[data-form="03"] li, [data-form="04"] .outcome-ledger > div')].map(e => parseFloat(getComputedStyle(e).minHeight) || 0)),
        titleBottom: document.querySelector('.project-head h1').getBoundingClientRect().bottom,
        overflowX: document.documentElement.scrollWidth > innerWidth,
      }))
      record('FORMS', { slug, ...forms })
      assert.equal(forms.largestType, 20)
      assert(!forms.overflowX)
      assert(forms.largestMinimum <= 72)
      if (slug === 'tencentgames') assert(forms.heights.find(f => f.form === '03').total <= 280)
      if (slug === 'songofmaka') assert(forms.forms03to04 <= 560)
      await capture(`project-${slug}-1920x1080`)
      await capture(`project-${slug}-1920x1080-full`, { fullPage: true })
      await page.evaluate(() => scrollTo(0, document.querySelector('[data-form="02"]').getBoundingClientRect().top + scrollY - 170))
      await expect(page.locator('.run-head')).toHaveAttribute('data-rows', '4')
      await capture(`project-${slug}-1920x1080-scrolled`)
      record('RUNHEAD', { slug, ...await page.evaluate(() => {
        const box = s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom } }
        return { head: box('.run-head'), cover: box('.run-head .cover-plate'), title: box('.run-head-title'), tabs: box('.sheet-tabs') }
      }) })
      await page.evaluate(() => scrollTo(0, 0))
      await expect(page.locator('.run-head')).toHaveAttribute('data-rows', '0')
    }
    await visit('/projects/tencentgames')
    const sheetX = await page.locator('.document-frame > .print-sheet').evaluate(e => e.getBoundingClientRect().x)
    await page.evaluate(() => scrollTo(0, document.querySelector('[data-form="01"]').getBoundingClientRect().top + scrollY - 180))
    await capture('crop-form-01', { clip: { x: sheetX - 40, y: 150, width: 400, height: 300 } })
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    const footY = await page.locator('.project-foot').evaluate(e => e.getBoundingClientRect().top - 60)
    await capture('crop-sheet-foot', { clip: { x: sheetX, y: Math.min(780, footY), width: 400, height: 300 } })
    for (const suffix of ['', '-scrolled']) {
      const tiles = await Promise.all(slugs.map(async (slug, index) => ({ input: await sharp(path.join(out, `b-project-${slug}-1920x1080${suffix}.jpg`)).resize(640, 360).toBuffer(), left: index % 3 * 640, top: Math.floor(index / 3) * 360 })))
      await sharp({ create: { width: 1920, height: 720, channels: 3, background: '#E9E5D6' } }).composite(tiles).jpeg({ quality: 80 }).toFile(path.join(out, `b-contact-sheet-${suffix ? 'scrolled' : 'projects'}.jpg`))
    }
    for (const route of ['projects', 'about', 'summary']) {
      await visit(`/${route}`)
      await capture(`${route === 'projects' ? 'listing' : route}-1920x1080`)
      if (route === 'summary') {
        const box = await page.locator('.listing-table').boundingBox()
        await capture('crop-listing', { clip: { x: box.x, y: box.y, width: 400, height: 300 } })
      }
      await checkContact(`${route === 'projects' ? 'listing' : route}-1920x1080`)
    }
    await page.setViewportSize({ width: 3840, height: 1080 })
    await visit('/summary')
    await capture('summary-3840x1080')
    await page.setViewportSize({ width: 1280, height: 720 })
    for (const route of [...slugs.map(s => `projects/${s}`), 'projects', 'about', 'summary']) {
      await visit(`/${route}`)
      record('SMALL', { route, ...await page.evaluate(() => ({ overflowX: document.documentElement.scrollWidth > innerWidth, headOverflow: (() => { const head = document.querySelector('.project-head'), copy = document.querySelector('.project-head-copy'); return !!head && copy.getBoundingClientRect().bottom > head.getBoundingClientRect().bottom + 1 })(), tabOverflow: [...document.querySelectorAll('.sheet-tab')].some(e => e.querySelector('.tab-title').getBoundingClientRect().right > e.querySelector('.tab-number').getBoundingClientRect().left - 2) })) })
      if (!route.startsWith('projects/')) await checkContact(`${route === 'projects' ? 'listing' : route}-1280x720`)
      if (route.startsWith('projects/')) {
        await page.evaluate(() => scrollTo(0, 500))
        await expect(page.locator('.run-head')).toHaveAttribute('data-rows', '4')
        assert.equal(await page.locator('.run-head').evaluate(e => e.getBoundingClientRect().height), 64)
      }
    }
    for (const reducedMotion of ['no-preference', 'reduce']) {
      await page.emulateMedia({ reducedMotion })
      await visit('/about')
      await page.locator('.bail [aria-haspopup="dialog"]').click()
      await page.getByRole('button', { name: 'Tear off', exact: true }).click()
      await page.getByRole('dialog').waitFor({ state: 'detached' })
      await expect(page.locator('.bail [aria-haspopup="dialog"]')).toBeFocused()
    }
    for (const [width, height] of [[1920, 1080], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      for (const reducedMotion of ['no-preference', 'reduce']) {
        await page.emulateMedia({ reducedMotion })
        await visit('/projects/nyuwelcome')
        const u = height / 1080
        const threshold = await page.locator('.project-head h1').evaluate(e => e.getBoundingClientRect().bottom - 48)
        const headHeight = await page.locator('.project-head').evaluate(e => e.getBoundingClientRect().height)
        assert(Math.abs(headHeight - 336 * u) < 1)
        for (const rows of reducedMotion === 'reduce' ? [0, 4, 0] : [0, 1, 2, 3, 4, 3, 2, 1, 0]) {
          const y = Math.ceil(threshold + (rows ? (rows - 1) * 24 * u + 1 : -1))
          await page.evaluate(y => scrollTo(0, y), y)
          await expect(page.locator('.run-head')).toHaveAttribute('data-rows', String(rows))
          const geometry = await page.evaluate(() => {
            const r = document.querySelector('.run-head').getBoundingClientRect()
            return { y: scrollY, head: r.height, tabs: document.querySelector('.sheet-tabs').getBoundingClientRect().y, printTop: document.querySelector('.project-head').getBoundingClientRect().top + scrollY }
          })
          assert(Math.abs(geometry.y - y) <= 1 && Math.abs(geometry.printTop - 48) <= 1)
          assert(Math.abs(geometry.head - rows * 24 * u) < 1)
          assert(Math.abs(geometry.tabs - (48 + (rows * 24 + 8) * u)) < 1)
          record('DIRECT ROW', { width, reducedMotion, rows, ...geometry })
          if (reducedMotion === 'no-preference') await capture(`direct-head-${width}-row-${rows}`)
        }
        await page.evaluate(() => scrollTo(0, 0))
        await expect(page.locator('.run-head')).toHaveAttribute('data-rows', '0')
      }
    }
    await page.setViewportSize({ width: 1920, height: 300 })
    await visit('/about')
    await page.locator('.bail [aria-haspopup="dialog"]').click()
    const internalScroll = await page.getByRole('dialog').evaluate(e => { e.scrollTop = 100; return { top: e.scrollTop, overflow: e.scrollHeight > e.clientHeight, bottom: e.getBoundingClientRect().bottom } })
    assert(internalScroll.overflow && internalScroll.top > 0 && internalScroll.bottom <= 300)
    await capture('contact-internal-scroll-1920x300')
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await visit('/v4-print')
    const modes = await page.evaluate(() => [...document.querySelectorAll('.specimen-covers')].map(s => [...s.querySelectorAll('canvas')].map(c => c.toDataURL())))
    assert.deepEqual(modes[0], modes[1], 'screen compatibility alias must be byte-identical at every size')
    await capture('specimen-1920x1080')
    await visit('/v4-print?covers=1')
    await capture('covers-1920x1080')
    await capture('covers-full', { fullPage: true })
    const painterSource = require('typescript').transpileModule(fs.readFileSync(path.join(root, 'components/print/covers.ts'), 'utf8'), { compilerOptions: { module: 1, target: 7 } }).outputText
    const painterMatches = await page.evaluate(async ({ source, projects, slugs }) => {
      const painter = {}
      new Function('exports', 'require', source)(painter, () => ({ PROJECTS: projects }))
      await painter.prepareCovers()
      return [...document.querySelectorAll('.six-covers canvas')].map((original, i) => {
        const copy = document.createElement('canvas')
        copy.width = copy.height = original.width
        painter.paintCover(copy.getContext('2d'), slugs[i % 6], original.width, 'poster')
        return copy.toDataURL() === original.toDataURL()
      })
    }, { source: painterSource, projects: canonical.projects, slugs })
    assert(painterMatches.length === 30 && painterMatches.every(Boolean), 'DOM covers must equal the shared scene painter at destination pixels')
    record('COVERS', { byteIdentical: painterMatches.length, sizes: [72, 96, 240, 264, 288], modes: ['screen', 'poster'] })
    for (const rows of [0, 1, 2, 3, 4]) {
      await visit(`/v4-print?head=${rows}`)
      assert.equal(await page.locator('.run-head').evaluate(e => e.getBoundingClientRect().height), rows * 24)
      await capture(`runhead-${rows}`)
    }
    await visit('/v4-print?bail=desk')
    await capture('bail-s0')
    await visit('/')
    await checkContact('desk-1920x1080')
    await page.setViewportSize({ width: 1280, height: 720 })
    await checkContact('desk-1280x720')
    const offline = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    await offline.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...args) { return /webgl/.test(type) ? null : original.call(this, type, ...args) } })
    const fallback = await offline.newPage()
    await fallback.goto('http://localhost:3000/', { waitUntil: 'networkidle', timeout: 120000 })
    await fallback.locator('.summary-frame').waitFor()
    await fallback.evaluate(() => document.fonts.ready)
    await fallback.waitForFunction(() => !document.querySelector('.route-reveal.is-printing') && [...document.querySelectorAll('.cover-plate canvas')].every(c => c.dataset.painted === 'true'))
    await fallback.screenshot({ path: path.join(out, 'b-crop-bail-offline.jpg'), type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 400, height: 300 }, style: 'nextjs-portal { display: none !important; }' })
    assert.equal(await fallback.locator('.bail-return').count(), 0)
    await offline.close()
    console.log('PAGE ERRORS', JSON.stringify(errors))
    assert.deepEqual(errors, [])
    console.log('SELF-CHECKS complete; B4 dimensions, direct-head rows, tab text and contact behavior asserted.')
  } finally { await browser.close(); console.log('BROWSER CLOSED') }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
