const { createRequire } = require('node:module');
const root = require('node:path').resolve(__dirname, '../../..');
const req = createRequire(root + '/package.json');
const { chromium } = req('@playwright/test');
req('tsx/cjs');
const { PROJECTS } = req(root + '/lib/projects/catalog.ts');
const { PROFILE } = req(root + '/lib/portfolio/profile.ts');
const fs = require('node:fs');
const out = root + '/docs/redesign-v4/captures/d02-lettering-' + (process.argv.includes('r3') ? 'r3' : 'r1');
fs.mkdirSync(out, { recursive: true });
(async () => {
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
