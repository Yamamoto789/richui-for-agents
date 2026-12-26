// Run from the repository root with Playwright and Chromium. The iframe URL is intercepted locally.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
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
 const shot=await p.screenshot()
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
 }finally{await b.close()}
})()
