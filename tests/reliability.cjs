// Optional Playwright checks. No network, live account or persistent profile.
const assert=require('node:assert/strict');
require('./browser/run.cjs')('reliability',async b=>{
 const {render}=await import('../skills/rich-ui/scripts/render.mjs');
  const p=await b.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3000);
  const {figures}=await import('../examples/illustrations.mjs');
  const {aral,photo}=figures('en');
  for(const width of [320,390,728])for(const doc of [aral,photo]){
    await p.setViewportSize({width,height:900});
    await p.goto('about:blank');await p.setContent(render(doc,{target:'t3'}));
    await p.locator('.illustrations').first().waitFor();
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
      [...document.querySelectorAll('.landmarks')].every(n=>n.scrollWidth<=n.clientWidth+1)));
  }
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
   assert.deepEqual(await heads.allTextContents(),['Region','Growth','Revenue']);
   await heads.nth(1).click();assert.deepEqual(await order(),['A','B','E','D','C']);
   assert.deepEqual(await heads.allTextContents(),['Region','Growth ↑','Revenue']);
   await heads.nth(1).click();assert.deepEqual(await order(),['D','E','B','A','C']);
   assert.deepEqual(await heads.allTextContents(),['Region','Growth ↓','Revenue']);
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
  // A measured T3 frame must fit every row, the fork and join, and the final note.
  const {deliverToHost}=await import('../provider-tools.mjs');
  const shipment={title:'出貨驗收',locale:'zh-Hant',theme:'engineering',footnote:'以上為模擬資料。',blocks:[
    {type:'table',columns:['批次','品項','件數'],rows:Array.from({length:11},(_,i)=>['B'+(i+1),'樣品',String(i+2)])},
    {type:'process',nodes:['訂單','備貨','核對','合併','包裝','出貨'].map(label=>({label})),
      edges:[['訂單','備貨'],['訂單','核對'],['備貨','合併'],['核對','合併'],['合併','包裝'],['包裝','出貨']].map(([from,to])=>({from,to}))}
  ]};
  for(const width of [320,360,390,430,728]){
    await p.setViewportSize({width,height:844});
    let frames=0;
    const result=await deliverToHost(shipment,{
      capabilities:{width,supportsFollowUp:false},
      async html_preview({html}){
        await p.goto('about:blank');await p.setContent(html);
        await p.locator('footer').waitFor();
        return {contentHeight:await p.evaluate(()=>document.documentElement.scrollHeight)};
      },
      async html_render({html,height}){
        frames++;
        await p.goto('about:blank');
        await p.setContent('<body style="margin:0"><iframe style="display:block;border:0;width:100%" height="'+height+'"></iframe><p>After</p>');
        await p.locator('iframe').evaluate((f,html)=>{f.srcdoc=html},html);
        return {htmlRender:{attachmentId:'test',height}};
      }
    });
    assert.equal(result.status,'displayed');assert.equal(frames,1);
    const frame=p.frameLocator('iframe');
    await frame.locator('footer').waitFor();
    assert.equal(await frame.locator('[data-kind=table] tbody tr:visible').count(),11);
    assert.equal(await frame.locator('.pipeStop:visible').count(),6);
    assert.equal(await frame.locator('.playground:visible').count(),0);
    assert(await frame.locator('[data-kind=table] .scroll').evaluate(n=>n.scrollHeight<=n.clientHeight+1));
    const fits=()=>p.locator('iframe').evaluate(f=>{
      const d=f.contentDocument;
      return d.documentElement.scrollWidth<=f.clientWidth&&d.documentElement.scrollHeight<=f.clientHeight&&
        d.querySelector('footer').getBoundingClientRect().bottom<=f.clientHeight&&
        f.nextElementSibling.getBoundingClientRect().top>=f.getBoundingClientRect().bottom;
    });
    assert(await fits(),'Frame overflow at '+width);
    const stops=frame.locator('.pipeStop'),search=frame.locator('input[type=search]');
    for(const i of [2,1,3,4,5,0]){
      await stops.nth(i).click();
      assert.equal(await frame.locator('.pipeTitle').innerText(),shipment.blocks[1].nodes[i].label);
      assert(await fits(),'Clipped after selecting node '+i+' at '+width);
    }
    await search.fill('B11');
    assert.equal(await frame.locator('tbody tr:visible').count(),1);
    await search.fill('');
    await stops.nth(3).click();
    assert.equal(await frame.locator('tbody tr:visible').count(),11);
    assert(await fits(),'Clipped after clearing search and selecting the join at '+width);
    await frame.locator('.revisions button').first().click();
    assert(await fits(),'Clipped after undo at '+width);
    await frame.locator('.revisions button').nth(1).click();
    assert.equal(await search.inputValue(),'');
    assert(await fits(),'Clipped after redo at '+width);
    console.log('PASS full T3 frame',width,await p.locator('iframe').getAttribute('height'));
  }
  // A tall inline answer should scroll with the conversation, including its source note.
  const tableView={title:'開發進度',theme:'consulting',locale:'zh-Hant',footnote:'註：合併數不代表工時或功能數。',blocks:[
    ...view.blocks.slice(1,3),
    {type:'table',columns:['成員或帳號','已合併 PR','可核對的進度'],rows:Array.from({length:5},(_,i)=>['帳號 '+i,String(i),'首用、記憶編輯、Windows 發版、Today 後端'])}
  ]};
  for(const width of [390,728]){
    await p.goto('about:blank');
    await p.setContent('<iframe style="border:0;width:'+width+'px"></iframe>');
    await p.evaluate(({html,view})=>{
      const f=document.querySelector('iframe');
      window.send=payload=>f.contentWindow.postMessage({jsonrpc:'2.0',...payload},'*');
      onmessage=({data:m})=>{
        if(m.method==='ui/initialize')send({id:m.id,result:{protocolVersion:m.params.protocolVersion,hostContext:{displayMode:'inline'}}});
        if(m.method==='ui/notifications/initialized')send({method:'ui/notifications/tool-result',params:{structuredContent:{view}}});
        if(m.method==='ui/notifications/size-changed')f.height=String(m.params.height);
      };
      f.srcdoc=html;
    },{html:render(),view:tableView});
    const fits=()=>{
      const f=document.querySelector('iframe'),d=f.contentDocument,foot=d.querySelector('footer');
      return foot&&+f.height>780&&foot.getBoundingClientRect().bottom<=+f.height&&d.documentElement.scrollHeight<=+f.height;
    };
    await p.waitForFunction(fits);
    const grid=p.frameLocator('iframe').locator('[data-kind=table]');
    assert.equal(await grid.locator('tbody tr:visible').count(),5);
    assert(await grid.locator('.scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
    const before=await p.locator('iframe').evaluate(f=>+f.height);
    await grid.locator('input[type=search]').fill('帳號 2');
    await p.waitForFunction(h=>+document.querySelector('iframe').height<h,before);
    await grid.locator('input[type=search]').fill('');
    await p.waitForFunction(fits);
    await p.evaluate(()=>send({method:'ui/notifications/host-context-changed',params:{containerDimensions:{maxHeight:420}}}));
    await p.waitForFunction(()=>+document.querySelector('iframe').height===420);
    await p.evaluate(()=>send({method:'ui/notifications/host-context-changed',params:{containerDimensions:{}}}));
    await p.waitForFunction(fits);
    console.log('PASS inline fit',width,before);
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
});
