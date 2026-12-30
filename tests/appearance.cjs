// Run from the repository root with Playwright and Chromium. The iframe URL is intercepted locally.
const assert=require('node:assert/strict')
require('./browser/run.cjs')('appearance',async b=>{
 const {render}=await import(process.cwd()+'/skills/rich-ui/scripts/render.mjs')
 const html=render(undefined,{extended:true})
 const view={title:'Test report',blocks:[{type:'bar',title:'Sales',labels:['A','B','C','D','E'],values:[2450,476,276,228,199]}]}
 for(const theme of ['plain','consulting'])for(const os of ['light','dark'])for(const app of ['light','dark'])for(const declare of [false,true]){
 const p=await b.newPage({colorScheme:os,viewport:{width:900,height:500}});p.setDefaultTimeout(3000)
 await p.route('https://frame.test/**',r=>r.fulfill({body:html,contentType:'text/html'}))
 await p.setContent('<html style="color-scheme:'+(declare?app:'normal')+'"><body style="margin:0;background:'+(app==='dark'?'#262624':'#faf9f5')+'"><iframe sandbox="allow-scripts" style="width:880px;height:480px;border:none"></iframe></body></html>')
 await p.evaluate(({view,app})=>{
 const f=document.querySelector('iframe')
 addEventListener('message',e=>{
 const {method,id}=e.data
 const send=m=>f.contentWindow.postMessage({jsonrpc:'2.0',...m},'*')
 if(method==='ui/initialize')send({id,result:{hostContext:{theme:app}}})
 if(method==='ui/notifications/initialized')send({method:'ui/notifications/tool-result',params:{structuredContent:{view}}})
 })
 f.src='https://frame.test/'
 },{view:{...view,theme},app})
 const fr=p.frameLocator('iframe')
 await fr.locator('h2').waitFor()
 const heading=await fr.locator('h2').evaluate(n=>getComputedStyle(n).color)
 const shot=await p.screenshot({timeout:15000})
 const bg=await p.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=900;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return ctx.getImageData(870,4,1,1).data[0]},'data:image/png;base64,'+shot.toString('base64'))
 assert.equal(bg<128,app==='dark',JSON.stringify({theme,os,app,declare,heading,bg}))
 assert.equal(Number(heading.match(/\d+/)[0])>128,app==='dark')
 await p.close()
 }
 console.log('PASS 16 canvas and heading combinations')
 const p=await b.newPage({viewport:{width:320,height:780},colorScheme:'dark'})
 await p.setContent(render({...view,theme:'consulting'}))
 await p.locator('.chart .amount').first().waitFor()
 assert((await p.locator('[data-kind=bar] .amount').allTextContents()).includes('2,450'))
 const stops=await p.locator('.chart stop:first-child').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).stopColor))
 assert.equal(new Set(stops).size,5)
 await p.evaluate(()=>document.documentElement.style.setProperty('--background','#101820'))
 await p.emulateMedia({media:'print'})
 assert.equal(await p.locator('h2').evaluate(n=>getComputedStyle(n).color),'rgb(18, 25, 35)')
 console.log('PASS mobile labels, five distinct ranks, print')
 await p.close()
 const names=['React 19.2','Leptos 0.7','Solid 1.9']
 const sample={title:'Rendering time',density:'compact',locale:'zh-Hant',
   blocks:[{type:'bar',labels:names,values:[405.6,267.8,225.6],unit:' ms'}]}
 for(const width of [320,390,728,960]){
   const page=await b.newPage({viewport:{width,height:800},colorScheme:'dark',isMobile:true,hasTouch:true})
   for(const target of ['t3','standalone']){
     await page.goto('about:blank')
     await page.setContent(render(sample,{target}))
     const pane=page.locator('section[data-kind=bar]')
     const ticks=pane.locator('.chart svg text[y="202"]')
     await ticks.first().waitFor({timeout:4000})
     assert.deepEqual(await ticks.allTextContents(),names)
     const bounds=await ticks.evaluateAll(nodes=>nodes.map(n=>[n.getBoundingClientRect().left,n.getBoundingClientRect().right]))
     assert(bounds.every(([left,right],i)=>left>=0&&right<=width&&(!i||left>bounds[i-1][1])))
     await pane.getByRole('button',{name:'明細',exact:true}).tap()
     assert.equal(await pane.locator('tbody tr:visible').count(),3)
     await pane.getByRole('button',{name:'長條',exact:true}).tap()
     await ticks.first().waitFor({timeout:4000})
     assert.equal(await pane.locator('svg:visible').count(),1)
     assert.equal(await pane.locator('table:visible').count(),0)
   }
   await page.close()
 }
 console.log('PASS mobile and desktop category labels and single visible chart after switching')
 await hostColours(b,render,html,view)
 await preferences(b)
})

async function hostColours(browser,render,html,view){
 const p=await browser.newPage({viewport:{width:390,height:844}})
 p.setDefaultTimeout(3500)
 for(const colorScheme of ['light','dark']){
  await p.emulateMedia({colorScheme})
  for(const theme of ['plain','learning','engineering','research','consulting','auto']){
   await p.goto('about:blank')
   await p.setContent(render({...view,theme,eyebrow:'Sample'},{target:'t3'}))
   await p.locator('.chart svg').first().waitFor()
   const accent=()=>p.locator('.eyebrow').first().evaluate(n=>getComputedStyle(n).color)
   const fallback=await accent()
   const set=(key,value)=>p.evaluate(([k,v])=>document.documentElement.style.setProperty(k,v),[key,value])
   await set('--chart-1','#136281')
   assert.equal(await accent(),'rgb(19, 98, 129)')
   await set('--primary','#137658')
   assert.equal(await accent(),'rgb(19, 118, 88)')
   const section=p.locator('[data-kind=bar]').first()
   assert.equal(await section.evaluate(n=>getComputedStyle(n).getPropertyValue('--ru-hue').trim()),'#137658')
   if(['consulting','auto'].includes(theme)){
    const stops=await section.locator('.chart stop:first-child').evaluateAll(ns=>ns.map(n=>getComputedStyle(n).stopColor))
    assert.equal(new Set(stops).size,5)
   }else assert.equal(await section.locator('.chart rect').first().evaluate(n=>getComputedStyle(n).fill),await accent())
   await set('--primary','')
   await set('--chart-1','')
   assert.equal(await accent(),fallback)
  }
 }
 await p.goto('about:blank')
 await p.setContent('<iframe></iframe>')
 await p.evaluate(({html,view})=>{
  const f=document.querySelector('iframe')
  window.send=m=>f.contentWindow.postMessage({jsonrpc:'2.0',...m},'*')
  onmessage=({data:m})=>{
   if(m.method==='ui/initialize')send({id:m.id,result:{hostContext:{theme:'dark',styles:{variables:{'--color-text-info':'#88ccee'}}}}})
   if(m.method==='ui/notifications/initialized')send({method:'ui/notifications/tool-result',params:{structuredContent:{view}}})
  }
  f.srcdoc=html
 },{html,view:{...view,theme:'engineering'}})
 const heading=p.frameLocator('iframe').locator('h2')
 const hue=()=>heading.evaluate(n=>getComputedStyle(n,'::before').color)
 assert.equal(await hue(),'rgb(136, 204, 238)')
 for(const [variables,expected] of [[{'--primary':'#70e0c2'},'rgb(112, 224, 194)'],[{'--primary':null,'--color-text-info':null},'rgb(175, 183, 255)']]){
  await p.evaluate(variables=>send({method:'ui/notifications/host-context-changed',params:{styles:{variables}}}),variables)
  await p.waitForFunction(c=>getComputedStyle(document.querySelector('iframe').contentDocument.querySelector('h2'),'::before').color===c,expected)
 }
 await p.close()
 console.log('PASS host colours, preset fallbacks, live CSS and MCP theme updates')
}

async function preferences(browser){
 const {render}=await import(process.cwd()+'/skills/rich-ui/scripts/render.mjs')
 const doc={title:'Preferences',blocks:[{type:'waterfall',labels:['Sales','Change'],values:[11,2]}]}
 for(const scheme of ['light','dark']){
  const p=await browser.newPage({colorScheme:scheme,viewport:{width:320,height:700},reducedMotion:'reduce'})
  const check=async settings=>{
   await p.goto('about:blank')
   await p.setContent(render({...doc,...settings}))
   await p.locator('[data-kind=waterfall] svg rect').first().waitFor({timeout:3500})
   return p.locator('#rich-ui').evaluate(n=>{
    const style=getComputedStyle(n)
    const fill=getComputedStyle(n.querySelector('rect[fill="var(--ru-tone-2)"]')).fill
    return {fill,pad:parseFloat(style.getPropertyValue('--ru-pad')),hidden:!n.querySelector('.playground').offsetHeight,
      overflow:document.documentElement.scrollWidth>innerWidth,motion:getComputedStyle(n.querySelector('button')).transitionDuration}
   })
  }
  const compact=await check({density:'compact',interaction:'minimal',contrast:'high'})
  const normal=await check({density:'normal',interaction:'rich',contrast:'normal'})
  const airy=await check({density:'comfortable'})
  assert(compact.pad<normal.pad && normal.pad<airy.pad)
  assert(compact.hidden && !normal.hidden && !airy.hidden)
  assert.notEqual(compact.fill,normal.fill)
  assert.equal(normal.motion,'0s')
  assert(![compact,normal,airy].some(s=>s.overflow))
  await p.close()
 }
 console.log('PASS density, contrast, interaction and reduced motion in both themes')
}
