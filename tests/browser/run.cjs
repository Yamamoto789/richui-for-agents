// Shared launcher for the browser suites. Playwright resolves from this folder, the project root or NODE_PATH.
// Set BROWSER_ARTIFACTS to a folder to keep a screenshot of every open page when a suite fails.
const {chromium}=require('playwright'),{mkdirSync}=require('node:fs'),{join}=require('node:path')
module.exports=async(name,suite)=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH}),logs=new Map()
 const newPage=b.newPage.bind(b)
 b.newPage=async options=>{
  const p=await newPage(options),lines=[]
  logs.set(p,lines)
  p.on('console',m=>lines.push(m.type()+': '+m.text()))
  p.on('pageerror',e=>lines.push('pageerror: '+(e.stack||e.message)))
  p.on('requestfailed',r=>lines.push('requestfailed: '+r.url().slice(0,200)))
  return p
 }
 try{await suite(b)}
 catch(error){
  process.exitCode=1
  console.error('FAIL '+name+'\n'+(error.stack||error))
  await report(name,logs)
 }finally{await b.close()}
}
async function report(name,logs){
 const dir=process.env.BROWSER_ARTIFACTS
 if(dir)mkdirSync(dir,{recursive:true})
 let n=0
 for(const [p,lines] of logs){
  if(p.isClosed())continue
  const id=name+'-'+ ++n
  console.error([id+' '+p.url().slice(0,200),...lines.slice(-50)].join('\n  '))
  if(dir)await p.screenshot({path:join(dir,id+'.png'),fullPage:true,timeout:10000}).catch(e=>console.error('No screenshot for '+id+': '+e.message))
 }
}
