const { chromium } = require('@playwright/test')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const root = path.resolve(__dirname, '../../..')
const out = path.join(root, 'docs/redesign-v4/captures/stage1')
fs.mkdirSync(out, { recursive: true })

async function main() {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const visit = async route => {
    await page.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle', timeout: 120000 })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => [...document.querySelectorAll('.cover-plate canvas')].every(canvas => canvas.dataset.painted === 'true'))
    await page.waitForFunction(() => !document.querySelector('.route-reveal.is-printing'))
  }
  const capture = async (name, options = {}) => page.screenshot({ path: path.join(out, `b-${name}.jpg`), type: 'jpeg', quality: 80, style: 'nextjs-portal { display: none !important; }', ...options })
  const checkHead = async slug => {
    const measurements = await page.evaluate(() => {
      const head = document.querySelector('.project-head').getBoundingClientRect()
      const copy = document.querySelector('.project-head-copy').getBoundingClientRect()
      return { headBottom: head.bottom, copyBottom: copy.bottom, overflowX: document.documentElement.scrollWidth > innerWidth }
    })
    console.log('PROJECT', slug, measurements)
    assert(!measurements.overflowX, `${slug} horizontal overflow`)
    assert(measurements.copyBottom <= measurements.headBottom + 1, `${slug} head overflow`)
  }
  await visit('/v4-print')
  const rendering = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    const span = document.createElement('span')
    span.textContent = 'ARCHIVO WIDTH TEST'
    Object.assign(span.style, { fontFamily: getComputedStyle(document.documentElement).getPropertyValue('--font-sans'), fontSize: '100px', display: 'inline-block', fontVariationSettings: '"wdth" 62, "wght" 900' })
    document.body.append(span)
    const narrow = span.getBoundingClientRect().width
    span.style.fontVariationSettings = '"wdth" 100, "wght" 900'
    const normal = span.getBoundingClientRect().width
    span.remove()
    return { renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'WebGL unavailable', narrow, normal, fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => ({ family: f.family, stretch: f.stretch, weight: f.weight })) }
  })
  console.log('RENDERING', JSON.stringify(rendering))
  assert(rendering.narrow < rendering.normal * .85, 'Archivo wdth axis did not change glyph width')
  await capture('specimen-1920x1080')
  await capture('specimen-1920x1080-full', { fullPage: true })
  await capture('crop-stubs', { clip: { x: 390, y: 238, width: 400, height: 300 } })
  await capture('crop-tabs', { clip: { x: 1370, y: 72, width: 400, height: 300 } })
  await capture('crop-keyline', { clip: { x: 1140, y: 245, width: 400, height: 300 } })
  await visit('/v4-print?covers=1')
  await capture('covers-1920x1080')

  // Longest canonical title, longest summary, and the intentionally artwork-free sheet.
  for (const slug of ['nyuwelcome', 'procgendungeon', 'songofmaka', 'shanghainoir', 'tencentgames']) {
    await visit(`/projects/${slug}`)
    await checkHead(slug)
    if (slug === 'tencentgames') assert.equal(await page.locator('.artwork-aperture').count(), 0)
    await capture(`project-${slug}-1920x1080`)
    await capture(`project-${slug}-1920x1080-full`, { fullPage: true })
    if (slug === 'tencentgames') {
      await page.evaluate(() => scrollTo(0, document.querySelector('#form-03-contributions').getBoundingClientRect().top + scrollY - 180))
      await capture('crop-forms', { clip: { x: 575, y: 150, width: 400, height: 300 } })
    }
    await page.setViewportSize({ width: 3440, height: 1440 })
    await visit(`/projects/${slug}`)
    await checkHead(slug)
    await capture(`project-${slug}-3440x1440`)
    await page.setViewportSize({ width: 1920, height: 1080 })
  }
  await visit('/projects')
  assert.equal(await page.locator('.listing-row').count(), 6)
  const last = await page.locator('.listing-row').last().boundingBox()
  assert(last.y + last.height <= 1080, 'Six projects must fit the first screen')
  await capture('listing-1920x1080')
  await visit('/about')
  await capture('about-1920x1080')
  await page.getByRole('link', { name: 'Contact', exact: true }).click()
  await page.getByRole('dialog').waitFor()
  await page.evaluate(() => Promise.all(document.querySelector('dialog').getAnimations().map(animation => animation.finished)))
  await capture('contact-1920x1080')
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Contact')
  await visit('/summary')
  await capture('summary-1920x1080')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await capture('summary-1920x1080-scrolled')
  await page.setViewportSize({ width: 3840, height: 1080 })
  await visit('/summary')
  await capture('summary-3840x1080')
  await page.setViewportSize({ width: 1280, height: 720 })
  for (const slug of ['songofmaka', 'chuyuhong', 'tencentgames', 'nyuwelcome', 'shanghainoir', 'procgendungeon']) {
    await visit(`/projects/${slug}`)
    await checkHead(slug)
    assert(await page.evaluate(() => [...document.querySelectorAll('.sheet-tab')].every(e => e.scrollWidth <= e.clientWidth)))
  }
  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1920, height: 1080 } })
  const plain = await noJs.newPage()
  await plain.goto('http://localhost:3000/projects/tencentgames', { waitUntil: 'networkidle' })
  assert.equal(await plain.locator('h1').textContent(), 'Tencent Games')
  assert(await plain.locator('.project-form').count() >= 6)
  assert.equal(await plain.locator('a[href="/?record=tencentgames"]').count(), 2)
  console.log('SELF-CHECKS: width axis, 6 visible rows, project heads at three sizes, no-art Tencent, contact Escape, SSR/no-JS passed')
  console.log('PAGE ERRORS', JSON.stringify(errors))
  await browser.close()
  assert.equal(errors.length, 0)
}
main().catch(error => { console.error(error); process.exitCode = 1 })
