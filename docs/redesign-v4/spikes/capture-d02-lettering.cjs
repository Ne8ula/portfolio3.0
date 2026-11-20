const { createRequire } = require('node:module');
const root = require('node:path').resolve(__dirname, '../../..');
const req = createRequire(root + '/package.json');
const { chromium } = req('@playwright/test');
req('tsx/cjs');
const { PROJECTS } = req(root + '/lib/projects/catalog.ts');
const { PROFILE } = req(root + '/lib/portfolio/profile.ts');
const fs = require('node:fs');
const out = root + '/docs/redesign-v4/captures/d02-lettering-r1';
fs.mkdirSync(out, { recursive: true });
(async () => {
 const browser = await chromium.launch({ channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] });
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const open=async(shot,extra='rm=1')=>{
  await page.goto('http://localhost:3000/v4-lettering?shot='+shot+'&'+extra,{waitUntil:'networkidle'});
  await page.waitForSelector('[data-spike-stage][data-ready="true"]');await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 };
 const measure=()=>page.evaluate(({projects,profile})=>{
  const rect=document.querySelector('[data-text-rect]'), bounds=rect.getBoundingClientRect();
  const overflow=[],facts=[],han=[],hanBoxes=[],viewportOverflow=[];
  const outside=(r,b)=>r.left<b.left-.6||r.top<b.top-.6||r.right>b.right+.6||r.bottom>b.bottom+.6;
  let textBoxes=0,factCount=0,hanCount=0;
  for(const el of document.querySelectorAll('[data-needle-drop] *')){
   const text=[...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim());
   if(!text.length)continue;
   const r=el.getBoundingClientRect(),detail={cls:el.className,text:el.textContent,rect:r.toJSON()};
   if(rect.contains(el)){textBoxes++;if(outside(r,bounds))overflow.push(detail);}
   if(outside(r,{left:0,top:0,right:innerWidth,bottom:innerHeight}))viewportOverflow.push(detail);
   if(el.classList.contains('nd-han')){
    const range=document.createRange();range.selectNodeContents(el);
    for(const line of range.getClientRects())if(outside(line,r))hanBoxes.push({...detail,line:line.toJSON()});
   }
  }
  for(const el of document.querySelectorAll('[data-fact],[data-profile]')){
   const key=el.dataset.fact||el.dataset.profile;const source=el.dataset.profile?profile:projects.find(p=>p.slug===(el.dataset.record||'songofmaka'));
   const value=key.split('.').reduce((obj,k)=>obj?.[k],source);
   factCount++;
   if(el.textContent!==value)facts.push({key,actual:el.textContent,expected:value});
   if(el.matches('a[data-fact$=".label"]')){
    const href=key.replace(/\.label$/,'.href').split('.').reduce((obj,k)=>obj?.[k],source);
    factCount++;if(el.getAttribute('href')!==href)facts.push({key:key.replace(/\.label$/,'.href'),actual:el.getAttribute('href'),expected:href});
   }
  }
  const contact=document.querySelector('.nd-chrome a');factCount++;
  if(contact.getAttribute('href')!==profile.links.find(link=>link.kind==='email')?.href)facts.push({key:'contact href'});
  for(const c of document.querySelector('[data-needle-drop]').textContent){if(/\p{Script=Han}/u.test(c)){hanCount++;if(!'壹贰叁肆伍陆柒捌玖问答渝熊浩辰'.includes(c))han.push(c);}}
  const scrollers=[...document.querySelectorAll('[data-needle-drop], [data-needle-drop] *')].filter(el=>getComputedStyle(el).display!=='inline'&&el.clientHeight>0&&el.scrollHeight!==el.clientHeight).map(el=>({cls:el.className,h:el.clientHeight,s:el.scrollHeight}));
  const min=sel=>Math.min(...[...document.querySelectorAll(sel)].map(el=>parseFloat(getComputedStyle(el).fontSize)));
  const buttons=[...document.querySelectorAll('.nd-track')].map(el=>el.getBoundingClientRect().height);
  return {shot:document.querySelector('[data-shot]').dataset.shot,bar:Number(document.querySelector('[data-spike-stage]').dataset.bar),bars:Number(document.querySelector('[data-spike-stage]').dataset.bars),overflow,facts,han,scrollers,hanBoxes,viewportOverflow,textBoxes,factCount,hanCount,rect:bounds.toJSON(),block:document.querySelector('.nd-block').getBoundingClientRect().toJSON(),bodyMin:min('.nd-body'),labelMin:min('.nd-label'),buttonMin:buttons.length?Math.min(...buttons):null,document:{scrollHeight:document.documentElement.scrollHeight,clientHeight:document.documentElement.clientHeight},barBox:document.querySelector('.nd-bars')?.getBoundingClientRect().toJSON(),barContent:document.querySelector('.nd-bar')?.getBoundingClientRect().toJSON()};
 },{projects:PROJECTS,profile:PROFILE});
 const results=[];
 for(const width of [1920,1024]){
  await page.setViewportSize({width,height:width===1920?1080:768});
  for(const shot of ['MAIN','CRATE','DECK','T1','T2','T3','T4','T5','ASK']){
   await open(shot);let m=await measure();results.push({width,...m});
   await page.screenshot({path:`${out}/${width}-${shot}-bar1.png`});
   for(let bar=1;bar<m.bars;bar++){
    await page.keyboard.press('ArrowDown');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    results.push({width,...await measure()});await page.screenshot({path:`${out}/${width}-${shot}-bar${bar+1}.png`});
   }
  }
 }
 await page.setViewportSize({width:1920,height:1080});
 for(const shot of ['MAIN','DECK','T2','T3','ASK']){await open(shot,'rm=1&theme=light');results.push({width:1920,theme:'light',...await measure()});await page.screenshot({path:`${out}/light-${shot}.png`});}
 const reduced=[];
 for(const shot of ['MAIN','CRATE','DECK','T1','T2','T3','T4','T5','ASK']){
  await open(shot==='MAIN'||shot==='DECK'?'CRATE':shot==='CRATE'?'MAIN':'DECK');
  const keys=shot==='MAIN'?['Escape']:shot==='CRATE'?['Enter']:shot==='DECK'?[String(PROJECTS.findIndex(p=>p.slug==='songofmaka')+1)]:shot==='ASK'?['q']:[shot[1],'Enter'];
  const nextFrame=await page.evaluate(keys=>new Promise(resolve=>{
   for(const key of keys)window.dispatchEvent(new KeyboardEvent('keydown',{key}));
   requestAnimationFrame(()=>{const n=document.querySelector('[data-needle-drop]');resolve({shot:n.dataset.shot,busy:n.dataset.busy,motion:n.dataset.motion});});
  }),keys);
  const first=await page.locator('[data-needle-drop]').screenshot({path:`${out}/reduced-${shot}-first.png`});
  await page.waitForTimeout(1000);
  const later=await page.locator('[data-needle-drop]').screenshot({path:`${out}/reduced-${shot}-1s.png`});
  reduced.push({shot,nextFrame,equal:first.equals(later)});
 }
 const reducedEqual=reduced.every(test=>test.equal&&test.nextFrame.shot===test.shot&&test.nextFrame.busy==='false'&&test.nextFrame.motion==='rest');
 const menu=()=>page.evaluate(()=>{const n=document.querySelector('[data-needle-drop]'),s=document.querySelector('[data-spike-stage]');return {shot:n.dataset.shot,busy:n.dataset.busy,motion:n.dataset.motion,track:s.dataset.track,band:s.dataset.band,bar:s.dataset.bar,bars:s.dataset.bars,url:location.href,history:history.state?.needleDrop};});
 await open('DECK');await page.keyboard.press('3');await page.keyboard.press('Enter');await page.keyboard.press('ArrowRight');await page.keyboard.press('Escape');await page.waitForTimeout(100);const escaped=await menu();
 await open('DECK');await page.keyboard.press('3');await page.keyboard.press('Enter');await page.keyboard.press('ArrowRight');await page.goBack();await page.waitForTimeout(100);const backed=await menu();
 await open('DECK','');await page.keyboard.press('x');await page.keyboard.press('3');
 const skip=await page.evaluate(()=>new Promise(resolve=>{
  const snapshot=()=>{const n=document.querySelector('[data-needle-drop]'),s=document.querySelector('[data-spike-stage]');return {shot:n.dataset.shot,busy:n.dataset.busy,motion:n.dataset.motion,track:s.dataset.track,band:s.dataset.band,bar:s.dataset.bar};};
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));const started=performance.now();
  setTimeout(()=>{
   const before=snapshot(),keyAt=performance.now();window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
   requestAnimationFrame(()=>resolve({before,...snapshot(),keyAfterMs:keyAt-started,nextFrameAfterMs:performance.now()-keyAt}));
  },50);
 }));await page.screenshot({path:out+'/skip-next-frame.png'});
 await open('DECK');await page.locator('.nd-track').nth(2).click();const tap1=await menu();await page.locator('.nd-track').nth(2).click();const tap2=await menu();
 const renderer=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl');const e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER);});
 const response=await page.goto('http://localhost:3000/',{waitUntil:'networkidle'});await page.screenshot({path:out+'/home-unchanged.png'});const home={status:response.status(),stage:await page.locator('[data-needle-drop]').count(),h1:await page.locator('h1').allTextContents()};
 const failures=[];
 for(const m of results){
  const name=`${m.width}/${m.theme||'dark'}/${m.shot}/bar${m.bar+1}`;
  for(const key of ['overflow','facts','han','scrollers','hanBoxes','viewportOverflow'])if(m[key].length)failures.push(`${name}: ${key}=${m[key].length}`);
  if(m.bodyMin<16||m.labelMin<11||m.buttonMin!==null&&m.buttonMin<44)failures.push(`${name}: minimum size`);
  if(m.document.scrollHeight!==m.document.clientHeight)failures.push(`${name}: document scroll`);
  if(m.barBox&&m.barContent.bottom>m.barBox.bottom+.6)failures.push(`${name}: bar content overflow`);
 }
 if(!reducedEqual)failures.push('reduced motion');
 if(JSON.stringify(escaped)!==JSON.stringify(backed))failures.push('browser back differs from Escape');
 if(skip.before.busy!=='true'||skip.shot!=='T4'||skip.busy!=='false'||skip.motion!=='rest'||skip.track!=='3')failures.push('next-frame skip');
 if(tap1.shot!=='DECK'||tap1.band!=='2'||tap2.shot!=='T3')failures.push('two-tap track buttons');
 if(home.status!==200||home.stage!==0||!home.h1.includes(PROFILE.name))failures.push('home load');
 if(errors.length)failures.push('browser errors');
 const report={renderer,errors,failures,reducedEqual,reduced,escaped,backed,skip,tap1,tap2,home,results};fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({...report,results:results.map(m=>({...m,barBox:undefined,barContent:undefined}))},null,2));await browser.close();
 if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
