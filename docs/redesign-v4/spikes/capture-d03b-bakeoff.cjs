/* Run against the owner's existing localhost:3000 server; never starts one. */
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const sharp = require('sharp')
const { chromium } = require('playwright')

const root = path.resolve(__dirname, '../../..')
const output = path.join(root, 'docs/redesign-v4/captures/d03b-crops')
const departures = [
  { subjects: ['a-5', 'c-5'], specified: 'Plain contact rows at 40u pitch', actual: '44px pitch (+4px), keeping the required 44px targets disjoint.' },
  { subjects: ['b-1', 'b-3', 'b-5', 'b-6'], specified: 'Sleeve bars shifted 6u right, 5u up; front width 640u for navigation', actual: 'Back bars shorten by 6px per bar, preserving the right edge: 640→562px for 14 bars; 280→250px for six; the three-bar heading stacks use the same 0/6/12px taper. Front widths are unchanged; heading stacks remain 40px wider than their tabs.' },
  { subjects: ['b-1', 'b-6'], specified: 'Divider tab rises 40u (44px floor)', actual: '44px tab height, applying the stated floor (+4px at 1u=1px).' },
  { subjects: ['b-4'], specified: 'Ink lettering on a row numeral cell', actual: 'Resting numerals use letter on dark row (ink in light); hover remains ink on jade, to preserve contrast.' },
  { subjects: ['a-6'], specified: 'Present groove hairlines ink', actual: 'The black pressing uses row hairlines in both states; ink-on-ink erased all four grooves in the first capture.' },
  { subjects: ['b-2'], specified: 'Disc protrusion 0.3S = 24px', actual: 'Disc protrusion at its centre is 33.9px (+9.9px), exposing its label as well as its grooves; S remains 80px, rotated −8°, disc diameter 72px.' },
  { subjects: ['b-5'], specified: '32px after the divider; tab padding 16px each side', actual: '20px after the tab (−12px); tab padding 15px per side (−1px each), with 20px reserved on the left for the wider rear sleeves. The complete group is 639.64px wide, inside its 640px cell.' },
  { subjects: ['c-5'], specified: '联系 at 30px on the cup', actual: '26px (−4px), raised 3px, so both glyphs fit the tapering bowl.' },
  { subjects: ['c-7'], specified: 'Bamboo spans viewport H=172 to B−40 at V16, 868px', actual: 'The isolated specimen uses a 280px culm (−588px), inside the required 440px cell; leaves retain their 40–64px scale.' },
]

async function canonicalProfile() {
  const source = await fs.readFile(path.join(root, 'lib/portfolio/profile.ts'), 'utf8')
  const exports = {}
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, require: () => ({}) })
  return exports.PROFILE
}

async function main() {
  await fs.mkdir(output, { recursive: true })
  const profile = await canonicalProfile()
  const expected = { email: profile.email, resumeLabel: 'RÉSUMÉ · PDF' }
  profile.capabilities.forEach((value, i) => { expected[`capabilities.${i}`] = value })
  profile.links.forEach((value, i) => { expected[`links.${i}.label`] = value.label })
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => localStorage.setItem('nd-theme', 'dark'))
    await page.goto('http://localhost:3000/v4-bakeoff', { waitUntil: 'networkidle' })
    await page.evaluate(async () => {
      await document.fonts.load('400 26px autarchist-vf')
      await document.fonts.load(`400 30px ${getComputedStyle(document.documentElement).getPropertyValue('--font-nd-xiaowei')}`, '唱片熊浩辰联系问壹贰叁肆')
      await document.fonts.ready
    })
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
    assert.equal(await page.locator('.bo-subject').count(), 21)
    assert.equal(await page.locator('canvas').count(), 0, 'The specimen must not contain a canvas')
    const renderer = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      if (!gl) return 'WebGL unavailable (the specimen itself uses only DOM/SVG)'
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      const value = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      return value
    })
    const checks = { viewport: { width: 1920, height: 1080, deviceScaleFactor: 1 }, renderer, pageRenderer: 'DOM and inline SVG; WebGL string is a detached environment probe only', fonts: [], departures, subjects: [], states: [], interactions: {}, errors }
    checks.fonts = await page.evaluate(() => [...document.fonts].filter(font => font.family.includes('autarchist') || font.status === 'loaded').map(font => ({ family: font.family, status: font.status })))
    for (const theme of ['dark', 'light']) {
      await page.locator(`[data-theme-choice="${theme}"]`).click()
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), theme)
      assert.equal(await page.evaluate(() => localStorage.getItem('nd-theme')), theme)
      await page.mouse.move(1900, 80)
      await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0) })
      for (const candidate of ['a', 'b', 'c']) {
        for (let subject = 1; subject <= 7; subject++) {
          const locator = page.locator(`[data-candidate="${candidate}"][data-subject="${subject}"]`)
          const result = await locator.evaluate((node, expected) => {
            const rect = element => {
              const box = element.getBoundingClientRect()
              return { x: box.x + scrollX, y: box.y + scrollY, width: box.width, height: box.height }
            }
            const style = getComputedStyle(node)
            const token = name => style.getPropertyValue(`--nd-${name}`).trim()
            const rgb = color => color.startsWith('#') ? color.slice(1).match(/../g).map(value => parseInt(value, 16)) : color.match(/[\d.]+/g).slice(0, 3).map(Number)
            const luminance = color => rgb(color).map(value => value / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0)
            const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05)
            const layoutBox = rect(node)
            const extents = [layoutBox, ...[...node.querySelectorAll('.bo-picture, .bo-object-ground, .bo-word, .bo-han, .bo-mono, button, a, [role="slider"]')].filter(element => {
              for (let parent = element; parent && parent !== node; parent = parent.parentElement) {
                const s = getComputedStyle(parent)
                if (s.display === 'none' || s.visibility === 'hidden') return false
              }
              return true
            }).map(rect)]
            const left = Math.min(...extents.map(r => r.x)), top = Math.min(...extents.map(r => r.y))
            const box = { x: left, y: top, width: Math.max(...extents.map(r => r.x + r.width)) - left, height: Math.max(...extents.map(r => r.y + r.height)) - top }
            const crop = { x: box.width > 400 || box.height > 300 ? box.x - 16 : box.x + box.width / 2 - 200, y: box.width > 400 || box.height > 300 ? box.y - 16 : box.y + box.height / 2 - 150, width: 400, height: 300 }
            const pictures = [...node.querySelectorAll('[data-picture]')].filter(element => getComputedStyle(element).display !== 'none').map(element => {
              const box = rect(element), axis = element.dataset.axis, floor = Number(element.dataset.floor)
              const measured = axis === 'width' ? box.width : box.height
              return { name: element.dataset.picture, box, axis, floor, measured, pass: measured >= floor - .05 }
            })
            const targets = [...node.querySelectorAll('button, a, [role="slider"]')].map(element => {
              const box = rect(element)
              return { label: element.getAttribute('aria-label') || element.textContent, box, pass: box.width >= 44 && box.height >= 44 }
            })
            const strings = [...node.querySelectorAll('[data-source]')].map(element => ({ source: element.dataset.source, actual: element.textContent, expected: expected[element.dataset.source], pass: element.textContent === expected[element.dataset.source] }))
            const words = [...node.querySelectorAll('*')].filter(element => [...element.childNodes].some(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim())).map(element => {
              const computed = getComputedStyle(element)
              let background = token('bed')
              if (element.closest('.bo-heading-tab, .bo-spine, svg')) background = token('sheet')
              const tab = element.closest('.bo-divider-tab')
              if (tab) background = token(tab.dataset.state === 'present' ? 'jade' : 'sheet')
              if (element.matches('.bo-spine-numeral')) background = token('row')
              const foreground = element instanceof SVGElement ? computed.fill : computed.color
              const ratio = contrast(foreground, background)
              return { text: element.textContent, fontSize: parseFloat(computed.fontSize), foreground, background, contrast: ratio, pass: ratio >= 4.5 }
            })
            const forbidden = [...node.querySelectorAll('*'), node].flatMap(element => {
              const s = getComputedStyle(element), bad = []
              for (const prop of ['backgroundImage', 'boxShadow', 'textShadow', 'filter', 'backdropFilter']) if (s[prop] !== 'none') bad.push(`${prop}: ${s[prop]}`)
              for (const prop of ['opacity', 'fillOpacity', 'strokeOpacity']) if (Number(s[prop]) !== 1) bad.push(`${prop}: ${s[prop]}`)
              for (const prop of ['color', 'fill', 'stroke', 'backgroundColor']) {
                const value = s[prop]
                if (value.startsWith('rgba(')) {
                  const alpha = Number(value.match(/[\d.]+/g)[3])
                  // A transparent background is absence of paint, not an alpha-tinted form.
                  if (alpha > 0 && alpha < 1) bad.push(`${prop}: ${value}`)
                }
              }
              return bad.map(value => ({ element: element.tagName, className: element.getAttribute('class'), value }))
            })
            const cell = rect(node.closest('.bo-cell'))
            return { box, layoutBox, crop, cell, pictures, targets, strings, words, forbidden, fitsCell: box.x >= cell.x - .1 && box.x + box.width <= cell.x + cell.width + .1 && box.height <= cell.height }
          }, expected)
          result.candidate = candidate
          result.subject = subject
          result.theme = theme
          result.departures = departures.filter(item => item.subjects.includes(`${candidate}-${subject}`))
          await locator.evaluate((node, crop) => node.setAttribute('data-capture-box', JSON.stringify(crop)), result.crop)
          await page.screenshot({ path: path.join(output, `${candidate}-${subject}-${theme}.png`), fullPage: true, clip: result.crop, animations: 'disabled' })
          checks.subjects.push(result)
        }
        const strip = page.locator(`[data-state-strip="${candidate}"]`)
        await strip.screenshot({ path: path.join(output, `${candidate}-states-${theme}.png`), animations: 'disabled' })
        checks.states.push(await strip.evaluate((node, theme) => ({ candidate: node.dataset.stateStrip, theme, states: [...node.querySelectorAll('.bo-state-row')].map(row => ({ name: row.querySelector('h3').textContent, disabled: [...row.querySelectorAll('button:disabled')].map(button => ({ label: button.textContent, disabled: button.disabled, focusable: button.tabIndex >= 0 && !button.disabled })), focusOutline: [...row.querySelectorAll('.bo-control[data-state="focus"]')].map(button => ({ width: getComputedStyle(button).outlineWidth, offset: getComputedStyle(button).outlineOffset, color: getComputedStyle(button).outlineColor })) })) }), theme))
        const bed = theme === 'dark' ? '#0A1310' : '#EAE5D6'
        const composites = []
        for (let i = 0; i < 7; i++) {
          const crop = path.join(output, `${candidate}-${i + 1}-${theme}.png`)
          const meta = await sharp(crop).metadata()
          assert.equal(meta.width, 400); assert.equal(meta.height, 300)
          composites.push({ input: crop, left: i % 4 * 400, top: Math.floor(i / 4) * 324 + 24 })
          const label = `<svg width="400" height="24"><text x="16" y="17" font-family="monospace" font-size="13" fill="${theme === 'dark' ? '#CFCBB8' : '#13251E'}">${candidate.toUpperCase()}${i + 1} · ${theme}</text></svg>`
          composites.push({ input: Buffer.from(label), left: i % 4 * 400, top: Math.floor(i / 4) * 324 })
        }
        await sharp({ create: { width: 1600, height: 648, channels: 3, background: bed } }).composite(composites).png().toFile(path.join(output, `${candidate}-contact-${theme}.png`))
      }
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({ path: path.join(output, `specimen-${theme}.png`), fullPage: true, animations: 'disabled' })
    }
    for (const candidate of ['a', 'b', 'c']) {
      const slider = page.locator(`[data-candidate="${candidate}"][data-subject="7"] [role="slider"]`)
      await slider.focus()
      await page.keyboard.press('ArrowDown')
      assert.equal(await slider.getAttribute('aria-valuenow'), '45')
      const box = await slider.boundingBox()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * .5)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * .8)
      await page.mouse.up()
      const dragged = Number(await slider.getAttribute('aria-valuenow'))
      assert(Math.abs(dragged - 80) <= 1)
      checks.interactions[candidate] = { keyboard: '40→45', pointer: `40→${dragged}` }
    }
    await page.keyboard.press('t')
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark')
    checks.interactions.theme = 'Toolbar, html data-theme, nd-theme persistence, and T shortcut checked in both themes.'
    checks.summary = {
      subjects: checks.subjects.length,
      pictureFails: checks.subjects.flatMap(s => s.pictures.filter(p => !p.pass).map(p => `${s.candidate}-${s.subject}-${s.theme}: ${p.name} ${p.measured} < ${p.floor}`)),
      contrastFails: checks.subjects.flatMap(s => s.words.filter(w => !w.pass).map(w => `${s.candidate}-${s.subject}-${s.theme}: ${w.text} ${w.contrast}`)),
      targetFails: checks.subjects.flatMap(s => s.targets.filter(t => !t.pass).map(t => `${s.candidate}-${s.subject}-${s.theme}: ${t.label}`)),
      styleFails: checks.subjects.flatMap(s => s.forbidden),
      stringFails: checks.subjects.flatMap(s => s.strings.filter(t => !t.pass)),
      cellFails: checks.subjects.filter(s => !s.fitsCell).map(s => `${s.candidate}-${s.subject}-${s.theme}`),
    }
    await fs.writeFile(path.join(output, 'checks.json'), JSON.stringify(checks, null, 2) + '\n')
    console.log(JSON.stringify({ renderer, output, ...checks.summary, errors }, null, 2))
    assert.equal(checks.subjects.length, 42)
    assert.equal(checks.summary.stringFails.length, 0, 'Source strings changed')
    assert.equal(checks.summary.styleFails.length, 0, 'Forbidden painted styles')
    assert.equal(checks.summary.targetFails.length, 0, 'Undersized targets')
    assert.equal(checks.summary.pictureFails.length, 0, 'Pictures below their floors')
    assert.equal(checks.summary.contrastFails.length, 0, 'Word contrast below 4.5:1')
    assert.equal(checks.summary.cellFails.length, 0, 'Subject extends beyond its cell')
    assert(checks.fonts.some(font => font.family === 'autarchist-vf' && font.status === 'loaded'), 'Autarchist must be loaded')
    assert.equal(errors.length, 0, 'Browser errors')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
