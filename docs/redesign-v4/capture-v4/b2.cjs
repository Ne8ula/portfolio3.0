/* Direction 04 first cut: DOM checks, then --checkpoint for C1–C12. Existing :3000 only. */
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')
const { chromium } = require('playwright')
const root = path.resolve(__dirname, '../../..')
const base = 'http://localhost:3000'
const lum = rgb => rgb.map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0)
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05)
assert.equal(contrast([255,255,255], [0,0,0]), 21)
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')

async function run({ source, flatten }) {
  const checkpoint = process.argv.includes('--checkpoint')
  const out = path.join(root, 'docs/redesign-v4/captures', checkpoint ? 'b3-checkpoint' : 'b2-stage')
  await fs.mkdir(out, { recursive: true })
  const checks = [], frames = [], errors = [], facts = {}
  flatten(await source('lib/portfolio/profile.ts', 'PROFILE'), 'profile', facts)
  const projects = await source('lib/projects/catalog.ts', 'PROJECTS')
  for (const project of projects) flatten(project, `projects.${project.slug}`, facts)
  const check = (name, pass, detail = '') => { const line = `${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`; checks.push({ name, pass, detail }); console.log(line) }
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  let renderer = 'unverified'
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => { if (!localStorage.getItem('nd-theme')) localStorage.setItem('nd-theme', 'dark') })
    const go = async route => {
      await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 60000 })
      await page.locator('[data-bar]').first().waitFor({ timeout: 60000 })
      await page.evaluate(() => document.fonts.ready)
      await page.addStyleTag({ content: 'nextjs-portal { display:none!important }' })
      if (route === '/' || route.startsWith('/?')) await page.waitForFunction(() => document.querySelector('[data-nd-stage][data-ready="true"]') || document.querySelector('.notes-summary'), { timeout: 60000 })
      await page.waitForTimeout(700)
    }
    const shot = async (name, options = {}) => { const file = `${name}.png`; await page.screenshot({ path: path.join(out, file), ...options }); frames.push(file); return path.join(out, file) }
    const bar = async name => { const file = `${name}.png`; await page.locator('[data-bar]').screenshot({ path: path.join(out, file) }); frames.push(file) }
    const theme = async value => { await page.evaluate(value => { localStorage.setItem('nd-theme', value); document.documentElement.dataset.theme = value; dispatchEvent(new Event('nd-theme')) }, value); await page.waitForTimeout(700) }
    const letteringContrast = async selector => {
      const rects = await page.locator(selector).evaluateAll(nodes => nodes.filter(n => n.checkVisibility() && !n.closest('[hidden]')).map(n => { const r = n.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, color: getComputedStyle(n).color.match(/[\d.]+/g).slice(0,3).map(Number) } }).filter(r => r.right - r.x > 2 && r.bottom - r.y > 2))
      const hide = await page.addStyleTag({ content: `${selector} { color: transparent!important }` })
      const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true })
      await hide.evaluate(n => n.remove())
      let worst = Infinity
      for (const r of rects) for (let y = Math.max(0, Math.floor(r.y)); y < Math.min(info.height, r.bottom); y++) for (let x = Math.max(0, Math.floor(r.x)); x < Math.min(info.width, r.right); x++) { const i = (y * info.width + x) * 3; worst = Math.min(worst, contrast(r.color, [data[i], data[i+1], data[i+2]])) }
      return worst
    }
    const basic = async route => {
      const result = await page.evaluate(expected => {
        const visible = n => n.checkVisibility() && !n.closest('[hidden]')
        const badFacts = [...document.querySelectorAll('[data-fact]')].filter(n => n.textContent !== expected[n.dataset.fact]).map(n => n.dataset.fact)
        const controls = [...document.querySelectorAll('[data-bar] a,[data-bar] button')].filter(visible)
        const edges = [...controls, ...document.querySelectorAll('[data-pointer],[data-bar-record],.record-bar-rail')].filter(visible)
        const overflow = edges.filter(n => { const r = n.getBoundingClientRect(); return r.left < -.5 || r.top < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5 }).map(n => n.getAttribute('aria-label') || n.getAttribute('class') || n.textContent)
        const targets = controls.filter(n => { const r = n.getBoundingClientRect(); return r.width < 43.99 || r.height < 43.99 }).map(n => n.textContent)
        return { pointers: document.querySelectorAll('[data-pointer]').length, mist: document.querySelectorAll('[data-mist]').length, arms: document.querySelectorAll('[data-form="arm"]').length, cue: !!document.querySelector('[data-device="cue"],.needle-cue'), badFacts, overflow, targets }
      }, facts)
      check(`one pointer / one mist / no Arm ${route}`, result.pointers === 1 && result.mist === 1 && result.arms === 0, `${result.pointers}/${result.mist}/${result.arms}`)
      check(`literal facts ${route}`, !result.badFacts.length, result.badFacts.join(', '))
      check(`bar containment and 44px targets ${route}`, !result.overflow.length && !result.targets.length, [...result.overflow, ...result.targets].join(', '))
      check(`no idle cue ${route}`, !result.cue)
    }
    await go('/')
    renderer = await page.evaluate(() => { const gl = document.querySelector('.needle-canvas')?.getContext('webgl2') ?? document.createElement('canvas').getContext('webgl2'); if (!gl) return 'WebGL unavailable'; const ext = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) })
    console.log(`RENDERER ${renderer}`)
    if (!checkpoint) {
      await page.waitForTimeout(2000)
      await bar('bar-desk-dark')
      const angle = await page.locator('[data-bar-label]').evaluate(n => getComputedStyle(n).transform)
      await page.waitForTimeout(1000)
      check('label turns in 1s', angle !== await page.locator('[data-bar-label]').evaluate(n => getComputedStyle(n).transform))
      await page.locator('[data-bar-band="about"]').hover(); await page.waitForTimeout(400)
      const error = await page.evaluate(() => { const word = document.querySelector('[data-bar-word="about"]').getBoundingClientRect(); const tip = document.querySelector('[data-pointer-tip]').getBoundingClientRect(); return Math.abs(tip.x + tip.width / 2 - word.x - word.width / 2) })
      check('pointer x within 2c after 400ms', error <= 2, `${error.toFixed(3)}px`)
      await bar('bar-about-dark')
      const pointer = await page.locator('[data-pointer]').evaluate(n => ({ height: n.getBBox().height, tip: document.querySelector('[data-pointer-tip]').getBoundingClientRect().bottom, word: document.querySelector('[data-bar-word="about"]').getBoundingClientRect().top, rail: getComputedStyle(document.querySelector('.record-bar-rail')).height }))
      check('pointer 64c tall', pointer.height >= 64, `${pointer.height.toFixed(1)}c silhouette; ${pointer.rail} rail`)
      check('pointer tip just above cap line', Math.abs(pointer.tip - pointer.word) <= 1, `${(pointer.word - pointer.tip).toFixed(2)}px from line box; caps inset 6c`)
      await page.mouse.move(1800, 900); await page.waitForTimeout(800)
      await page.locator('[data-theme-window]').screenshot({ path: path.join(out, 'window-night.png') })
      await page.locator('.record-bar-panes').click(); await page.waitForTimeout(700)
      check('window switches day', await page.locator('html').getAttribute('data-theme') === 'light')
      await bar('bar-desk-light'); await page.locator('[data-theme-window]').screenshot({ path: path.join(out, 'window-day.png') })
      await page.locator('.record-bar-panes').click(); await page.waitForTimeout(700)
      await basic('/')
      await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(500)
      const positions = await page.locator('[data-bar-word]').evaluateAll(ns => ns.map(n => [n.dataset.barWord, n.getBoundingClientRect().x]))
      const before = await page.screenshot()
      await page.locator('[data-bar-band="contact"]').click(); await page.waitForTimeout(800)
      const after = await page.screenshot(); await shot('contact-mist-dark')
      const mean = async buffer => { const { data } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true }); let sum = 0; for (let i = 0; i < data.length; i += 3) sum += lum([data[i], data[i+1], data[i+2]]); return sum / (data.length / 3) }
      const a = await mean(before), b = await mean(after)
      check('night overlay does not dim mean luminance', b >= a, `${a.toFixed(4)} → ${b.toFixed(4)}`)
      check('contact inert background; one ESC CLOSE; no Player', await page.evaluate(() => document.querySelector('.notes-page').inert && document.querySelectorAll('.notes-contact [data-contact-close]').length === 1 && !document.querySelector('.notes-contact .player')))
      const contactContrast = await page.locator('.notes-contact-draw').evaluate(n => { const css = getComputedStyle(n); return [css.color, css.backgroundColor].map(c => c.match(/[\d.]+/g).slice(0,3).map(Number)) })
      check('contact lettering 7:1', contrast(...contactContrast) >= 7, contrast(...contactContrast).toFixed(2))
      await theme('light'); await shot('contact-mist-light'); await theme('dark')
      await page.keyboard.press('Escape'); await page.waitForTimeout(750)
      check('Escape restores contact background', await page.evaluate(() => !document.querySelector('.notes-page').inert && !document.querySelector('[data-contact-open]')))
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('Enter'); await page.waitForTimeout(1300)
      check('MAIN Enter opens crate', await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'CRATE')
      const shifted = await page.locator('[data-bar-word]').evaluateAll(ns => ns.map(n => [n.dataset.barWord, n.getBoundingClientRect().x]))
      check('bar words do not move between MAIN and CRATE', positions.every(([id, x]) => shifted.find(p => p[0] === id)?.[1] === x))
      await basic('/?view=crate'); await shot('crate-dark')
      await page.keyboard.press('1'); await page.waitForTimeout(1500)
      check('crate 1 selects deck', await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'DECK')
      await basic('/?record=songofmaka')
      await page.keyboard.press('Enter'); await page.waitForTimeout(1300)
      check('deck Enter drops band', await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'T1')
      await page.keyboard.press('Escape'); await page.waitForTimeout(1200)
      await page.keyboard.press('f'); await page.waitForTimeout(2500)
      check('F opens notes with one pointer', await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'NOTES' && await page.locator('[data-pointer]').count() === 1)
      await page.keyboard.press('Escape'); await page.waitForTimeout(1500)
      check('notes Escape restores deck', await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'DECK')
      await page.keyboard.press('q'); await page.waitForTimeout(150); await page.keyboard.press('x')
      await page.evaluate(() => new Promise(requestAnimationFrame))
      check('key cuts ASK rise to ready in one frame', await page.locator('[data-nd-stage]').getAttribute('data-ask-phase') === 'ready' && await page.evaluate(() => window.__nd.scene.askReady()))
      await page.keyboard.press('Escape'); await page.waitForTimeout(1400)
      check('ASK closes to the shot left', await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'DECK')
      await go('/?ask=1'); await basic('/?ask=1')
      check('direct ASK ready without rise', await page.locator('[data-nd-stage]').getAttribute('data-ask-phase') === 'ready')
      check('ASK bar above mist', await page.evaluate(() => Number(getComputedStyle(document.querySelector('.needle-chrome')).zIndex) > Number(getComputedStyle(document.querySelector('[data-mist]')).zIndex)))
      await page.evaluate(() => { const scene = window.__nd.scene; window.__b2AskCalls = []; for (const name of ['setQuestion','setAnswering']) { const original = scene[name]; scene[name] = (...args) => { window.__b2AskCalls.push([name, ...args]); return original?.(...args) } } })
      await page.locator('[data-question="0"]').click(); await page.waitForTimeout(600); await shot('ask-answer-dark')
      const askContrast = await letteringContrast('.needle-column [data-question] span,.needle-column .notes-answer [data-fact],.needle-column .notes-answer-han')
      check('ASK worst-pixel lettering 7:1', askContrast >= 7, askContrast.toFixed(2))
      await theme('light'); await shot('ask-answer-light'); await theme('dark')
      check('one answer open', await page.locator('.notes-answer:visible').count() === 1)
      await page.locator('[data-question="1"]').click()
      check('second answer replaces first', await page.locator('.notes-answer:visible').count() === 1 && await page.locator('[data-question="1"]').getAttribute('aria-expanded') === 'true')
      await page.locator('[data-question="own"]').click()
      check('own question is honestly unavailable', await page.getByRole('status').textContent() === 'NOT AVAILABLE YET')
      await page.waitForTimeout(650)
      check('question and unavailable calls reach scene', await page.evaluate(() => { const calls = window.__b2AskCalls; return calls.some(([name, value]) => name === 'setQuestion' && value === 1) && calls.some(([name, value]) => name === 'setQuestion' && value === null) && calls.filter(([name]) => name === 'setAnswering').map(([, value]) => value).slice(-2).join() === 'true,false' }))
      await page.keyboard.press('Escape'); await page.waitForTimeout(1300)
      check('ASK Escape returns MAIN URL', new URL(page.url()).search === '', `${new URL(page.url()).search || '/'}; ${await page.locator('[data-nd-stage]').getAttribute('data-shot')}`)
      await page.locator('[data-gourd-hit]').click(); await page.waitForTimeout(150)
      await page.mouse.click(1750, 900); await page.evaluate(() => new Promise(requestAnimationFrame))
      check('click cuts gourd rise to ready without closing', await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'ASK' && await page.locator('[data-nd-stage]').getAttribute('data-ask-phase') === 'ready')
      await page.locator('[data-gourd-hit]').click(); await page.waitForTimeout(1300)
      check('gourd closes ASK', await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'MAIN')
      await page.locator('[data-gourd-hit]').click()
      await page.waitForTimeout(2350)
      check('gourd rise writes rows and reaches ready', await page.locator('[data-nd-stage]').getAttribute('data-ask-phase') === 'ready')
      await page.keyboard.press('Escape'); await page.waitForTimeout(1300)
      for (const route of ['/about', '/projects', '/summary', ...projects.map(p => '/projects/' + p.slug)]) { await go(route); await basic(route); if (route === '/projects/songofmaka') await shot('notes-first-screen-dark') }
      for (const [width, height] of [[3440,1440], [3840,1080], [1024,768], [390,844]]) { await page.setViewportSize({ width, height }); await go('/about'); await basic(`${width}×${height}`) }
      await page.setViewportSize({ width: 1920, height: 1080 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await go('/?ask=1')
      check('reduced ASK directly ready', await page.locator('[data-nd-stage]').getAttribute('data-ask-phase') === 'ready')
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      const fallback = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
      await fallback.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type, ...args) { return String(type).startsWith('webgl') ? null : get.call(this, type, ...args) } })
      await fallback.goto(base + '/?ask=1'); await fallback.locator('[data-question="0"]').click()
      check('no-WebGL ASK works', await fallback.locator('.notes-answer:visible').count() === 1 && await fallback.locator('[data-pointer]').count() === 1)
      await fallback.screenshot({ path: path.join(out, 'ask-no-webgl.png') }); await fallback.close()
    } else {
      await theme('dark'); await page.waitForTimeout(10000)
      const main = await shot('C1-main')
      const thumbnail = await sharp(main).resize(320).toBuffer()
      await sharp(main).composite([{ input: thumbnail, left: 1584, top: 884 }]).png().toFile(path.join(out, 'C1.png'))
      const hasPush = await page.evaluate(() => typeof window.__nd?.scene.pushLantern === 'function')
      for (const [name, dir] of [['left', -1], ['right', 1]]) { await page.evaluate(dir => window.__nd?.scene.pushLantern?.(dir), dir); await page.waitForTimeout(150); await shot(`C2-${name}`) }
      check('C2 push API exists', hasPush, 'Pool centroid and line stability belong to scene checks; stills are provisional until then.')
      const crop = await page.evaluate(() => { const a = window.__nd?.scene.anchors().objects; const points = a ? ['deckMin','deckMax','lanternMin','lanternMax'].map(k => a[k]).filter(Boolean) : []; if (points.length < 4) return { x: 700, y: 250, width: 1000, height: 600 }; const x = Math.max(0, Math.floor(Math.min(...points.map(p => p.x)) - 30)), y = Math.max(0, Math.floor(Math.min(...points.map(p => p.y)) - 30)); return { x, y, width: Math.min(innerWidth - x, Math.ceil(Math.max(...points.map(p => p.x)) - x + 30)), height: Math.min(innerHeight - y, Math.ceil(Math.max(...points.map(p => p.y)) - y + 30)) } })
      await shot('C3', { clip: crop })
      let l2 = 'L2 not measured'
      try {
        const hooks = await page.evaluate(() => ({ slabTop: window.__nd?.scene.anchors().slabTop }))
        const measured = await require('./lamp.cjs').measure(main, path.join(out, 'C3-L2-mask.png'), 'dark', hooks)
        l2 = `L2 A:B ${measured.ratio.toFixed(2)}:1 (provisional token classification; inspect mask)`
        check('C3 L2 ≤2.6', measured.ratio <= 2.6, l2)
      } catch (error) { check('C3 L2', false, error.message) }
      await fs.writeFile(path.join(out, 'C3-L2.txt'), l2 + '\n')
      await page.mouse.move(1800,900); await page.waitForTimeout(800); await bar('C4-desk')
      await page.locator('[data-bar-band="about"]').hover(); await page.waitForTimeout(1000); await bar('C4-about')
      await go('/?view=crate'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(1200); await shot('C5')
      await go('/?record=songofmaka'); await page.waitForTimeout(1500); await shot('C6')
      await go('/'); await page.waitForTimeout(2000); await page.locator('[data-bar-band="contact"]').click(); await page.waitForTimeout(800); await shot('C7'); await page.keyboard.press('Escape'); await page.waitForTimeout(700)
      const start = Date.now(); await page.locator('[data-bar-band="ask"]').click(); await page.waitForTimeout(Math.max(0, 1000 - (Date.now() - start))); await shot('C8')
      await page.waitForTimeout(1600); await shot('C9')
      await page.locator('[data-question="0"]').click(); await page.waitForTimeout(300); await shot('C10')
      await go('/projects/songofmaka'); await shot('C11')
      await go('/'); await theme('light'); await page.waitForTimeout(2000); await shot('C12')
      const references = { C1: 'owner-6-glass-pagoda-silhouette.png', C2: 'owner-8-red-lantern-interior.png', C3: 'owner-1-glass-turntable.png' }
      const rows = Array.from({ length: 12 }, (_, i) => { const key = `C${i+1}`; const names = key === 'C1' ? ['C1.png'] : key === 'C2' ? ['C2-left.png','C2-right.png'] : key === 'C4' ? ['C4-desk.png','C4-about.png'] : [key + '.png']; return `<section><h2>${key}</h2><p>${key === 'C3' ? escape(l2) : ['C4','C7','C10','C11'].includes(key) ? 'DOM first cut; scene context provisional.' : 'Provisional: scene first cut is still being built. Not owner acceptance.'}</p><div>${names.map(name => `<img src="${name}" alt="${key}">`).join('')}${references[key] ? `<img class="reference" src="../../refs/owner/${references[key]}" alt="Owner reference">` : ''}</div></section>` }).join('')
      await fs.writeFile(path.join(out, 'sheet.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>Direction 04 checkpoint — provisional</title><style>body{background:#0a1310;color:#cfcbb8;font:16px system-ui;margin:24px}section{margin-bottom:48px}section>div{display:flex;gap:16px;align-items:start;flex-wrap:wrap}img{max-width:72vw;height:auto}.reference{max-width:22vw}h2{margin-bottom:8px}</style><h1>First cut — provisional scene</h1><p>${escape(renderer)}</p>${rows}</html>`)
      check('C1–C12 files exist', (await fs.readdir(out)).filter(name => /^C\d+(?:-|\.)/.test(name) && name.endsWith('.png')).length >= 14)
    }
    check('browser exceptions', errors.length === 0, errors.join('; '))
  } catch (error) { check('capture execution', false, error.message.split('\n').slice(0,3).join(' ')); process.exitCode = 1 }
  finally {
    await browser.close()
    let prior = []
    try { prior = JSON.parse(await fs.readFile(path.join(out, 'checks.json'), 'utf8')).history ?? [] } catch (error) { if (error.code !== 'ENOENT') throw error }
    const history = [...prior, { time: new Date().toISOString(), checks }]
    await fs.writeFile(path.join(out, 'checks.json'), JSON.stringify({ renderer, checks, errors, frames, history }, null, 2))
    await fs.writeFile(path.join(out, 'checks.txt'), [`RENDERER ${renderer}`, ...checks.map(c => `${c.pass ? 'PASS' : 'FAIL'} ${c.name} — ${c.detail}`)].join('\n') + '\n')
    if (checks.some(c => !c.pass)) process.exitCode = 1
  }
}
module.exports = { run }
