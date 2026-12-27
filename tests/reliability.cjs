// Optional Playwright checks. No network, live account or persistent profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const {render}=await import('../skills/rich-ui/scripts/render.mjs');
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const p=await b.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3000);
  const view={title:'Review',locale:'en',theme:'consulting',blocks:[
   {type:'table',columns:['Region','Growth','Revenue'],rows:[['A','-10%','$1,100'],['B','-2%','($2)'],['C','','—'],['D','1.5%','$3'],['E','1.25%','$0.5']]},
   {type:'waterfall',labels:['Opening','Sales','Fees','Other'],values:[.1,.2,0,-.3]},
   {type:'scatter',labels:['A','B','C'],xValues:[1,2,3],values:[2,4,6],sizes:[1,100,1000000]},
   {type:'forecast',labels:['Jan','Feb','Mar'],actualCount:1,values:[1,2,3],lower:[1,1,2],upper:[1,3,4]},
   {type:'stacked',labels:['Mar','Apr'],series:[{name:'A',values:[0,0]}]}
  ]};
  for(const colorScheme of ['dark','light'])for(const width of [320,390,728,1024]){
   await p.emulateMedia({colorScheme});
   await p.setViewportSize({width,height:900});
   await p.goto('about:blank');await p.setContent(render(view,{target:'t3'}));
   await p.locator('[data-kind=forecast] svg').waitFor();
   const table=p.locator('section[data-kind=table]'),heads=table.locator('thead button');
   const order=()=>table.locator('tbody td:nth-child(2)').allTextContents();
   await heads.nth(1).click();assert.deepEqual(await order(),['A','B','E','D','C']);
   await heads.nth(1).click();assert.deepEqual(await order(),['D','E','B','A','C']);
   await heads.nth(2).click();assert.deepEqual(await order(),['B','E','D','A','C']);
   await table.locator('tbody input').first().check();
   await table.locator('input[type=search]').fill('D');
   await table.locator('tbody input').first().check();
   const ask=table.getByText('Ask about selection',{exact:true});
   await ask.click();assert.match(await table.locator('textarea').first().inputValue(),/\[Outside filter\] B/);
   await table.locator('select').selectOption('matches');
   await ask.click();const draft=await table.locator('textarea').first().inputValue();
   assert.match(draft,/D \| 1.5%/);assert.doesNotMatch(draft,/B \|/);
   const report=await p.evaluate(()=>{
    const get=k=>document.querySelector('section[data-kind='+k+']');
    const wf=get('waterfall'),forecast=get('forecast').querySelector('svg');
    const dots=[...get('scatter').querySelectorAll('circle')].slice(0,3).map(d=>d.r.baseVal.value).sort((a,b)=>a-b);
    return {end:wf.querySelector('tbody tr:last-child td:last-child').textContent,
      tiny:[...wf.querySelectorAll('rect')].some(r=>r.height.baseVal.value===1.5),
      ratio:dots[1]/dots[0],labels:[...forecast.querySelectorAll('text')].filter(n=>['Actual','Forecast'].includes(n.textContent)).every(n=>n.getBBox().x>=0&&n.getBBox().x+n.getBBox().width<=forecast.viewBox.baseVal.width),
      stack:get('stacked').querySelector('.data').textContent};
   });
   assert.equal(report.end,'0');assert.ok(!report.tiny&&report.labels&&Math.abs(report.ratio-10)<.001,JSON.stringify(report));
   assert.doesNotMatch(report.stack,/NaN/);
  }
  await p.goto('about:blank');await p.setContent('<iframe></iframe>');
  await p.evaluate(({html,view})=>{
    const f=document.querySelector('iframe');
    window.send=payload=>f.contentWindow.postMessage({jsonrpc:'2.0',...payload},'*');
    onmessage=({data:m})=>{
      if(m.method==='ui/initialize')send({id:m.id,result:{protocolVersion:m.params.protocolVersion,hostCapabilities:{}}});
      if(m.method==='ui/notifications/initialized')send({method:'ui/notifications/tool-result',params:{structuredContent:{view}}});
    };
    f.srcdoc=html;
  },{html:render(),view:{title:'Test',locale:'en',blocks:[{type:'editor',text:'before'}]}});
  const frame=p.frameLocator('iframe'),editor=frame.locator('section textarea');
  await editor.fill('keep this draft');
  for(const [method,text] of [['tool-result','Invalid reviseBlock index'],['tool-cancelled','Cancelled']]){
    await p.evaluate(({method,text})=>send({method:'ui/notifications/'+method,params:{isError:true,content:[{type:'text',text}]}}),{method,text});
    await frame.getByRole('alert').filter({hasText:text}).waitFor();
    assert.equal(await editor.inputValue(),'keep this draft');
  }
  assert.deepEqual(errors,[]);console.log('PASS sorting, filtered drafts, charts, 8 layouts and failed/cancelled MCP revisions');
 }finally{await b.close()}
})();
