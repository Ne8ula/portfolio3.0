// Real mouse checks; no locator forcing and no synthetic scene pick.
const fs=require('fs'), path=require('path');
const { done } = require('./lib.cjs');
async function capture(run,browser){
  const page=await browser.newPage({viewport:{width:1920,height:1080}}), lines=[];
  const check=(ok,name,detail='')=>{const line=`${ok?'PASS':'FAIL'} ${name} ${detail}`;lines.push(line);console.log(line);};
  const load=async suffix=>{await page.goto(`${run.base}/${suffix}`,{waitUntil:'networkidle'});await page.waitForFunction(()=>window.__nd?.scene && !window.__nd.scene.busy(),{},{timeout:60000});await page.waitForTimeout(1000);};
  const objectPoint=async name=>page.evaluate(name=>{const o=window.__nd.scene.objects().find(o=>o.name===name),r=document.querySelector('.needle-canvas').getBoundingClientRect();return {x:r.left+(o.box.left+o.box.right)/2,y:r.top+(o.box.top+o.box.bottom)/2,own:o.own};},name);
  try{
    const profile=fs.readFileSync(path.resolve(__dirname,'../../../lib/portfolio/profile.ts'),'utf8');
    const links=[...profile.matchAll(/href: '([^']+)'/g)].map(m=>m[1]);links.push(profile.match(/resumeUrl: '([^']+)'/)[1]);
    await load('');
    const slug=await page.evaluate(()=>document.querySelector('[data-crate-cover]')?.dataset.slug);
    // The first canonical slug is read from the listing, not duplicated in this test.
    await page.goto(`${run.base}/projects`,{waitUntil:'networkidle'});
    const record=slug||(await page.locator('.notes-record-row').first().getAttribute('href')).split('/').pop();
    for(const [state,url] of [['MAIN',''],['SLEEVE',`?record=${record}`]]){
      await load(url);const p=await objectPoint('crate');
      await page.evaluate(()=>{window.__cratePicks=[];addEventListener('needle-drop:scene',e=>{if(e.detail.type==='pick'||e.detail.type==='inert')window.__cratePicks.push(`${e.detail.type}:${e.detail.target}`);});});
      await page.mouse.click(p.x,p.y);await page.waitForTimeout(1800);
      const result=await page.evaluate(()=>({shot:window.__nd.scene.info().shot,events:window.__cratePicks}));
      check(result.shot==='CRATE',`vinyl-physical-crate-return-${state}`,`point=${p.x.toFixed(1)},${p.y.toFixed(1)} own=${p.own} shot=${result.shot} events=${result.events.join(',')}`);
    }
    for(const [state,url] of [['CRATE','?view=crate'],['SLEEVE',`?record=${record}`],['TEA','?about=1'],['ASK','?ask=1'],['CONTACT','?contact=1']]){
      await load(url);
      await page.evaluate(()=>{window.__dealt=false;addEventListener('needle-drop:scene',e=>{if(e.detail.type==='deal')window.__dealt=true;});});
      await page.locator('.record-bar a[data-bar-band="projects"]').click();await page.waitForURL('**/projects');
      check(await page.evaluate(()=>window.__dealt===true),`PROJECTS-from-${state}`);
    }
    for(const exit of ['slider','Escape','bar','gourd','history']){
      await load('');const trigger=page.locator('.record-bar a[href="#contact"]');await trigger.focus();await trigger.click();
      await page.waitForFunction(()=>window.__nd.scene.cartridge().home);await page.waitForTimeout(700);
      await page.evaluate(()=>{window.__closed=false;addEventListener('needle-drop:scene',e=>{if(e.detail.type==='contact'&&e.detail.phase==='closed')window.__closed=true;});});
      if(exit==='slider')await page.locator('[data-eject]').click();
      if(exit==='Escape')await page.keyboard.press('Escape');
      if(exit==='bar')await page.locator('.record-bar .notes-way-back').click();
      if(exit==='gourd'){const p=await objectPoint('gourd');await page.mouse.click(p.x,p.y);}
      if(exit==='history')await page.goBack();
      await page.waitForTimeout(2000);
      const result=await page.evaluate(()=>({closed:window.__closed,open:new URLSearchParams(location.search).has('contact'),home:window.__nd.scene.cartridge().home,focus:document.activeElement===document.querySelector('.record-bar a[href="#contact"]')}));
      check(!result.open&&!result.home&&result.closed&&result.focus,`contact-exit-${exit}`,`closed=${result.closed} open=${result.open} at-display=${result.home} focus=${result.focus}`);
    }
    await load('?contact=1');
    await page.evaluate(()=>{window.__links=[];document.querySelector('[data-contact-card]').addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();window.__links.push(a.getAttribute('href'));}});});
    for(const [i,n] of [1,2,3,5].entries()){
      await page.locator(`[data-control="${n}"]`).click();
      check(await page.evaluate(expected=>window.__links.at(-1)===expected,links[i]),`contact-outside-link-${n}`);
    }
  }finally{
    fs.writeFileSync(path.join(run.out,'navigation-checks.txt'),lines.join('\n')+'\n');
    fs.appendFileSync(path.join(run.out,'checks.txt'),lines.join('\n')+'\n');
    run.notes.push(...lines); await page.close();
  }
  done(run, 'CART-checks', 'navigation-checks.txt', { how: 'Physical crate picks, PROJECTS from five views, five contact exits and four native links; failures retained in checks.txt.' });
  return !lines.some(line=>line.startsWith('FAIL'));
}
module.exports={capture};
