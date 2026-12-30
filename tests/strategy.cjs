const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
require('./browser/run.cjs')('strategy', async browser=>{
 const {render}=await import('../skills/rich-ui/scripts/render.mjs')
 const {components}=await import('../src/components.mjs')
 const page=await browser.newPage(), errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(4000)
 const load=async view=>{
   await page.goto('about:blank')
   await page.setContent(render(view,{target:'t3'}))
 }
 const q=s=>page.locator(s)
 const touch=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:320,height:800}})
 await touch.setContent(render(JSON.parse(readFileSync('examples/strategy.en.json')),{target:'t3'}))
 const scroll=touch.locator('[data-kind=table] .scroll')
 assert(await scroll.evaluate(n=>n.scrollWidth<=n.clientWidth),'All five data columns fit alongside the touch selection control')
 await scroll.locator('th button').nth(1).tap()
 assert.equal(await scroll.locator('th[aria-sort=ascending]').count(),1)
 await touch.close()
 for(const [width,colorScheme,lang] of [[760,'light','en'],[760,'light','zh-Hans'],[760,'light','zh-Hant'],[360,'dark','zh-Hans'],[320,'light','en'],[1050,'dark','en']]){
   await page.setViewportSize({width,height:950})
   await page.emulateMedia({colorScheme})
   const doc=JSON.parse(readFileSync('examples/strategy.'+lang+'.json'))
   await load(doc)
   const lens=q('.lenses button')
   assert.equal(await lens.count(),3)
   await q('.portfolioPlot .node').first().waitFor()
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
   assert(await q('.portfolioPlot').evaluate(plot=>{
     const bounds=plot.getBoundingClientRect()
     return [...plot.querySelectorAll('.node')].every(btn=>{
       const name=btn.querySelector('.pointName'),id=btn.querySelector('.pointId')
       if(!name||name.hidden)return !id.hidden
       const r=name.getBoundingClientRect()
       return id.hidden&&name.scrollWidth<=name.clientWidth+1&&r.left>=bounds.left&&r.right<=bounds.right
     })
   }),'Show either a complete label or its number')
   if(process.env.STRATEGY_SHOTS)await page.screenshot({path:process.env.STRATEGY_SHOTS+'/strategy-'+lang+'-'+width+'.png',fullPage:true})
   assert((await q('.portfolioPlot').boundingBox()).width>200)
   await q('.portfolioPlot .node').nth(2).click()
   assert.equal(await q('.strategy select').evaluate(e=>e.selectedIndex),2)
   await q('.portfolioPlot .node').first().click()
   const cut=q('.thresholds input').last()
   await cut.fill('17');await cut.press('Tab')
   assert((await q('.reasoning:visible').innerText()).includes(doc.blocks[0].zones[2]))
   await q('.strategy select').selectOption({index:1})
   assert((await q('.reasoning:visible').innerText()).includes(doc.blocks[0].nodes[1].label))
   await lens.nth(1).click()
   await q('.board .node').nth(2).click()
   assert((await q('.reasoning:visible').innerText()).includes(doc.blocks[1].nodes[2].action))
   await lens.nth(2).click()
   assert.equal(await q('output:visible').count(),4)
   const fields=q('.strategy table input')
   for(const [i,v] of [90,280,80,60].entries())await fields.nth(2*i+1).fill(String(v))
   assert((await q('output').first().innerText()).includes('250'))
   await q('.strategy:visible .revisions button').first().click()
   assert.equal(await fields.last().inputValue(),'')
   await fields.last().fill('60')
   await q('.readingBar button').first().click();await q('.readingBar button').first().click()
   assert.equal(await q('.strategy:visible').count(),1)
   await lens.first().click();assert.equal(await cut.inputValue(),'17')
   await lens.nth(2).click();assert.equal(await fields.last().inputValue(),'60')
   await q('.strategy:visible .row button').last().click()
   assert((await q('.strategy:visible textarea').first().inputValue()).includes('250'))
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 }
 const sample=Object.values(components).filter(c=>c.renderer==='strategyView').map(c=>c.sample({tr:(_,en)=>en})[1])
 await load({title:'All',locale:'en',blocks:sample})
 assert.equal(await q('.strategy').count(),8)
 assert.deepEqual(await q('.process .stepNumber').allTextContents(),['01','02 · Bottleneck','03'])
 assert.doesNotMatch(await q('.process').innerText(),/→/)
 assert.doesNotMatch(await q('.relationship').innerText(),/↳/)
 assert.equal(await q('.relationship .hub').innerText(),'SaaS')
 await q('.process .node').last().click()
 assert.equal(await q('.process .node').last().getAttribute('aria-pressed'),'true')
 assert.equal(await q('.process .node').last().innerText(),'03 Ship')
 await q('.drivers button').first().click()
 assert(!await q('.drivers button').nth(1).isVisible())
 assert((await q('.flowBar').nth(1).evaluate(e=>e.style.width))==='50%')
 const cases=[['breakEven',[.14,.03,.02],'14'],['breakEven',[.141,.03,.02],'15'],['breakEven',[100,5,6],'Invalid'],['breakEven',[24000,120,70],'480'],['profit',[12,7,10,10],'40'],['ratio',[1,0],'Invalid'],['product',[6,7],'42'],['roi',[150,100],'50%']]
 await load({title:'Test',locale:'en',blocks:cases.map(([formula,inputs])=>({type:'scenario',formula,drivers:inputs.map((_,i)=>'D'+i),nodes:[{label:'A',inputs}]}))})
 assert.deepEqual(await q('output').allTextContents(),cases.map(a=>a[2]))
 // A summary must stay ahead of the perspective group, even in column layout.
 for(const [locale,framework] of [['zh-Hant','波士頓矩陣'],['zh-Hans','BCG 矩阵'],['en','Boston Matrix']]){
   const doc=JSON.parse(readFileSync('examples/strategy.'+locale+'.json'))
   if(locale==='en')doc.layout='columns'
   doc.blocks.unshift({type:'cards',items:[{title:'Summary',value:'A'}]})
   const b=doc.blocks[1]
   b.framework=framework;delete b.frameworkId
   b.nodes=[{label:'High',x:36,rival:20,y:16},{label:'Low',x:5,rival:20,y:2},{label:'Close',x:33.32,rival:33.33,y:12}]
   await load(doc)
   assert.equal(await q('section[data-kind=cards] + .lenses + .lensPanels').count(),1)
   assert((await q('.reasoning:visible').innerText()).includes(b.zones[0]))
   assert(await q('.portfolioPlot button').first().evaluate(e=>parseFloat(e.style.left)<50))
   await q('.strategy select').selectOption({index:1})
   assert((await q('.reasoning:visible').innerText()).includes(b.zones[3]))
   await q('.strategy select').selectOption({index:2})
   const close=await q('.reasoning:visible').innerText()
   assert(close.includes(b.zones[1])&&close.includes('0.9997×'),close)
 }
 await load({title:'Precision',locale:'en',blocks:[
   {type:'scenario',drivers:['A','B'],formula:'ratio',nodes:[{label:'X',inputs:[4,10000]},{label:'Y',inputs:[-1,10000]}]},
   {type:'scenario',drivers:['Fixed','Price','Cost'],formula:'breakEven',nodes:[{label:'Slow',inputs:[48000,120,70]},{label:'Fast',inputs:[24000,120,70]}]}
 ]})
 assert.deepEqual(await q('output').allTextContents(),['0.0004','-0.0001','960','480'])
 assert((await q('.strategy').last().innerText()).includes('Lowest break-even volume · Fast · 480'))
 const flow=JSON.parse(readFileSync('examples/pipeline.json'))
 for(const [width,colorScheme] of [[320,'dark'],[728,'light'],[960,'dark']]){
   await page.setViewportSize({width,height:900})
   await page.emulateMedia({colorScheme})
   await load(flow)
   const stops=q('.pipeStop'),parts=q('.pipePart')
   await stops.first().waitFor()
   assert.equal(await q('.pipeStop[aria-pressed=true]').innerText(),'Event processor')
   assert.deepEqual(await q('.pipeLink').allTextContents(),['MQTT','JSON decoding','SQL query','HTTPS'])
   assert.equal(await parts.count(),4)
   await parts.nth(1).click()
   assert.match(await q('.pipePanel [role=status]').innerText(),/Ignore repeated event IDs/)
   await stops.nth(2).press('ArrowDown')
   assert.equal(await q('.pipeTitle').innerText(),'Read API')
   assert.equal(await parts.count(),0)
   await stops.nth(3).press('ArrowUp')
   assert.equal(await parts.nth(1).getAttribute('aria-pressed'),'true')
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await q('.pipePanel > button').click()
   const text=await q('.contextDrafts textarea').first().inputValue()
   for(const field of ['Event processor','Deduplication','JSON decoding','SQL query'])assert(text.includes(field))
   await stops.first().click()
   assert.equal(await q('.pipeAdjacent').count(),1)
   await stops.first().press('End')
   assert.equal(await q('.pipeTitle').innerText(),'Dashboard')
 }
 await load({title:'System',theme:'engineering',blocks:[{type:'process',nodes:[{label:'In'},{label:'Out'}]}]})
 assert.equal(await q('.pipeStop').count(),2)
 // A fixed T3 frame must include the tallest module, even on an unselected stage.
 await load({title:'Dispatch',theme:'engineering',blocks:[{type:'process',nodes:[
   {label:'Start',modules:[{label:'Input'}]},
   {label:'Pack',modules:[{label:'Check'},{label:'Checklist',detail:'Check the shipping label. '.repeat(8),parts:['Address','Postcode','Contact']}]},
   {label:'Ship'}
 ]}]})
 for(const width of [390,728,320]){
   await page.setViewportSize({width,height:900})
   await q('.pipeStop').first().click()
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
   const height=async()=>q('.pipeline').evaluate(n=>n.getBoundingClientRect().height)
   const before=await height()
   await q('.pipeStop').nth(1).click()
   await q('.pipePart').last().click()
   assert.equal(await q('.pipePanel li').count(),3)
   assert.equal(await height(),before,'Module selection changed frame height at '+width)
   assert.equal(await q('.pipePanel').count(),1)
 }
 const network=JSON.parse(readFileSync('examples/network.json'))
 for(const [width,colorScheme] of [[320,'dark'],[390,'light'],[728,'dark'],[960,'light']]){
   await page.setViewportSize({width,height:940})
   await page.emulateMedia({colorScheme})
   await load(network)
   const paths=q('.network>svg>path[d]'),stops=q('.netRow button')
   await paths.first().waitFor({state:'attached'})
   assert.equal(await paths.count(),9)
   assert.equal(await q('.network path.connected').count(),4)
   assert.equal(await q('.pipePanel li').count(),2)
   assert.equal(await q('.netRow').nth(3).locator('button').count(),3)
   assert(await stops.evaluateAll(btns=>btns.every(b=>b.scrollWidth<=b.clientWidth+1&&b.offsetHeight>=44)))
   assert.equal(await q('.pipeAdjacent button').count(),4)
   await q('.pipeAdjacent button').nth(2).click()
   assert.equal(await q('.pipeTitle').innerText(),'Trends')
   assert.equal(await q('.network path.connected').count(),2)
   await stops.nth(4).press('End')
   assert.equal(await q('.pipeTitle').innerText(),'Display')
   await stops.last().press('Home')
   assert.equal(await q('.pipeTitle').innerText(),'Devices')
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 const dense={type:'process',nodes:['A','B','C','D','E','F','Long'.repeat(20)].map(label=>({label})),
   edges:['AC','AD','BC','BD','CE','DE','EF','FA','AE'].map(s=>({from:s[0],to:s[1]}))}
 dense.edges.push({from:'A',to:dense.nodes.at(-1).label,label:'測'.repeat(90)})
 await load({title:'Multiple inputs and loops',blocks:[dense]})
 for(const width of [728,320,390]){
   await page.setViewportSize({width,height:940})
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
   assert.equal(await q('.network path[d]').count(),dense.edges.length)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert(await q('.network path').evaluateAll(paths=>paths.every(n=>!n.getAttribute('d').includes('NaN'))))
 }
 for(const f of ['agent','viewer']){
   await page.goto(pathToFileURL(f+'.html').href+'#en-strategy')
   const frame=page.frameLocator('iframe').first()
   await frame.locator('.lenses').waitFor()
   if(f==='agent'){
     for(const [question,selector] of [['How can we grow?','.board'],['Compare gross profit','output'],['Where to invest?','.portfolioPlot']]){
       await page.fill('#prompt',question)
       await page.click('#send')
       await frame.locator(selector).first().waitFor()
     }
   }
 }
 assert.deepEqual(errors,[])
 console.log('Strategy components, draft handoff, formulas, browser routes and perspective state passed.')
})
