const { chromium, expect } = require('@playwright/test')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const root = path.resolve(__dirname, '../../..')
const out = path.join(root, 'docs/redesign-v4/captures/stage2')
const slugs = ['songofmaka', 'chuyuhong', 'tencentgames', 'nyuwelcome', 'shanghainoir', 'procgendungeon']
fs.mkdirSync(out, { recursive: true })

async function main() {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
  assert(!process.argv.includes('--check-cleanup'), 'Intentional failure to check browser cleanup')
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const visit = async route => {
    const response = await page.goto(`http://localhost:3000${route}`, { waitUntil: 'networkidle', timeout: 120000 })
    assert.equal(response.status(), 200, `Route failed: ${route}`)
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
  const checkEdges = async () => {
    const measurements = await page.evaluate(() => {
      const sheet = document.querySelector('.print-sheet').getBoundingClientRect()
      const edge = side => {
        const element = document.querySelector(`.sheet-edge-${side}`)
        const rect = element.getBoundingClientRect()
        const perf = getComputedStyle(element, '::after')
        const holeX = rect.left + rect.width / 2
        const perfX = rect.left + parseFloat(perf.left) + parseFloat(perf.width) / 2 + new DOMMatrix(perf.transform).m41
        return {
          hole: side === 'left' ? holeX - sheet.left : sheet.right - holeX,
          perforation: side === 'left' ? perfX - sheet.left : sheet.right - perfX,
          cutWidth: parseFloat(getComputedStyle(element, '::before').width),
        }
      }
      const tick = document.querySelector('.tick-tl')
      return {
        viewport: `${innerWidth}x${innerHeight}`, u: Math.min(innerHeight / 1080, innerWidth / 1500),
        sheet: { left: sheet.left, right: sheet.right }, left: edge('left'), right: edge('right'),
        railOffset: document.querySelector('.sheet-tabs-rail').getBoundingClientRect().left - sheet.right,
        tickWidth: tick.getBoundingClientRect().width,
        tickStroke: getComputedStyle(tick).borderRightWidth,
        keylineStroke: getComputedStyle(document.querySelector('.keyline')).outlineWidth,
      }
    })
    console.log('SHEET EDGES', JSON.stringify(measurements))
    for (const side of ['left', 'right']) {
      assert(Math.abs(measurements[side].hole - 14 * measurements.u) < 1 / 64, `${side} hole offset`)
      assert(Math.abs(measurements[side].perforation - 28 * measurements.u) < 1 / 64, `${side} perforation offset`)
      assert.equal(measurements[side].cutWidth, 1.5)
    }
    assert(Math.abs(measurements.left.hole - measurements.right.hole) < .001)
    assert(Math.abs(measurements.left.perforation - measurements.right.perforation) < .001)
    assert.equal(measurements.railOffset, 0)
    assert(Math.abs(measurements.tickWidth - 10 * measurements.u) < 1 / 64)
    assert.equal(measurements.tickStroke, measurements.keylineStroke)
  }
  const audit = async () => {
    const faults = await page.evaluate(() => {
      const palette = ['#E9E5D6', '#FAF8F0', '#EEF2E6', '#B9C2B4', '#13251E', '#C3D8C8', '#9DB8A5', '#0E9F6E', '#0A6B4B'].map(hex => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`)
      const faults = []
      for (const el of document.querySelectorAll('main *, .bail *, dialog *')) {
        const s = getComputedStyle(el)
        if (!el.getClientRects().length || s.visibility === 'hidden' || el.closest('svg')) continue
        for (const property of ['color', 'backgroundColor']) if (!palette.includes(s[property]) && s[property] !== 'rgba(0, 0, 0, 0)') faults.push(`${el.className} ${property}: ${s[property]}`)
        if ([...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim())) {
          const u = el.closest('dialog') || innerWidth <= 900 ? 1 : Math.min(innerHeight / 1080, innerWidth / 1500)
          const size = parseFloat(s.fontSize)
          if (size > Math.max(14, 20 * u) + .1 && size < 40 * u - .1) faults.push(`${el.className} intermediate type: ${size}`)
          if (el.scrollWidth > el.clientWidth + 1 && s.display !== 'inline') faults.push(`${el.className} text overflow`)
        }
      }
      if (document.documentElement.scrollWidth > innerWidth) faults.push('viewport overflow')
      for (const copy of document.querySelectorAll('.project-head-copy, .impression-copy, .listing-copy')) {
        const parent = copy.parentElement.getBoundingClientRect(), rect = copy.getBoundingClientRect()
        if (rect.bottom > parent.bottom + 1 || rect.right > parent.right + 1) faults.push(`${copy.className} outside parent`)
      }
      return faults
    })
    assert.deepEqual(faults, [], `Style/overflow audit ${page.url()}`)
  }
  const openContact = async () => {
    await page.locator('.bail-nav [aria-haspopup="dialog"]').click()
    await page.getByRole('dialog').waitFor()
    await page.evaluate(() => Promise.all(document.querySelector('dialog').getAnimations().map(animation => animation.finished)))
    const location = await page.evaluate(() => ({
      currents: document.querySelectorAll('.bail-nav [aria-current]').length,
      right: document.querySelector('.contact-slip').getBoundingClientRect().right,
      edge: document.querySelector('.print-sheet').getBoundingClientRect().right,
      currentColor: getComputedStyle(document.querySelector('.bail-nav [aria-current]')).backgroundColor,
      openColor: getComputedStyle(document.querySelector('.bail-nav [aria-expanded="true"]')).backgroundColor,
    }))
    assert.equal(location.currents, 1)
    assert(Math.abs(location.right - location.edge) < 1, 'Slip must feed over the sheet edge')
    assert.notEqual(location.currentColor, location.openColor)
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
  const smallModes = await page.evaluate(() => [...document.querySelectorAll('.specimen-covers')].map(section => [...section.querySelectorAll('.size-108 canvas')].map(canvas => canvas.toDataURL())))
  assert.deepEqual(smallModes[0], smallModes[1], 'Small covers must use flat levels in both modes')
  const canonical = await (await context.request.get('http://localhost:3000/portfolio.json')).json()
  await capture('specimen-1920x1080')
  await capture('specimen-1920x1080-full', { fullPage: true })
  await capture('crop-stubs', { clip: { x: 390, y: 238, width: 400, height: 300 } })
  await capture('crop-tabs', { clip: { x: 1370, y: 72, width: 400, height: 300 } })
  await capture('crop-keyline', { clip: { x: 1140, y: 245, width: 400, height: 300 } })
  await visit('/v4-print?covers=1')
  await capture('covers-1920x1080')

  await visit('/v4-print?tabs=1')
  const specimen = page.locator('[data-tab-specimen]')
  const tabs = page.locator('.sheet-tab')
  assert.equal(await tabs.count(), 7)
  assert.equal(await page.locator('a.sheet-tab').count(), 7)
  await expect(tabs.nth(0)).toHaveAttribute('href', '/')
  await expect(tabs.nth(1)).toHaveAttribute('href', '/?record=songofmaka')
  await page.getByRole('button', { name: 'Scene highlight' }).click()
  await expect(tabs.nth(1)).toHaveClass(/is-highlighted/)
  await expect(tabs.nth(3)).toHaveAttribute('aria-current', 'page')
  assert.deepEqual(await tabs.nth(1).evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]), ['rgb(19, 37, 30)', 'rgb(250, 248, 240)'])
  assert.equal(await page.locator('.stub-plain').evaluate(el => getComputedStyle(el, '::before').content), 'none')
  assert.equal(await page.locator('.stub-plain').evaluate(el => el.hasAttribute('plain')), false)
  await capture('tabs-api-1920x1080')
  await tabs.nth(2).hover()
  await expect(specimen).toHaveAttribute('data-highlighted', '1')
  await page.mouse.move(0, 400)
  await expect(specimen).toHaveAttribute('data-highlighted', 'none')
  await tabs.nth(4).focus()
  await expect(specimen).toHaveAttribute('data-highlighted', '3')
  await page.keyboard.press('Tab')
  await expect(specimen).toHaveAttribute('data-highlighted', '4')
  await tabs.nth(5).evaluate(el => el.blur())
  await expect(specimen).toHaveAttribute('data-highlighted', 'none')
  await tabs.nth(1).click()
  await expect(specimen).toHaveAttribute('data-current', '0')
  assert(page.url().endsWith('/v4-print?tabs=1'), 'onPick must intercept a plain click')
  await tabs.nth(0).focus()
  await page.keyboard.press('Enter')
  await expect(specimen).toHaveAttribute('data-current', 'desk')
  const modifiedIntercepted = await tabs.nth(2).evaluate(el => {
    let intercepted
    document.addEventListener('click', event => { intercepted = event.defaultPrevented; event.preventDefault() }, { once: true })
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }))
    return intercepted
  })
  assert.equal(modifiedIntercepted, false, 'Modified clicks must retain native link behavior')
  await expect(specimen).toHaveAttribute('data-current', 'desk')

  for (const slug of slugs) {
    await visit(`/projects/${slug}`)
    await checkHead(slug)
    await audit()
    const text = await page.locator('.project-sheet').textContent()
    const project = canonical.projects.find(project => project.slug === slug)
    for (const key of ['title', 'category', 'date', 'tagline', 'summary', 'role']) assert(text.includes(project[key]), `${slug} canonical ${key}`)
    if (slug === 'tencentgames') {
      await checkEdges()
      assert.equal(await page.locator('.artwork-aperture').count(), 0)
    }
    await capture(`project-${slug}-1920x1080`)
    await capture(`project-${slug}-1920x1080-full`, { fullPage: true })
    if (slug === 'tencentgames') {
      await page.evaluate(() => scrollTo(0, document.querySelector('#form-03-contributions').getBoundingClientRect().top + scrollY - 180))
      await capture('crop-forms', { clip: { x: 575, y: 150, width: 400, height: 300 } })
    }
    if (['tencentgames', 'shanghainoir'].includes(slug)) {
      await page.setViewportSize({ width: 3440, height: 1440 })
      await visit(`/projects/${slug}`)
      await checkHead(slug)
      await audit()
      await capture(`project-${slug}-3440x1440`)
      if (slug === 'tencentgames') await checkEdges()
      await page.setViewportSize({ width: 1920, height: 1080 })
    }
  }
  const sharp = require('sharp')
  const tiles = await Promise.all(slugs.map(async (slug, index) => ({
    input: await sharp(path.join(out, `b-project-${slug}-1920x1080.jpg`)).resize(640, 360).toBuffer(),
    left: (index % 3) * 640, top: Math.floor(index / 3) * 360,
  })))
  await sharp({ create: { width: 1920, height: 720, channels: 3, background: '#E9E5D6' } }).composite(tiles).jpeg({ quality: 80 }).toFile(path.join(out, 'b-contact-sheet-projects.jpg'))
  await visit('/projects')
  assert.equal(await page.locator('.listing-row').count(), 6)
  const last = await page.locator('.listing-row').last().boundingBox()
  assert(last.y + last.height <= 1080, 'Six projects must fit the first screen')
  await audit()
  assert.equal(await page.locator('.sheet-tab[aria-current]').count(), 0)
  await capture('listing-1920x1080')
  await visit('/about')
  await audit()
  assert.equal(await page.locator('.sheet-tab[aria-current]').count(), 0)
  const aboutText = await page.locator('.about-entry').evaluateAll(entries => entries.map(entry => entry.querySelector('.about-opening').textContent + entry.querySelector('.about-detail').textContent))
  assert.deepEqual(aboutText, canonical.profile.about.slice(1), 'About pulls must retain every original character')
  await capture('about-1920x1080')
  await capture('about-1920x1080-full', { fullPage: true })
  await openContact()
  await capture('contact-1920x1080')
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  await expect(page.getByRole('link', { name: 'Contact', exact: true })).toBeFocused()
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await page.emulateMedia({ reducedMotion })
    for (const method of ['button', 'escape']) {
      await page.getByRole('link', { name: 'Contact', exact: true }).click()
      await page.getByRole('dialog').waitFor()
      await page.evaluate(() => Promise.all(document.querySelector('dialog').getAnimations().map(animation => animation.finished)))
      if (method === 'button') await page.getByRole('button', { name: 'Tear off', exact: true }).click()
      else await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'detached' })
      await expect(page.getByRole('link', { name: 'Contact', exact: true })).toBeFocused()
    }
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await visit('/summary')
  await audit()
  assert.equal(await page.locator('.sheet-tab[aria-current]').count(), 0)
  await capture('summary-1920x1080')
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await capture('summary-1920x1080-scrolled')
  await page.setViewportSize({ width: 3840, height: 1080 })
  await visit('/summary')
  await capture('summary-3840x1080')
  await openContact()
  await capture('contact-summary-3840x1080')
  await visit('/projects')
  await openContact()
  await capture('contact-3840x1080')
  await page.setViewportSize({ width: 1280, height: 720 })
  for (const slug of slugs) {
    await visit(`/projects/${slug}`)
    await checkHead(slug)
    await audit()
    assert(await page.evaluate(() => [...document.querySelectorAll('.sheet-tab')].every(e => e.scrollWidth <= e.clientWidth)))
  }
  for (const route of ['/projects', '/summary', '/about']) {
    await visit(route)
    await audit()
    await openContact()
    await capture(`contact-${route.slice(1)}-1280x720`)
  }
  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1920, height: 1080 } })
  const plain = await noJs.newPage()
  await plain.goto('http://localhost:3000/projects/tencentgames', { waitUntil: 'networkidle' })
  assert.equal(await plain.locator('h1').textContent(), 'Tencent Games')
  assert(await plain.locator('.project-form').count() >= 6)
  assert.equal(await plain.locator('a[href="/?record=tencentgames"]').count(), 2)
  console.log('SELF-CHECKS: width axis, tab links/pick/hover/focus/highlight, plain stub, sheet edges/rail/ticks, 6 visible rows, project heads at three sizes, no-art Tencent, contact Escape/tear-off with normal/reduced motion, SSR/no-JS passed')
  console.log('PAGE ERRORS', JSON.stringify(errors))
  assert.equal(errors.length, 0)
  } finally {
    await browser.close()
    console.log('BROWSER CLOSED')
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
