const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const sharp = require('sharp');
const energy = require('./field-energy.cjs');
const out = path.resolve(__dirname,'../captures/r24-stage-checks');
exports.run = async ({source}) => {
  await fs.mkdir(out,{recursive:true});
  const lines=[],errors=[],projects=await source('lib/projects/catalog.ts','PROJECTS');
  const check=async(id,fn)=>{try{await fn();lines.push(`PASS ${id}`)}catch(e){lines.push(`FAIL ${id} ${e.message.split('\n')[0]}`)}console.log(lines.at(-1))};
  const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
  try {
    const page=await browser.newPage({viewport:{width:1920,height:1080},colorScheme:'dark',reducedMotion:'reduce'});
    page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>localStorage.setItem('nd-theme','dark'));
    const go=async route=>{await page.goto('http://localhost:3000'+route);await page.evaluate(()=>document.fonts.ready);if(await page.locator('[data-nd-stage]').count())await page.waitForFunction(()=>document.querySelector('[data-nd-stage]')?.dataset.ready==='true'&&!window.__nd?.scene.busy?.());};
    const home=()=>page.waitForSelector('[data-sleeve-insert][data-home="true"]');
    const shot=name=>page.screenshot({path:path.join(out,name+'.png'),style:'nextjs-portal{display:none}'});
    await go('/');
    const renderer=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)});
    console.log('RENDERER '+renderer);await fs.writeFile(path.join(out,'renderer.txt'),renderer+'\n');
    for(const route of ['/','/?view=crate','/?record=tencentgames&track=3','/projects/songofmaka','/projects','/?about=1','/about','/?ask=1','/?contact=1','/summary','/projects/no-such-record']) await check('07.one-needle '+route,async()=>{
      await go(route);assert.equal(await page.locator('[data-pointer]').count(),1);
      assert.equal(await page.locator('[data-form="arm"]:visible,[data-device="choosing-arm"]:visible').count(),0,'extra tonearm outside bar');
      const work=await page.locator('[data-emblem="3"] path').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('d')));
      assert(work.every(d=>d.startsWith('M3 12h50v6')&&!/[lLqQcC]/.test(d)),'work mark must be the rectilinear table');
      const old=await page.locator('svg path').evaluateAll(nodes=>nodes.some(n=>(n.getAttribute('d')||'').startsWith('M5 7h11v17l15')));assert(!old,'old pictographic tonearm');
    });
    const strips=[];
    for(const project of projects) await check('07.frontispiece '+project.slug,async()=>{
      const px = ['chuyuhong','nyuwelcome','shanghainoir','procgendungeon'].includes(project.slug) ? 176 : 208;
      await go('/projects');
      const cover=page.locator(`img[data-printed-cover][data-cover-slug="${project.slug}"]`);
      await cover.evaluate((n,px)=>n.closest('.notes-record-row').style.setProperty('--cover-side',px+'px'),px);
      await page.waitForFunction(({slug,px})=>document.querySelector(`img[data-printed-cover][data-cover-slug="${slug}"]`)?.naturalWidth===px,{slug:project.slug,px});
      const pressing=await cover.evaluate(n=>n.src);
      await go('/?record='+project.slug);await home();
      const front=page.locator('.insert-frontispiece canvas');await page.waitForFunction(()=>document.querySelector('.insert-frontispiece canvas')?.dataset.painted==='true');
      assert.equal(await front.evaluate(n=>n.toDataURL()),pressing,`same painter bytes at ${px}px`);
      const visible=page.locator('[role="tabpanel"]:visible');assert.equal(await visible.locator('.insert-frontispiece').count(),1);
      const geometry=await visible.evaluate(n=>{const cover=n.querySelector('.notes-cover'),p=n.querySelector('.insert-tagline'),a=cover.getBoundingClientRect(),b=p.getBoundingClientRect();return {width:a.width,gap:b.left-a.right,font:parseFloat(getComputedStyle(p).fontSize),line:parseFloat(getComputedStyle(p).lineHeight)}});
      assert.equal(geometry.width,px);assert.equal(geometry.gap,24);assert.equal(geometry.font,24);assert.equal(geometry.line,34);
      await shot('part1-'+project.slug);
      const a=await page.evaluate(()=>window.__nd.scene.anchors().objects.insertMin);
      const pixels=await sharp(await page.screenshot()).extract({left:8,top:Math.ceil(a.y+32),width:Math.max(1,Math.floor(a.x-16)),height:500}).resize(64,256).removeAlpha().raw().toBuffer();strips.push({slug:project.slug,pixels});
      for(const part of [1,2,3,4,5]){await page.keyboard.press(String(part));await page.waitForTimeout(180);assert.equal(await page.locator('[role="tabpanel"]:visible .insert-frontispiece').count(),part===1?1:0);const m=await require('./insert-lines.cjs').measure(page);assert.equal(m.cut.length,0,`${project.slug} part ${part}: cut text line`);assert.equal(m.scroll,0)}
      await go('/projects/'+project.slug);assert.equal(await page.locator('.insert-frontispiece').count(),0);assert.equal(await page.locator('.liner-record .notes-cover').count(),1);
    });
    await check('07.inside-strips-pairwise-8-of-255',async()=>{
      assert.equal(strips.length,6);
      const differences=[];
      for(let i=0;i<strips.length;i++)for(let j=0;j<i;j++){const a=strips[i],b=strips[j];let sum=0;for(let p=0;p<a.pixels.length;p++)sum+=Math.abs(a.pixels[p]-b.pixels[p]);const mean=sum/a.pixels.length;differences.push(`${a.slug}/${b.slug}=${mean.toFixed(3)}`);}
      await fs.writeFile(path.join(out,'strip-differences.txt'),differences.join('\n')+'\n');assert(differences.every(line=>Number(line.split('=')[1])>=8),differences.filter(line=>Number(line.split('=')[1])<8).join('; '));
    });
    await check('07.empty-answer',async()=>{await go('/?ask=1');await page.locator('[data-question="own"]').click();assert.equal(await page.locator('[data-material-state="empty"] [data-emblem="1"]').count(),1);await shot('EX-empty');});
    await check('07.error-unlit-lantern-and-return',async()=>{await go('/projects/no-such-record');assert.equal(await page.locator('[data-material-state="error"] [data-emblem="4"]').count(),1);assert.equal(await page.locator('[data-material-state] path').evaluate(n=>getComputedStyle(n).fill),'none');await page.locator('[data-material-state] a[href="/"]').waitFor();await shot('EX-error');});
    await check('07.scrollbar-window-and-insert',async()=>{
      await go('/?record=tencentgames&track=3');await home();
      const panel=page.locator('[role="tabpanel"]:visible');await panel.evaluate(n=>n.scrollTop=180);
      for(const selector of ['html','[role="tabpanel"]:not([hidden])']){const s=await page.locator(selector).evaluate(n=>({width:getComputedStyle(n,'::-webkit-scrollbar').width,thumb:getComputedStyle(n,'::-webkit-scrollbar-thumb').backgroundColor,button:getComputedStyle(n,'::-webkit-scrollbar-button').display}));assert.equal(s.width,'2px');assert.equal(s.thumb,'rgb(88, 217, 160)');assert.equal(s.button,'none');}
      await shot('EX-scrollbar');
    });
    await check('07.L3-empty-against-main',()=>{
      const diff=require('node:child_process').execFileSync('git',['diff','main','--','lib/projects/catalog.ts','lib/portfolio/profile.ts'],{cwd:path.resolve(__dirname,'../../..'),encoding:'utf8'});
      assert.equal(diff.length,0,`L3 contains ${Buffer.byteLength(diff)} bytes against main; do not rewrite the fact files or baseline`);
    });
    await check('07.field-energy-self-check',()=>energy.selfCheck());
    const refs = await energy.references();
    await page.emulateMedia({reducedMotion:'no-preference'});
    for (const [name,width,height] of [['V16',1920,1080],['V21',3440,1440],['V32',3840,1080]]) await check('07.field-ceilings '+name,async()=>{
      await page.setViewportSize({width,height}); await go('/');
      // Match E3's clear-weather reference, not MAIN's cycling weather.
      await page.evaluate(()=>window.__nd?.scene.setWeather?.('clear',{instant:true}));
      await shot('field-'+name);
      const mask=await energy.masks(page), m=await energy.measure(path.join(out,'field-'+name+'.png'),mask.excluded,mask.subject);
      const failed=[m.b>.05?'busy':null,m.E>.55*refs.round12.E?'baseline':null,m.subjectE<3*m.E?'subject':null,m.E>1.6*refs.owner6.E?'owner':null].filter(Boolean);
      assert.equal(failed.length,0,`${failed.join(',')}: E=${m.E.toFixed(6)} b=${(100*m.b).toFixed(3)}% S/F=${(m.subjectE/m.E).toFixed(3)} E/round12=${(m.E/refs.round12.E).toFixed(3)} E/owner6=${(m.E/refs.owner6.E).toFixed(3)}`);
    });
    await fs.writeFile(path.join(out,'browser-errors.txt'),errors.join('\n')+'\n');
    await check('07.browser-exceptions',()=>assert.deepEqual(errors,[]));
  } finally {await browser.close();await fs.appendFile(path.join(out,'checks.txt'),`RUN ${new Date().toISOString()}\n`+lines.join('\n')+'\n');}
  console.log(`RESULT ${lines.filter(x=>x.startsWith('PASS')).length} pass ${lines.filter(x=>x.startsWith('FAIL')).length} fail`);
  if(lines.some(x=>x.startsWith('FAIL')))process.exitCode=1;
};
