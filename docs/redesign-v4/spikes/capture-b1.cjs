const { chromium, expect } = require('@playwright/test')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const ts = require('typescript')
const vm = require('node:vm')
const root = path.resolve(__dirname, '../../..')
const out = path.join(root, 'docs/redesign-v4/captures/stage6')
fs.mkdirSync(out, { recursive: true })
const compile = file => ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), { compilerOptions: { module: 1, target: 7, jsx: 4 } }).outputText
const catalog = {}
vm.runInNewContext(compile('lib/projects/catalog.ts'), { exports: catalog, require: () => ({ isNonEmptyString: v => typeof v === 'string' && v.trim().length > 0 }) })
const projects = catalog.PROJECTS
const helper = {}
vm.runInNewContext(compile('components/print/run-head.tsx'), { exports: helper, require: () => ({}) })
for (const u of [1, 2 / 3]) assert.deepEqual([0, 1, 24, 25, 48, 49, 72, 73, 96].map(p => helper.getRunHeadRows(448 * u - p * u, 448 * u, u)), [0, 1, 1, 2, 2, 3, 3, 4, 4])
const shotOptions = { type: 'jpeg', quality: 80, style: 'nextjs-portal { display: none !important; }' }
const record = (kind, data) => console.log(kind, JSON.stringify(data))
async function ready(page) {
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode())) })
  await page.waitForFunction(() => !document.querySelector('.route-reveal.is-printing') && [...document.querySelectorAll('.cover-plate canvas')].every(c => c.dataset.painted === 'true'))
}
async function visit(page, route) {
  const response = await page.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle', timeout: 120000 })
  assert.equal(response.status(), 200, route)
  await ready(page)
}
const capture = (page, name, options = {}) => page.screenshot({ ...shotOptions, path: path.join(out, `b-${name}.jpg`), ...options })
const crop = (page, name, x, y) => capture(page, name, { clip: { x, y, width: 400, height: 300 } })
async function scrollAt(page, selector, y) {
  await page.locator(selector).evaluate((e, y) => scrollTo(0, e.getBoundingClientRect().top + scrollY - y), y)
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
}
async function offlineMeasure(page, viewport, frame) {
  const m = await page.evaluate(() => {
    const image = document.querySelector('.summary-plate img'), r = image.getBoundingClientRect()
    return { plate: r.toJSON(), ratio: r.width / innerHeight, natural: image.naturalWidth, source: image.currentSrc, h1: document.querySelectorAll('h1').length, displayNames: [...document.querySelectorAll('.display')].filter(e => e.textContent === document.querySelector('h1').textContent).length, height: document.documentElement.scrollHeight, screens: document.documentElement.scrollHeight / innerHeight, sheet: document.querySelector('.summary-frame > .print-sheet').getBoundingClientRect().toJSON(), feed: document.querySelector('.plate-feed-line').getBoundingClientRect().toJSON() }
  })
  const file = path.join(root, 'public', new URL(m.source).pathname)
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  m.corners = [[0, 0], [info.width - 1, 0], [0, info.height - 1], [info.width - 1, info.height - 1]].map(([x, y]) => [...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3)])
  record('M4-M8', { viewport, frame, ...m })
  assert(m.plate.left >= 0 && m.plate.right <= viewport[0] && m.plate.top >= 64 && m.plate.bottom <= viewport[1] - 16)
  assert(m.ratio >= .66 && m.natural === m.plate.width && m.h1 === 1 && m.displayNames === 1 && m.screens <= 2)
  for (const pixel of m.corners) assert.deepEqual(pixel, [233, 229, 214])
  return m
}
async function main() {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    const page = await context.newPage(), errors = []
    page.on('pageerror', e => errors.push(e.message))
    await visit(page, '/summary')
    record('RENDERER', await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl'); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) }))
    await capture(page, 'summary-1920x1080')
    for (const [width, height] of [[1920, 1080], [3840, 1080], [1280, 720]]) {
      const offline = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
      await offline.addInitScript(() => { const getContext = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type, ...args) { return /webgl/.test(type) ? null : getContext.call(this, type, ...args) } })
      const fallback = await offline.newPage()
      await visit(fallback, '/')
      await fallback.locator('.summary-frame').waitFor()
      await ready(fallback)
      assert.equal(await fallback.locator('.bail-return').count(), 0)
      await capture(fallback, `offline-${width}x${height}`)
      const first = await offlineMeasure(fallback, [width, height], 'first')
      if (width === 1920) {
        await crop(fallback, 'crop-E9-3', 1000, 600)
        await crop(fallback, 'crop-E9-4', 628, 230)
        await crop(fallback, 'crop-weak-summary-lead', 1040, 232)
      }
      await fallback.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
      await capture(fallback, `offline-${width}x${height}-scrolled`)
      const second = await offlineMeasure(fallback, [width, height], 'scrolled')
      assert.deepEqual(first.plate, second.plate)
      await offline.close()
    }
    for (const [width, height] of [[1920, 1080], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      await visit(page, '/projects')
      assert.equal(await page.locator('li > a.listing-row').count(), 6)
      await capture(page, `listing-${width}x${height}`)
      record('LISTING', { width, rows: await page.locator('.listing-row').evaluateAll(rows => rows.map(r => ({ h: r.getBoundingClientRect().height, title: r.querySelector('h2').getBoundingClientRect().toJSON(), cells: [...r.children].map(c => c.getBoundingClientRect().width) }))) })
      if (width === 1920) await crop(page, 'crop-E7-1', 900, 400)
      for (const project of projects) {
        await visit(page, `/projects/${project.slug}`)
        const text = await page.locator('.project-sheet').textContent()
        for (const key of ['title', 'category', 'date', 'tagline', 'summary', 'role', 'problem', 'team']) if (project[key]) assert(text.includes(project[key]), `${project.slug} ${key}`)
        for (const key of ['contributions', 'outcomes', 'tools', 'skills', 'constraints']) for (const value of project[key] ?? []) assert(text.includes(value), `${project.slug} ${key}`)
        assert.equal(await page.locator('h1').count(), 1)
        record('HEAD/FORMS', { width, slug: project.slug, ...await page.evaluate(() => {
          const h = document.querySelector('h1'), range = document.createRange(); range.selectNodeContents(h)
          return { title: { size: getComputedStyle(h).fontSize, available: h.clientWidth, text: range.getBoundingClientRect().width }, head: document.querySelector('.project-head').getBoundingClientRect().height, meta: [...document.querySelectorAll('.project-ticket dd')].map(d => ({ text: d.textContent, width: d.clientWidth, overflow: d.scrollWidth > d.clientWidth, h: d.clientHeight })), problem: document.querySelector('.problem-pull').getBoundingClientRect().height, overflowX: document.documentElement.scrollWidth > innerWidth }
        }) })
        await capture(page, `project-${project.slug}-${width}x${height}`)
        if (width === 1920) {
          await capture(page, `project-${project.slug}-${width}x${height}-full`, { fullPage: true })
          await scrollAt(page, '[data-form="03"]', 240)
          await expect(page.locator('.run-head')).toHaveAttribute('data-rows', '4')
          await capture(page, `project-${project.slug}-${width}x${height}-scrolled`)
          if (project.slug === 'tencentgames') {
            await scrollAt(page, '[data-form="04"] > .form-perf', 520)
            await crop(page, 'crop-E6-3', 760, 370)
            await scrollAt(page, '.problem-pull', 400)
            await crop(page, 'crop-weak-problem', 760, 330)
            await scrollAt(page, '.impression-summary', 300)
            await crop(page, 'crop-weak-form01', 890, 280)
          }
          if (project.slug === 'songofmaka') {
            await scrollAt(page, '[data-form="05"] .specification', 350)
            await crop(page, 'crop-E6-4', 760, 330)
          }
          await page.evaluate(() => scrollTo(0, 0))
          await expect(page.locator('.run-head')).toHaveAttribute('data-rows', '0')
        }
      }
    }
    const tiles = await Promise.all(projects.map(async (p, i) => ({ input: await sharp(path.join(out, `b-project-${p.slug}-1920x1080.jpg`)).resize(640, 360).toBuffer(), left: i % 3 * 640, top: Math.floor(i / 3) * 360 })))
    await sharp({ create: { width: 1920, height: 720, channels: 3, background: '#E9E5D6' } }).composite(tiles).jpeg({ quality: 80 }).toFile(path.join(out, 'b-contact-sheet-projects.jpg'))
    await page.setViewportSize({ width: 1920, height: 1080 })
    await visit(page, '/v4-print?covers=1')
    const painterCheck = await page.evaluate(async ({ source, projects }) => {
      const painter = {}; new Function('exports', 'require', source)(painter, () => ({ PROJECTS: projects })); await painter.prepareCovers()
      return projects.map(project => {
        const make = options => { const c = document.createElement('canvas'); c.width = c.height = 240; painter.paintCover(c.getContext('2d'), project.slug, 240, 'poster', options); return c }
        const old = make(), explicit = make({ lettering: true }), blank = make({ lettering: false })
        const bytes = c => [...c.getContext('2d').getImageData(0, 0, 240, 32).data].join(',')
        return { slug: project.slug, compatibility: old.toDataURL() === explicit.toDataURL(), different: old.toDataURL() !== blank.toDataURL(), spine: bytes(old) === bytes(blank) }
      })
    }, { source: compile('components/print/covers.ts'), projects })
    for (const c of painterCheck) assert(c.compatibility && c.different && c.spine, c.slug)
    record('PAINTER', painterCheck)
    assert.deepEqual(errors, [])
    console.log('SELF-CHECKS COMPLETE')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
