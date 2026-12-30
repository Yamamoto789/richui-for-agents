import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {render} from '../skills/rich-ui/scripts/render.mjs';
import {createAdapter,deliverToHost as deliverAny} from '../provider-tools.mjs';
import {describe,inputSchema} from '../skills/rich-ui/scripts/spec.mjs';

test('T3 delivery uses content height and preserves the complete validated view',()=>{
  const input=readFileSync(new URL('../examples/research.json',import.meta.url));
  const view=JSON.parse(input);
  const page=execFileSync(process.execPath,['skills/rich-ui/scripts/render.mjs','--t3'],{input,encoding:'utf8'});
  assert.equal(page,execFileSync(process.execPath,['integrations/install.mjs','render','--t3'],{input,encoding:'utf8'}));
  assert.equal(page,render(view,{target:'t3'}));
  assert.equal(page,createAdapter({target:'t3'}).present(view).html);
  assert.deepEqual(JSON.parse(page.split('id="rich-data">')[1].split('</script>')[0]),view);
  for(const html of [page,render(view),render()]){
    const css=html.split('<style>')[1].split('</style>')[0];
    assert.doesNotMatch(css,/\d(?:[lsd]?vh|vb|vmin|vmax)\b/i);
    assert.match(css,/max-height:360px/);
  }
  assert.match(page,/html,body,#rich-ui\{background:transparent;border:0;height:auto/);
  assert.doesNotMatch(render(view),/html,body,#rich-ui/);
  assert.match(describe(inputSchema),/html_preview.*html_render/);
  assert.throws(()=>render(view,{target:'custom'}));
});

const view={title:'Sample',locale:'en',blocks:[{type:'line',labels:['One','Two'],values:[1,2]}]};
const {deliverToHost}=createAdapter();
test('T3 measures and renders identical HTML, requiring a real receipt',async()=>{
  for(const [contentHeight,expected] of [[37,80],[327.2,328],[1999.2,2000],[2000,2000]]){
    const calls=[];
    const result=await deliverToHost({structuredContent:{view}},{
      html_preview({html}){
        calls.push(html);
        return {content:[{type:'text',text:JSON.stringify({contentHeight})}]};
      },
      html_render({height,html,title}){
        calls.push([height,html,title]);
        return {structuredContent:{htmlRender:{attachmentId:'id'}}};
      }
    });
    assert.deepEqual(result,{status:'displayed',route:'t3',attachmentId:'id'});
    assert.deepEqual(calls,[render(view,{target:'t3'}),[expected,calls[0],view.title]]);
  }
});
test('capability selection prioritizes existing or native UI, then T3, sandbox, file, text',async()=>{
  const calls=[];
  const host={showView(v){calls.push(v);return {displayed:true}},html_preview(){calls.push('preview')},
    showHtml(){calls.push('sandbox');return {displayed:true}},saveHtml(){calls.push('save');return {path:'report.html'}}};
  assert.equal((await deliverToHost(view,{...host,displayed:true})).status,'already-displayed');
  assert.equal((await deliverToHost(view,host)).route,'native');
  delete host.showView;
  assert.equal((await deliverToHost(view,host)).route,'html');
  delete host.showHtml;
  assert.equal((await deliverToHost(view,host)).status,'saved');
  assert.deepEqual(calls,[view,'sandbox','save']);
  assert.match((await deliverToHost(view)).text,/Sample/);
});
test('failed or unconfirmed delivery never counts as displayed or retries inline',async()=>{
  let renders=0;
  for(const preview of [{isError:true,contentHeight:10},{contentHeight:0},{contentHeight:Infinity},{contentHeight:42,consoleMessages:[{level:'error'}]},{content:[]},{contentHeight:350}]){
    const result=await deliverToHost(view,{
      html_preview:()=>preview,html_render(){renders++;return {htmlRender:{}}},showHtml(){renders++},
      saveHtml:()=>{throw Error('private')}
    });
    assert.equal(result.status,'text');
    assert.doesNotMatch(result.text,/private/);
  }
  assert.equal(renders,1);
  await assert.rejects(deliverToHost({isError:true,structuredContent:{view}}));
  await assert.rejects(deliverToHost({...view,script:'bad'},{displayed:true}));
  const result=await deliverToHost(view,{showView:()=>{throw Error()},saveHtml:()=>({path:'report.html'})});
  assert.deepEqual(result,{status:'saved',path:'report.html'});
});

test('general delivery accepts extensions while configured adapters enforce their schema',async()=>{
  const decision=JSON.parse(readFileSync(new URL('../examples/decision.en.json',import.meta.url)));
  const input={structuredContent:{view:decision}};
  await assert.rejects(deliverToHost(input));
  const host={showHtml:()=>({structuredContent:{displayed:true}})};
  assert.equal((await deliverAny(input,host)).status,'displayed');
  assert.match(createAdapter({target:'t3'}).tools.responses[0].description,/html_preview/);
});
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
test('MCP images are already resolved and still validated',async()=>{
  const adapter=createAdapter({images:{diagram:{kind:'generated',data:png}},delivery:'structured'});
  const structuredContent=adapter.present({...view,blocks:[{type:'gallery',items:[{title:'Sketch',image:'diagram'}]}]});
  assert.equal((await adapter.deliverToHost({structuredContent})).status,'text');
  structuredContent.view.blocks[0].items[0].image='invalid';
  await assert.rejects(adapter.deliverToHost({structuredContent}));
});

test('host policies restrict HTML even when callbacks exist, without suppressing native output',async()=>{
  for(const capabilities of [{javascript:false},{inlineHtml:false}]){
    let count=0;
    const host={capabilities,html_preview(){count++},html_render(){count++},showHtml(){count++}};
    assert.equal((await deliverToHost(view,host)).status,'text');
    assert.equal(count,0);
    host.showView=()=>({displayed:true});
    assert.equal((await deliverToHost(view,host)).route,'native');
  }
});
test('host appearance constraints stay out of standalone exports and cannot inject CSS',async()=>{
  const pages=[];
  const host={capabilities:{theme:'dark',supportsFollowUp:false,viewportHeightUnits:false},
    showHtml(page){pages.push(page)},saveHtml(page){pages.push(page);return {path:'report.html'}}};
  const result=await deliverToHost(view,host);
  assert.equal(result.status,'saved');
  assert.match(pages[0].html,/color-scheme:dark!important/);
  assert.match(pages[0].html,/html,body,#rich-ui/);
  assert.match(pages[0].html,/"interaction":"minimal"/);
  assert.equal(pages[1].html,render(view));
  assert.equal(render(view,{scheme:'</style>bad'}),render(view));
});

test('T3 measures the actual panel width and passes the entire report height to the host',async()=>{
  for(const width of [390,728,undefined,-1]){
    const result=await deliverToHost(view,{
      capabilities:{width},
      html_preview(options){
        assert.equal(options.width,width>0?width:320);
        return {contentHeight:1250.5};
      },
      html_render({height}){
        assert.equal(height,1251);
        return {htmlRender:{attachmentId:'full'}};
      }
    });
    assert.equal(result.attachmentId,'full');
  }
});

test('T3 measures separate sections before showing them in order, retaining sources and the original theme',async()=>{
  const doc={...view,footnote:'Survey',blocks:[view.blocks[0],{type:'table',columns:['Item'],rows:[['A'],['B']]}]};
  const measured=[],shown=[];
  const host={
    html_preview({html}){
      const data=JSON.parse(html.match(/id="rich-data">([^<]+)/)[1]);
      measured.push(html);
      return {contentHeight:data.blocks.length===2?2380:1120.1};
    },
    html_render({html,height}){
      assert.equal(measured.length,3);
      shown.push(html);
      assert.equal(height,1121);
      return {htmlRender:{attachmentId:'id'+shown.length}};
    }
  };
  const result=await deliverToHost(doc,host);
  assert.deepEqual(result,{status:'displayed',route:'t3',attachmentId:'id1',attachmentIds:['id1','id2']});
  assert.deepEqual(shown,measured.slice(1));
  assert.deepEqual(shown,doc.blocks.map(block=>render({...doc,theme:'consulting',blocks:[block]},{target:'t3'})));
  let calls=0;
  const failed=await deliverToHost(doc,{...host,html_render(){return ++calls===1?{htmlRender:{attachmentId:'ok'}}:{}}});
  assert.equal(failed.status,'text');
  assert.equal(calls,2);
});

test('T3 keeps linked charts and perspective switches together, respecting a single-frame host',async()=>{
  for(const [file,count,multipleViews] of [['markets',4,true],['strategy',3,true],['research',8,false]]){
    const doc=JSON.parse(readFileSync(new URL('../examples/'+file+(file==='research'?'':'.en')+'.json',import.meta.url)));
    doc.blocks=doc.blocks.slice(0,count);
    let previews=0,renders=0;
    const result=await deliverAny(doc,{
      capabilities:{multipleViews},
      html_preview(){previews++;return {contentHeight:2400}},
      html_render(){renders++;return {htmlRender:{attachmentId:'one'}}}
    });
    assert.equal(previews,1);assert.equal(renders,0);
    assert.equal(result.status,'text');
    assert.equal(result.attachmentId,undefined);
  }
});

test('native T3 app receipts suppress HTML for the same call, including the proactive path',async()=>{
  const t3McpApp={tool:'rich_ui_render',server:'rich-ui',attachmentId:'app-id'};
  const result={structuredContent:{view}};
  const output={t3McpApp,result};
  const calls=[];
  const host={html_preview(){calls.push('preview');return {contentHeight:280}},
    html_render(){calls.push('render');return {htmlRender:{attachmentId:'fallback'}}}};
  for(const payload of [output,{output},{...result,t3McpApp}]){
    assert.deepEqual(await deliverToHost(payload,host),{status:'already-displayed',attachmentId:'app-id'});
  }
  const present=createAdapter().createPresenter({...host,callTool:async()=>output});
  const context={requested:true,hasReliableData:true};
  assert.equal((await present(context,view)).status,'already-displayed');
  assert.equal((await present(context,view)).reason,'duplicate');
  await assert.rejects(deliverToHost({...output,result:{...result,isError:true}},host));
  await assert.rejects(deliverToHost({...output,result:{structuredContent:{view:{}}}},host));
  assert.deepEqual(calls,[]);
  for(const receipt of [undefined,{...t3McpApp,attachmentId:'  '},{...t3McpApp,tool:'other'}]){
    assert.equal((await deliverToHost({t3McpApp:receipt,result},host)).attachmentId,'fallback');
  }
  assert.equal((await deliverToHost({structuredContent:{view,t3McpApp}},host)).attachmentId,'fallback');
  assert.deepEqual(calls,Array(4).fill(['preview','render']).flat());
  assert.match(describe(inputSchema,'rich'),/t3McpApp\.attachmentId/);
});

test('T3 HTML mode has exactly one route for each chart, other clients retain native Apps',async()=>{
  const view={title:'Example',blocks:[{type:'bar',labels:['A','B','C'],values:[405.6,267.8,225.6],unit:' ms'}]};
  for(const mode of ['html','native']){
    const input=[['initialize',{clientInfo:{name:'T3 Code'}}],['tools/list',{}],['tools/call',{name:'rich_ui_render',arguments:view}]]
      .map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n';
    const [init,tools,result]=execFileSync(process.execPath,['skills/rich-ui/scripts/server.mjs'],{encoding:'utf8',input,
      env:{...process.env,RICHUI_T3_DELIVERY:mode,RICHUI_PRESENTATION:'rich'}}).trim().split('\n').map(s=>JSON.parse(s).result);
    const tool=tools.tools[0],native=mode==='native';
    assert.equal(tool.description,init.instructions);
    assert(Buffer.byteLength(tool.description)<=2048);
    for(const uri of [tool._meta.ui?.resourceUri,tool._meta['ui/resourceUri']])assert.equal(!!uri,native);
    assert.deepEqual(result.structuredContent.view,view);
    const output=native?{result,t3McpApp:{tool:tool.name,attachmentId:'first'}}:{result};
    let previews=0,renders=0;
    await deliverToHost({output},{html_preview(){previews++;return {contentHeight:400}},
      html_render(){renders++;return {htmlRender:{attachmentId:'second'}}}});
    assert.equal(previews,Number(!native));
    assert.equal(Number(native)+renders,1);
  }
});

test('T3 auto delivery never replays an unacknowledged native chart or table',async()=>{
  const capabilities={extensions:{'io.modelcontextprotocol/ui':{mimeTypes:['text/html;profile=mcp-app']}}};
  for(const block of [{type:'bar',labels:['A','B','C'],values:[405.6,267.8,225.6],unit:' ms'},
    {type:'table',columns:['Framework','ms'],rows:[['A','405.6'],['B','267.8'],['C','225.6']]}]){
    const doc={title:'Benchmark',blocks:[block]};
    for(const apps of [false,true]){
      const input=[['initialize',{clientInfo:{name:'T3 Code'},capabilities:apps?capabilities:{}}],
        ['tools/list',{}],['tools/call',{name:'rich_ui_render',arguments:doc}]]
        .map(([method,params],i)=>JSON.stringify({jsonrpc:'2.0',id:i,method,params})).join('\n')+'\n';
      const [init,list,result]=execFileSync(process.execPath,['skills/rich-ui/scripts/server.mjs'],{encoding:'utf8',input,
        env:{...process.env,RICHUI_T3_DELIVERY:'',RICHUI_PRESENTATION:'rich'}}).trim().split('\n').map(s=>JSON.parse(s).result);
      assert.equal(list.tools[0].description,init.instructions);
      assert(Buffer.byteLength(init.instructions)<=2048);
      const meta=list.tools[0]._meta;
      assert.equal(!!meta.ui?.resourceUri,apps);
      assert.equal(!!meta['ui/resourceUri'],apps);
      assert.deepEqual(result.structuredContent.view,doc);
      let renders=0,previews=0;
      const callbacks={html_preview(){previews++;return {contentHeight:280}},
        html_render(){renders++;return {htmlRender:{attachmentId:'chart'}}}};
      const outcome=await deliverToHost(result,callbacks);
      if(apps){
        assert.equal(outcome.status,'text');
        assert.equal(outcome.reason,'unconfirmed');
        assert.equal((await deliverToHost(result,{...callbacks,displayed:true})).status,'already-displayed');
        assert.equal((await deliverToHost({result,t3McpApp:{tool:'rich_ui_render',attachmentId:'native'}},callbacks)).attachmentId,'native');
      }else assert.equal(outcome.attachmentId,'chart');
      assert.equal(previews,Number(!apps));
      assert.equal(renders+Number(apps),1);
    }
  }
});

test('sessionless MCP chooses a route per request, even without initialize or discovery',async()=>{
  const apps={extensions:{'io.modelcontextprotocol/ui':{mimeTypes:['text/html;profile=mcp-app']}}};
  const cases=[['T3 Code',apps,'native'],['T3-Code',{},'html'],['Other',{},undefined],['T3 Code',apps,'native']];
  const input=cases.flatMap(([client,caps],i)=>['tools/list','tools/call'].map((method,j)=>JSON.stringify({
    jsonrpc:'2.0',id:i*2+j,method,params:{_meta:{'io.modelcontextprotocol/protocolVersion':'2026-07-28',
      'io.modelcontextprotocol/clientInfo':{name:client,version:'1'},
      'io.modelcontextprotocol/clientCapabilities':caps},...(j?{name:'rich_ui_render',arguments:view}:{})}
  }))).join('\n')+'\n';
  const results=execFileSync(process.execPath,['skills/rich-ui/scripts/server.mjs'],{input,encoding:'utf8',
    env:{...process.env,RICHUI_T3_DELIVERY:'',RICHUI_HOST:''}}).trim().split('\n').map(line=>JSON.parse(line).result);
  for(const [i,[,,route]] of cases.entries()){
    const tool=results[2*i].tools[0],result=results[2*i+1];
    assert.equal(!!tool._meta.ui?.resourceUri,route!=='html');
    assert.equal(!!tool._meta['ui/resourceUri'],route!=='html');
    assert.equal(result._meta['io.github.yamamoto789/t3Delivery'],route);
    assert.deepEqual(result.structuredContent.view,view);
    if(!route)continue;
    const {content,structuredContent}=result;
    let renders=0;
    const r=await createAdapter({target:'t3'}).deliverToHost({content,structuredContent},{
      html_preview:()=>({contentHeight:230}),html_render(){renders++;return {htmlRender:{attachmentId:'one'}}}
    });
    assert.equal(renders,Number(route==='html'));
    assert.equal(r.status,route==='html'?'displayed':'text');
  }
});

test('T3 proxy hides the native receipt and all metadata, never infer that a second copy is needed',async()=>{
  const wrapped={content:[{type:'text',text:'Sample'}],structuredContent:{view}};
  let calls=0;
  const host={html_preview(){calls++;return {contentHeight:300}},html_render(){calls++;return {htmlRender:{attachmentId:'two'}}}};
  const adapter=createAdapter({target:'t3'});
  assert.equal((await deliverToHost(wrapped,host)).reason,'unconfirmed');
  const outcome=await adapter.deliverToHost(wrapped,host);
  assert.equal(outcome.status,'text');
  assert.equal(outcome.reason,'unconfirmed');
  assert.equal(calls,0);
  assert.equal((await adapter.deliverToHost(view,host)).status,'displayed');
  assert.equal(calls,2);
});

test('explicit HTML delivery stays measured when both native and HTML callbacks exist',async()=>{
  const calls=[];
  const host={
    showView(){calls.push('native');return {displayed:true}},
    html_preview({width}){calls.push(width);return {contentHeight:927.2}},
    html_render({height}){calls.push(height);return {htmlRender:{attachmentId:'measured',height}}}
  };
  const input={_meta:{'io.github.yamamoto789/t3Delivery':'html'},structuredContent:{view}};
  assert.equal((await deliverToHost(input,host)).route,'t3');
  assert.equal((await deliverToHost(input,{...host,displayed:true})).status,'already-displayed');
  assert.equal((await deliverToHost(input,{...host,capabilities:{inlineHtml:false}})).status,'text');
  assert.equal((await deliverToHost(input,{...host,html_preview:undefined,showHtml:host.showView})).status,'text');
  assert.deepEqual(calls,[320,928]);
});

test('the full table is measured in order before displaying any of its row ranges',async()=>{
  const rows=Array.from({length:17},(_,i)=>[String(i+1)]);
  const doc={title:'List',footnote:'Source',blocks:[{type:'table',columns:['ID'],rows}]};
  const parts=[],previews=[];
  const host={
    html_preview({html}){
      assert.equal(parts.length,0);
      const data=JSON.parse(html.match(/id="rich-data">([^<]+)/)[1]);
      assert.match(html,/data-full-tables/);
      assert.equal(data.footnote,'Source');
      previews.push(html);
      return {contentHeight:data.blocks[0].rows.length*250};
    },
    html_render({html,height}){
      assert(previews.includes(html));
      assert(height<=2000);
      parts.push(JSON.parse(html.match(/id="rich-data">([^<]+)/)[1]).blocks[0]);
      return {htmlRender:{attachmentId:'part-'+parts.length,height}};
    }
  };
  const result=await deliverToHost(doc,host);
  assert.equal(result.status,'displayed');
  assert.deepEqual(parts.map(b=>b.title),['List · 1–5','List · 6–9','List · 10–17']);
  assert.deepEqual(parts.flatMap(b=>b.rows),rows);
  assert.deepEqual(doc.blocks[0].rows,rows);
});

test('oversize or shortened frames do not count as fully displayed and never get replayed',async()=>{
  let sent=0;
  const host={html_preview:()=>({contentHeight:3500}),html_render(){sent++;return {htmlRender:{attachmentId:'one',height:420}}}};
  assert.equal((await deliverToHost(view,host)).status,'text');
  assert.equal(sent,0);
  host.html_preview=()=>({contentHeight:900});
  assert.equal((await deliverToHost(view,host)).status,'text');
  assert.equal(sent,1);
});
