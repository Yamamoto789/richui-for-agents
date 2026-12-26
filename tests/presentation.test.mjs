import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createAdapter} from '../provider-tools.mjs';
import {presentationGuide} from '../skills/rich-ui/scripts/spec.mjs';

const input=['initialize','server/discover','tools/list','tools/call'].map((method,id)=>JSON.stringify({method,id,jsonrpc:'2.0',
  params:id===1?{_meta:{'io.modelcontextprotocol/protocolVersion':'2026-07-28','io.modelcontextprotocol/clientCapabilities':{}}}:
    id===3?{name:'rich_ui_render',arguments:{title:'QA',blocks:[{type:'bar',labels:['A'],values:[1]}]}}:{}
})).join('\n')+'\n';
function run(t,args=[],env={},config,server='integrations/install.mjs'){
  const home=mkdtempSync(join(tmpdir(),'Rich UI modes '));
  t.after(()=>rmSync(home,{recursive:true,force:true}));
  if(config!==undefined){
    mkdirSync(join(home,'.richui'));
    writeFileSync(join(home,'.richui/config.json'),config);
  }
  return spawnSync(process.execPath,[server,...args],{encoding:'utf8',input,timeout:7000,env:{HOME:home,USERPROFILE:home,PATH:'',...env}});
}
function check(r,mode){
  assert.equal(r.status,0,r.stderr);
  const [init,discover,list,call]=r.stdout.trim().split('\n').map(l=>JSON.parse(l).result);
  const text=list.tools[0].description;
  assert.ok(text.startsWith(presentationGuide(mode)));
  assert.equal(init.instructions,text);
  assert.equal(discover.instructions,text);
  assert.equal(call.structuredContent.view.title,'QA');
  return text;
}
for(const mode of ['auto','rich','minimal','explicit'])test('MCP and four adapters agree on '+mode,t=>{
  const text=check(run(t,['--presentation',mode]),mode);
  const adapter=createAdapter({presentation:mode});
  const {responses,chat,claude,gemini}=adapter.tools;
  for(const tool of [responses[0],chat[0].function,claude[0],gemini[0].functionDeclarations[0]])assert.equal(tool.description,text);
  assert.equal(adapter.instructions,presentationGuide(mode));
  assert.match(text,/requested format/);
});
test('default, saved setting, environment and CLI in increasing priority',t=>{
  const saved='{"presentation":"explicit","unknown":"PRIVATE_VALUE"}';
  const env={RICHUI_PRESENTATION:'minimal'};
  assert.match(check(run(t),'auto'),/Proactively/);
  assert.doesNotMatch(check(run(t,[],{},saved),'explicit'),/PRIVATE_VALUE/);
  check(run(t,[],env,saved),'minimal');
  check(run(t,['--extended','--presentation=rich','--antigravity'],env,saved),'rich');
  check(run(t,[],{},'{malformed'),'explicit');
});
test('invalid modes cannot become tool instructions',t=>{
  for(const args of [['--presentation'],['--presentation='],['--presentation','constructor'],['--presentation=rich','--presentation=auto']]){
    assert.notEqual(run(t,args).status,0);
    assert.notEqual(run(t,args,{},undefined,'skills/rich-ui/scripts/server.mjs').status,0);
  }
  assert.notEqual(run(t,[],{RICHUI_PRESENTATION:'nope'}).status,0);
  assert.throws(()=>createAdapter({presentation:'toString'}));
});

import {evaluate,cases} from '../eval/presentation.mjs';
test('evaluation separates false calls, format, component quality and cost',async()=>{
  const fixture=async({prompt})=>({called:true,blocks:['table'],tokens:30,formatOK:prompt!==cases[0][1]});
  const result=await evaluate(fixture,'auto');
  assert.equal(result.triggerRate,1);
  assert.equal(result.falsePositiveRate,1);
  assert.ok(result.componentRate<1&&result.formatRate<1);
  assert.equal(result.meanTokens,30);
  assert.equal(result.results.length,cases.length);
  const direct=await evaluate(fixture,'explicit');
  assert.deepEqual(direct.results.filter(r=>r.expected).map(r=>r.id),['direct']);
});
