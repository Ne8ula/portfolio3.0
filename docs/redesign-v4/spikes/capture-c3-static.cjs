// Redesign v4, stage 3, Engineer C: the static end states (S0, S2) and their measurements.
//   node docs/redesign-v4/spikes/capture-c3-static.cjs            all frames
//   node docs/redesign-v4/spikes/capture-c3-static.cjs quick      1920x1080 and 1280x720 only
// Writes c-s0-*.jpg and c-s2-<slug>-*.jpg (all six projects: the head on the fall) into the captures folder of capture-c3.cjs.
const { launch, open, settle, state, shot, assertGpu } = require('./capture-c3.cjs');

const QUICK = process.argv[2] === 'quick';
const SIZES = QUICK ? [[1920, 1080], [1280, 720]] : [[1920, 1080], [1280, 720], [3440, 1440], [3840, 1080]];
const FRAMES = [['/', 'c-s0'], ...['songofmaka', 'chuyuhong', 'tencentgames', 'nyuwelcome', 'shanghainoir', 'procgendungeon'].map((slug) => [`/?record=${slug}`, `c-s2-${slug}`])];

// Layout facts the report quotes, in CSS px and in u.
const measure = () => {
  const q = (s) => document.querySelector(s);
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.left.toFixed(1), y: +b.top.toFixed(1), r: +b.right.toFixed(1), b: +b.bottom.toFixed(1) }; };
  const sheet = q('[data-feed-sheet]');
  const u = sheet.getBoundingClientRect().width / 760;
  const tabs = [...document.querySelectorAll('nav[aria-label="Sheets"] a')];
  const rows = [...q('[data-feed-lip]').children].map((el) => ({ text: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 60), ...r(el) }));
  return {
    u: +u.toFixed(4), vw: innerWidth, vh: innerHeight,
    sheet: r(sheet), lip: r(q('[data-feed-lip]')), rows,
    perf: r(q('[data-feed-sheet] .form-perf')), perfLabel: q('[data-feed-sheet] .form-perf') && q('[data-feed-sheet] .form-perf').textContent,
    open: r(q('[data-feed-open]')),
    tabFirst: r(tabs[0]), tabLast: r(tabs[6]), tabOverflow: tabs.filter((t) => t.scrollWidth > t.clientWidth).map((t) => t.textContent),
    cue: r(q('[data-feed-cue]')),
    docOverflowX: document.documentElement.scrollWidth > innerWidth,
    stubs: [...document.querySelectorAll('[data-feed-lip] .stub')].map((s) => s.textContent.trim()),
  };
};

(async () => {
  const browser = await launch();
  try {
    for (const [w, h] of SIZES) {
      for (const [url, name] of FRAMES) {
        const { ctx, page } = await open(browser, w, h);
        await settle(page, url);
        const s = await state(page);
        assertGpu(s);
        const m = await page.evaluate(measure);
        await shot(page, `${name}-${w}x${h}`);
        const U = (px) => (px / m.u).toFixed(1) + 'u';
        console.log(`\n== ${name}-${w}x${h}  scene=${s.scene} state=${s.state} print=${s.print} u=${m.u}  renderer: ${s.renderer}`);
        console.log(`   url ${s.url} | h1 ${JSON.stringify(s.h1)} | place "${s.place}" | back "${s.back}" | tab "${s.tab}" | cue "${s.cue}"`);
        console.log(`   rows ${JSON.stringify(s.anchors && s.anchors.rows)}  J ${m.sheet.y}px (${U(m.sheet.y)})  sheet x ${m.sheet.x}..${m.sheet.r}  lip bottom ${m.lip.b}px of ${m.vh}`);
        console.log(`   lip rows: ${m.rows.map((r) => `[${U(r.y - m.sheet.y)}..${U(r.b - m.sheet.y)}] ${r.text}`).join(' | ')}`);
        console.log(`   perf "${m.perfLabel}" at J+${U(m.perf.y - m.sheet.y)}; stubs ${JSON.stringify(m.stubs)}; open stub bottom ${m.open ? m.open.b + 'px' : '-'}`);
        console.log(`   tabs first top J+${U(m.tabFirst.y - m.sheet.y)}, last bottom ${m.tabLast.b}px (${(m.vh - m.tabLast.b).toFixed(1)}px above the viewport bottom), overflow ${JSON.stringify(m.tabOverflow)}`);
        if (m.cue) console.log(`   cue x ${m.cue.x}..${m.cue.r}, y ${m.cue.y}..${m.cue.b} (one line: ${m.cue.b - m.cue.y <= 34})`);
        console.log(`   horizontal overflow: ${m.docOverflowX}`);
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
