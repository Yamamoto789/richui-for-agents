import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const decision=JSON.parse(readFileSync(new URL('../examples/decision.en.json',import.meta.url)));
for(const extended of [false,true])test(extended?'extended views without connectors':'presentation-only MCP',()=>{
  const input=[['tools/list',{}],['resources/read',{uri:'ui://rich-ui/view-v1.html'}],
    ['tools/call',{name:'rich_ui_render',arguments:decision}]]
    .map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',method,params,id})).join('\n');
  const run=spawnSync(process.execPath,['integrations/install.mjs',...extended?['--extended']:[]],{input,encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  const [list,page,call]=run.stdout.trim().split('\n').map(l=>JSON.parse(l).result);
  assert.deepEqual(list.tools.map(t=>t.name),['rich_ui_render']);
  const tool=list.tools[0];
  assert.equal(tool.inputSchema.properties.blocks.items.properties.type.enum.length,extended?33:31);
  assert.equal(page.contents[0].text.includes('navigator.geolocation'),extended);
  if(extended)assert.deepEqual(call.structuredContent.view,decision);
  else{
    assert.doesNotMatch(JSON.stringify(tool),/quotes|hotel|equity|criteria|formats|comparison|decision/);
    assert.equal(call.isError,true);
  }
});

test('a standalone core can start and render without any extension files',t=>{
  const tmp=mkdtempSync(join(tmpdir(),'richui-core-'));
  t.after(()=>rmSync(tmp,{recursive:true,force:true}));
  for(const file of ['LICENSE','scripts/server.mjs','scripts/targets.mjs','scripts/spec.mjs','scripts/render.mjs','scripts/ui.js','scripts/ui.css']){
    cpSync(new URL('../skills/rich-ui/'+file,import.meta.url),join(tmp,file));
  }
  const view={title:'Test run',blocks:[{type:'table',columns:['Suite'],rows:[['Core']]}]};
  const request={jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'rich_ui_render',arguments:view}};
  const run=spawnSync(process.execPath,['scripts/server.mjs'],{cwd:tmp,input:JSON.stringify(request),encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  assert.deepEqual(JSON.parse(run.stdout).result.structuredContent.view,view);
});

test('render revisions require a complete valid view and an in-range index',()=>{
  const view={title:'Quarter',blocks:[{type:'bar',labels:['A'],values:[10]}]};
  const input=[0,-1,1,0.5,'0'].map((reviseBlock,id)=>JSON.stringify({
    jsonrpc:'2.0',id,method:'tools/call',params:{name:'rich_ui_render',arguments:{...view,reviseBlock}}
  })).join('\n')+'\n';
  const run=spawnSync(process.execPath,['skills/rich-ui/scripts/server.mjs'],{input,encoding:'utf8'});
  const [valid,...bad]=run.stdout.trim().split('\n').map(l=>JSON.parse(l).result);
  assert.deepEqual(valid.structuredContent,{view,reviseBlock:0});
  assert.equal(bad.length,4);
  for(const result of bad)assert.equal(result.isError,true);
});
