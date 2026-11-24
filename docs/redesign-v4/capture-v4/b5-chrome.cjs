const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')
exports.run = async (out = path.resolve(__dirname, '../captures/b5-stage-run7')) => {
  await fs.mkdir(out, { recursive: true })
  const lines = []
  const check = async (id, fn) => { try { await fn(); lines.push(`PASS ${id}`) } catch (e) { lines.push(`FAIL ${id} ${e.message.split('\n')[0]}`) } console.log(lines.at(-1)) }
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', colorScheme: 'dark' })
    page.setDefaultTimeout(120000)
    const go = async route => { await page.goto('http://localhost:3000' + route, { timeout: 120000 }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500) }
    for (const route of ['/projects/songofmaka', '/projects', '/about', '/summary']) {
      await go(route)
      for (const theme of ['dark', 'light']) {
        await page.evaluate(theme => { document.documentElement.dataset.theme = theme; scrollTo(0, 900) }, theme)
        await page.waitForTimeout(100)
        await check(`02.1 bar-ground ${route} ${theme}`, async () => {
          const m = await page.locator('.notes-topline').evaluate(el => ({ alpha: getComputedStyle(el, '::before').opacity, ground: getComputedStyle(el, '::before').backgroundColor, page: getComputedStyle(el.closest('.notes')).backgroundColor, top: el.getBoundingClientRect().top, scroll: scrollY }))
          assert.equal(m.alpha, '1'); assert.equal(m.top, 0); assert(m.scroll > 24)
          assert.notEqual(m.ground, 'rgba(0, 0, 0, 0)')
        })
        await check(`D whole theme words ${route} ${theme}`, async () => {
          const ok = await page.evaluate(() => {
            const front = document.querySelector('.record-bar-pane[data-front="true"]').getBoundingClientRect()
            return [...document.querySelectorAll('.record-bar-pane-word')].every(el => {
              const b = el.getBoundingClientRect()
              return b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && (el.closest('[data-front="true"]') || b.bottom <= front.top || b.right <= front.left)
            })
          }); assert(ok)
        })
        if (route === '/summary') await check(`03.6 summary-sheet ${theme}`, async () => assert(await page.evaluate(theme => {
          const sheet = document.querySelector('.notes-summary'), probe = document.createElement('span')
          probe.style.backgroundColor = `var(${theme === 'dark' ? '--nd-topShade' : '--nd-sheet'})`; sheet.append(probe)
          const ground = getComputedStyle(probe).backgroundColor; probe.remove()
          return sheet.children.length > 0 && [...sheet.children].every(el => getComputedStyle(el).backgroundColor === ground)
        }, theme)))
        await page.screenshot({ path: path.join(out, `chrome-${route.split('/').at(-1)}-${theme}-scrolled.png`) })
      }
    }
    await go('/about')
    await check('09 plain-about three panes, no round or T-fit', async () => {
      assert.equal(await page.locator('.about-pane').count(), 3)
      assert.equal(await page.locator('[data-about-round], [data-fit]').count(), 0)
      assert(await page.locator('.about-pane').evaluateAll(nodes => nodes.every(node => node.checkVisibility() && node.scrollWidth <= node.clientWidth + 1)))
    })
    await page.setViewportSize({ width: 1366, height: 768 }); await go('/projects/tencentgames')
    await check('02.1 scroll padding clears the 240c bar', async () => {
      const m = await page.evaluate(() => { const c = Math.min(1, innerHeight / 1080, innerWidth / 1500); return { height: document.querySelector('.notes-topline').getBoundingClientRect().height / c, pad: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) / c } })
      assert(Math.abs(m.height - 240) < .1); assert(m.pad >= m.height + 59)
    })
    await page.locator('#track-3').evaluate(node => node.scrollIntoView()); await page.screenshot({ path: path.join(out, 'chrome-240c-scroll-padding.png') })
    await page.setViewportSize({ width: 1920, height: 1080 })
    await go('/?record=tencentgames&track=3')
    await page.waitForSelector('[data-sleeve-insert][data-home="true"]')
    lines.push('renderer=' + await page.locator('.needle-canvas').evaluate(canvas => {
      const gl = canvas.getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info')
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    }))
    await check('D sleeve rows and whole-line box', async () => {
      const rows = await page.evaluate(() => {
        const tabs = [...document.querySelectorAll('[role="tab"]')]
        return tabs.every((tab, i) => !i || tab.getBoundingClientRect().top - tabs[i - 1].getBoundingClientRect().bottom >= 7)
      }); assert(rows)
      const m = await require('./insert-lines.cjs').measure(page); assert(m.lines > 0); assert.equal(m.cut.length, 0)
      await page.locator('[role="tabpanel"]:visible').hover(); await page.mouse.wheel(0, 137); await page.waitForTimeout(100)
      const lines = await page.locator('[role="tabpanel"]:visible').evaluate(el => el.scrollTop / parseFloat(getComputedStyle(el).lineHeight)); assert(Math.abs(lines - Math.round(lines)) < .05)
    })
    await page.locator('[role="tabpanel"]:visible').evaluate(node => node.scrollTop = 0)
    await page.screenshot({ path: path.join(out, 'E5d-insert-part3-dark-V16.png') })
    await go('/about?contact=1'); await page.waitForSelector('[data-contact-card][data-ready="true"]')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await check('04.5 plain close 240ms and EJECT 120ms', async () => {
      // Observe the animation at creation: a busy browser can miss a transient getAnimations() poll.
      await page.evaluate(() => {
        const card = document.querySelector('[data-contact-card]'), animate = card.animate.bind(card)
        window.__plainClose = { click: performance.now() }
        card.animate = (frames, options) => {
          const animation = animate(frames, options)
          window.__plainClose.start = performance.now()
          window.__plainClose.duration = animation.effect.getTiming().duration
          animation.finished.then(() => { window.__plainClose.end = performance.now() })
          card.animate = animate
          return animation
        }
        document.querySelector('[data-eject]').click()
        window.__plainClose.ejecting = card.dataset.ejecting
      })
      await page.waitForFunction(() => window.__plainClose.end && document.querySelector('[data-contact-card]').dataset.ready === 'false')
      const timing = await page.evaluate(() => window.__plainClose)
      assert.equal(timing.ejecting, 'true'); assert.equal(timing.duration, 240)
      assert(timing.start - timing.click >= 119 && timing.start - timing.click <= 180, `EJECT=${timing.start - timing.click}ms`)
      lines.push(`INFO plain close eject=${(timing.start - timing.click).toFixed(1)}ms retract=${timing.duration}ms hidden=${(timing.end - timing.click).toFixed(1)}ms`)
    })
    await page.setViewportSize({ width: 390, height: 844 }); await go('/about?contact=1')
    await page.screenshot({ path: path.join(out, 'E8-stack-about-390.png') })
    await check('04.5 portrait whole shell and six reachable controls', async () => assert(await page.locator('[data-contact-card]').evaluate(el => { const b = el.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight && el.scrollHeight === el.clientHeight && [...el.querySelectorAll('[data-control], [data-eject]')].every(control => { const r = control.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom && r.width >= 44 && r.height >= 44 }) })))
  } finally { await browser.close(); await fs.writeFile(path.join(out, 'chrome-checks.txt'), lines.join('\n') + '\n'); console.log('CLOSED chrome browser; connected=' + browser.isConnected()) }
  if (lines.some(line => line.startsWith('FAIL'))) process.exitCode = 1
}
