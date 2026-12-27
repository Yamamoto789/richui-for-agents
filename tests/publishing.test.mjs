import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));
const pkg=read('package.json'),registry=read('server.json');
test('registry metadata matches npm package and installers',()=>{
  assert.equal(pkg.mcpName,registry.name);
  assert.equal(registry.name, "io.github."+new URL(registry.repository.url).pathname.slice(1));
  assert.equal(pkg.name,registry.packages[0].identifier);
  assert.equal(registry.packages[0].transport.type,'stdio');
  for(const entry of [registry,registry.packages[0],read('integrations/claude/manifest.json'),read('integrations/antigravity/plugin.json')]){
    assert.equal(entry.version,pkg.version);
  }
});
test('npm executable starts a clean stdio session by default',()=>{
  const bin=fileURLToPath(new URL('../'+pkg.bin[pkg.name],import.meta.url));
  const input=['initialize','tools/list'].map((method,id)=>JSON.stringify({jsonrpc:'2.0',method,id,params:{}})).join('\n')+'\n';
  const proc=spawnSync(process.execPath,[bin],{input,encoding:'utf8',timeout:5000});
  assert.equal(proc.status,0,proc.stderr);
  const [init,list]=proc.stdout.trim().split('\n').map(line=>JSON.parse(line).result);
  assert.equal(init.serverInfo.version,pkg.version);
  assert.deepEqual(list.tools.map(t=>t.name),['rich_ui_render']);
});

test('installed runtime renders without PATH, Python or a working network',()=>{
  const bin=fileURLToPath(new URL('../integrations/install.mjs',import.meta.url));
  const call=(name,args,id)=>JSON.stringify({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}});
  const input=[
    call('rich_ui_prices',{source:'yfinance',symbol:'AAPL'},1),
    call('rich_ui_render',{title:'Offline',blocks:[{type:'bar',labels:['A'],values:[42]}]},2)
  ].join('\n')+'\n';
  const run=spawnSync(process.execPath,[bin,'--market'],{input,encoding:'utf8',
    env:{PATH:'',RICHUI_PYTHON:bin+'.missing'},timeout:8000});
  assert.equal(run.status,0,run.stderr);
  // Slow extension calls can answer after a later local request.
  const replies=run.stdout.trim().split('\n').map(line=>JSON.parse(line)).sort((a,b)=>a.id-b.id);
  assert.deepEqual(replies.map(r=>r.id),[1,2]);
  const [missing,render]=replies.map(r=>r.result);
  assert.equal(missing.isError,true);
  assert.equal(render.structuredContent.view.title,'Offline');
});

import {mkdtempSync,rmSync,writeFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('isolated CLI installers include Binance and reuse unchanged plugin snapshots',{skip:process.platform==='win32'},t=>{
  const home=mkdtempSync(join(tmpdir(),'Rich UI installers '));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  const bin=fileURLToPath(new URL('../integrations/install.mjs',import.meta.url));
  for(const cli of ['claude','agy'])writeFileSync(join(home,cli),'#!/bin/sh\nprintf "%s\\n" "$@"\n',{mode:0o700});
  const install=name=>spawnSync(process.execPath,[bin,'install',name],{encoding:'utf8',env:{PATH:home,HOME:home}});
  const result=install('claude-code');
  assert.equal(result.status,0,result.stderr);
  const base=join(home,'.local/share/richui-for-agents');
  const adapter='scripts/extensions/binance.mjs';
  assert.ok(readFileSync(join(base,pkg.version,adapter)).length);
  for(let i=0;i<2;i++){
    const r=install('antigravity');
    assert.equal(r.status,0,r.stderr);
    assert.match(r.stdout,/validate[\s\S]+install/);
  }
  const dir=join(base,'antigravity');
  assert.deepEqual(readdirSync(dir),[pkg.version]);
  const file=join(dir,pkg.version,'skills/rich-ui',adapter);
  writeFileSync(file,'custom');
  assert.notEqual(install('antigravity').status,0);
  assert.equal(readFileSync(file,'utf8'),'custom');
});
