import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {validate,summary} from '../skills/rich-ui/scripts/spec.mjs';
import {render} from '../skills/rich-ui/scripts/render.mjs';

const sample=JSON.parse(readFileSync(new URL('../examples/report.json',import.meta.url)));
const path=file=>fileURLToPath(new URL('../skills/rich-ui/scripts/'+file,import.meta.url));
const view=(...blocks)=>({title:'示範',blocks});
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const gallery={type:'gallery',items:[{title:'A',image:png}]};
test('all block types including zeros, negatives and aligned Unicode labels',()=>{
  for(const doc of [sample,view(gallery,{type:'table',columns:['欄'],rows:[['12'],['3']]},
    {type:'map',items:[{title:'原點',lat:0,lon:0}]},{type:'editor',text:'Draft'},
    {type:'cards',items:[{title:'Today',value:'24 °C'}]},{type:'sources',items:[{title:'MCP',url:'https://modelcontextprotocol.io'}]},
    {type:'line',labels:['A','B'],values:[0,-1.13]})]){
    assert.equal(validate(doc),doc);
    assert.ok(summary(doc).includes(doc.title));
    assert.ok(!summary(doc).includes('data:image'));
    assert.equal(JSON.parse(render(doc).split('id="rich-data">')[1].split('</script>')[0]).title,doc.title);
  }
});
test('reject malformed data with an actionable error',()=>{
  for(const data of [
    {type:'bar',values:[0],labels:['a','b']},{type:'line',values:[1],labels:['x']},
    {type:'table',columns:['A','B'],rows:[['1']]},
    {type:'map',items:[{title:'A',lat:90.01,lon:0}]},
    {type:'form',fields:[{type:'choice',label:'When'}]},
    {type:'form',fields:[{type:'text',label:'a'},{type:'text',label:'a'}]},
    {type:'gallery',items:[{title:'A',image:'logo.png'}]},
    {type:'editor',text:' '},{type:'cards',items:[{title:'A',url:'file:///missing'}]},
    {type:'sources',items:[{title:'A',url:'http://example.org'}]},
    {type:'bar',labels:['A'],values:[Infinity]},{type:'editor',text:'Hi',script:'x'}
  ])assert.throws(()=>validate(view(data)),/blocks/);
  assert.throws(()=>validate(view({type:'table',columns:['A','B','C'],rows:Array(500).fill(Array(3).fill('測'.repeat(500)))})),/640 KB/);
});
test('render user content exclusively as JSON with no extra script or remote assets',()=>{
  const doc=view({type:'editor',text:'文字 </script> <i>樣本</i> & "Q" $&'});
  const html=render(doc);
  assert.equal((html.match(/<\/script>/g)||[]).length,2);
  assert.deepEqual(JSON.parse(html.split('id="rich-data">')[1].split('</script>')[0]),doc);
  assert.doesNotMatch(html,/<script src=|<link rel=|<i>樣本/);
  assert.equal(JSON.parse(render().split('id="rich-data">')[1].split('</script>')[0]),null);
});
test('offline CLI works from a foreign directory and rejects path components',()=>{
  const run=(args,data)=>spawnSync(process.execPath,[path('render.mjs'),...args],{input:JSON.stringify(data),cwd:'/',encoding:'utf8'});
  assert.equal(run([],sample).stdout,render(sample));
  const bad=run(['--images','/'],view({type:'gallery',items:[{title:'image',image:'../missing.png'}]}));
  assert.notEqual(bad.status,0);assert.match(bad.stderr,/filename/);
});
test('MCP discovery, call, resource, error recovery and no stale results',()=>{
  const query=(method,params={})=>({jsonrpc:'2.0',method,params});
  const tool='rich_ui_render',uri='ui://rich-ui/view-v1.html';
  const meta={'io.modelcontextprotocol/protocolVersion':'2026-07-28','io.modelcontextprotocol/clientInfo':{name:'test',version:'1'},'io.modelcontextprotocol/clientCapabilities':{}};
  const qs=[query('initialize',{protocolVersion:'2025-06-18'}),query('tools/list'),
    query('resources/list'),query('resources/read',{uri}),
    query('tools/call',{name:tool,arguments:sample}),
    query('tools/call',{name:tool,arguments:{}}),query('resources/read',{uri:'unknown'}),
    query('server/discover',{_meta:meta}),query('tools/call',{name:tool,arguments:sample,_meta:meta}),
    query('ping'),query('unknown'),query('tools/list',{_meta:{'io.modelcontextprotocol/protocolVersion':'unknown'}})];
  const input=['{',JSON.stringify(query('notifications/initialized')),...qs.map((q,id)=>JSON.stringify({...q,id}))].join('\r\n');
  const run=spawnSync(process.execPath,[path('server.mjs')],{input,cwd:'/',encoding:'utf8'});
  assert.equal(run.status,0);assert.equal(run.stderr,'');
  const [parseError,...results]=run.stdout.trim().split('\n').map(s=>JSON.parse(s));
  assert.equal(parseError.error.code,-32700);
  assert.deepEqual(results.map(r=>r.id),qs.map((_,i)=>i));
  assert.equal(results[0].result.protocolVersion,'2025-06-18');
  const current=results[1].result.tools[0]._meta.ui.resourceUri;
  assert.match(current,/^ui:\/\/rich-ui\/view-[a-f0-9]{16}\.html$/);
  assert.equal(results[2].result.resources[0].uri,current);
  assert.equal(results[3].result.contents[0].uri,uri);
  assert.equal(results[3].result.contents[0].text,render());
  assert.deepEqual(results[4].result.structuredContent.view,sample);
  assert.equal(results[5].result.isError,true);
  assert.equal(results[5].result.structuredContent,undefined);
  assert.equal(results[6].error.code,-32002);
  assert.ok(results[7].result.supportedVersions.includes('2026-07-28'));
  assert.equal(results[8].result.resultType,'complete');
  assert.deepEqual(results[9].result,{});
  assert.equal(results[10].error.code,-32601);
  assert.equal(results[11].error.code,-32022);
});
test('sessionless clients get discovery hints and per-request validation',()=>{
  const meta={'io.modelcontextprotocol/protocolVersion':'2026-07-28','io.modelcontextprotocol/clientCapabilities':{}};
  const requests=['server/discover','tools/list','resources/list','resources/templates/list','resources/read','ping','resources/read','tools/list','server/discover'];
  const input=requests.map((method,id)=>JSON.stringify({jsonrpc:'2.0',method,id,params:{
    _meta:id===8?undefined:id===7?{'io.modelcontextprotocol/protocolVersion':'2026-07-28'}:meta,
    ...(method==='resources/read'?{uri:id===4?'ui://rich-ui/view-v1.html':'unknown'}:{})
  }})).join('\n');
  const run=spawnSync(process.execPath,[path('server.mjs')],{input,encoding:'utf8'});
  assert.equal(run.status,0);
  const replies=run.stdout.trim().split('\n').map(row=>JSON.parse(row));
  for(const {result} of replies.slice(0,5)){
    assert.equal(result._meta['io.modelcontextprotocol/serverInfo'].name,'rich-ui');
    assert.equal(result.ttlMs,0);assert.equal(result.cacheScope,'private');
  }
  assert.equal(replies[5].result.ttlMs,undefined);
  assert.deepEqual(replies.slice(6).map(r=>r.error.code),[-32602,-32602,-32602]);
});
test('Antigravity plugin advertises distinct inline and workspace routes, including manual launch',()=>{
  const requests=[['tools/list',{}],...[{}, {view:sample}, {view:null}, {unknown:true}].map(args=>['tools/call',{name:'rich_ui_workspace',arguments:args}])];
  const input=requests.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n';
  const run=spawnSync(process.execPath,[path('server.mjs'),'--antigravity'],{input,encoding:'utf8'});
  assert.equal(run.status,0);
  const [list,manual,custom,invalid,other]=run.stdout.trim().split('\n').map(line=>JSON.parse(line).result);
  const [inline,panel]=list.tools;
  assert.equal(inline._meta['com.google.antigravity/ui'],undefined);
  assert.deepEqual(panel._meta['com.google.antigravity/ui'].entrypoints.map(x=>x.type),['aux_pane','global']);
  assert.equal(panel._meta.ui.resourceUri,inline._meta.ui.resourceUri);
  assert.match(manual.content[0].text,/USD/);
  assert.deepEqual(custom.structuredContent.view,sample);
  assert.ok(invalid.isError&&other.isError);
});

test('standalone reports restrict network access and retain embedded content',()=>{
  const html=render(view({type:'editor',text:'Offline'}));
  const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1].split('; ');
  for(const rule of ["default-src 'none'","connect-src 'none'","base-uri 'none'","form-action 'none'","img-src data:"])assert.ok(policy.includes(rule));
  assert.ok(html.indexOf('Content-Security-Policy')<html.indexOf('<script'));
  assert.match(html,/Offline/);
  assert.doesNotMatch(render(),/http-equiv="Content-Security-Policy"/);
});

test('MCP App URI identifies the exact renderer and changes with extension content',()=>{
  const pages=[[],['--extended']].map(flags=>{
    const request=(method,params={})=>{
      const input=JSON.stringify({jsonrpc:'2.0',id:1,method,params})+'\n';
      const result=spawnSync(process.execPath,[path('server.mjs'),...flags],{input,encoding:'utf8'});
      return JSON.parse(result.stdout).result;
    };
    const uri=request('tools/list').tools[0]._meta.ui.resourceUri;
    const [page]=request('resources/read',{uri}).contents;
    assert.equal(page.uri,uri);
    assert.equal(page.text,render(undefined,{extended:!!flags.length}));
    assert.equal(uri,'ui://rich-ui/view-'+createHash('sha256').update(page.text).digest('hex').slice(0,16)+'.html');
    return uri;
  });
  assert.notEqual(...pages);
});
