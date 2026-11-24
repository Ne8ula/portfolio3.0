// Amendment 07 §4: diagnostic only. Sobel luma in [0,1], unnormalised 3x3 kernels.
const assert = require('node:assert/strict');
const path = require('node:path');
const { root, sharp } = require('./lib.cjs');
const baseline = path.join(root, 'docs/redesign-v4/captures/round-12/E3-main-V16-dark.png');
const owner = path.join(root, 'docs/redesign-v4/refs/owner/owner-6-glass-pagoda-silhouette.png');
const rect = (left, top, right, bottom, grow = 0) => ({ left: left - grow, top: top - grow, right: right + grow, bottom: bottom + grow });
// Round 12 did not save anchors: fixed pixel boxes traced from its original 1920x1080 frame.
const round12Objects = [[405,479,675,795], [746,585,1093,758], [1051,206,1154,607], [1159,528,1242,672], [1290,530,1537,709], [383,568,1537,843], [464,710,1425,888], [568,872,624,958], [1255,774,1368,865]];
const round12Chrome = [[48,12,1045,123], [1780,12,1873,126], [48,187,399,374]];
const inside = (x, y, r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
function sobel(luma, width, height, field, subject) {
  let f = 0, s = 0, busy = 0, nf = 0, ns = 0;
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const p = y * width + x;
    const gx = -luma[p-width-1] + luma[p-width+1] - 2*luma[p-1] + 2*luma[p+1] - luma[p+width-1] + luma[p+width+1];
    const gy = -luma[p-width-1] - 2*luma[p-width] - luma[p-width+1] + luma[p+width-1] + 2*luma[p+width] + luma[p+width+1];
    const e = Math.hypot(gx, gy);
    if (field(x, y)) { f += e; nf++; busy += Number(e > 10/255); }
    if (subject(x, y)) { s += e; ns++; }
  }
  assert(nf > 0, 'empty field mask');
  return { E: f/nf, b: busy/nf, subjectE: ns ? s/ns : 0, pixels: nf };
}
async function measure(file, excluded, subject) {
  const meta = await sharp(file).metadata();
  const { data, info } = await sharp(file).resize({ width: 320 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const luma = Float64Array.from({ length: info.width * info.height }, (_, i) => (.2126*data[i*3] + .7152*data[i*3+1] + .0722*data[i*3+2])/255);
  const k = meta.width / info.width;
  return sobel(luma, info.width, info.height, (x,y) => !excluded.some(r => inside(x*k,y*k,r)), (x,y) => subject && inside(x*k,y*k,subject));
}
async function references() {
  const round12 = await measure(baseline, [...round12Objects, ...round12Chrome].map(r => rect(...r,16)), rect(405,206,1154,795,48));
  // The subject includes the glass spine and its full-height hanging trails. Lettering is not scenery.
  const owner6 = await measure(owner, [rect(110,0,470,1024), rect(30,30,234,120)], rect(110,0,470,1024));
  return { round12, owner6 };
}
async function masks(page) {
  return page.evaluate(() => {
    const scene = window.__nd?.scene, o = scene?.anchors?.().objects ?? {}, info = scene?.info?.() ?? {}, u = Math.min(innerWidth/1500,innerHeight/1080), c = Math.min(u,1);
    const grow = (r,n) => ({left:r.left-n,top:r.top-n,right:r.right+n,bottom:r.bottom+n});
    const objects = ['crate','deck','lantern','gourd','tea'].flatMap(name => o[name+'Min'] && o[name+'Max'] ? [{left:o[name+'Min'].x,top:o[name+'Min'].y,right:o[name+'Max'].x,bottom:o[name+'Max'].y}] : []);
    for (const name of ['slab','base','supportL','supportR']) { const r = info.boxes?.[name]; if (r && !r.absent) objects.push({left:r.left*u,top:r.top*u,right:r.right*u,bottom:r.bottom*u}); }
    const principal = ['crate','deck','lantern'].map(name => { if (!o[name+'Min'] || !o[name+'Max']) throw new Error('missing '+name+' mask'); return {left:o[name+'Min'].x,top:o[name+'Min'].y,right:o[name+'Max'].x,bottom:o[name+'Max'].y}; });
    const dom = [...document.querySelectorAll('[data-device],.needle-name,[data-bar-band]')].filter(n => n.checkVisibility()).map(n => n.getBoundingClientRect()).filter(r => r.width && r.height && r.width*r.height < innerWidth*innerHeight*.5).map(r => grow(r,16*c));
    return { excluded:[...objects.map(r => grow(r,16*u)),...dom], subject:grow({left:Math.min(...principal.map(r=>r.left)),top:Math.min(...principal.map(r=>r.top)),right:Math.max(...principal.map(r=>r.right)),bottom:Math.max(...principal.map(r=>r.bottom))},48*u) };
  });
}
function selfCheck() {
  const flat = new Float64Array(25).fill(.5), all = () => true;
  assert.deepEqual(sobel(flat,5,5,all,all), { E:0,b:0,subjectE:0,pixels:9 });
  const ramp = Float64Array.from({length:25},(_,i)=>(i%5)/4);
  assert.equal(sobel(ramp,5,5,all,all).E,2);
  assert.equal(sobel(ramp,5,5,all,all).b,1);
}
module.exports = { references, measure, masks, selfCheck };
