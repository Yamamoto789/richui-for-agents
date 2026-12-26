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
 assert.equal(await p.locator('#cancelEdit').isVisible(),false)
 await p.locator('.reply>p').first().evaluate(n=>{getSelection().selectAllChildren(n);n.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))})
 await p.locator('.quoteNative').click()
 assert((await p.locator('#prompt').inputValue()).startsWith('>'))
 await p.locator('.editTurn').first().click()
 await p.fill('#prompt','sales')
 await p.click('#send')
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
 await p.goto('about:blank');await p.goto(url)
 await p.waitForTimeout(900)
 assert(Math.abs((await p.locator('#stream').evaluate(n=>n.scrollTop))-270)<4)
 assert((await p.locator('#stream').evaluate(n=>n.scrollTop))>0)
 const {render}=await import('../skills/rich-ui/scripts/render.mjs')
 const {figures}=await import('../examples/illustrations.mjs')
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
 assert.deepEqual(errors,[])
 console.log('12 pins at 320px, 1x/2x, selection, compare, bookmark and preview passed',errors)
 }finally{await b.close()}
})()
