// Round 11's direct DOM fixes; called by --b4, never scores the scene.
module.exports = async function ({ page, go, check, theme, projects, capture }) {
  const edges = () => page.evaluate(() => {
    const bad = [];
    for (const node of document.querySelectorAll('.notes [data-device], .notes-plate, .notes-plate *')) {
      const css = getComputedStyle(node);
      for (const value of [css.clipPath, css.maskImage]) {
        if (/url\(|path\(/.test(value)) bad.push(`${node.tagName}.${node.getAttribute('class')}: ${value}`);
      }
    }
    for (const path of document.querySelectorAll('.notes :is(clipPath, mask) path')) {
      if (/[cqsta]/i.test(path.getAttribute('d') || '')) bad.push('curved masking path');
    }
    return bad;
  });
  for (const route of ['/', '/?view=crate', `/?record=${projects[0].slug}`, `/?record=${projects[0].slug}&track=1`, '/?ask=1', '/projects', '/about', '/summary', ...projects.map(p => `/projects/${p.slug}`)]) {
    await go(route);
    const bad = await edges();
    check(`straight plate/chrome masks ${theme} ${route}`, !bad.length, bad.join('; '));
  }
  for (const [width, height] of [[1920, 1080], [3440, 1440], [3840, 1080]]) {
    await page.setViewportSize({ width, height }); await go('/projects');
    const rows = await page.locator('.notes-listing .notes-record-row').evaluateAll(nodes => nodes.map(n => ['.notes-record-title', '.notes-credit:first-child', '.notes-credit:last-child', '.notes-tagline'].map(s => n.querySelector(s).getBoundingClientRect().top)));
    check(`comparison four aligned rows ${width} ${theme}`, rows.length === 6 && rows[0].every((_, i) => Math.max(...rows.map(r => r[i])) - Math.min(...rows.map(r => r[i])) < 1), rows.map(r => r.map(Math.round).join('/')).join(', '));
  }
  await page.setViewportSize({ width: 1920, height: 1080 });
  for (const route of [`/?record=${projects[0].slug}`, `/projects/${projects[0].slug}`]) {
    await go(route);
    for (const input of ['hover', 'focus']) {
      const failures = [];
      for (let i = 0; i < 9; i++) {
        const item = page.locator('.notes-record-index > :is(a, button)').nth(i);
        await page.mouse.move(-100, -100);
        if (input === 'hover') await item.hover(); else await item.focus();
        const label = await item.evaluate(n => {
          const tag = n.querySelector('.notes-index-tag'), r = tag.getBoundingClientRect(), nav = n.parentElement.getBoundingClientRect();
          const others = [...n.parentElement.querySelectorAll('.notes-index-label, .notes-han')].map(e => e.getBoundingClientRect());
          return { visible: tag.checkVisibility(), text: tag.textContent, fact: tag.dataset.fact, clear: r.left >= nav.left && r.right <= nav.right + .1 && r.top >= 0 && !others.some(o => r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top) };
        });
        if (!label.visible || !label.clear || label.text !== (projects[i]?.title ?? 'NOT YET PRESSED') || projects[i] && label.fact !== `projects.${projects[i].slug}.title`) failures.push(i + 1);
      }
      check(`nine record labels ${input} ${route} ${theme}`, !failures.length, `failed indices: ${failures.join(',') || 'none'}`);
    }
    await page.locator('.notes-record-index > a').first().hover();
    await capture(page, `index-${route.startsWith('/?') ? 'deck' : 'notes'}-${theme}`);
  }
  // Refusal affects only future navigations in this disposable browser context.
  for (const noWebgl of [false, true]) {
    if (noWebgl) await page.context().addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return /^webgl/.test(kind) ? null : original.call(this, kind, ...args); };
    });
    for (const [width, height] of [[1920, 1080], [3440, 1440], [3840, 1080], [390, 844]]) {
      await page.setViewportSize({ width, height });
      if (noWebgl) {
        await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
        await page.locator('.notes-summary').waitFor();
        await page.evaluate(() => document.fonts.ready);
      } else await go('/summary');
      for (const scrolled of [false, true]) {
        if (scrolled) await page.evaluate(() => window.scrollTo(0, 600));
        const plate = await page.locator('.notes-plate').first().evaluate(n => {
          const r = n.getBoundingClientRect(), picture = [...n.querySelectorAll('picture')].find(p => getComputedStyle(p).display !== 'none'), image = picture.querySelector('img');
          return { right: r.right, top: r.top + scrollY, viewport: document.documentElement.clientWidth, loaded: image.complete && image.naturalWidth > 0, phone: image.currentSrc.includes('plate-phone'), masked: [n, picture, image].some(e => { const s = getComputedStyle(e); return s.clipPath !== 'none' || s.maskImage !== 'none'; }) };
        });
        check(`plate straight/bleed ${noWebgl ? 'fallback' : 'summary'} ${width} ${theme} ${scrolled ? 'scrolled' : 'first'}`, !plate.masked && plate.loaded && Math.abs(plate.right - plate.viewport) <= 8 && (width < 768 ? plate.phone : Math.abs(plate.top) < 1), `right ${plate.right}/${plate.viewport}; top ${plate.top}; loaded ${plate.loaded}; phone ${plate.phone}`);
      }
    }
  }
};
