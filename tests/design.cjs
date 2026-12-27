// Run from the repository root with Playwright and Chromium.
const assert=require('node:assert/strict')
const labels=['A','B','C','D']
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const view={title:'Quarter',description:'All channels',eyebrow:'Sales',footnote:'Sample data',locale:'en',blocks:[
 {type:'cards',title:'Totals',items:[{title:'Orders',value:'12'},{title:'Returns',value:'4'}]},
 {type:'bar',title:'Regions',labels,values:[12,-4,9,20]},
 {type:'waterfall',title:'Bridge',labels,values:[12,5,-3,4],unit:'k'},
 {type:'stacked',title:'Mix',labels,series:[{name:'X',values:[3,4,5,6]},{name:'Y',values:[2,2,3,3]}]},
 {type:'matrix',title:'Cases',labels,series:[{name:'X',values:[3,4,5,6]},{name:'Y',values:[2,2,3,3]}],baseline:4},
 {type:'table',title:'Rows',columns:['Name','Value'],rows:[['a','1'],['b','2'],['c','3']]},
 {type:'gallery',title:'Steps',items:[{title:'One',image,detail:'First'},{title:'Two',image,detail:'Second'}]},
 {type:'form',title:'Next',fields:[{type:'choice',label:'Day',options:labels,required:true},{type:'text',label:'Notes'}]}
]}
const themes=['plain','learning','engineering','consulting','research']

// Lowest contrast between text and the nearest painted background. Labels drawn on marks are covered by token tests.
function weakest(){
 const ctx=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true})
 const paint=(...colors)=>{ctx.clearRect(0,0,1,1);for(const c of colors){ctx.fillStyle=c;ctx.fillRect(0,0,1,1)}return [...ctx.getImageData(0,0,1,1).data].slice(0,3)}
 const light=rgb=>rgb.map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)
 const page=matchMedia('(prefers-color-scheme:dark)').matches?'#1b1c20':'#fff'
 let low={ratio:99}
 for(const n of document.querySelectorAll('#rich-ui *')){
  if(![...n.childNodes].some(c=>c.nodeType===3&&c.data.trim())||!n.checkVisibility()||n.closest(':disabled,script'))continue
  const s=getComputedStyle(n),svg=n instanceof SVGElement
  if(svg&&/on-tone/.test(n.style.fill))continue
  const layers=[]
  for(let p=n;p;p=p.parentElement)layers.unshift(getComputedStyle(p).backgroundColor)
  const bg=paint(page,...layers),fg=paint(page,...layers,svg?s.fill:s.color)
  const [a,b]=[light(fg),light(bg)].sort((x,y)=>y-x),ratio=(a+.05)/(b+.05)
  if(ratio<low.ratio)low={ratio,text:n.textContent.trim().slice(0,30),node:n.tagName+'.'+(svg?'':n.className),fg,bg}
 }
 return low
}
require('./browser/run.cjs')('design',async b=>{
 const {render}=await import(process.cwd()+'/skills/rich-ui/scripts/render.mjs')
 const open=async(settings={},options={})=>{
  const p=await b.newPage({viewport:{width:760,height:900},...options});p.setDefaultTimeout(5000)
  await p.setContent(render({...view,...settings}))
  await p.locator('[data-kind=stacked] svg rect').first().waitFor()
  return p
 }
 const root=(p,fn)=>p.locator('#rich-ui').evaluate(fn)
 const shown=(p,selector)=>p.locator(selector).evaluateAll(nodes=>nodes.filter(n=>n.checkVisibility()).length)

 for(const colorScheme of ['light','dark'])for(const theme of themes)for(const from of ['view','system']){
  const p=await open(from==='view'?{theme,contrast:'high'}:{theme},{colorScheme,contrast:from==='view'?'no-preference':'more'})
  const low=await p.evaluate(weakest)
  assert.ok(low.ratio>=7,JSON.stringify({theme,colorScheme,from,...low}))
  assert.equal(await p.locator('[aria-pressed=true]').first().evaluate(n=>getComputedStyle(n).outlineStyle),'solid')
  await p.close()
 }
 const opted=await open({theme:'consulting',contrast:'normal'},{contrast:'more'}),usual=await open({theme:'consulting'})
 const ink=n=>getComputedStyle(n).getPropertyValue('--ru-ink')
 assert.equal(await root(opted,ink),await root(usual,ink))
 await opted.close()
 console.log('PASS high contrast text in five presets, light and dark, on request and from the system')

 const height=n=>n.getBoundingClientRect().height
 const targets=(p,selector)=>p.locator(selector).evaluateAll(all=>all.filter(n=>n.checkVisibility()).map(n=>n.getBoundingClientRect().height))
 const sizes={}
 for(const density of ['compact','normal','comfortable']){
  const p=await open({theme:'plain',density})
  sizes[density]=await root(p,height)
  assert.ok((await targets(p,'button:not(.fold)')).every(h=>h>=24))
  await p.close()
 }
 assert.ok(sizes.compact<sizes.normal&&sizes.normal<sizes.comfortable,JSON.stringify(sizes))
 const touch=await open({density:'compact'},{hasTouch:true,isMobile:true,viewport:{width:360,height:780}})
 const taps=await targets(touch,'.group button,.primary')
 assert.ok(taps.length&&taps.every(h=>h>=44),String(taps))
 assert.ok(await touch.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await touch.close()
 console.log('PASS density order, minimum targets and narrow layout')

 const minimal=await open({interaction:'minimal'})
 for(const gone of ['.playground','.readingBar','.context','.pick'])assert.equal(await shown(minimal,gone),0,gone)
 for(const kept of ['input.index','th button','.group button','select','.fold'])assert.ok(await shown(minimal,kept),kept)
 await minimal.locator('.readingBar button').first().evaluate(n=>n.click())
 await minimal.locator('.readingBar button').first().click()
 assert.equal(await shown(minimal,'.readingText'),0)
 await minimal.close()
 const rich=await open({theme:'consulting',interaction:'rich'})
 assert.equal(await root(rich,height),await root(usual,height))
 assert.notEqual(await rich.locator('.tile').first().evaluate(n=>getComputedStyle(n).transitionDuration),'0s')
 await rich.emulateMedia({reducedMotion:'reduce'})
 assert.deepEqual(await rich.locator('#rich-ui *').evaluateAll(all=>[...new Set(all.map(n=>getComputedStyle(n).transitionDuration))]),['0s'])
 await rich.close();await usual.close()
 console.log('PASS minimal keeps data controls, rich keeps the layout, reduced motion stops both')

 const paper=await open({theme:'research',density:'compact',contrast:'high'},{colorScheme:'dark'})
 await paper.evaluate(()=>{document.documentElement.style.setProperty('--background','#101820')})
 await paper.emulateMedia({media:'print',colorScheme:'dark'})
 for(const gone of ['.playground','.readingBar','.context','input.index','.group'])assert.equal(await shown(paper,gone),0,gone)
 assert.ok(await shown(paper,'td')&&await shown(paper,'.chart svg'))
 const print=await paper.locator('.matrix').evaluate(n=>({overflow:getComputedStyle(n).overflow,exact:getComputedStyle(n).printColorAdjust,ink:getComputedStyle(n).color,bg:getComputedStyle(n).getPropertyValue('--ru-bg')}))
 assert.deepEqual(print,{overflow:'visible',exact:'exact',ink:'rgb(0, 0, 0)',bg:'#fff'})
 assert.ok((await paper.pdf()).length>10000)
 await paper.close()
 const forced=await open({},{forcedColors:'active'})
 assert.equal(await forced.locator('[aria-pressed=true]').first().evaluate(n=>getComputedStyle(n).outlineStyle),'solid')
 assert.equal(await forced.locator('input.index').first().evaluate(n=>getComputedStyle(n).forcedColorAdjust),'none')
 await forced.close()
 console.log('PASS print and forced colours')
})
