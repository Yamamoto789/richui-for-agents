// Optional browser regression suite. Run from the project root with Playwright and Chromium installed.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true})
 try{
 const p=await b.newPage({viewport:{width:1120,height:1060}}),errors=[]
 p.setDefaultTimeout(3500);p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 const f=p.frameLocator('iframe'),base='file://'+process.cwd()+'/'
 await p.goto(base+'agent.html#zh-Hant-roots')
 await f.locator('.annotated button.pin').first().waitFor()
 const tag=f.locator('.annotated button.pin').last()
 await tag.hover();await tag.click()
 assert.deepEqual(await tag.evaluate(n=>[getComputedStyle(n).fontWeight,getComputedStyle(n).textDecorationLine]),['400','none'])
 assert.equal(await p.locator('#cancelEdit').isVisible(),false)
 await p.locator('.reply>p').first().evaluate(n=>{getSelection().selectAllChildren(n);n.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))})
 await p.locator('.quoteNative').click()
 assert((await p.locator('#prompt').inputValue()).startsWith('>'))
 await p.locator('.editTurn').first().click()
 await p.fill('#prompt','temporary edit')
 await p.click('#cancelEdit')
 const original=await p.inputValue('#prompt')
 assert(original.startsWith('> '))
 await p.locator('.editTurn').first().click()
 await p.fill('#prompt','sales')
 await p.click('#send')
 await f.locator('.chart linearGradient').first().waitFor({state:'attached'})
 const shades=await f.locator('.chart rect').evaluateAll(bars=>bars.map(n=>getComputedStyle(n).fill))
 assert.equal(new Set(shades).size,5)
 await p.click('#readerOpen')
 assert.equal(await p.locator('.versions section').count(),2)
 await p.locator('#readerBody select').selectOption('plain')
 await p.check('#readerBody input[type=checkbox]')
 await p.locator('#readerBody button').first().click()
 await f.locator('#rich-ui[data-theme=plain]').waitFor()
 await p.waitForTimeout(500)
 await p.evaluate(()=>document.querySelector('#stream').scrollTop=270)
 await p.click('#readerOpen')
 await p.locator('#readerBody button').nth(1).click()
 const url=await p.locator('#readerBody input[readonly]').inputValue()
 console.log(url.slice(-32))
 assert(url.endsWith('~plain')&&!url.includes('sales'))
 await p.locator('.versions button').first().click()
 await f.locator('.annotated').first().waitFor()
 assert.equal(await p.inputValue('#prompt'),original)
 await p.waitForTimeout(450)
 await f.getByText('針對此圖追問',{exact:true}).click()
 const follow=f.locator('.illustrations form')
 await follow.locator('textarea').fill('Is this a big change?')
 async function clickInFrame(button){
   // Let the host apply the asynchronous iframe size notification before hit testing.
   const bottom=await button.evaluate(n=>n.getBoundingClientRect().bottom+scrollY)
   await p.waitForFunction(min=>document.querySelector('iframe').clientHeight>=min,bottom)
   await p.evaluate(async bottom=>{
     const stream=document.querySelector('#stream')
     const rect=stream.getBoundingClientRect()
     stream.scrollTop+=document.querySelector('iframe').getBoundingClientRect().top+bottom-rect.top-rect.height/2
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
   },bottom)
   await button.click()
 }
 await clickInFrame(follow.locator('button[type=submit]'))
 await follow.locator('output').waitFor()
 await clickInFrame(follow.locator('button.primary[type=button]'))
 await p.locator('.reply>p').filter({hasText:'離線示範沒有這題'}).first().waitFor()
 await p.goto('about:blank');await p.goto(url)
 await p.waitForTimeout(900)
 assert(Math.abs((await p.locator('#stream').evaluate(n=>n.scrollTop))-270)<4)
 assert((await p.locator('#stream').evaluate(n=>n.scrollTop))>0)
 assert.equal(p.url(),url)
 await p.evaluate(()=>location.hash='en-aral')
 await f.locator('.wipe').first().waitFor()
 for(const text of ['Is the Aral Sea water salty?', 'What is the root cause of the shrinking?']){
   await p.fill('#prompt',text);await p.click('#send')
   assert.match(await p.locator('.reply>p').last().textContent(),/offline demo/)
   assert(p.url().endsWith('#en-aral'))
 }
 await p.fill('#prompt','draft across languages')
 await p.selectOption('#locale','zh-Hant')
 assert.equal(await p.locator('.mine').count(),3)
 assert.equal(await p.inputValue('#prompt'),'draft across languages')
 await p.click('nav [data-key=products]')
 await f.locator('.chart').first().waitFor()
 await p.fill('#prompt','這個方案的運費怎麼算？')
 await p.click('#send')
 assert(p.url().endsWith('#zh-Hant-products'))
 assert.match(await p.locator('.reply>p').last().textContent(),/離線示範沒有這題/)
 await p.goBack()
 await f.locator('.wipe').first().waitFor()
 assert.equal(await p.locator('.mine').count(),3)
 assert.equal(await p.inputValue('#prompt'),'draft across languages')
 await p.goForward()
 await f.locator('.chart').first().waitFor()
 await p.evaluate(()=>location.hash='en-network~500~plain')
 await f.locator('#rich-ui[data-theme=plain] .annotated').first().waitFor()
 assert(p.url().endsWith('#en-network~500~plain'))
 const {render}=await import('../skills/rich-ui/scripts/render.mjs')
 const {figures}=await import('../examples/illustrations.mjs')
 // Track live observers while replacing the chart, including repeated period changes.
 const finance=JSON.parse(require('node:fs').readFileSync('examples/finance.en.json','utf8'))
 const live=await b.newPage()
 await live.setContent(render(finance).replace('<body>',`<body><script>
 window.counts={}
 for(const key of ['ResizeObserver','MutationObserver']){
   counts[key]=0
   window[key]=class extends window[key]{
     observe(...args){if(!this.live)counts[key]++;this.live=true;super.observe(...args)}
     disconnect(){if(this.live)counts[key]--;this.live=false;super.disconnect()}
   }
 }
 </script>`))
 const before=await live.evaluate(()=>window.counts)
 assert(before.ResizeObserver>0&&before.MutationObserver>0)
 await live.evaluate(()=>{
   const buttons=document.querySelectorAll('.equity>.row button')
   if(buttons.length<4)throw Error('Missing period or chart controls')
   for(let n=0;n<8;n++)for(const btn of buttons)btn.click()
 })
 await live.locator('.equity svg polyline').waitFor()
 assert.deepEqual(await live.evaluate(()=>window.counts),before)
 await live.close()
 const doc=figures('en').roots
 const item=doc.blocks[0].items[0]
 item.points=Array.from({length:12},(_,i)=>({x:10+i*6,y:20+i*4,label:'A long label number '+i,detail:'test'}))
 doc.blocks.push({type:'sources',items:[{title:'trace',url:'https://example.org',preview:'<script>literal</script>'}]})
 await p.setViewportSize({width:320,height:720})
 await p.setContent(render(doc))
 await p.locator('.annotated button.pin').last().waitFor()
 for(const i of [0,1]){
 await p.waitForTimeout(200)
 const result=await p.evaluate(()=>{
 const plane=document.querySelector('.plane').getBoundingClientRect(),img=document.querySelector('.plane img').getBoundingClientRect()
 return [...document.querySelectorAll('.leaders polyline')].map((l,i)=>{
 const {x,y}=l.points[0]
 const b=document.querySelectorAll('.plane button.pin')[i].getBoundingClientRect()
 return [Math.abs(plane.x+x-(img.x+img.width*(10+i*6)/100)),Math.abs(plane.y+y-(img.y+img.height*(20+i*4)/100)),b.x,b.y,b.height,b.width]})
 })
 assert.equal(result.length,12)
 result.forEach(([dx,dy,x,y,h,w],j)=>{assert(dx<1&&dy<1);for(const other of result.slice(j+1))assert(Math.abs(x-other[2])>=w-1||Math.abs(y-other[3])>=h-1)})
 await p.locator('.plane img').click()
 }
 await p.locator('.sourceInfo summary').hover()
 assert.equal(await p.locator('.sourceText').innerText(),'<script>literal</script>')
 // Run the standalone checks in the same browser suite, fail on errors or a missing PASS.
 for(const file of ['interactions','bridge']){
   const page=await b.newPage()
   const checks=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',msg=>{
     if(/^FAIL/.test(msg.text()))errors.push(msg.text())
     if(/^PASS/.test(msg.text()))checks.push(msg.text())
   })
   const source=require('node:child_process').execFileSync(process.execPath,['tests/'+file+'.mjs'],{encoding:'utf8'})
   const done=page.waitForEvent('console',{predicate:msg=>/^(PASS|FAIL)/.test(msg.text()),timeout:7000})
   await page.setContent(source)
   await done
   assert.equal(checks.length,1,errors.join('\n'))
   console.log(checks[0]);await page.close()
 }
 assert.deepEqual(errors,[])
 console.log('12 pins at 320px, 1x/2x, selection, compare, bookmark and preview passed',errors)
 }finally{await b.close()}
})()
