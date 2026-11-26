const path=require('node:path')
const assert=require('node:assert/strict')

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
  async function row(choice,px){
    return strip([...slugs,fixtureSlug].map(s=>file(['row',s,s===fixtureSlug?choice:'a',px].join('-'))),{w:px,h:px})
  }
  await picture('seven-256',await row('a',256))
  await picture('seven-96',await row('a',96))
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
  const alternatives=async(key,choices,render)=>{
    const rows=[]
    for(const [letter,option] of choices) rows.push(await render(letter,option))
    await picture('P'+key,await stack(rows))
  }
  await alternatives(1,[['A','a'],['B','p1b'],['C','p1c']],async(letter,choice)=>{
    const seven=await row(choice,256)
    const solo=file('row-'+fixtureSlug+'-'+choice+'-512')
    const width=1828+24+512
    return board(width,558).composite([{input:title(letter,width,34),left:0,top:0},{input:seven,left:0,top:166},{input:solo,left:1852,top:38}]).png().toBuffer()
  })
  await alternatives(2,[['A','a'],['B','p2b']],async(letter,choice)=>
    stack([title(letter,1828,34),await row(choice,256)]))
  const insertCrop=async name=>{
    const input=file(name)
    const {width,height}=await sharp(input).metadata()
    // The V16 sheet centers its 770 x 768 insert. Keep a little paper margin.
    return sharp(input).extract({left:(width-810)/2,top:(height-808)/2,width:810,height:808}).png().toBuffer()
  }
  await alternatives(3,[['A','a'],['B','p3b'],['C','p3c']],async(letter,choice)=>
    strip(await Promise.all(['insert-'+fixtureSlug+'-'+choice,'insert-shanghainoir-a'].map(insertCrop)),{w:810,h:808,caption:letter+'     Fixture / Shanghai Noir'}))
  await alternatives(4,[['A','a'],['B','b'],['C','c']],async(letter,fan)=>
    strip([file('fan-8-'+fan),file('fan-12-'+fan)],{w:880,h:495,caption:letter+'     8 records / 12 records'}))
  const tabStrip=async id=>{
    const {rows}=JSON.parse(require('node:fs').readFileSync(path.join(out,'matrix.json'))).cases[id].result
    const image=file(id),size=await sharp(image).metadata()
    const pieces=await Promise.all(rows.slice(8).map(async r=>{
      const left=Math.max(0,Math.floor(r.left-14)),top=Math.max(0,Math.floor(r.top-8))
      return sharp(image).extract({left,top,width:Math.min(Math.ceil(r.right-r.left+18),size.width-left),height:Math.min(175,size.height-top)}).png().toBuffer()
    }))
    return strip(pieces,{w:300,h:205})
  }
  await alternatives(5,[['A','a'],['B','p5b']],async(letter,choice)=>
    stack([title(letter+'     Records 9 through 12',1218,34),await tabStrip('projects-12-V16-'+choice)]))
  await alternatives(6,[['A','a'],['B','p6b']],async(letter,choice)=>stack(await Promise.all(['V16','compact'].map(size=>
    strip([file('projects-7-'+size+'-'+choice),file('projects-9-'+size+'-'+choice)],{w:900,h:590,caption:letter+'     7 records / 9 records     '+(size==='V16'?'1920 x 1080':'1366 x 768')})))))
  // Ensure a rendered alternative really changes the image.
  for(const [a,b] of [['row-'+fixtureSlug+'-a-512','row-'+fixtureSlug+'-p1b-512'],['fan-12-a','fan-12-c'],['projects-9-V16-a','projects-9-V16-p6b']]){
    const [left,right]=await Promise.all([a,b].map(name=>sharp(file(name)).raw().toBuffer()))
    assert.ok(!left.equals(right),'identical alternatives '+a+' and '+b)
  }
}
module.exports={writePanels}
