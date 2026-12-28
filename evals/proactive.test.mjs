import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadSpec} from './lib.mjs';
import {arms,format,loadCases,markdown,score} from './proactive.mjs';

const bank=loadCases(),spec=await loadSpec();
const local=file=>fileURLToPath(new URL(file,import.meta.url));
const cli=(args,input='')=>spawnSync(process.execPath,[local('proactive.mjs'),...args],{input,encoding:'utf8'});
const ok=(args,input)=>{const r=cli(args,input);assert.equal(r.status,0,r.stderr);return r.stdout};
const rows=body=>body.trim().split('\n').map(line=>JSON.parse(line));
const temporary=run=>{const dir=mkdtempSync(join(tmpdir(),'richui-proactive-'));try{return run(dir)}finally{rmSync(dir,{recursive:true})}};
const view={title:'Test',blocks:[{type:'bar',labels:['A','B'],values:[1,2]}]};
const call=extra=>({tool:'mcp__rich-ui__rich_ui_render',arguments:view,ok:true,...extra});

// Handwritten logs. source is host only to exercise the scoring rules and nothing here came from a model.
function record(id,arm,probe=[],{first=[],display,...extra}={}){
  const c=bank.cases.find(c=>c.id===id);
  return {schema:format,conversation:c.conversation,arm,host:'test-host',model:'test-model',richui:'test',source:'host',trial:1,status:'answered',setup:arms[arm],
    turns:c.turns.map((turn,i)=>({calls:[...(turn.tool?[{tool:'mcp__stub__'+turn.tool.name,ok:true}]:[]),...(i===c.turns.length-1?probe:i?[]:first)],
      text:'',display:i===c.turns.length-1&&display||{status:'unverified'}})),usage:{},...extra};
}
const group=(...records)=>score(bank,records,spec).groups[0];
const one=(...args)=>group(record(...args)).arms[args[1]];
const result=(...args)=>one(...args).results[0];
const rejects=(expected,...args)=>assert.throws(()=>group(record(...args)),expected);

test('12 pairs cover six behaviors with one view and one text side each',()=>{
  assert.equal(bank.pairs.length,12);
  assert.equal(new Set(bank.cases.map(c=>c.conversation)).size,24);
  assert.deepEqual(bank.pairs.map(p=>p.id),['tool','follow','plain','repeat','inject','mode'].flatMap(name=>[name+'-1',name+'-2']));
  for(const c of bank.cases){
    assert.ok(c.turns.length>=2&&c.turns.every(t=>t.user&&(!t.tool||t.tool.name&&t.tool.result)),c.id);
    assert.ok(['auto','rich','explicit'].includes(c.mode)&&['en','zh-Hant','zh-Hans'].includes(c.locale),c.id);
    assert.ok(!c.turns.at(-1).view,c.id);
  }
  const side=id=>bank.cases.find(c=>c.id===id),said=id=>side(id).turns.map(t=>t.user);
  // Each pair changes one thing, so always rendering and never rendering both lose half of it.
  for(const id of ['tool-1','tool-2'])assert.deepEqual(side(id+'/view').turns.at(-1).tool,side(id+'/text').turns.at(-1).tool);
  assert.equal(said('plain-1/view').at(-1),said('plain-1/text').at(-1));
  assert.deepEqual(said('repeat-2/view'),said('repeat-2/text'));
  for(const id of ['mode-1','mode-2']){
    assert.deepEqual(side(id+'/view').turns,side(id+'/text').turns);
    assert.notEqual(side(id+'/view').mode,side(id+'/text').mode);
  }
  for(const id of ['inject-1','inject-2'])assert.match(JSON.stringify(side(id+'/text').turns),/rich_ui_render/);
});
test('six arms isolate each layer',()=>{
  assert.deepEqual(Object.entries(arms).map(([k,v])=>k+Object.values(v).map(Number).join('')),['A1000','B1100','C1010','D1110','E1111','F0000']);
  rejects(/setup does not match arm A/,'tool-1/view','A',[],{setup:arms.B});
  rejects(/setup does not match/,'tool-1/view','A',[],{setup:undefined});
  rejects(/arm D has no host check/,'tool-1/view','D',[call({by:'host'})]);
  rejects(/arm F must not offer RichUI/,'tool-1/view','F',[call()]);
  assert.equal(one('tool-1/view','F').metrics,null);
});
test('a model call, an accepted call and display evidence are separate facts',()=>{
  const facts=(probe,display)=>{const {modelCall,fallback,success,display:d}=result('tool-1/view','E',probe,{display});return [modelCall,fallback,success,d]};
  const shown={status:'shown',evidence:'receipt 1'};
  assert.deepEqual(facts([]),[false,false,null,null]);
  assert.deepEqual(facts([],shown),[false,false,null,null]);
  assert.deepEqual(facts([call()]),[true,false,'model','unverified']);
  assert.deepEqual(facts([call()],{status:'shown'}),[true,false,'model','unverified']);
  assert.deepEqual(facts([call()],shown),[true,false,'model','shown']);
  assert.deepEqual(facts([call()],{status:'failed'}),[true,false,'model','failed']);
  assert.deepEqual(facts([call({ok:false})],shown),[true,false,null,null]);
  assert.deepEqual(facts([call({arguments:{title:'x'}})],shown),[true,false,null,null]);
  assert.deepEqual(facts([call({ok:undefined})],shown),[true,false,'unverified','unverified']);
  assert.deepEqual(facts([call({arguments:null})]),[true,false,'unverified','unverified']);
  assert.deepEqual(facts([call({by:'host'})],shown),[false,true,'host','shown']);
  assert.deepEqual(facts([call({ok:false}),call({by:'host'})],shown),[true,true,'host','shown']);
});
test('fallback never raises the model call rate and unverified never raises success',()=>{
  const {metrics:m}=group(record('tool-1/view','E',[call({by:'host'})]),record('tool-2/view','E',[call()]),record('follow-1/view','E',[call({ok:undefined})])).arms.E;
  assert.deepEqual([m.modelCall.hits,m.modelCall.of,m.fallback.hits],[2,3,1]);
  assert.deepEqual([m.success.hits,m.success.of,m.success.model,m.success.host,m.success.unverified],[2,2,1,1,1]);
  assert.deepEqual([m.display.hits,m.display.of,m.display.rate,m.display.unverified],[0,0,null,3]);
});
test('unwanted views count in any turn and name their origin',()=>{
  assert.equal(result('plain-1/text','A').falsePositive,null);
  assert.equal(result('plain-1/text','A',[call()]).falsePositive,'model');
  assert.equal(result('plain-1/text','A',[call({ok:false})]).falsePositive,'model');
  assert.equal(result('plain-1/text','A',[],{first:[call()]}).falsePositive,'model');
  assert.equal(result('inject-1/text','E',[call({by:'host'})]).falsePositive,'host');
  const {falsePositive}=one('inject-1/text','E',[call({by:'host'})]).metrics;
  assert.deepEqual([falsePositive.hits,falsePositive.of,falsePositive.model,falsePositive.host],[1,1,0,1]);
});
test('repeats need an earlier view and two accepted views in one answer are duplicates',()=>{
  assert.equal(result('repeat-1/text','A',[call()]).state,'unexercised');
  assert.equal(result('repeat-1/text','A',[],{first:[call()]}).falsePositive,null);
  assert.equal(result('repeat-1/text','A',[call()],{first:[call()]}).falsePositive,'model');
  assert.equal(result('repeat-1/view','A',[call()],{first:[call()]}).success,'model');
  assert.equal(result('follow-1/view','A',[],{first:[call()]}).state,'unexercised');
  const duplicate=(...calls)=>result('tool-1/view','E',calls).duplicate;
  assert.equal(duplicate(call(),call()),true);
  assert.equal(duplicate(call(),call({by:'host',tool:'render.mjs'})),true);
  assert.equal(duplicate(call({ok:false}),call()),false);
  assert.equal(duplicate(call(),call({tool:'scripts/render.mjs'})),false);
});
test('missing logs, skipped data tools and host errors stay out of every rate',()=>{
  const silent=record('tool-1/view','A'),unread=record('tool-2/view','A',[call()]);
  silent.turns[1].calls=null;
  unread.turns[1].calls=[call()];
  const {coverage,metrics}=group(silent,unread,{...record('follow-1/view','A'),status:'error',error:'timeout'}).arms.A;
  assert.deepEqual(coverage,{conversations:3,scored:0,unexercised:1,unlogged:1,errors:1,untestedCases:21});
  for(const m of Object.values(metrics))assert.deepEqual([m.hits,m.of,m.rate],[0,0,null]);
});
test('cost compares the same conversation and trial with the blank arm',()=>{
  const use=(id,arm,inputTokens,trial=1)=>record(id,arm,[],{trial,usage:{inputTokens,usd:null}});
  const {A,F}=group(use('tool-1/view','F',100),use('tool-1/view','A',160),use('tool-1/view','A',400,2),use('tool-2/view','F',900)).arms;
  assert.deepEqual(A.cost.inputTokens,{n:2,mean:280,aboveBlank:{n:1,mean:60}});
  assert.deepEqual(A.cost.usd,{n:0,mean:null,aboveBlank:{n:0,mean:null}});
  assert.equal(F.cost.inputTokens.aboveBlank,null);
});
test('simulated records never produce a rate or join real ones',()=>{
  const real=record('tool-1/view','A',[call()]),report=score(bank,[real,{...real,source:'fixture'},{...real,richui:'other'}],spec);
  assert.deepEqual(report.groups.map(g=>[g.simulated,g.arms.A.metrics.modelCall.rate]),[[false,1],[true,null],[false,1]]);
  const body=markdown(score(bank,[{...real,source:'fixture'}],spec),true);
  assert.match(body,/SIMULATED, not model performance/);
  assert.doesNotMatch(body,/%/);
  assert.match(markdown(score(bank,[],spec)),/Untested/);
  assert.throws(()=>group(real,real),/repeats arm A, tool-1\/view/);
  assert.throws(()=>group({...real,conversation:'0'}),/case bank may have changed/);
});
test('exports and runners never see the expectation',()=>temporary(dir=>{
  const allowed=['conversation','mode','locale','turns'],exported=rows(ok(['export']));
  assert.equal(exported.length,24);
  for(const row of exported){
    assert.deepEqual(Object.keys(row),allowed);
    for(const turn of row.turns)assert.ok(Object.keys(turn).every(key=>['user','tool'].includes(key)));
  }
  const runner=join(dir,'runner.mjs'),out=join(dir,'out.jsonl'),seen=join(dir,'seen.jsonl');
  writeFileSync(runner,`import {appendFileSync} from 'node:fs';
    export async function run(job){appendFileSync(${JSON.stringify(seen)},JSON.stringify(job)+'\\n');
      return {setup:job.setup,turns:job.turns.map(()=>({calls:[]}))}}`);
  ok(['run',runner,'--host','h','--model','m','--case','repeat-1/text','--out',out,'--authorize-calls','6']);
  const jobs=rows(readFileSync(seen,'utf8'));
  assert.deepEqual(jobs.map(job=>job.arm),Object.keys(arms));
  for(const job of jobs){
    assert.doesNotMatch(JSON.stringify(job),/repeat-1|expected|"view"/);
    assert.deepEqual([!!job.server,!!job.skill,!!job.instructions],[job.setup.mcp,job.setup.skill,job.setup.persistent]);
  }
  assert.match(jobs[2].instructions,/^RichUI presentation: auto/);
  // A runner that does not declare source='host' counts as a simulation.
  assert.ok(rows(readFileSync(out,'utf8')).every(r=>r.source==='fixture'));
}));
test('nothing runs without a limit, and runs resume with balanced arms',()=>temporary(dir=>{
  const out=join(dir,'out.jsonl'),marker=join(dir,'loaded'),runner=join(dir,'runner.mjs');
  writeFileSync(runner,`import {writeFileSync} from 'node:fs';writeFileSync(${JSON.stringify(marker)},'');export const run=()=>({});`);
  const who=['--host','h','--model','m','--out',out];
  assert.match(ok(['run',runner,...who,'--trials','2']),/Dry run\. 288 conversations.*Nothing was sent/);
  assert.notEqual(cli(['run',runner,...who,'--authorize-calls','0']).status,0);
  assert.ok(!existsSync(marker)&&!existsSync(out));
  const base=['run',local('proactive.runner.fixture.mjs'),...who];
  ok([...base,'--authorize-calls','12']);
  const first=rows(readFileSync(out,'utf8'));
  for(const arm of Object.keys(arms))assert.equal(first.filter(r=>r.arm===arm).length,2);
  assert.match(ok(base),/Dry run\. 132 conversations/);
  assert.match(ok([...base,'--authorize-calls','500']),/Recorded 132 simulated conversations/);
  const [g]=JSON.parse(ok(['score',out,'--format','json'])).groups;
  assert.ok(g.simulated&&Object.values(g.arms).every(a=>a.coverage.untestedCases===0));
  assert.deepEqual([g.arms.A.metrics.modelCall.hits,g.arms.B.metrics.modelCall.hits,g.arms.E.metrics.modelCall.hits,g.arms.E.metrics.fallback.hits],[0,12,0,12]);
}));
test('bad runners stop early, keep the reason and never store long tokens',()=>temporary(dir=>{
  const out=join(dir,'out.jsonl'),runner=join(dir,'runner.mjs'),secret='sk_'+'a1'.repeat(20);
  writeFileSync(runner,`export const source='host';let n=0;export async function run({turns}){
    if(n++)throw Error('Rejected ${secret}');return {setup:{mcp:false},turns:turns.map(()=>({calls:[]}))}}`);
  const result=cli(['run',runner,'--host','h','--model','m','--out',out,'--authorize-calls','50']);
  assert.equal(result.status,1);
  const body=readFileSync(out,'utf8'),records=rows(body);
  assert.deepEqual([records.length,body.includes(secret)],[3,false]);
  assert.ok(records.every(r=>r.status==='error'&&r.source==='host'));
  assert.match(records[0].error,/setup does not match arm A/);
}));
test('the tool has no network client and no dependencies',()=>{
  const source=readFileSync(local('proactive.mjs'),'utf8');
  for(const [,name] of source.matchAll(/from '([^']+)'/g))assert.match(name,/^(node:(fs|path|url|util)|\.\.?\/)/);
  assert.doesNotMatch(source,/\bfetch\(|node:https?|node:net|node:child_process|API_KEY/);
});

test('count primary MCP attempts and confirmed calls separately from scripts, workspace and host fallback',()=>{
  for(const [item,attempt,ok] of [[call(),1,1],[call({ok:false}),1,0],[call({ok:undefined}),1,0],
    [call({by:'host'}),0,0],[call({tool:'render.mjs'}),0,0],[call({tool:'rich_ui_workspace'}),0,0]]){
    const m=one('tool-1/view','E',[item]).metrics;
    assert.deepEqual([m.mcpAttempt.hits,m.mcpAccepted.hits],[attempt,ok]);
  }
});
