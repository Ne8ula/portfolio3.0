const { createRequire } = require('node:module');
const root = require('node:path').resolve(__dirname, '../../..');
const req = createRequire(root + '/package.json');
const { chromium } = req('@playwright/test');
req('tsx/cjs');
const { PROJECTS } = req(root + '/lib/projects/catalog.ts');
const { PROFILE } = req(root + '/lib/portfolio/profile.ts');
const fs = require('node:fs');
const out = root + '/docs/redesign-v4/captures/d02-lettering-' + (process.argv.includes('r5') ? 'r5' : process.argv.includes('r4c') ? 'r4c' : process.argv.includes('r4b') ? 'r4b' : process.argv.includes('r4') ? 'r4' : process.argv.includes('r3d') ? 'r3d' : process.argv.includes('r3') ? 'r3' : 'r1');
fs.mkdirSync(out, { recursive: true });
(async () => {
 if (process.argv.includes('r5')) return runR5();
 if (process.argv.includes('r4c')) return runR4c();
 if (process.argv.includes('r4b')) return runR4b();
 if (process.argv.includes('r4')) return runR4();
 if (process.argv.includes('r3d')) return runR3d();
 if (process.argv.includes('r3')) return runR3();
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

async function runR5() {
 const { TRACK_NAMES, WEATHER_STATES } = req(root + '/components/feed/stage/labels.ts');
 const browser = await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
 const prior = fs.existsSync(out+'/checks.json') ? JSON.parse(fs.readFileSync(out+'/checks.json','utf8')) : null;
 const report = {at:new Date().toISOString(),results:[],errors:[],requests:[],failures:[],previousRuns:prior?[...(prior.previousRuns||[]),{...prior,previousRuns:undefined}]:[]};
 const save = () => fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));
 try {
  const page = await browser.newPage({viewport:{width:1920,height:1080}});
  page.on('pageerror',e=>report.errors.push({url:page.url(),message:e.message}));
  page.on('request',r=>{if(r.resourceType()==='font'||r.url().includes('use.typekit.net'))report.requests.push({type:r.resourceType(),url:r.url()});});
  const cdp = await page.context().newCDPSession(page); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  const platform = async selector => {
   const {root:doc}=await cdp.send('DOM.getDocument');
   const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});
   return nodeId?(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts:[];
  };
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const open=async(scene,shot='MAIN',extra='rm=1')=>{
   const response=await page.goto(`http://localhost:3000/${scene?'v4-scene?look=ink&':'v4-lettering?'}shot=${shot}&weather=clear&${extra}`,{waitUntil:'networkidle',timeout:120000});
   if(!response.ok())throw Error(`HTTP ${response.status()}: ${page.url()}`);
   await page.waitForSelector('[data-spike-stage][data-ready="true"]',{timeout:30000});
   if(scene)await page.waitForFunction(()=>window.__feedScene?.ready,{},{timeout:30000});
   await page.evaluate(()=>document.fonts.ready); await frame();
   await page.evaluate(()=>Promise.all([...document.querySelectorAll('.nd-display,.nd-nav-ink,.nd-body,.nd-label,.nd-han')].map(e=>{const c=getComputedStyle(e);return document.fonts.load(`${c.fontWeight} ${c.fontSize} ${c.fontFamily}`,e.textContent);})));
   await page.evaluate(()=>{window.dispatchEvent(new Event('resize'));});
   await frame();
   await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
  };
  const measure=()=>page.evaluate(({projects,profile,names})=>{
   const root=document.querySelector('.nd-stage'),host=document.querySelector('[data-spike-stage]'),a=window.__feedScene?.scene?.anchors(),u=innerHeight/1080;
   const box=e=>{const {left,top,right,bottom}=e.getBoundingClientRect();return {left,top,right,bottom};};
   const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/u;
   const meets=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5;
   const size=e=>parseFloat(getComputedStyle(e).fontSize);
   const title=root.querySelector('.nd-deck-title h1'),range=document.createRange();if(title)range.selectNodeContents(title);
   const titleInfo=title?{text:title.textContent,scale:Number(title.dataset.scale),setting:title.dataset.setting,lines:range.getClientRects().length,size:size(title),width:box(title).right-box(title).left,fragments:[...range.getClientRects()].map(r=>({left:r.left,top:r.top,right:r.right,bottom:r.bottom})),count:root.querySelectorAll('[data-fact="title"]').length}:null;
   const elements=[...root.querySelectorAll('.nd-nav-word,.nd-current-title,.nd-records-word,.nd-index-slot,.nd-display,.nd-name-han,.nd-role,.nd-numeral,.nd-seal,.nd-meta,.nd-loop,.nd-back,.nd-key-legend,.nd-weather,.nd-answer-label,.nd-answer,.nd-field,.nd-bar-controls,.nd-track,.nd-cue,.nd-empty-band')].filter(e=>!e.closest('.nd-outgoing'));
   const rects=elements.map(e=>({cls:e.className,text:(e.querySelector('.nd-han-real')||e).textContent,...box(e)})),overlaps=[];
   for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++)if(!elements[i].contains(elements[j])&&!elements[j].contains(elements[i])&&meets(rects[i],rects[j]))overlaps.push([rects[i],rects[j]]);
   const lines=[],walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),ctx=document.createElement('canvas').getContext('2d');let text;
   while(text=walker.nextNode()){
    const node=text.parentElement;if(!text.textContent.trim()||node.closest('.nd-han-copy,svg')||getComputedStyle(node).visibility!=='visible'||!node.getClientRects().length)continue;
    const r=document.createRange();r.selectNodeContents(text);
    const clip=node.closest('.nd-bars,.nd-outgoing')?.getBoundingClientRect(),css=getComputedStyle(node);
    ctx.font=`${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    const m=ctx.measureText(css.textTransform==='uppercase'?text.textContent.toUpperCase():text.textContent);
    for(const b of r.getClientRects()){
     const scale=b.height/(m.fontBoundingBoxAscent+m.fontBoundingBoxDescent),top=b.top+(m.fontBoundingBoxAscent-m.actualBoundingBoxAscent)*scale,bottom=b.bottom-(m.fontBoundingBoxDescent-m.actualBoundingBoxDescent)*scale;
     const line={text:text.textContent,cls:node.className,left:Math.max(0,b.left,clip?.left??0),top:Math.max(0,top,clip?.top??0),right:Math.min(innerWidth,b.right,clip?.right??innerWidth),bottom:Math.min(innerHeight,bottom,clip?.bottom??innerHeight)};
     if(line.right>line.left&&line.bottom>line.top)lines.push(line);
    }
   }
   const keep=JSON.parse(host.dataset.keepOutRects||'[]'),diff=(a,b)=>Math.max(...['left','top','right','bottom'].map(k=>Math.abs(a[k]-b[k])));
   const missing=lines.filter(l=>!keep.some(k=>diff(l,k)<.1)),loose=keep.filter(k=>!lines.some(l=>diff(l,k)<.1));
   const cartridge=a?.solids?.find(s=>s.name==='cartridge')??(a?.objects.stylus?{left:a.objects.stylus.x-60*u,top:a.objects.stylus.y-60*u,right:a.objects.stylus.x+60*u,bottom:a.objects.stylus.y+60*u}:null);
   const cartridgeDistances=cartridge?rects.map(r=>({cls:r.cls,text:r.text,gap:gap(r,cartridge)})):[];
   const lit=root.querySelector('.nd-track[data-lit="true"] .nd-band-name'),other=root.querySelector('.nd-track:not([data-lit="true"]) .nd-band-name');
   const bands=[...root.querySelectorAll('.nd-band-list button')].map(e=>({name:e.querySelector('.nd-band-name').textContent,numeral:e.querySelector('.nd-han-real').textContent,pressed:e.getAttribute('aria-pressed'),lit:e.dataset.lit,...box(e)}));
   const empty=root.querySelector('[data-empty-band]');
   const displayRules=[...root.querySelectorAll('.nd-display')].filter(e=>{const c=getComputedStyle(e,'::after');return c.content!=='none'&&c.content!=='normal'&&c.display!=='none';}).map(e=>e.className);
   const fonts=[...root.querySelectorAll('.nd-display,.nd-current-title,.nd-nav-ink,.nd-body,.nd-label,.nd-han')].filter(e=>!e.closest('.nd-outgoing')).map(e=>{const c=getComputedStyle(e),expectedWeight=e.matches('.nd-display')?(e.matches('.nd-band-name')?(e.closest('[data-lit="true"]')?450:400):e.matches('.nd-record-title')?400:500):null;return{cls:e.className,family:c.fontFamily,weight:c.fontWeight,expectedWeight,loaded:document.fonts.check(`${c.fontWeight} ${c.fontSize} ${c.fontFamily}`,e.textContent)};});
   const header=Object.fromEntries(['.nd-site-nav','.nd-record-nav','.nd-name-block','.nd-weather','.nd-key-legend','.nd-back'].flatMap(s=>{const e=root.querySelector(s);return e?[[s,box(e)]]:[];}));
   const facts=[];for(const e of root.querySelectorAll('[data-fact],[data-profile]')){
    if(e.closest('.nd-outgoing'))continue;
    const key=e.dataset.fact||e.dataset.profile,source=e.dataset.profile?profile:projects.find(p=>p.slug===(e.closest('[data-record]')?.dataset.record||'songofmaka'));
    const expected=key.split('.').reduce((v,k)=>v?.[k],source);
    if(e.textContent!==expected)facts.push({key,actual:e.textContent,expected});
   }
   const invalidHan=[...new Set([...root.textContent].filter(c=>/\p{Script=Han}/u.test(c)&&!'壹贰叁肆伍陆柒捌玖问答渝熊浩辰晴雨唱片联系'.includes(c)))];
   const bear=root.querySelector('.nd-name-han'),cells=JSON.parse(bear?.dataset.cellSoft||'[]');
   return {shot:root.dataset.shot,weather:root.dataset.weather,head:root.dataset.head,face:root.dataset.face??null,title:titleInfo,fonts,header,rects,lines,overlaps,facts,invalidHan,cartridge,cartridgeSource:a?.solids?.some(s=>s.name==='cartridge')?'solid':'stylus + 60u',cartridgeDistances,cartridgeFailures:cartridgeDistances.filter(r=>r.gap<15.99),keepOut:{available:host.dataset.keepOutAvailable,calls:Number(host.dataset.keepOutCalls),count:keep.length,lineCount:lines.length,missing,loose,maxError:Math.max(0,...lines.map(l=>Math.min(Infinity,...keep.map(k=>diff(l,k))))),pass:keep.length===lines.length&&!missing.length&&!loose.length},bands,bandNamesPass:bands.length===5&&bands.every((b,i)=>b.name===names[i]),empty:empty?{text:empty.textContent,family:getComputedStyle(empty).fontFamily,...box(empty)}:null,ratios:lit&&other&&title?{active:size(lit)/size(title),other:size(other)/size(lit)}:null,displayRules,bear:bear?{cells,bottomThirdSharp:cells.length===27&&cells.slice(6,9).every(n=>n===0),silk:bear.dataset.silk}:null,fog:{nodes:root.querySelectorAll('[class*="fog"],[data-fog]').length,text:/雾|\bFOG\b/.test(root.textContent)},chongqing:/CHONGQING/i.test(root.textContent),edges:rects.filter(r=>r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)};
  },{projects:PROJECTS,profile:PROFILE,names:TRACK_NAMES});
  const record=async(name,scene,still=true)=>{
   await page.evaluate(()=>document.fonts.ready);await frame();
   const m=await measure();report.results.push({name,scene,...m});
   if(still)await page.screenshot({path:`${out}/${name}.png`});
   save();console.log(name,JSON.stringify({title:m.title&&{text:m.title.text,lines:m.title.lines,scale:m.title.scale},overlaps:m.overlaps.length,cartridgeFailures:m.cartridgeFailures.length,keepOut:m.keepOut.pass}));return m;
  };
  // Flat stills first. Catalogue records are real menu state, not text replacements.
  await open(false);await record('flat-MAIN',false);
  report.platformFonts={english:await platform('.nd-name'),chinese:await platform('.nd-name-han .nd-han-real'),mono:await platform('.nd-weather > span')};
  report.fontFaces=await page.evaluate(()=>[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})));
  report.flatRenderer=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl'),ext=gl?.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER);});
  const first=await page.locator('.nd-stage').screenshot();await page.waitForTimeout(1000);report.reducedStill=first.equals(await page.locator('.nd-stage').screenshot());
  await page.keyboard.press('Enter');await frame();const crate=await page.locator('.nd-stage').getAttribute('data-shot');
  await page.keyboard.press(String(PROJECTS.findIndex(p=>p.slug==='songofmaka')+1));await frame();const deck=await page.locator('.nd-stage').getAttribute('data-shot');
  report.freshDeck=await record('flat-DECK-fresh',false);
  await page.keyboard.press('Enter');await frame();report.menu={crate,deck,track:await page.locator('.nd-stage').getAttribute('data-shot')};
  for(const project of PROJECTS){await open(false,'DECK',`rm=1&band=2&record=${project.slug}`);await record(`flat-DECK-${project.slug}`,false);}
  await open(false,'T1');await record('flat-T1',false);
  for(const shot of ['T2','T3','T4','T5','ASK']){await open(false,shot);await record(`flat-${shot}`,false,false);}
  report.ignoredVariants=[];for(const q of ['head=a&face=1','head=c&face=2','face=3']){await open(false,'MAIN',`rm=1&${q}`);report.ignoredVariants.push({query:q,head:await page.locator('.nd-stage').getAttribute('data-head'),face:await page.locator('.nd-stage').getAttribute('data-face'),family:await page.locator('.nd-name').evaluate(e=>getComputedStyle(e).fontFamily)});}
  // Observe a resize and live content change; both must republish tight line boxes.
  await open(false,'T3');const before=await measure();await page.setViewportSize({width:1800,height:1080});await frame();const resized=await measure();
  await page.keyboard.press('ArrowDown');await frame();const bar=await measure();
  report.invalidations={before:before.keepOut.calls,resize:resized.keepOut.calls,bar:bar.keepOut.calls,pass:resized.keepOut.calls>before.keepOut.calls&&bar.keepOut.calls>resized.keepOut.calls&&resized.keepOut.pass&&bar.keepOut.pass};
  await page.setViewportSize({width:1920,height:1080});
  report.weatherDeltas=[];report.fallback=[];
  try {
   await open(true,'MAIN','');await page.waitForTimeout(2200);
   report.travel=await page.evaluate(async()=>{
    const read=()=>Object.fromEntries(['.nd-site-nav','.nd-record-nav','.nd-name-block','.nd-weather'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return[s,{left:r.left,top:r.top,right:r.right,bottom:r.bottom}];}));
    const base=read(),samples=[],start=performance.now();window.__feedScene.scene.setWeather('rain',{instant:false});
    while(performance.now()-start<6500){await new Promise(r=>setTimeout(r,100));const rects=read();samples.push({ms:performance.now()-start,maxPx:Math.max(...Object.keys(base).flatMap(k=>['left','top','right','bottom'].map(v=>Math.abs(base[k][v]-rects[k][v]))))});}
    return {maxPx:Math.max(...samples.map(s=>s.maxPx)),samples};
   });
   report.weatherTags=[];for(const state of WEATHER_STATES){await page.evaluate(state=>window.dispatchEvent(new CustomEvent('needle-drop:scene',{detail:{type:'weather',state,held:false}})),state);await frame();report.weatherTags.push({state,text:await page.locator('.nd-weather-state').textContent()});}
   // Every track, both published solid and missing-solid fallback, not just the required T1 still.
   for(const shot of ['T1','T2','T3','T4','T5']){
    await open(true,shot);await record(`measure-${shot}-CLEAR`,true,false);
    await page.evaluate(()=>{const s=window.__feedScene.scene,original=s.anchors.bind(s);s.anchors=()=>{const a=original();return {...a,solids:a.solids?.filter(s=>s.name!=='cartridge')};};window.dispatchEvent(new Event('resize'));});
    await frame();report.fallback.push({shot,...await measure()});
   }
   // All final scene frames are taken last, after the flat evidence and motion probes.
   for(const shot of ['MAIN','DECK','T1','T2','T3','T4','T5']){
    await open(true,shot,`rm=1${shot==='DECK'?'&band=2':''}`);let clear;
    for(const weather of ['clear','rain']){
     await page.evaluate(w=>window.__feedScene.scene.setWeather(w,{instant:true}),weather);await frame();
     const m=await record(`scene-${shot}-${weather.toUpperCase()}`,true,['MAIN','DECK','T1'].includes(shot));
     if(weather==='clear')clear=m.header;else report.weatherDeltas.push({shot,maxPx:Math.max(...Object.keys(clear).flatMap(k=>['left','top','right','bottom'].map(v=>Math.abs(clear[k][v]-m.header[k][v]))))});
    }
   }
   report.renderer=await page.evaluate(()=>window.__feedScene.info().renderer);
  }catch(error){report.sceneUnavailable=error.message;report.failures.push('Scene evidence incomplete: '+error.message);}
  const results=report.results,titles=results.filter(r=>r.name.startsWith('flat-DECK-')&&r.name!=='flat-DECK-fresh');
  report.twoLineTitles=titles.filter(r=>r.title.lines!==1).map(r=>r.title);
  const empty=report.freshDeck;
  report.tests={
   1:{pass:results.every(r=>!r.fog.nodes&&!r.fog.text),scope:'No fog node, 雾 or FOG in rendered lettering'},
   2:{pass:results.every(r=>r.fonts.every(f=>f.loaded&&(f.expectedWeight===null||Number(f.weight)===f.expectedWeight)))&&report.platformFonts.english.some(f=>/autarchist/i.test(f.familyName)&&f.isCustomFont)&&report.platformFonts.chinese.some(f=>/zcool/i.test(f.familyName)&&f.isCustomFont)&&report.ignoredVariants.every(r=>r.head==='b'&&r.face===null&&r.family.includes('autarchist')),scope:'Rendered spike families; requests and inherited root font faces recorded separately'},
   3:{pass:!report.sceneUnavailable&&results.filter(r=>r.scene&&/^T[1-5]$/.test(r.shot)).every(r=>r.cartridge&&!r.cartridgeFailures.length)&&report.fallback.length===5&&report.fallback.every(r=>r.cartridge&&!r.cartridgeFailures.length),minimumU:Math.min(Infinity,...results.filter(r=>r.scene&&/^T[1-5]$/.test(r.shot)).flatMap(r=>r.cartridgeDistances.map(d=>d.gap)))},
   4:{pass:titles.length===6&&titles.every(r=>r.title.scale>=.7&&r.title.scale<=1&&r.title.count===1&&(r.title.lines===1||r.title.scale===.7&&r.title.setting==='balanced'&&r.title.lines===2)),allSingleLine:titles.every(r=>r.title.lines===1),titles:titles.map(r=>r.title)},
   5:{pass:!!empty.empty&&empty.empty.family.toLowerCase().includes('mono')&&empty.bandNamesPass&&empty.bands.every(b=>b.pressed==='false'&&b.lit==='false')&&empty.displayRules.length===1&&empty.bands[0].top>=empty.empty.bottom,rows:empty.bands,cue:empty.empty},
   6:{pass:!report.sceneUnavailable&&report.invalidations.pass&&results.every(r=>r.keepOut.pass&&(!r.scene||r.keepOut.available==='true')),scope:'One native Range fragment per visible text line, trimmed to measured font ink (no em leading); scene adds its own 4u margin, not measured as rain pixels'},
   7:{pass:!report.sceneUnavailable&&results.every(r=>!r.invalidHan.length&&!r.chongqing&&(!r.bear||r.bear.bottomThirdSharp&&r.bear.silk==='true'))&&report.weatherDeltas.every(d=>d.maxPx===0)&&report.travel?.maxPx===0,scope:'Silk cells preserve all four dots; headers pinned in weather/travel; confirmed Han only'},
   overlaps:{pass:results.every(r=>!r.overlaps.length),count:results.reduce((n,r)=>n+r.overlaps.length,0)},
   facts:{pass:results.every(r=>!r.facts.length)},
   menu:{pass:report.menu.crate==='CRATE'&&report.menu.deck==='DECK'&&report.menu.track==='T1'&&report.reducedStill},
  };
  for(const [item,test]of Object.entries(report.tests))if(!test.pass)report.failures.push(`item ${item}`);
  for(const r of results){if(r.overlaps.length)report.failures.push(`${r.name}: ${r.overlaps.length} lettering overlaps`);if(r.edges.length)report.failures.push(`${r.name}: ${r.edges.length} viewport overflows`);if(r.cartridgeFailures.length&&/^T[1-5]$/.test(r.shot))report.failures.push(`${r.name}: ${r.cartridgeFailures.length} cartridge clearances`);}
  if(report.errors.length)report.failures.push('browser errors');
  report.fontRequestNote='app/layout.tsx still preloads global Archivo for the unchanged old print site; outside stage ownership. No retired face remains in stage/fonts.ts.';
  save();console.log(JSON.stringify({renderer:report.renderer,tests:Object.fromEntries(Object.entries(report.tests).map(([k,v])=>[k,v.pass])),titles:report.tests[4].titles,failures:report.failures},null,2));
  if(report.failures.length)process.exitCode=1;
 }catch(error){report.fatal=error.message;report.failures.push(error.message);throw error;}finally{save();await browser.close();}
}

async function runR3() {
 const { CONTROL_NAMES } = req(root + '/components/feed/stage/labels.ts');
 const { SITE_NAV } = req(root + '/lib/site/navigation.ts');
 const sharp = req('sharp');
 const browser = await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
 try {
 const page = await browser.newPage({viewport:{width:1920,height:1080}});
 const cdp = await page.context().newCDPSession(page);
 await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
 const errors=[]; page.on('pageerror',error=>errors.push(error.message));
 const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const open=async(shot='MAIN',head='a',extra='rm=1')=>{
  await page.goto(`http://localhost:3000/v4-lettering?head=${head}&shot=${shot}&band=2&${extra}`,{waitUntil:'networkidle',timeout:120000});
  await page.waitForSelector('[data-ready="true"]'); await page.evaluate(()=>document.fonts.ready); await frame();
  await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
 };
 const platformFonts=async(selector)=>{
  const {root:doc}=await cdp.send('DOM.getDocument');
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});
  return nodeId ? (await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts : [];
 };
 const renderer=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl');const e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER);});
 const results=[];
 const cases=[];
 for(const [view,width,height] of [['V16',1920,1080],['V21',3440,1440],['V32',3840,1080]])for(const head of ['a','b','c'])cases.push({view,width,height,head,shot:'MAIN'});
 cases.push({view:'4x3',width:1024,height:768,head:'a',shot:'MAIN'});
 for(const shot of ['DECK','T1','ASK'])cases.push({view:'V16',width:1920,height:1080,head:'a',shot});
 for(const sample of cases){
  const {width,height,head,shot,view}=sample;
  await page.setViewportSize({width,height}); await open(shot,head);
  const m=await page.evaluate(({projects,profile,nav,controls})=>{
   const root=document.querySelector('.nd-stage'),u=innerHeight/1080;
   const box=el=>el.getBoundingClientRect().toJSON();
   const facts=[],invalid=[];
   const allStrings=value=>typeof value==='string'?[value]:value&&typeof value==='object'?Object.values(value).flatMap(allStrings):[];
   const allowed=new Set([...allStrings(projects),...allStrings(profile),...nav.map(x=>x.label),...controls]);
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
   while(n=walker.nextNode()){
    const text=n.textContent.trim(),parent=n.parentElement;
    if(!text||parent.closest('[aria-hidden="true"]'))continue;
    if(allowed.has(text)||[...text].every(c=>'壹贰叁肆伍陆柒捌玖问答渝熊浩辰'.includes(c)))continue;
    const fact=parent.closest('[data-fact],[data-profile]');
    if(fact&&allowed.has(fact.textContent))continue;
    if(parent.closest('[data-control-counter]')&&/^\d+\/\d+$/.test(text))continue;
    invalid.push({text,cls:parent.className});
   }
   for(const el of root.querySelectorAll('[data-fact],[data-profile]')){
    const key=el.dataset.fact||el.dataset.profile,source=el.dataset.profile?profile:projects.find(x=>x.slug===(el.dataset.record||'songofmaka'));
    const expected=key.split('.').reduce((x,k)=>x?.[k],source);
    if(el.textContent!==expected)facts.push({key,actual:el.textContent,expected});
   }
   const han=[...new Set([...root.textContent].filter(c=>/\p{Script=Han}/u.test(c)))].map(glyph=>({glyph,code:'U+'+glyph.codePointAt(0).toString(16).toUpperCase()}));
   const targets=[...root.querySelectorAll('a,button')].map(el=>({text:el.textContent||el.getAttribute('aria-label'),cls:el.className,topLine:!!el.closest('.nd-masthead'),...box(el)}));
   const overlaps=[];
   for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){
    const a=targets[i],b=targets[j];
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5)overlaps.push([a.text,b.text]);
   }
   const ctx=document.createElement('canvas').getContext('2d');
   const rgb=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3);};
   const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
   const ground=rgb(getComputedStyle(root).getPropertyValue('--nd-field'));
   const silks=[...root.querySelectorAll('[data-silk="true"]')].map(el=>{
    const copy=el.querySelector('.nd-han-copy'),real=el.querySelector('.nd-han-real'),css=getComputedStyle(copy),l=lum(rgb(css.color)),g=lum(ground);
    return {text:real.textContent,copy:copy.textContent,sharp:Number(el.dataset.sharp),split:el.dataset.split,blur:parseFloat(css.filter.slice(5)),contrast:(Math.max(l,g)+.05)/(Math.min(l,g)+.05),selectable:getComputedStyle(real).userSelect==='text',hidden:copy.getAttribute('aria-hidden')==='true',unselectable:css.userSelect==='none',...box(el)};
   });
   const fonts=[...root.querySelectorAll('.nd-display,.nd-body:not(.nd-bars),.nd-lines>span,.nd-lines>a,.nd-label,.nd-nav-ink,.nd-han-real,.nd-index-glyph,.nd-current-title')].filter(el=>el.getClientRects().length).map((el,i)=>{
    el.dataset.fontProbe=String(i);const css=getComputedStyle(el),font=`${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    ctx.font=font;const metrics=ctx.measureText(css.textTransform==='uppercase'?el.textContent.toUpperCase():el.textContent);
    return {id:i,role:el.className,text:el.textContent,family:css.fontFamily,weight:css.fontWeight,axes:css.fontVariationSettings,size:parseFloat(css.fontSize),check:document.fonts.check(`${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily.split(',')[0]}`,el.textContent),fullStackCheck:document.fonts.check(font,el.textContent),glyphHeight:metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent,topLine:!!el.closest('.nd-masthead')};
   });
   const slot=box(root.querySelector('.nd-theme-slot'));
   const name=root.querySelector('.nd-name-block');
   return {han,invalid,facts,targets,overlaps,silks,fonts,ground,u,themeMargin:innerWidth-slot.right,themeSlot:slot,fit:{nameCap:name?.dataset.cap,topSize:root.querySelector('.nd-masthead').dataset.fit,nameClearance:root.querySelector('.nd-masthead').dataset.nameClearance},nameRects:name?[...name.children].map(el=>({cls:el.className,...box(el)})):[],bar:root.querySelector('.nd-bar')&&box(root.querySelector('.nd-bar')),barBox:root.querySelector('.nd-bars')&&box(root.querySelector('.nd-bars'))};
  },{projects:PROJECTS,profile:PROFILE,nav:SITE_NAV,controls:CONTROL_NAMES});
  for(const font of m.fonts)font.platform=await platformFonts(`[data-font-probe="${font.id}"]`);
  const families=[...new Set(m.fonts.flatMap(f=>f.platform.map(x=>x.familyName.replace(/ (ExtraLight|SemiBold|Medium|Regular|Italic|96pt.*)$/,''))))];
  await page.screenshot({path:`${out}/${view}-${head}-${shot}.png`});
  const hide=await page.addStyleTag({content:'.nd-block,.nd-weather,.nd-back,.nd-key-legend,.nd-leader{visibility:hidden!important}'});
  const top=await page.screenshot({clip:{x:0,y:0,width,height:Math.ceil(100*m.u)}}); await hide.evaluate(el=>el.remove());
  const {data,info}=await sharp(top).removeAlpha().raw().toBuffer({resolveWithObject:true});let pixels=0;
  for(let p=0;p<data.length;p+=info.channels)if(Math.max(...m.ground.map((v,i)=>Math.abs(v-data[p+i])))>20)pixels++;
  const glyphs=m.fonts.filter(f=>f.topLine),tallest=Math.max(...glyphs.map(f=>f.glyphHeight/m.u)),smallest=Math.min(...glyphs.map(f=>f.size/m.u));
  const narrow=width/m.u<1776;
  const presence={tallest,smallest,ratio:tallest/smallest,filledShare:pixels/(width*height),compact:narrow};
  const targetFailures=m.targets.filter(t=>t.width<43.9||t.height<43.9||t.left<-.5||t.right>width+.5||t.top<-.5||t.bottom>height+.5);
  const topOutside=m.targets.filter(t=>t.topLine&&(t.top<-.5||t.bottom>100*m.u+.5));
  const test11={pass:m.fonts.every(f=>f.check&&f.platform.length>0&&f.platform.every(p=>p.isCustomFont))&&families.length<=4&&m.han.every(h=>'壹贰叁肆伍陆柒捌玖问答渝熊浩辰'.includes(h.glyph)),families,reason:'DOM roles and platform font usage; scene textures not measured'};
  const test12={pass:m.silks.length<=2&&m.silks.every(s=>s.sharp>=.55&&s.contrast>=3&&s.selectable&&s.hidden&&s.unselectable&&s.text===s.copy&&s.blur<=10*m.u+.1),groups:m.silks.length,reason:'Flat ground only; scene-edge intersection measured by unit assertions separately'};
  const test13={pass:!m.facts.length&&!m.invalid.length,factErrors:m.facts,textErrors:m.invalid};
  const test14={pass:m.fit.nameClearance!=='false'&&Math.abs(m.themeMargin-48*m.u)<.6&&!targetFailures.length&&!m.overlaps.length&&!topOutside.length&&(narrow||(presence.tallest>=64&&presence.ratio>=4.5))&&presence.filledShare<=.025,targetFailures,topOutside,overlaps:m.overlaps,presence,reason:'Deck-part box intersections require the scene; compact row waives display presence floor'};
  results.push({...sample,...m,tests:{11:test11,12:test12,13:test13,14:test14}});
  console.log(view,head,shot,JSON.stringify({fit:m.fit,tests:Object.fromEntries(Object.entries(results.at(-1).tests).map(([k,v])=>[k,v.pass])),presence,targetFailures:targetFailures.map(t=>t.text),overlaps:m.overlaps}));
 }
 // Per-code-point CDP usage is stronger than equal-width CJK fallback comparisons.
 const coverage=[];
 await open();
 for(const [variable,family,weight] of [['--font-nd-han','Noto Serif SC',200],['--font-nd-han','Noto Serif SC',900],['--font-nd-xiaowei','ZCOOL XiaoWei',400],['--font-nd-brush','Ma Shan Zheng',400]]){
  for(const glyph of '壹贰叁肆伍陆柒捌玖问答渝熊浩辰'){
   const font=await page.evaluate(async({variable,weight,glyph})=>{
    const root=document.querySelector('[data-spike-stage]'),node=document.createElement('span');node.id='glyph-coverage';node.textContent=glyph;node.style.cssText=`position:fixed;top:300px;left:700px;font: ${weight} 96px var(${variable});pointer-events:none`;root.append(node);
    const css=getComputedStyle(node);await document.fonts.load(`${weight} 96px ${css.fontFamily}`,glyph);return {family:css.fontFamily,check:document.fonts.check(`${weight} 96px ${css.fontFamily}`,glyph)};
   },{variable,weight,glyph});await frame();
   const platform=await platformFonts('#glyph-coverage');
   coverage.push({glyph,code:'U+'+glyph.codePointAt(0).toString(16).toUpperCase(),family,weight,...font,platform,pass:font.check&&platform.length>0&&platform.every(p=>p.isCustomFont&&p.familyName.replaceAll(' ','').toLowerCase().includes(family.replaceAll(' ','').toLowerCase()))});
   await page.locator('#glyph-coverage').evaluate(el=>el.remove());
  }
 }
 const reduced=[];
 await page.setViewportSize({width:1920,height:1080});
 for(const [from,keys,to] of [['MAIN',['Enter'],'CRATE'],['CRATE',['1'],'DECK'],['DECK',['3'],'DECK'],['DECK',['Enter'],'T3'],['T1',['ArrowRight'],'T2'],['MAIN',['q'],'ASK'],['T1',['Escape'],'DECK'],['MAIN',['w'],'MAIN']]){
  await open(from);for(const key of keys)await page.keyboard.press(key);await frame();
  const first=await page.locator('.nd-stage').screenshot();await page.waitForTimeout(1000);const later=await page.locator('.nd-stage').screenshot();
  reduced.push({from,keys,to,actual:await page.locator('.nd-stage').getAttribute('data-shot'),equal:first.equals(later)});
 }
 await open('DECK','a','');await page.waitForTimeout(1000);await page.keyboard.press('Enter');await page.waitForTimeout(50);await page.keyboard.press('ArrowRight');await frame();
 const skip=await page.locator('.nd-stage').evaluate(el=>({shot:el.dataset.shot,busy:el.dataset.busy}));
 const checks={renderer,errors,results,coverage,reduced,skip,tests:{
  7:{pass:null,reason:'Scene object and core boxes not measured on flat harness'},
  11:{pass:results.every(r=>r.tests[11].pass)&&coverage.every(c=>c.pass),reason:'DOM only; textures unverified'},
  12:{pass:results.every(r=>r.tests[12].pass),reason:'Flat-ground contrast only'},
  13:{pass:results.every(r=>r.tests[13].pass)},
  14:{pass:results.every(r=>r.tests[14].pass),reason:'Scene hardware intersections unverified'},
  15:{pass:null,reason:'Fog/rain-ceiling scene captures required'},
  20:{pass:reduced.every(r=>r.equal&&r.to===r.actual),reason:'DOM only; W without scene is deliberately unchanged'}
 }};
 fs.writeFileSync(out+'/checks.json',JSON.stringify(checks,null,2));
 console.log(JSON.stringify({renderer,errors,tests:checks.tests,coverageFailures:coverage.filter(c=>!c.pass),reduced,skip},null,2));
 if(errors.length||Object.values(checks.tests).some(test=>test.pass===false))process.exitCode=1;
 } finally { await browser.close(); }
}

async function runR4() {
 const sharp=req('sharp');
 const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
 const prior=fs.existsSync(out+'/checks.json')?JSON.parse(fs.readFileSync(out+'/checks.json','utf8')):null;
 const report={at:new Date().toISOString(),results:[],errors:[],retries:[],failures:[],previousRuns:prior?[...(prior.previousRuns||[]),{...prior,previousRuns:undefined}]:[],scope:'B7 1/2/3/12 DOM; roof geometry and fog-over-name not implemented or certified by this stage capture'};
 const save=()=>fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));
 try {
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  page.on('pageerror',e=>report.errors.push({url:page.url(),message:e.message}));
  const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const open=async(scene,face='1',shot='MAIN',weather='clear',head='b')=>{
   const url=`http://localhost:3000/${scene?'v4-scene?look=ink&':'v4-lettering?'}face=${face}&head=${head}&shot=${shot}&band=2&weather=${weather}&rm=1`;
   for(let attempt=0;attempt<4;attempt++)try {
    const response=await page.goto(url,{waitUntil:'networkidle',timeout:120000});if(!response.ok())throw new Error(`HTTP ${response.status()}`);
    await page.waitForSelector('[data-spike-stage][data-ready="true"]',{timeout:30000});
    if(scene)await page.waitForFunction(()=>window.__feedScene?.ready,{},{timeout:30000});
    await page.evaluate(()=>document.fonts.ready);await frame();
    await page.addStyleTag({content:'nextjs-portal{display:none!important}'});return;
   }catch(error){if(!scene||attempt===3)throw error;report.retries.push({url,attempt,message:error.message});await page.waitForTimeout(2000);}
  };
  const platform=async(selector)=>{
   const {root:doc}=await cdp.send('DOM.getDocument');const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});
   return nodeId?(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts:[];
  };
  const measure=()=>page.evaluate(({projects,profile})=>{
   const root=document.querySelector('.nd-stage'),host=document.querySelector('[data-spike-stage]'),a=window.__feedScene?.scene?.anchors(),u=innerHeight/1080;
   const box=e=>{const {left,top,right,bottom}=e.getBoundingClientRect();return {left,top,right,bottom};};
   const selectors='.nd-nav-ink,.nd-addition:not(.nd-weather-han),.nd-index-glyph,.nd-current-title,.nd-name,.nd-name-han,.nd-role,.nd-cue,.nd-back,.nd-key-legend,.nd-weather,.nd-track-title,.nd-numeral,.nd-deck-title>.nd-display,.nd-seal,.nd-meta,.nd-readout>.nd-label,.nd-loop,.nd-pressed,.nd-answer-label,.nd-answer,.nd-field,.nd-bar-controls,.nd-track-strip';
   const elements=[...root.querySelectorAll(selectors)].filter(e=>!e.closest('.nd-outgoing'));
   const rects=elements.map(e=>({cls:e.className,text:(e.querySelector('.nd-han-real')||e).textContent,...box(e)})),overlaps=[];
   for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
    const a=rects[i],b=rects[j],pair=elements[i].closest('.nd-track-pair');
    if(pair&&pair===elements[j].closest('.nd-track-pair'))continue;
    if(elements[i].contains(elements[j])||elements[j].contains(elements[i]))continue;
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5)overlaps.push([a.cls,b.cls,a.text,b.text]);
   }
   const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/u;
   const solids=a?.solids||[],solidFailures=rects.flatMap(r=>solids.flatMap(s=>gap(r,s)<15.9?[{text:r.text,solid:s.name,gap:gap(r,s)}]:[]));
   const header=[...root.querySelectorAll('.nd-site-nav,.nd-record-nav,.nd-name-block,.nd-cue,.nd-back,.nd-key-legend,.nd-weather')].map(e=>({cls:e.className,...box(e)}));
   const fonts=[...root.querySelectorAll('.nd-display,.nd-nav-ink,.nd-current-title,.nd-name-han,.nd-addition')].map(e=>{const c=getComputedStyle(e);return {cls:e.className,text:e.textContent,family:c.fontFamily,size:c.fontSize,weight:c.fontWeight,axes:c.fontVariationSettings,style:c.fontStyle,tracking:c.letterSpacing,transform:c.textTransform};});
   const facts=[];for(const e of root.querySelectorAll('[data-fact],[data-profile]')){
    const key=e.dataset.fact||e.dataset.profile,source=e.dataset.profile?profile:projects.find(p=>p.slug===(e.dataset.record||'songofmaka')),expected=key.split('.').reduce((v,k)=>v?.[k],source);
    if(e.textContent!==expected)facts.push({key,actual:e.textContent,expected});
   }
   const han=[...new Set([...root.textContent].filter(c=>/\p{Script=Han}/u.test(c)))],invalidHan=han.filter(c=>!'壹贰叁肆伍陆柒捌玖问答渝熊浩辰晴雾雨唱片联系山城'.includes(c));
   const silks=[...root.querySelectorAll('[data-silk="true"]')].map(e=>({text:e.querySelector('.nd-han-real').textContent,cells:JSON.parse(e.dataset.cellSoft||'[]'),sharp:Number(e.dataset.sharp),patches:JSON.parse(e.dataset.softAreas||'[]').length}));
   const additions=[...root.querySelectorAll('.nd-addition')].map(e=>({text:e.textContent,lang:e.lang,hidden:e.getAttribute('aria-hidden'),target:!!e.closest('a,button'),size:parseFloat(getComputedStyle(e).fontSize)/u,gap:parseFloat(getComputedStyle(e.parentElement).gap)/u}));
   const p=JSON.parse(root.dataset.plinth||'null'),weather=box(root.querySelector('.nd-weather')),index=box(root.querySelector('.nd-record-nav'));
   const plinth=p?{source:a?.solids?.some(s=>s.name==='plinth')?'scene':'measured frozen overhead fallback',box:p,weatherOffGap:(p.left-weather.right)/u,indexOffGap:(p.left-index.right)/u}:null;
   const edges=rects.filter(r=>r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||(/nd-nav-ink|nd-index-glyph|nd-current-title|nd-back/.test(r.cls)&&Math.min(r.left,r.top,innerWidth-r.right,innerHeight-r.bottom)<11.9*u));
   return {head:root.dataset.head,face:root.dataset.face,shot:root.dataset.shot,weather:root.dataset.weather,rects,header,fonts,facts,han,invalidHan,silks,additions,overlaps,solidFailures,edges,plinth,solids,keepOut:{available:host.dataset.keepOutAvailable,calls:Number(host.dataset.keepOutCalls),rects:JSON.parse(host.dataset.keepOutRects||'[]')},unplaced:[...root.querySelectorAll('[data-clear="false"]')].map(e=>e.className),warm:getComputedStyle(root).getPropertyValue('--nd-warm').trim()};
  },{projects:PROJECTS,profile:PROFILE});
  const capture=async(scene,face,shot,weather,still=true)=>{
   const m=await measure(),name=`${scene?'scene':'flat'}-1920-b-face${face}-${shot}-${weather.toUpperCase()}`;
   if(still)await page.screenshot({path:`${out}/${name}.png`});
   report.results.push({name,scene,...m});save();console.log(name,JSON.stringify({overlaps:m.overlaps,edges:m.edges.length,unplaced:m.unplaced,plinth:m.plinth,roof:m.solids.filter(s=>/^(roof|canopy)/.test(s.name)).map(s=>s.name)}));return m;
  };
  // The three flat comparisons are first. All real-scene stills are last.
  for(const face of ['1','2','3']){await open(false,face);await capture(false,face,'MAIN','clear');}
  await open(false);
  const name=await page.locator('.nd-name-han').boundingBox();
  const clip={x:name.x,y:name.y,width:name.width/3,height:name.height};
  await sharp(await page.screenshot({clip})).resize(416,416).png().toFile(out+'/bear-crop.png');
  const isolated=await page.addStyleTag({content:'.nd-name-han{color:#fff!important;background:#000!important}.nd-name-han .nd-han-copy,.nd-name-han .nd-silk-line{visibility:hidden!important}'});
  const {data,info}=await sharp(await page.screenshot({clip})).removeAlpha().raw().toBuffer({resolveWithObject:true});await isolated.evaluate(e=>e.remove());
  const seen=new Uint8Array(info.width*info.height),blobs=[];
  for(let y=Math.ceil(info.height*2/3);y<info.height;y++)for(let x=0;x<info.width;x++){
   const start=y*info.width+x;if(seen[start]||data[start*info.channels]<128)continue;
   const queue=[start];seen[start]=1;let size=0,minY=info.height,maxY=0;
   while(queue.length){const i=queue.pop(),px=i%info.width,py=Math.floor(i/info.width);size++;minY=Math.min(minY,py);maxY=Math.max(maxY,py);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=px+dx,ny=py+dy,n=ny*info.width+nx;if(nx<0||nx>=info.width||ny<Math.ceil(info.height*2/3)||ny>=info.height||seen[n]||data[n*info.channels]<128)continue;seen[n]=1;queue.push(n);}
   }blobs.push({size,minY,maxY});
  }
  report.bear={blobs,dotsWhollyInsideBottomThird:blobs.filter(b=>b.minY>Math.ceil(info.height*2/3)).length,pass:blobs.length===4,method:'DOM sharp copy raster, bottom third, white >=128, 8-connected components; strict raw-count failure retained even when upper-body fragments touch the crop edge'};
  report.coverage=[];
  for(const glyph of '晴雾雨唱片联系'){
   await page.evaluate(async glyph=>{const n=document.createElement('span');n.id='r4-glyph';n.textContent=glyph;n.style.cssText='position:fixed;left:800px;top:500px;font:400 96px var(--font-nd-xiaowei)';document.querySelector('[data-spike-stage]').append(n);await document.fonts.load(`400 96px ${getComputedStyle(n).fontFamily}`,glyph);},glyph);
   await frame();const fonts=await platform('#r4-glyph');report.coverage.push({glyph,fonts,pass:fonts.length>0&&fonts.every(f=>f.isCustomFont&&f.familyName.replaceAll(' ','').toLowerCase().includes('zcoolxiaowei'))});await page.locator('#r4-glyph').evaluate(e=>e.remove());
  }
  report.chinesePlatform=await platform('.nd-name-han .nd-han-real');
  const first=await page.locator('.nd-stage').screenshot();await page.waitForTimeout(1000);report.reducedStill=first.equals(await page.locator('.nd-stage').screenshot());
  await page.keyboard.press('Enter');await frame();const crate=await page.locator('.nd-stage').getAttribute('data-shot');
  await page.keyboard.press(String(PROJECTS.findIndex(p=>p.slug==='songofmaka')+1));await frame();const deck=await page.locator('.nd-stage').getAttribute('data-shot');
  await page.keyboard.press('Enter');await frame();report.menu={crate,deck,track:await page.locator('.nd-stage').getAttribute('data-shot')};
  report.legacy=[];for(const head of ['a','c']){await open(false,'1','MAIN','clear',head);report.legacy.push({requested:head,actual:await page.locator('.nd-stage').getAttribute('data-head')});}
  await open(false,'1','MAIN','clear','');report.defaultHeader=await page.locator('.nd-stage').getAttribute('data-head');
  for(const face of ['1','2','3'])for(const shot of ['DECK','T1']){await open(false,face,shot);await capture(false,face,shot,'clear',false);}
  report.weatherDeltas=[];
  for(const face of ['1','2','3']){
   await open(true,face);let clear;
   for(const weather of ['clear','fog','rain']){
    await page.evaluate(weather=>window.__feedScene.scene.setWeather(weather,{instant:true}),weather);await frame();
    const m=await capture(true,face,'MAIN',weather,weather!=='fog');
    if(weather==='clear')clear=m.header;else report.weatherDeltas.push({face,shot:'MAIN',weather,maxPx:Math.max(...m.header.flatMap((r,i)=>['left','top','right','bottom'].map(k=>Math.abs(r[k]-clear[i][k]))))});
   }
  }
  for(const face of ['1','2','3']) {
   await open(true,face,'DECK');let clear;
   for(const weather of ['clear','fog','rain']){
    await page.evaluate(weather=>window.__feedScene.scene.setWeather(weather,{instant:true}),weather);await frame();
    const m=await capture(true,face,'DECK',weather,face==='1'&&weather==='rain');
    if(weather==='clear')clear=m.header;else report.weatherDeltas.push({face,shot:'DECK',weather,maxPx:Math.max(...m.header.flatMap((r,i)=>['left','top','right','bottom'].map(k=>Math.abs(r[k]-clear[i][k]))))});
   }
  }
  report.keepOut=await page.evaluate(()=>{const s=window.__feedScene.scene,original=s.setKeepOut,log=[];if(!original)return {available:false,accepted:false,calls:[]};s.setKeepOut=function(rects){original.call(s,rects);log.push(rects);};window.dispatchEvent(new Event('resize'));s.setKeepOut=original;return {available:true,accepted:log.length>0&&log.every(r=>r.length>0),calls:log,meaning:'scene method received non-empty rects and returned; rain-pixel suppression not measured here'};});
  for(const shot of ['T1','ASK','T3']){await open(true,'1',shot,'rain');await capture(true,'1',shot,'rain',shot==='T1');}
  report.renderer=await page.evaluate(()=>window.__feedScene.info().renderer);
  const flat=report.results.filter(r=>!r.scene&&r.shot==='MAIN');
  report.faceFailures=report.results.flatMap(r=>r.fonts.filter(f=>(/nd-display|nd-nav-ink|nd-current-title/.test(f.cls)&&f.text!=='RECORDS')&&(!f.family.includes({'1':'Archivo','2':'Marcellus','3':'Fraunces'}[r.face])||f.weight!=={'1':'800','2':'400','3':'600'}[r.face]||(r.face==='1'&&!f.axes.includes('62'))||(r.face==='2'&&Math.abs(parseFloat(f.tracking)/parseFloat(f.size)-.04)>.001)||(r.face==='3'&&(!f.axes.includes('144')||(f.cls==='nd-nav-ink'&&f.style!=='italic'))))).map(f=>({name:r.name,...f})));
  report.tests={
   1:{pass:!report.faceFailures.length&&new Set(flat.map(r=>r.fonts.find(f=>f.cls.includes('nd-name')&&!f.cls.includes('han')).family)).size===3&&new Set(flat.map(r=>r.fonts.find(f=>f.cls.includes('nd-name-han')).family)).size===1&&flat.every(r=>r.fonts.find(f=>f.cls.includes('nd-name-han')).size==='104px')&&new Set(flat.map(r=>{const h=r.rects.find(x=>x.cls.includes('nd-name-han'));return h.right-h.left;})).size===1},
   2:{pass:report.bear.pass&&report.results.every(r=>r.silks.every(s=>s.cells.length>0&&s.cells.every(v=>v<=.500001)&&(!s.text.startsWith('熊')||s.cells.slice(6,9).every(v=>v===0))))},
   3:{pass:report.weatherDeltas.every(d=>d.maxPx===0)},
   12:{pass:report.coverage.every(c=>c.pass)&&report.results.every(r=>!r.invalidHan.length&&r.additions.every(a=>a.lang==='zh-Hans'&&a.hidden==='true'&&a.target&&a.gap===6&&a.size===(a.text==='联系'?34:a.text==='唱片'?24:36)))&&['晴','雾','雨','唱片','联系'].every(text=>report.results.some(r=>r.additions.some(a=>a.text===text))),scope:'Five DOM additions; 山城 belongs to scene and is not measurable from this DOM test'}
  };
  for(const r of report.results){
   if(r.overlaps.length)report.failures.push(`${r.name}: text overlaps ${r.overlaps.length}`);
   if(r.edges.length||r.unplaced.length)report.failures.push(`${r.name}: viewport/unplaced ${r.edges.length}/${r.unplaced.length}`);
   if(r.solidFailures.length)report.failures.push(`${r.name}: solid clearance ${r.solidFailures.length}`);
   if(r.facts.length||r.invalidHan.length)report.failures.push(`${r.name}: facts/Han`);
   if(r.plinth&&Object.entries(r.plinth).some(([k,v])=>k.endsWith('Gap')&&v<15.9))report.failures.push(`${r.name}: plinth edge`);
  }
  for(const [n,test]of Object.entries(report.tests))if(!test.pass)report.failures.push(`B7 test ${n}`);
  if(!report.keepOut.accepted)report.failures.push('keepOut not accepted');
  if(!report.reducedStill)report.failures.push('reduced motion still');
  if(report.menu.crate!=='CRATE'||report.menu.deck!=='DECK'||report.menu.track!=='T1')report.failures.push('crate-record-deck-track');
  if(report.errors.length)report.failures.push('browser errors');
  save();console.log(JSON.stringify({renderer:report.renderer,tests:report.tests,bear:report.bear,weatherDeltas:report.weatherDeltas,coverage:report.coverage.map(c=>({glyph:c.glyph,pass:c.pass})),menu:report.menu,reducedStill:report.reducedStill,failures:report.failures},null,2));
  if(report.failures.length)process.exitCode=1;
 } finally {save();await browser.close();}
}

async function runR4c() {
 const { TRACK_NAMES } = req(root + '/components/feed/stage/labels.ts');
 const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
 const prior=fs.existsSync(out+'/checks.json')?JSON.parse(fs.readFileSync(out+'/checks.json','utf8')):null;
 const report={at:new Date().toISOString(),results:[],errors:[],retries:[],failures:[],previousRuns:prior?[...(prior.previousRuns||[]),{...prior,previousRuns:undefined}]:[]};
 const save=()=>fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));
 try {
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  page.on('pageerror',e=>report.errors.push({url:page.url(),message:e.message}));
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const open=async(scene,shot='MAIN',extra='rm=1',weather='clear')=>{
   const url=`http://localhost:3000/${scene?'v4-scene?look=ink&':'v4-lettering?'}head=b&shot=${shot}&band=2&weather=${weather}&${extra}`;
   for(let attempt=0;attempt<4;attempt++)try {
    const response=await page.goto(url,{waitUntil:'networkidle',timeout:120000});if(!response.ok())throw Error(`HTTP ${response.status()}`);
    await page.waitForSelector('[data-spike-stage][data-ready="true"]',{timeout:30000});
    if(scene)await page.waitForFunction(()=>window.__feedScene?.ready,{},{timeout:30000});
    await page.evaluate(()=>document.fonts.ready);await frame();
    await page.addStyleTag({content:'nextjs-portal{display:none!important}'});return;
   }catch(error){report.retries.push({url,attempt,message:error.message});save();if(!scene||attempt===3)throw error;await page.waitForTimeout(2000);}
  };
  const measure=()=>page.evaluate(({names})=>{
   const root=document.querySelector('.nd-stage'),host=document.querySelector('[data-spike-stage]'),anchors=window.__feedScene?.scene?.anchors(),u=innerHeight/1080;
   const box=e=>{const {left,top,right,bottom}=e.getBoundingClientRect();return {left,top,right,bottom};};
   const css=e=>getComputedStyle(e),size=e=>parseFloat(css(e).fontSize);
   const meets=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5;
   const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/u;
   const elements=[...root.querySelectorAll('.nd-nav-word,.nd-current-title,.nd-records-word,.nd-index-slot,.nd-display,.nd-name-han,.nd-role,.nd-numeral,.nd-seal,.nd-meta,.nd-loop,.nd-back,.nd-key-legend,.nd-weather,.nd-answer-label,.nd-answer,.nd-field,.nd-bar-controls,.nd-track,.nd-cue')].filter(e=>!e.closest('.nd-outgoing'));
   const rects=elements.map(e=>({cls:e.className,text:e.textContent,...box(e)})),overlaps=[];
   for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++)if(!elements[i].contains(elements[j])&&!elements[j].contains(elements[i])&&meets(rects[i],rects[j]))overlaps.push([rects[i].cls,rects[j].cls]);
   const targets=[...root.querySelectorAll('a,button')].map(e=>({text:e.textContent,...box(e)})),targetOverlaps=[];
   for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++)if(meets(targets[i],targets[j]))targetOverlaps.push([targets[i].text,targets[j].text]);
   const solids=anchors?.solids||[],plinth=solids.find(s=>s.name==='plinth')||JSON.parse(root.dataset.plinth||'null');
   const solidFailures=rects.flatMap(r=>solids.filter(s=>gap(r,s)<16).map(s=>({cls:r.cls,solid:s.name,gap:gap(r,s)})));
   const plinthMin=plinth?Math.min(...rects.map(r=>gap(r,plinth))):null;
   const title=root.querySelector('.nd-deck-title h1'),lit=root.querySelector('.nd-track[data-lit="true"] .nd-band-name'),other=root.querySelector('.nd-track:not([data-lit="true"]) .nd-band-name');
   const range=document.createRange();if(title)range.selectNodeContents(title);
   const titleInfo=title?{text:title.textContent,scale:Number(title.dataset.scale||1),size:size(title),lines:range.getClientRects().length,width:box(title).right-box(title).left}:null;
   const ratios=title&&lit&&other?{active:size(lit)/size(title),other:size(other)/size(lit)}:null;
   const levels=[['1','.nd-name,.nd-site-nav .nd-nav-word,.nd-current-title,.nd-deck-title h1,.nd-track-title'],['2','.nd-track[data-lit="true"] .nd-band-name'],['3','.nd-track:not([data-lit="true"]) .nd-band-name,.nd-record-title'],['4','.nd-meta,.nd-records-word,.nd-back'],['5','.nd-loop,.nd-key-legend,.nd-weather']].flatMap(([level,selector])=>[...root.querySelectorAll(selector)].map(e=>({level,text:e.textContent,weight:css(e).fontWeight,size:size(e),family:css(e).fontFamily})));
   const ctx=document.createElement('canvas').getContext('2d');
   const index=[...root.querySelectorAll('.nd-index-glyph')].map(e=>{const c=css(e),r=box(e.parentElement);ctx.font=`${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;const m=ctx.measureText(e.textContent);return {text:e.textContent,glyphHeight:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/u,width:(r.right-r.left)/u,height:(r.bottom-r.top)/u,color:c.color,active:e.parentElement.getAttribute('aria-pressed')==='true'};});
   const probe=document.createElement('span');probe.style.color='var(--nd-jade)';root.append(probe);const jade=css(probe).color;probe.remove();
   const rules=[...root.querySelectorAll('*')].filter(e=>!e.closest('.nd-outgoing')&&['::after','::before',''].some(p=>{const c=getComputedStyle(e,p||null);return(p&&c.content!=='none'&&c.content!=='normal'&&c.display!=='none'&&parseFloat(c.height)>0&&c.backgroundColor===jade)||(!p&&parseFloat(c.borderBottomWidth)>0&&c.borderBottomColor===jade);})).map(e=>e.className);
   const bands=[...root.querySelectorAll('.nd-band-list button')].map(e=>({name:e.querySelector('.nd-band-name').textContent,pressed:e.getAttribute('aria-pressed')}));
   const rows=['.nd-site-nav','.nd-record-nav','.nd-back','.nd-band-list'].map(s=>root.querySelector(s)).filter(Boolean).map(box),rowOverlaps=[];
   for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++)if(Math.min(rows[i].bottom,rows[j].bottom)>Math.max(rows[i].top,rows[j].top))rowOverlaps.push([i,j]);
   const back=root.querySelector('.nd-back'),wayBackGap=title?(box(title).top-box(back).bottom)/u:null;
   const header=Object.fromEntries(['.nd-site-nav','.nd-record-nav','.nd-name-block','.nd-weather','.nd-key-legend','.nd-back','.nd-rect','.nd-loop'].flatMap(s=>{const e=root.querySelector(s);return e?[[s,box(e)]]:[];}));
   const keepOut=JSON.parse(host.dataset.keepOutRects||'[]'),missing=[...root.querySelectorAll('.nd-site-nav,.nd-record-nav,.nd-name-block,.nd-back,.nd-loop,.nd-band-list,.nd-deck-title,.nd-track-pair')].filter(e=>{const r=box(e);return !keepOut.some(k=>k.left<=r.left+.1&&k.top<=r.top+.1&&k.right>=r.right-.1&&k.bottom>=r.bottom-.1);}).map(e=>e.className);
   const b8=title?{1:root.querySelectorAll('[data-fact="title"]').length===1,2:!!ratios&&ratios.active>=.55&&ratios.active<=.65&&ratios.other>=.4&&ratios.other<=.5,3:rules.length===1,4:bands.length===5&&bands.every((b,i)=>b.name===names[i])&&bands.filter(b=>b.pressed==='true').length===1&&!root.querySelector('[data-control-counter]'),5:!rowOverlaps.length&&wayBackGap>=36&&(plinthMin===null||plinthMin>=16)}:null;
   return {shot:root.dataset.shot,face:root.dataset.face,title:titleInfo,levels,index,ratios,b8,rules,rowOverlaps,wayBackGap,overlaps,targetOverlaps,plinthMin,plinth,solidFailures,header,rects,edges:rects.filter(r=>r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight),keepOut:{available:host.dataset.keepOutAvailable,calls:Number(host.dataset.keepOutCalls),missing},fogPresent:anchors?.fog!==undefined,fogPolygons:anchors?.fog?.length??0,indexPass:index.every(i=>i.glyphHeight>=20&&i.width>=32&&i.height>=32&&(!i.active||i.color===jade))};
  },{names:TRACK_NAMES});
  const record=async(name,scene,weight=500,still=false)=>{
   const m=await measure();report.results.push({name,scene,weight,...m});
   if(still)await page.screenshot({path:`${out}/${name}.png`});save();return m;
  };
  // Flat stills first, real-scene stills last.
  for(const [shot,weight] of [['MAIN',500],['DECK',500],['MAIN',400],['MAIN',600]]){
   await open(false,shot,`rm=1${weight===500?'':`&wght=${weight}`}`);await record(`flat-1920-b-face4-${shot}-wght${weight}`,false,weight,true);
  }
  for(const weight of [500,400,600])for(const shot of ['DECK','T1','ASK']){
   if(weight===500&&shot==='DECK')continue;
   await open(false,shot,`rm=1&wght=${weight}`);await record(`flat-${shot}-wght${weight}`,false,weight);
  }
  report.faces=[];for(const face of ['1','2','3']){await open(false,'MAIN',`rm=1&face=${face}&wght=400`);report.faces.push({face,weight:await page.locator('.nd-name').evaluate(e=>getComputedStyle(e).fontWeight)});}
  await open(false,'DECK');report.titles=[];
  for(const project of PROJECTS){await page.locator('.nd-deck-title h1').evaluate((e,text)=>{e.textContent=text;window.dispatchEvent(new Event('resize'));},project.title);await frame();report.titles.push((await measure()).title);}
  await open(false,'MAIN');await page.keyboard.press('Enter');await frame();const crate=await page.locator('.nd-stage').getAttribute('data-shot');
  await page.locator('.nd-index-slot').nth(PROJECTS.findIndex(p=>p.slug==='songofmaka')).click();await frame();const deck=await page.locator('.nd-stage').getAttribute('data-shot');
  report.freshDeckStrictB8=(await measure()).b8;
  await page.evaluate(()=>document.activeElement?.blur());await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await frame();report.menu={crate,deck,track:await page.locator('.nd-stage').getAttribute('data-shot')};
  await open(false,'MAIN','rm=1&fogtest=1');const still=await page.locator('.nd-stage').screenshot();await page.waitForTimeout(1100);report.reducedFogStill=still.equals(await page.locator('.nd-stage').screenshot());
  await open(false,'MAIN','fogtest=1');await page.waitForTimeout(2200);
  report.fog=[];const fogStart=Date.now();
  for(let i=0;i<20;i++){
   await page.waitForTimeout(Math.max(0,fogStart+(i+1)*500-Date.now()));
   const sample=await page.locator('[data-name-block]').evaluate(e=>{
    const d=JSON.parse(e.dataset.fog),area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a.x*b.y-b.x*a.y;},0))/2,boxArea=b=>(b.right-b.left)*(b.bottom-b.top);
    const chars=d.characters.map(c=>({...c,share:c.patches.reduce((sum,p)=>sum+area(p),0)/boxArea(c.box)}));
    return {...d,characters:chars,share:chars.reduce((sum,c)=>sum+c.patches.reduce((s,p)=>s+area(p),0),0)/boxArea(d.name),unblurred:[...e.querySelectorAll('.nd-fog-copy')].every(c=>getComputedStyle(c).filter==='none')};
   });report.fog.push(sample);
   if(sample.share>=(report.fogFrameShare??-1)){report.fogFrameShare=sample.share;await page.screenshot({path:out+'/flat-1920-b-face4-MAIN-fogtest.png'});}
  }
  report.fogDurationMs=Date.now()-fogStart;
  report.fogMax={name:Math.max(...report.fog.map(s=>s.share)),character:Math.max(...report.fog.flatMap(s=>s.characters.map(c=>c.share)))};
  report.clearWindows=report.fog[0].characters.map((c,index)=>{const times=report.fog.filter(s=>s.characters[index].share===0).map(s=>s.elapsed);const boundaries=[report.fog[0].elapsed,...times,report.fog.at(-1).elapsed];return {text:c.text,clearSamples:times.length,maxUnclearedMs:Math.max(...boundaries.slice(1).map((t,i)=>t-boundaries[i])),pass:times.length>0&&boundaries.slice(1).every((t,i)=>t-boundaries[i]<=6000)};});
  report.flatRenderer=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);});
  save();report.weatherDeltas=[];
  try {
  for(const shot of ['MAIN','DECK']){
   await open(true,shot);const baseline=await measure();
   for(const weather of ['clear','fog','rain']){
    await page.evaluate(w=>window.__feedScene.scene.setWeather(w,{instant:true}),weather);await frame();
    const m=await record(`scene-1920-b-face4-${shot}-${weather.toUpperCase()}`,true,500,shot==='MAIN'||weather==='rain');
    report.weatherDeltas.push({shot,weather,maxPx:Math.max(0,...Object.keys(baseline.header).flatMap(k=>['left','top','right','bottom'].map(v=>Math.abs(baseline.header[k][v]-(m.header[k]?.[v]??Infinity)))))});
   }
  }
  report.renderer=await page.evaluate(()=>window.__feedScene.info().renderer);
  report.sceneInfo=await page.evaluate(()=>window.__feedScene.info());
  }catch(error){report.sceneUnavailable=error.message;report.failures.push('real scene unavailable after four attempts');}
  for(const r of report.results){
   if(r.levels.some(l=>['1','2','3'].includes(l.level)&&Number(l.weight)!==(l.level==='1'?r.weight:l.level==='2'?Math.max(400,r.weight-50):400)))report.failures.push(`${r.name}: weights`);
   if(r.title?.text===PROJECTS.find(p=>p.slug==='songofmaka').title&&r.title.lines!==1)report.failures.push(`${r.name}: SONG OF MAKA wraps`);
   if(r.title&&r.title.scale<.85)report.failures.push(`${r.name}: title below .85`);
   if(r.shot==='DECK'&&!r.indexPass)report.failures.push(`${r.name}: index minimum/active color`);
   if(r.b8)for(const [n,pass]of Object.entries(r.b8))if(!pass)report.failures.push(`${r.name}: strict B8 ${n}`);
   if(r.overlaps.length||r.targetOverlaps.length)report.failures.push(`${r.name}: overlaps ${r.overlaps.length}/${r.targetOverlaps.length}`);
   if(r.edges.length)report.failures.push(`${r.name}: viewport ${r.edges.length}`);
   if(r.plinthMin!==null&&r.plinthMin<16)report.failures.push(`${r.name}: plinth ${r.plinthMin}u`);
   if(r.solidFailures.length)report.failures.push(`${r.name}: solid clearance ${r.solidFailures.length}`);
   if(r.keepOut.missing.length||r.scene&&r.keepOut.available!=='true')report.failures.push(`${r.name}: keep-out`);
  }
  if(report.faces.some(f=>f.weight!=={'1':'800','2':'400','3':'600'}[f.face]))report.failures.push('legacy face weights');
  if(!report.freshDeckStrictB8[4])report.failures.push('fresh DECK: strict B8 4 (existing null-band state retained)');
  if(report.fogMax.name>.35||report.fogMax.character>.6||!report.fog.some(s=>s.share>0)||report.clearWindows.some(c=>!c.pass)||report.fog.some(s=>!s.unblurred))report.failures.push('fog ceilings/clearance/unblurred');
  if(!report.reducedFogStill)report.failures.push('reduced fog still');
  if(report.weatherDeltas.some(d=>d.maxPx!==0))report.failures.push('pinned header movement');
  if(JSON.stringify(report.menu)!==JSON.stringify({crate:'CRATE',deck:'DECK',track:'T1'}))report.failures.push('menu sequence');
  if(report.errors.length)report.failures.push('browser errors');
  save();console.log(JSON.stringify({renderer:report.renderer,fogMax:report.fogMax,clearWindows:report.clearWindows,titles:report.titles,weatherDeltas:report.weatherDeltas,failures:report.failures},null,2));
  if(report.failures.length)process.exitCode=1;
 }catch(error){report.fatal=error.message;throw error;}finally{save();await browser.close();}
}

async function runR4b() {
 const { TRACK_NAMES, WEATHER_STATES } = req(root + '/components/feed/stage/labels.ts');
 const browser=await chromium.launch({channel:'chromium',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
 const prior=fs.existsSync(out+'/checks.json')?JSON.parse(fs.readFileSync(out+'/checks.json','utf8')):null;
 const report={at:new Date().toISOString(),results:[],errors:[],retries:[],failures:[],previousRuns:prior?[...(prior.previousRuns||[]),{...prior,previousRuns:undefined}]:[],scope:'Strict B8 DOM measurements, all overlaps retained; scene camera/roof may be in progress. MAIN retains its original name and cue rules.'};
 const save=()=>fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));
 try {
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  page.on('pageerror',error=>report.errors.push({url:page.url(),message:error.message}));
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const open=async(scene,shot='MAIN',face='4',weather='clear',reduced=true)=>{
   const url=`http://localhost:3000/${scene?'v4-scene?look=ink&':'v4-lettering?'}head=b&shot=${shot}&band=2&${face?`face=${face}&`:''}weather=${weather}${reduced?'&rm=1':''}`;
   for(let attempt=0;attempt<4;attempt++)try {
    const response=await page.goto(url,{waitUntil:'networkidle',timeout:120000});if(!response.ok())throw Error(`HTTP ${response.status()}`);
    await page.waitForSelector('[data-spike-stage][data-ready="true"]',{timeout:30000});
    if(scene)await page.waitForFunction(()=>window.__feedScene?.ready,{},{timeout:30000});
    await page.evaluate(()=>document.fonts.ready);await frame();
    await page.addStyleTag({content:'nextjs-portal{display:none!important}'});return;
   }catch(error){report.retries.push({url,attempt,message:error.message});save();if(!scene||attempt===3)throw error;await page.waitForTimeout(2000);}
  };
  const measure=()=>page.evaluate(({projects,profile,names})=>{
   const root=document.querySelector('.nd-stage'),host=document.querySelector('[data-spike-stage]'),u=innerHeight/1080;
   const box=e=>{const {left,top,right,bottom}=e.getBoundingClientRect();return {left,top,right,bottom};};
   const meets=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5;
   const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/u;
   const elements=[...root.querySelectorAll('.nd-nav-word,.nd-records-word,.nd-index-slot,.nd-display,.nd-name-han,.nd-role,.nd-numeral,.nd-seal,.nd-meta,.nd-loop,.nd-back,.nd-key-legend,.nd-weather,.nd-answer-label,.nd-answer,.nd-field,.nd-bar-controls,.nd-track,.nd-cue')].filter(e=>!e.closest('.nd-outgoing'));
   const rects=elements.map(e=>({cls:e.className,text:e.textContent,...box(e)})),overlaps=[];
   for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++)if(!elements[i].contains(elements[j])&&!elements[j].contains(elements[i])&&meets(rects[i],rects[j]))overlaps.push([rects[i].cls,rects[j].cls,rects[i].text,rects[j].text]);
   const targets=[...root.querySelectorAll('a,button')].map(e=>({cls:e.className,text:e.textContent,...box(e)})),targetOverlaps=[];
   for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++)if(meets(targets[i],targets[j]))targetOverlaps.push([targets[i].text,targets[j].text]);
   const anchors=window.__feedScene?.scene?.anchors(),solids=anchors?.solids||[];
   const plinth=solids.find(s=>s.name==='plinth')||JSON.parse(root.dataset.plinth||'null');
   const distances=plinth?rects.map(r=>({cls:r.cls,text:r.text,gap:gap(r,plinth)})):[];
   const solidFailures=rects.flatMap(r=>solids.filter(s=>gap(r,s)<16).map(s=>({cls:r.cls,solid:s.name,gap:gap(r,s)})));
   const title=root.querySelector('.nd-deck-title h1'),lit=root.querySelector('.nd-track[data-lit="true"] .nd-band-name'),other=root.querySelector('.nd-track:not([data-lit="true"]) .nd-band-name');
   const size=e=>e?parseFloat(getComputedStyle(e).fontSize):null;
   const ratios=title&&lit&&other?{active:size(lit)/size(title),other:size(other)/size(lit)}:null;
   const bands=[...root.querySelectorAll('.nd-band-list button')].map(e=>({name:e.querySelector('.nd-band-name').textContent,numeral:e.querySelector('.nd-han-real').textContent,pressed:e.getAttribute('aria-pressed'),lit:e.dataset.lit,...box(e)}));
   const rules=[...root.querySelectorAll('*')].filter(e=>!e.closest('.nd-outgoing')&&['::after','::before',''].some(p=>{const c=getComputedStyle(e,p||null),jade=getComputedStyle(root).getPropertyValue('--nd-jade').trim();const probe=document.createElement('span');probe.style.color=jade;root.append(probe);const rgb=getComputedStyle(probe).color;probe.remove();return (p&&c.content!=='none'&&c.content!=='normal'&&c.display!=='none'&&parseFloat(c.height)>0&&c.backgroundColor===rgb)||(!p&&parseFloat(c.borderBottomWidth)>0&&c.borderBottomColor===rgb);})).map(e=>e.className);
   const rowSelectors=['.nd-site-nav','.nd-record-nav','.nd-back','.nd-band-list'],rows=rowSelectors.map(s=>root.querySelector(s)).filter(Boolean).map(e=>({cls:e.className,...box(e)}));
   const rowOverlaps=[];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++)if(Math.min(rows[i].bottom,rows[j].bottom)>Math.max(rows[i].top,rows[j].top))rowOverlaps.push([rows[i].cls,rows[j].cls]);
   const wayBack=root.querySelector('.nd-back'),wayBackGap=title?(box(title).top-box(wayBack).bottom)/u:null;
   const header=Object.fromEntries(['.nd-site-nav','.nd-record-nav','.nd-name-block','.nd-weather','.nd-key-legend','.nd-back','.nd-rect','.nd-loop','.nd-cue'].flatMap(s=>{const e=root.querySelector(s);return e?[[s,box(e)]]:[];}));
   const weather=root.querySelector('.nd-weather'),parts=[...weather.children],state=parts[1],han=state.querySelector('.nd-han'),last=state.lastElementChild;
   const weatherGaps={beforeState:(box(state).left-box(parts[0]).right)/u,afterState:(box(parts[2]).left-box(state).right)/u,hanToEnglish:han?(box(last).left-box(han).right)/u:null,stateTrailing:(box(state).right-box(last).right)/u,separatorToHan:(parseFloat(getComputedStyle(state,'::before').marginRight)+parseFloat(getComputedStyle(state).columnGap))/u,separatorToKey:parseFloat(getComputedStyle(parts[2],'::before').marginRight)/u};
   const facts=[];for(const e of root.querySelectorAll('[data-fact],[data-profile]')){if(e.closest('.nd-outgoing'))continue;const key=e.dataset.fact||e.dataset.profile,source=e.dataset.profile?profile:projects.find(p=>p.slug===(e.dataset.record||'songofmaka')),expected=key.split('.').reduce((v,k)=>v?.[k],source);if(e.textContent!==expected)facts.push({key,actual:e.textContent,expected});}
   const invalidHan=[...new Set([...root.textContent].filter(c=>/\p{Script=Han}/u.test(c)&&!'壹贰叁肆伍陆柒捌玖问答渝熊浩辰晴雾雨唱片联系'.includes(c)))];
   const keepOut=JSON.parse(host.dataset.keepOutRects||'[]');
   const missingKeepOut=[...root.querySelectorAll('.nd-site-nav,.nd-record-nav,.nd-back,.nd-loop,.nd-band-list,.nd-deck-title,.nd-track-pair')].filter(e=>{const r=box(e);return !keepOut.some(k=>k.left<=r.left+.1&&k.top<=r.top+.1&&k.right>=r.right-.1&&k.bottom>=r.bottom-.1);}).map(e=>e.className);
   const fontNodes=[...root.querySelectorAll('.nd-name,.nd-deck-title h1,.nd-band-name,.nd-record-title,.nd-track-title,.nd-label')].map(e=>{const c=getComputedStyle(e);return{cls:e.className,text:e.textContent,family:c.fontFamily,size:size(e),weight:c.fontWeight,axes:c.fontVariationSettings};});
   return {shot:root.dataset.shot,face:root.dataset.face,weather:root.dataset.weather,rects,header,overlaps,targetOverlaps,plinth,plinthSource:solids.some(s=>s.name==='plinth')?'scene':'CLEAR envelope fallback',plinthMin:distances.length?Math.min(...distances.map(d=>d.gap)):null,distances,solidFailures,solids,ratios,rules,bands,rows,rowOverlaps,wayBackGap,titleCount:root.querySelectorAll('[data-fact="title"]').length,counterCount:root.querySelectorAll('[data-control-counter]').length,weatherGaps,facts,invalidHan,fontNodes,keepOut:{available:host.dataset.keepOutAvailable,calls:Number(host.dataset.keepOutCalls),rects:keepOut,missing:missingKeepOut},tests:{1:title?root.querySelectorAll('[data-fact="title"]').length===1:null,2:ratios?ratios.active>=.55&&ratios.active<=.65&&ratios.other>=.4&&ratios.other<=.5:null,3:rules.length===1,4:title?bands.length===5&&bands.every((b,i)=>b.name===names[i])&&bands.filter(b=>b.pressed==='true').length===1&&!root.querySelector('[data-control-counter]'):null,5:title?!rowOverlaps.length&&wayBackGap>=36&&distances.every(d=>d.gap>=16):null}};
  },{projects:PROJECTS,profile:PROFILE,names:TRACK_NAMES});
  const record=async(name,scene,still=true)=>{const m=await measure();report.results.push({name,scene,...m});if(still)await page.screenshot({path:`${out}/${name}.png`});save();console.log(name,JSON.stringify({tests:m.tests,ratios:m.ratios,overlaps:m.overlaps,plinthMin:m.plinthMin}));return m;};
  // Required flat stills first; the real scene's stills are last.
  for(const [shot,face] of [['DECK','4'],['T1','4'],['ASK','4'],['DECK','2']]){await open(false,shot,face);await record(`flat-1920-b-face${face}-${shot}-CLEAR`,false);}
  await open(false,'MAIN');
  report.font=await page.evaluate(()=>({family:getComputedStyle(document.querySelector('.nd-name')).fontFamily,loaded:[...document.fonts].filter(f=>f.family.includes('autarchist')).map(f=>({family:f.family,status:f.status,weight:f.weight})),weights:[400,600,800].map(weight=>({weight,check:document.fonts.check(`${weight} 48px "autarchist-vf"`)})),hoisted:!!document.head.querySelector('link[href="https://use.typekit.net/yoe5igz.css"]')}));
  await page.locator('.nd-name').screenshot({path:out+'/autarchist-name-crop.png'});
  report.faces=[];for(const face of ['1','2','3','']){await open(false,'MAIN',face);report.faces.push(await page.evaluate(()=>({requested:new URLSearchParams(location.search).get('face'),actual:document.querySelector('.nd-stage').dataset.face,english:getComputedStyle(document.querySelector('.nd-name')).fontFamily,chinese:getComputedStyle(document.querySelector('.nd-name-han')).fontFamily})));}
  const first=await page.locator('.nd-stage').screenshot();await page.waitForTimeout(1000);report.reducedStill=first.equals(await page.locator('.nd-stage').screenshot());
  await page.keyboard.press('Enter');await frame();const crate=await page.locator('.nd-stage').getAttribute('data-shot');
  await page.locator('.nd-index-slot').nth(PROJECTS.findIndex(p=>p.slug==='songofmaka')).click();await frame();const deck=await page.locator('.nd-stage').getAttribute('data-shot');
  report.idleBandCount=await page.locator('.nd-band-list [aria-pressed="true"]').count();
  await page.evaluate(()=>document.activeElement?.blur()); // Test global keys, not Enter on the still-focused record button.
  await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowUp');await frame();const band=await page.locator('[data-spike-stage]').getAttribute('data-band');
  await page.keyboard.press('Enter');await frame();const track=await page.locator('.nd-stage').getAttribute('data-shot');
  await page.keyboard.press('Escape');await page.waitForTimeout(150);await frame();const back=await page.locator('.nd-stage').getAttribute('data-shot');
  await page.locator('.nd-track').nth(2).click();await frame();const tap1=await page.locator('.nd-stage').getAttribute('data-shot');
  await page.locator('.nd-track').nth(2).click();await frame();const tap2=await page.locator('.nd-stage').getAttribute('data-shot');
  await page.locator('.nd-back').click();await page.waitForTimeout(150);await frame();const wayBack=await page.locator('.nd-stage').getAttribute('data-shot');
  report.menu={crate,deck,band,track,back,tap1,tap2,wayBack};
  const home=await browser.newPage();await home.goto('http://localhost:3000/',{waitUntil:'networkidle'});report.homeKitCount=await home.locator('link[href="https://use.typekit.net/yoe5igz.css"]').count();await home.close();
  report.weatherDeltas=[];
  const delta=(a,b,exceptCue=true)=>Math.max(0,...Object.keys(a).filter(k=>!exceptCue||k!=='.nd-cue').flatMap(k=>['left','top','right','bottom'].map(v=>Math.abs(a[k][v]-(b[k]?.[v]??Infinity)))));
  for(const shot of ['MAIN','DECK']){
   await open(true,shot);const clear=await measure();
   await page.evaluate(()=>window.__feedScene.scene.setWeather('rain',{instant:true}));await frame();const rain=await measure();
   report.weatherDeltas.push({shot,maxPx:delta(clear.header,rain.header),cuePx:clear.header['.nd-cue']?delta({cue:clear.header['.nd-cue']},{cue:rain.header['.nd-cue']},false):null,clear:clear.header,rain:rain.header});
  }
  report.weatherGaps=[];
  for(const state of WEATHER_STATES){await page.evaluate(state=>window.dispatchEvent(new CustomEvent('needle-drop:scene',{detail:{type:'weather',state,held:false}})),state);await frame();report.weatherGaps.push({state,...(await measure()).weatherGaps});}
  await open(true,'MAIN','4','clear',false);await page.waitForTimeout(2200);
  report.travel=await page.evaluate(async()=>{
   const read=()=>Object.fromEntries(['.nd-site-nav','.nd-record-nav','.nd-name-block','.nd-weather','.nd-key-legend','.nd-back','.nd-rect'].flatMap(s=>{const e=document.querySelector(s);if(!e)return[];const {left,top,right,bottom}=e.getBoundingClientRect();return[[s,{left,top,right,bottom}]];}));
   const clear=read(),samples=[],start=performance.now();window.__feedScene.scene.setWeather('rain',{instant:false});
   while(performance.now()-start<6500){await new Promise(r=>setTimeout(r,100));const rects=read();samples.push({ms:performance.now()-start,maxPx:Math.max(0,...Object.keys(clear).flatMap(k=>['left','top','right','bottom'].map(v=>Math.abs(clear[k][v]-rects[k][v]))))});}
   return {maxPx:Math.max(...samples.map(s=>s.maxPx)),samples};
  });
  for(const [shot,weather] of [['MAIN','clear'],['MAIN','rain'],['DECK','rain'],['T1','rain'],['ASK','clear']]){await open(true,shot,'4',weather);await record(`scene-1920-b-face4-${shot}-${weather.toUpperCase()}`,true);}
  report.renderer=await page.evaluate(()=>window.__feedScene.info().renderer);
  report.sceneInfo=await page.evaluate(()=>window.__feedScene.info());
  for(const r of report.results){
   for(const [n,pass] of Object.entries(r.tests))if(pass===false)report.failures.push(`${r.name}: strict B8 test ${n}`);
   if(r.overlaps.length||r.targetOverlaps.length)report.failures.push(`${r.name}: overlaps ${r.overlaps.length}/${r.targetOverlaps.length}`);
   if(r.plinthMin!==null&&r.plinthMin<16)report.failures.push(`${r.name}: plinth ${r.plinthMin}u`);
   if(r.solidFailures.length)report.failures.push(`${r.name}: solid clearances ${r.solidFailures.length}`);
   if(r.facts.length||r.invalidHan.length)report.failures.push(`${r.name}: facts/Han`);
   if(r.keepOut.missing.length)report.failures.push(`${r.name}: missing keep-out ${r.keepOut.missing.join(', ')}`);
  }
  if(!report.font.loaded.some(f=>f.status==='loaded')||!report.font.weights.every(w=>w.check)||!report.font.family.includes('autarchist-vf'))report.failures.push('Autarchist load');
  if(report.weatherDeltas.some(d=>d.maxPx!==0)||report.travel.maxPx!==0)report.failures.push('header movement');
  if(report.weatherGaps.some(g=>g.beforeState!==12||g.afterState!==12||g.hanToEnglish!==6||g.stateTrailing!==0||g.separatorToHan!==12||g.separatorToKey!==12))report.failures.push('weather inner gaps');
  if(!report.reducedStill)report.failures.push('reduced still');
  if(JSON.stringify(report.menu)!==JSON.stringify({crate:'CRATE',deck:'DECK',band:'0',track:'T1',back:'DECK',tap1:'DECK',tap2:'T3',wayBack:'DECK'}))report.failures.push('menu behaviour');
  if(report.idleBandCount!==1)report.failures.push('fresh DECK: strict B8 test 4; existing null-band input behaviour retained');
  if(report.homeKitCount)report.failures.push('kit on home');
  if(report.errors.length)report.failures.push('browser errors');
  save();console.log(JSON.stringify({renderer:report.renderer,font:report.font,weatherDeltas:report.weatherDeltas.map(d=>({shot:d.shot,maxPx:d.maxPx,cuePx:d.cuePx})),travelMax:report.travel.maxPx,menu:report.menu,failures:report.failures},null,2));
  if(report.failures.length)process.exitCode=1;
 } finally {save();await browser.close();}
}

async function runR3d() {
 const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
 const results=[], errors=[], retries=[];
 const prior=fs.existsSync(out+'/checks.json')?JSON.parse(fs.readFileSync(out+'/checks.json','utf8')):null;
 const report={at:new Date().toISOString(),results,errors,retries,previousRuns:prior?[...(prior.previousRuns||[]),{...prior,previousRuns:undefined}]:[]};
 const save=()=>fs.writeFileSync(out+'/checks.json',JSON.stringify(report,null,2));
 try {
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  page.on('pageerror',e=>errors.push({url:page.url(),message:e.message}));
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const open=async(scene,head='b',shot='MAIN',weather='clear',rm=true)=>{
   const url=`http://localhost:3000/${scene?'v4-scene?look=ink&':'v4-lettering?'}head=${head}&shot=${shot}&band=2&weather=${weather}${rm?'&rm=1':''}`;
   for(let attempt=0;attempt<4;attempt++){
    try {
     const response=await page.goto(url,{waitUntil:'networkidle',timeout:120000});
     if(!response.ok())throw new Error(`HTTP ${response.status()}`);
     await page.waitForSelector('[data-spike-stage][data-ready="true"]',{timeout:20000});
     if(scene)await page.waitForFunction(()=>window.__feedScene?.ready,{},{timeout:20000});
     await page.evaluate(()=>document.fonts.ready);await frame();
     await page.addStyleTag({content:'nextjs-portal{display:none!important}'});return;
    }catch(error){if(!scene||attempt===3)throw error;retries.push({url,attempt,message:error.message});await page.waitForTimeout(2000);}
   }
  };
  const measure=()=>page.evaluate(({projects,profile})=>{
   const root=document.querySelector('.nd-stage'),u=innerHeight/1080,a=window.__feedScene?.scene?.anchors();
   const box=e=>e.getBoundingClientRect().toJSON();
   const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/u;
   const selector='.nd-nav-ink,.nd-index-glyph,.nd-current-title,.nd-name,.nd-name-han,.nd-role,.nd-cue,.nd-back,.nd-key-legend,.nd-weather,.nd-track-title,.nd-numeral,.nd-deck-title>.nd-display,.nd-seal,.nd-meta,.nd-readout>.nd-label,.nd-loop,.nd-pressed,.nd-answer-label,.nd-answer,.nd-field,.nd-bar-controls,.nd-track-strip';
   const elements=[...root.querySelectorAll(selector)].filter(e=>!e.closest('.nd-outgoing'));
   const rects=elements.map(e=>({cls:e.className,text:(e.querySelector('.nd-han-real')||e).textContent,...box(e)}));
   const overlaps=[];
   for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
    const a=rects[i],b=rects[j],pair=elements[i].closest('.nd-track-pair');
    if(pair&&pair===elements[j].closest('.nd-track-pair'))continue;
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5)overlaps.push([a.cls,b.cls,a.text,b.text]);
   }
   const solids=a?.solids??[],distances=rects.flatMap(r=>solids.map(s=>({text:r.text,cls:r.cls,solid:s.name,gap:gap(r,s)})));
   const nav=[...root.querySelectorAll('.nd-nav-ink,.nd-index-glyph,.nd-current-title,.nd-back')].map(e=>{const r=box(e);return{text:e.textContent,inset:Math.min(r.left,r.top,innerWidth-r.right,innerHeight-r.bottom)/u,...r};});
   const ctx=document.createElement('canvas').getContext('2d');
   const crops=[...root.querySelectorAll('.nd-name,.nd-name-han')].map(e=>{const r=box(e),css=getComputedStyle(e);ctx.font=`${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;const cap=e.matches('.nd-name-han')?parseFloat(css.fontSize):ctx.measureText('H').actualBoundingBoxAscent;return{cls:e.className,capHeight:cap,crop:Math.max(0,-r.left,-r.top,r.right-innerWidth,r.bottom-innerHeight)/cap};});
   const rgb=color=>{ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3);};
   const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
   const ground=rgb(getComputedStyle(root).getPropertyValue('--nd-field'));
   const area=ps=>Math.abs(ps.reduce((s,p,i)=>{const q=ps[(i+1)%ps.length];return s+p.x*q.y-q.x*p.y;},0))/2;
   const silks=[...root.querySelectorAll('[data-silk="true"]')].map(e=>{
    const r=box(e),real=e.querySelector('.nd-han-real'),copy=e.querySelector('.nd-han-copy'),css=getComputedStyle(copy),patches=JSON.parse(e.dataset.softAreas),color=rgb(css.color),text=rgb(getComputedStyle(real).color),l=lum(color),g=lum(ground);
    return{text:real.textContent,soft:patches.reduce((s,p)=>s+area(p),0)/(r.width*r.height),patches:patches.length,characterSoft:JSON.parse(e.dataset.characterSoft),split:e.dataset.split,hairline:getComputedStyle(e.querySelector('.nd-silk-line')).display!=='none',blur:parseFloat(css.filter.slice(5)),em:parseFloat(css.fontSize),contrast:(Math.max(l,g)+.05)/(Math.min(l,g)+.05),mixError:Math.max(...color.map((v,i)=>Math.abs(v-(text[i]*.7+ground[i]*.3)))),opacity:css.opacity,selectable:getComputedStyle(real).userSelect==='text',masked:getComputedStyle(real).clipPath!=='none',...r};
   });
   const tucks=[...root.querySelectorAll('.nd-track-pair')].map(e=>{const han=e.querySelector('.nd-numeral'),english=e.querySelector('.nd-track-title'),h=box(han),n=box(english),range=document.createRange();range.selectNodeContents(english);return{text:english.textContent,tuck:Math.max(0,h.right-n.left)/range.getBoundingClientRect().width,hanInFront:Number(getComputedStyle(han).zIndex)>Number(getComputedStyle(english).zIndex),whole:h.left>=0&&h.top>=0&&h.right<=innerWidth&&h.bottom<=innerHeight};});
   const gaps=[['weather','legend','.nd-weather','.nd-key-legend'],['weather','name','.nd-weather','[data-head="a"] .nd-name-block'],['legend','name','.nd-key-legend','[data-head="a"] .nd-name-block']].map(([a,b,sa,sb])=>{const x=document.querySelector(sa),y=document.querySelector(sb);return{pair:[a,b],gap:x&&y?gap(box(x),box(y)):null,reason:x&&y?null:'not simultaneously rendered'};});
   const facts=[];
   for(const e of root.querySelectorAll('[data-fact],[data-profile]')){if(e.closest('.nd-outgoing'))continue;const key=e.dataset.fact||e.dataset.profile,source=e.dataset.profile?profile:projects.find(p=>p.slug===(e.dataset.record||'songofmaka')),expected=key.split('.').reduce((v,k)=>v?.[k],source);if(e.textContent!==expected)facts.push({key,actual:e.textContent,expected});}
   const han=[...root.textContent].filter(c=>/\p{Script=Han}/u.test(c)&&!'壹贰叁肆伍陆柒捌玖问答渝熊浩辰'.includes(c));
   const tests={1:!overlaps.length&&distances.every(d=>d.gap>=15.9),2:nav.every(n=>n.inset>=11.9)&&crops.every(c=>c.crop<=.12),3:silks.every(s=>s.patches>=1&&s.patches<=2&&s.soft>=.2&&s.soft<=.35&&s.characterSoft.every(v=>v<=.5)&&s.blur<=Math.min(.035*s.em,6*u)+.01&&s.contrast>=3&&s.mixError<=1&&s.opacity==='1'&&s.selectable&&s.masked&&s.hairline===(s.split==='edge')),4:tucks.every(t=>t.tuck<=.1&&t.hanInFront&&t.whole),6:gaps.every(g=>g.gap===null||g.gap>=23.9)};
   return{u,solidsPresent:a?.solids!==undefined,solids,rects,overlaps,distances,nav,crops,silks,tucks,gaps,facts,han,tests,unplaced:[...root.querySelectorAll('[data-clear="false"]')].map(e=>e.className),contrastScope:'computed flat text/ground mixture; not local scene-pixel contrast'};
  },{projects:PROJECTS,profile:PROFILE});
  const capture=async(scene,head,shot,weather,width=1920,height=1080)=>{
   await page.setViewportSize({width,height});await open(scene,head,shot,weather);
   const name=`${scene?'scene':'flat'}-${width}-${head}-${shot}-${weather.toUpperCase()}`;
   const m=await measure();results.push({name,scene,width,height,head,shot,weather,...m});save();
   await page.screenshot({path:`${out}/${name}.png`});
   console.log(name,JSON.stringify({tests:m.tests,solids:m.solidsPresent,overlaps:m.overlaps,solidFailures:m.distances.filter(d=>d.gap<15.9),unplaced:m.unplaced}));
  };
  // Required flat comparisons precede all real-scene stills.
  for(const [width,height] of [[1920,1080],[3440,1440]])for(const head of ['a','b','c'])await capture(false,head,'MAIN','clear',width,height);
  for(const shot of ['DECK','T1','ASK'])await capture(false,'b',shot,'clear');
  await open(false,'b','MAIN');
  const first=await page.locator('.nd-stage').screenshot();await page.waitForTimeout(1000);
  report.reducedStill=first.equals(await page.locator('.nd-stage').screenshot());
  await open(true,'b','MAIN','clear',false);await page.waitForTimeout(2200);
  await page.keyboard.press('Enter');await page.waitForTimeout(1000);await page.keyboard.press(String(PROJECTS.findIndex(p=>p.slug==='songofmaka')+1));await page.waitForTimeout(1500);
  report.callbacks=await page.locator('[data-spike-stage]').evaluate(e=>{const d=e.dataset,stamp=e.querySelector('.nd-seal')?.getBoundingClientRect(),p=JSON.parse(d.burstPoint||'null');return{readyAt:Number(d.sceneReadyAt),arriveAt:Number(d.arriveAt),readyDelayMs:Number(d.arriveAt)-Number(d.sceneReadyAt),arriveAvailable:d.arriveAvailable,stampAt:Number(d.stampAt),burstAt:Number(d.burstAt),burstDelayMs:Number(d.burstAt)-Number(d.stampAt),burstAvailable:d.burstAvailable,point:p,stampCenterError:p&&stamp?Math.hypot(p.x-(stamp.left+stamp.right)/2,p.y-(stamp.top+stamp.bottom)/2):null,shot:e.querySelector('[data-shot]').dataset.shot};});
  report.callbacks.pass=report.callbacks.arriveAvailable==='true'&&report.callbacks.readyDelayMs<=1&&report.callbacks.burstAvailable==='true'&&report.callbacks.burstDelayMs<=1&&report.callbacks.stampCenterError<.5;
  report.callbacks.reason='Immediate means within 1 ms; ready-before-handle binding delay is kept as a failure, not waived.';
  report.renderer=await page.evaluate(()=>window.__feedScene.info().renderer);
  save();
  for(const head of ['a','b','c'])for(const weather of ['clear','rain'])await capture(true,head,'MAIN',weather);
  for(const shot of ['DECK','T1','ASK'])await capture(true,'b',shot,'rain');
  // Feature detection is checked against the same real boxes, with only their publication disabled.
  report.fallback=[];
  for(const head of ['a','b','c']) {
   await open(true,head,'MAIN','rain');
   const fallback=await page.evaluate(()=>{const scene=window.__feedScene.scene,original=scene.anchors.bind(scene);window.__r3dSolids=original().solids;scene.anchors=()=>({...original(),solids:undefined});window.dispatchEvent(new Event('resize'));return{solidsOriginallyPresent:window.__r3dSolids!==undefined};});
   await frame();fallback.measure=await measure();
   fallback.distanceFailures=await page.evaluate(()=>{const solids=window.__r3dSolids||[],u=innerHeight/1080;return [...document.querySelectorAll('.nd-nav-ink,.nd-index-glyph,.nd-current-title,.nd-name,.nd-name-han,.nd-role,.nd-cue')].flatMap(e=>{const a=e.getBoundingClientRect();return solids.flatMap(b=>{const gap=Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/u;return gap<15.9?[{text:e.textContent,solid:b.name,gap}]:[];});});});
   report.fallback.push({head,...fallback});
  }
  report.failures=results.flatMap(r=>Object.entries(r.tests).filter(([,pass])=>!pass).map(([item])=>`${r.name}: item ${item}`));
  if(!report.callbacks.pass)report.failures.push('item 5: callback timing');
  if(report.fallback.some(f=>f.distanceFailures.length||f.measure.overlaps.length))report.failures.push('item 1: legacy anchors fallback');
  if(!report.reducedStill)report.failures.push('reduced still');
  if(results.some(r=>r.facts.length||r.han.length))report.failures.push('facts or confirmed Han');
  save();console.log(JSON.stringify({renderer:report.renderer,failures:report.failures,callbacks:report.callbacks,reducedStill:report.reducedStill,fallback:report.fallback.map(f=>({head:f.head,failures:f.distanceFailures}))},null,2));
  if(report.failures.length||errors.length)process.exitCode=1;
 } finally {save();await browser.close();}
}
