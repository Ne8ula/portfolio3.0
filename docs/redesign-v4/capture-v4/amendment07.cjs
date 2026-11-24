const assert = require('node:assert/strict');
const path = require('node:path');
const { section, withPage, frame, shot, done, sharp } = require('./lib.cjs');
const { enter } = require('./stage.cjs');
const { tileSheet } = require('./sheets.cjs');
const energy = require('./field-energy.cjs');
const ids = ['EX-field-energy', 'EX-sleeves-six', 'EX-work-emblem', 'EX-empty', 'EX-error', 'EX-scrollbar'];
async function capture(run, browser) {
  await section(run, 'Field edge energy', ['EX-field-energy'], async () => {
    const refs = await energy.references(), files = [];
    run.notes.push(`Edge energy diagnostic, 320 px luma, unnormalised Sobel: round 12 F E=${refs.round12.E.toFixed(6)}, b=${(100*refs.round12.b).toFixed(3)}%; owner-6 F E=${refs.owner6.E.toFixed(6)}, b=${(100*refs.owner6.b).toFixed(3)}%. Round-12 boxes are manually traced (its anchors were not archived); owner mask includes the full-height glass spine, and excludes its lettering. Masks are fixed in field-energy.cjs; no score.`);
    for (const size of ['V16','V21','V32']) await withPage(run,browser,size,'dark',{},async page => {
      await enter(run,page,'/');
      const file = `EX-field-energy-${size}.png`; await frame(run,page,file); files.push(file);
      const masks = await energy.masks(page), m = await energy.measure(path.join(run.out,file),masks.excluded,masks.subject);
      const tests = { busy:m.b<=.05, baseline:m.E<=.55*refs.round12.E, subject:m.subjectE>=3*m.E, owner:m.E<=1.6*refs.owner6.E };
      run.notes.push(`${Object.values(tests).every(Boolean)?'PASS':'FAIL'} field ${size}: E=${m.E.toFixed(6)}, b=${(100*m.b).toFixed(3)}%, S/F=${(m.subjectE/m.E).toFixed(3)}, E/round12=${(m.E/refs.round12.E).toFixed(3)}, E/owner6=${(m.E/refs.owner6.E).toFixed(3)}; failed=${Object.entries(tests).filter(([,ok])=>!ok).map(([key])=>key).join(',')||'none'}.`);
      console.log(run.notes.at(-1));
      const tiny = file.replace('.png','-320.png'); await sharp(path.join(run.out,file)).resize({width:320}).png().toFile(path.join(run.out,tiny)); files.push(tiny);
      require('node:fs').writeFileSync(path.join(run.out,`EX-field-energy-${size}-masks.json`),JSON.stringify(masks));
      run.extras.push({file:`EX-field-energy-${size}-masks.json`,of:'EX-field-energy',what:'Exact subject and excluded rectangles, CSS pixels'});
    });
    done(run,'EX-field-energy',files,{how:'Diagnostic only; numeric results and kept failures in Reading notes'});
  });
  await section(run,'Six sleeve frontispieces',['EX-sleeves-six'],()=>withPage(run,browser,'V16','dark',{},async page=>{
    const tiles = [], files = [];
    for (const slug of run.slugs) {
      await enter(run,page,`/?record=${slug}`);
      await page.waitForSelector('.insert-frontispiece canvas[data-painted="true"]');
      await page.locator('[role="tabpanel"]:visible').evaluate(n=>n.scrollTop=0);
      const file = `EX-sleeve-${slug}-part1.png`; await frame(run,page,file); files.push(file);
      const masked = `EX-sleeve-${slug}-masked.png`;
      await page.screenshot({path:path.join(run.out,masked),style:'.insert-head h1{visibility:hidden} nextjs-portal{display:none}'});
      files.push(masked); tiles.push({input:path.join(run.out,masked),label:`SLEEVE ${tiles.length+1} / PART ONE / H1 MASKED`});
    }
    const sheet = 'EX-sleeves-six.png'; await tileSheet(path.join(run.out,sheet),tiles,{tw:960,th:540,cols:3}); files.push(sheet);
    done(run,'EX-sleeves-six',files,{how:'All six original DOM cover paintings in part one; H1 masked only in the named comparison frames'});
  }));
  for (const [id,route] of [['EX-work-emblem','/?record=tencentgames&track=3'],['EX-empty','/?ask=1'],['EX-error','/no-such-record'],['EX-scrollbar','/?record=tencentgames&track=3']]) await section(run,id,[id],()=>withPage(run,browser,'V16','dark',{},async page=>{
    if (id==='EX-error') {
      const response = await page.goto(run.base+route); assert.equal(response.status(),404);
      await page.evaluate(()=>document.fonts.ready); await page.waitForSelector('[data-material-state="error"]');
      run.notes.push('EX-error intentionally requests a 404; its HTTP/resource errors are expected, not suppressed. Runtime ProjectPage exception coverage stays in --b5.');
    } else await enter(run,page,route);
    if (id==='EX-empty') { await page.locator('[data-question="own"]').click(); await page.waitForSelector('[data-material-state="empty"]'); }
    if (id==='EX-scrollbar') { const panel=page.locator('[role="tabpanel"]:visible'); await panel.evaluate(n=>n.scrollTop=180); const r=await panel.boundingBox(); await page.mouse.move(r.x+r.width-1,r.y+r.height*.5); }
    await shot(run,page,id,id==='EX-error'?'Intentional unknown record: the shared unlit error/not-found lantern':'Amendment 07 material state');
  }));
}
function selfCheck() { energy.selfCheck(); assert.equal(new Set(ids).size,ids.length); }
module.exports = {ids,capture,selfCheck};
