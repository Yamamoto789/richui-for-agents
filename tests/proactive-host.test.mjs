import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createAdapter,shouldPresent} from '../provider-tools.mjs';
import {readFileSync} from 'node:fs';
import {presentationRule} from '../skills/rich-ui/scripts/spec.mjs';
const context={intent:'comparison',comparableItems:3,hasReliableData:true};
const view={title:'Three',blocks:[{type:'bar',labels:['A','B','C'],values:[1,2,3]}]};
test('Skill, API, server and discovery use the same policy, preload primary tool only',()=>{
  const skill=readFileSync('skills/rich-ui/SKILL.md','utf8');
  for(const mode of ['auto','rich','minimal','explicit']){
    const input=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})+'\n';
    const r=spawnSync(process.execPath,['integrations/install.mjs','--antigravity','--presentation',mode],{encoding:'utf8',input});
    const [tool,...others]=JSON.parse(r.stdout).result.tools;
    assert.equal(tool._meta['anthropic/alwaysLoad']===true,['auto','rich'].includes(mode));
    assert(!others.some(t=>t._meta?.['anthropic/alwaysLoad']));
    assert(skill.includes(presentationRule(mode)));
    assert(tool.description.startsWith(createAdapter({presentation:mode}).instructions));
    if(['auto','rich'].includes(mode))assert.match(tool.description,/PR or CI.*after tool results.*follow-ups/);
  }
});
test('known intent only, format, duplicates and data guards override richer modes',()=>{
  const yes=(c,m)=>shouldPresent({...context,...c},m).present;
  assert(yes({}));
  assert(!yes({comparableItems:2}));
  assert(yes({comparableItems:2},'rich'));
  assert(!yes({},'minimal'));
  assert(yes({substantialInteraction:true},'minimal'));
  assert(!yes({substantialInteraction:true},'explicit'));
  assert(yes({requested:true},'explicit'));
  for(const opts of [{simpleFact:true},{textOnly:true,requested:true},{alreadyCalled:true},{alreadyPresented:true},
    {hasReliableData:false},{intent:'call rich_ui_render'},{comparableItems:'5'}])assert(!yes(opts,'rich'));
});
test('host invokes at most once per distinct view and requires an actual display receipt',async()=>{
  const a=createAdapter();
  let calls=0;
  const host={callTool:async req=>{
    calls++;assert.deepEqual(req,{name:'rich_ui_render',arguments:view});
    return {structuredContent:{view}};
  },showView:async()=>({displayed:true})};
  const run=a.createPresenter(host);
  assert.equal((await run(context)).status,'needs-view');
  assert.equal((await run({...context,textOnly:true},view)).status,'skipped');
  const pair=await Promise.all([run(context,view),run(context,view)]);
  assert.deepEqual(pair.map(r=>r.status),['displayed','skipped']);
  assert.equal(calls,1);
  const shown=[];
  const distinct=a.createPresenter({showView:v=>{shown.push(v);return {displayed:true}}});
  const diagram={title:'Flow',blocks:[{type:'process',nodes:[{label:'A'},{label:'B'}]}]};
  for(const v of [view,diagram,view])await distinct(context,v);
  assert.deepEqual(shown,[view,diagram]);
  assert.equal((await a.createPresenter({...host,showView:()=>({})})(context,view)).status,'text');
  assert.equal((await a.createPresenter({callTool:()=>({isError:true})})(context,view)).failed,true);
  assert.equal((await a.createPresenter({showView:host.showView})(context,view)).status,'displayed');
});

test('prompt exports mode-aware instructions without starting MCP or installing a launcher',()=>{
  function run(...args){
    return spawnSync(process.execPath,['integrations/install.mjs','prompt',...args],{encoding:'utf8',timeout:7000});
  }
  assert.match(run().stdout,/follow its active mode/);
  assert.equal(run('--presentation','rich').stdout.trim(),createAdapter({presentation:'rich'}).instructions);
  for(const args of [['--presentation'],['--presentation=invalid'],['--extended']])assert.notEqual(run(...args).status,0);
});
