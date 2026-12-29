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
