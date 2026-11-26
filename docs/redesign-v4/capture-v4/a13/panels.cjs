const path=require('node:path')

async function writePanels({out,picture,slugs,fixtureSlug,sharp}){
  const file=name=>path.join(out,name+'.png')
  const ink='#0a1310',paper='#cfcbb8'
  const board=(width,height)=>sharp({create:{width,height,channels:3,background:ink}})
  const title=(text,width,height)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><text x="8" y="24" fill="'+paper+'" font-family="Consolas, monospace" font-size="19">'+text+'</text></svg>')
  async function strip(images,{w,h,caption}){
    const tiles=await Promise.all(images.map(input=>sharp(input).resize(w,h,{fit:'contain',background:ink}).png().toBuffer()))
    const margin=6,band=caption?34:0,width=tiles.length*(w+margin)-margin
    const layers=tiles.map((input,i)=>({input,left:i*(w+margin),top:band}))
    if(caption)layers.push({input:title(caption,width,band),left:0,top:0})
    return board(width,h+band).composite(layers).png().toBuffer()
  }
  async function stack(images){
    const dims=await Promise.all(images.map(input=>sharp(input).metadata()))
    let top=0
    const layers=images.map((input,i)=>{const r={input,left:0,top};top+=dims[i].height+8;return r})
    return board(Math.max(...dims.map(x=>x.width)),top-8).composite(layers).png().toBuffer()
  }
  async function row(px){
    return strip([...slugs,fixtureSlug].map(s=>file(['row',s,px].join('-'))),{w:px,h:px})
  }
  await picture('seven-256',await row(256))
  await picture('seven-96',await row(96))
  const run=JSON.parse(require('node:fs').readFileSync(path.join(out,'matrix.json')))
  const comparison=run.cases['six-regression'].result
  if(comparison) {
    const all=comparison.rows
    const paired=async (ids,w,h)=>{
      const pair=ids.flatMap(id=>{
        const entry=all.find(r=>r.id===id)
        return [entry.before,entry.after].map(f=>path.resolve(out,'..',f))
      })
      const rows=[]
      for(let i=0;i<pair.length;i+=2)rows.push(await strip(pair.slice(i,i+2),{w,h,caption:ids[i/2]+'     Before / After'}))
      return stack(rows)
    }
    for(const ids of [['main','crate','listing'],['page-songofmaka','page-tencentgames'],slugs.slice(0,3).map(s=>'sleeve-'+s),slugs.slice(3).map(s=>'sleeve-'+s)]){
      await picture('review-'+ids[0],await paired(ids,720,405))
    }
    for(const theme of ['dark','light']) for(const painter of ['dom','scene']){
      const bands=[]
      for(const px of [1024,96])for(const side of ['before','after']){
        const pngs=slugs.map(s=>path.resolve(out,'..',all.find(r=>r.id===[painter,s,theme,px].join('-'))[side]))
        bands.push(await strip(pngs,{w:px===96?96:256,h:px===96?96:256,caption:side+'  '+px+' px'}))
      }
      await picture('review-covers-'+painter+'-'+theme,await stack(bands))
    }
  }
  const prior=path.resolve(out,'../verified-42cb577')
  const old=name=>path.join(prior,name+'.png')
  const current=run.cases
  const previous=JSON.parse(require('node:fs').readFileSync(path.join(prior,'matrix.json'))).cases
  const tabs=async (source,rows)=>{
    const crops=await Promise.all(rows.slice(8).map(r=>sharp(source).extract({
      left:Math.floor(r.left)-2,top:Math.floor(r.top)-2,width:Math.ceil(r.right-r.left)+4,height:104,
    }).png().toBuffer()))
    return strip(crops,{w:200,h:110})
  }
  const pair=async (before,after,w,h,caption)=>strip([before,after],{w,h,caption})
  const tabBefore=await tabs(old('projects-12-V16-a'),previous['projects-12-V16-a'].result.rows)
  const tabAfter=await tabs(file('projects-12-V16'),current['projects-12-V16'].result.rows)
  const motion=current['fan-geometry-and-timing']
  const sequence=motion.result.timing.find(t=>t.n===12).sequence
  const motionFrames=sequence.map(frame=>path.resolve(out,'..',motion.directory,frame.file))
  const bands=[
    await pair(old('seven-256'),file('seven-256'),820,132,'P1 A / P2 B   |   original / selected'),
    await pair(old('sleeve-generated-3-detail'),file('sleeve-generated-3-detail'),820,520,'P3 A   |   original / tighter Work text'),
    await strip(motionFrames,{w:545,h:307,caption:'P4 C   |   first sleeve / crossing behind / next sleeve in front'}),
    await pair(tabBefore,tabAfter,820,115,'P5 B   |   original / Han and Arabic tabs'),
    await pair(old('projects-9-compact-a'),file('projects-9-compact'),820,590,'P6 B   |   nine at 1366 x 768, original / rows of six'),
  ]
  await picture('owner-selections',await stack(bands))
}
module.exports={writePanels}
