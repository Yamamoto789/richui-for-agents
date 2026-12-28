import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkBank,loadBank,loadSpec,numbersIn,parseRows,prescreen,quotas,score} from './lib.mjs';
import {fixture,selfTest} from './selftest.mjs';

const bank=loadBank(),spec=await loadSpec();
const local=file=>fileURLToPath(new URL(file,import.meta.url));
const cli=(args,input='')=>spawnSync(process.execPath,[local('cli.mjs'),...args],{input,encoding:'utf8'});
const ok=(args,input)=>{const r=cli(args,input);assert.equal(r.status,0,r.stderr);return r.stdout};
const rows=body=>body.trim().split('\n').map(line=>JSON.parse(line));
const temporary=run=>{const dir=mkdtempSync(join(tmpdir(),'richui-evals-'));try{return run(dir)}finally{rmSync(dir,{recursive:true})}};
const who=['--host','test-host','--model','test-model'];

test('100 cases match the quotas, languages and validator',()=>{
  const report=checkBank(bank,spec);
  assert.deepEqual(report.errors,[]);
  assert.equal(report.total,100);
  assert.deepEqual(report.domains,quotas);
  for(const n of Object.values(report.locales))assert.ok(n>=25);
  assert.ok(report.kinds.missing>=10&&report.kinds.counter>=10);
});
test('the bank check notices broken expectations',()=>{
  const broken=change=>{
    const cases=structuredClone(bank.cases);change(cases);
    return checkBank({cases},spec).errors.join('\n');
  };
  assert.match(broken(c=>c.pop()),/no-trigger: expected 10 cases, found 9/);
  assert.match(broken(c=>{c[1].id=c[0].id}),/duplicate id/);
  assert.match(broken(c=>{c[0].facts.push(987)}),/987 is not in the prompt/);
  assert.match(broken(c=>{c[0].reference.blocks[0].cuts=[2,10]}),/invalid reference/);
  assert.match(broken(c=>{c[0].accept=['pie']}),/unknown component pie/);
  assert.match(broken(c=>{c[12].reference.blocks[0].nodes[1].inputs.push(0)}),/reference contains 0/);
});
for(const result of selfTest(bank,spec))test('scoring: '+result.name,()=>assert.ok(result.ok,result.detail));

test('numbers survive separators, full-width digits and percent scaling',()=>{
  assert.deepEqual(numbersIn('8,420 steps, １２％, 24,000.5'),[8420,12,24000.5]);
  const c={prompt:'12% and 1,200',facts:[12,1200]};
  assert.deepEqual(prescreen(c,{title:'x',blocks:[{type:'bar',labels:['a','b'],values:[.12,1200]}]}),{missing:[],suspicious:[],notInPrompt:[]});
});
test('response files accept arrays, envelopes, single objects and JSONL',()=>{
  for(const body of ['[{"a":1}]','{"responses":[{"a":1}]}','{"a":1}','\uFEFF{"a":1}\n','\n{"a":1}\n\n'])assert.deepEqual(parseRows(body),[{a:1}]);
  assert.deepEqual(parseRows(''),[]);
  assert.equal(parseRows('{"a":1}\r\n{"a":2}\r\n').length,2);
  assert.throws(()=>parseRows('{"a":1}\n{oops','file'),/file:2 is not valid JSON/);
  assert.throws(()=>parseRows('[1]'),/JSON objects/);
});
test('exports never leak expectations unless asked',()=>{
  const prompts=rows(ok(['export']));
  assert.equal(prompts.length,100);
  for(const row of prompts)assert.deepEqual(Object.keys(row),['case','promptId','locale','prompt']);
  assert.ok(rows(ok(['export','--key'])).every(row=>row.review));
  assert.equal(rows(ok(['export','--per-domain','2'])).length,14);
  assert.ok(JSON.parse(ok(['export','--locale','zh-Hans','--domain','finance','--format','json'])).every(row=>row.case.startsWith('fin-')&&row.locale==='zh-Hans'));
  assert.doesNotMatch(ok(['export','--format','md']),/Review:|Accept:/);
  assert.match(cli(['export','--domain','sport']).stderr,/--domain must be one of/);
});
test('a blank template scores as untested',()=>{
  const blank=ok(['template',...who]);
  assert.equal(rows(blank).length,100);
  const report=JSON.parse(ok(['score','-','--format','json'],blank));
  assert.equal(report.groups[0].coverage.untested,100);
  for(const metric of Object.values(report.groups[0].metrics))assert.equal(metric.rate,null);
  assert.doesNotMatch(ok(['score','-'],blank),/%/);
  assert.match(ok(['score','-']),/Untested/);
  assert.match(cli(['template','--host','x']).stderr,/--model is required/);
});
test('the bundled fixture keeps each state apart and carries its label',()=>{
  const file=local('examples/responses.fixture.jsonl');
  const [group]=JSON.parse(ok(['score',file,'--format','json'])).groups,m=group.metrics;
  assert.ok(group.fixture);
  assert.deepEqual(group.coverage,{cases:100,tested:7,errorOnly:1,untested:92,answers:7});
  assert.deepEqual([m.trigger.pass,m.trigger.fail,m.restraint.pass,m.restraint.fail],[4,1,1,1]);
  assert.deepEqual([m.component.fail,m.firstJson.fail,group.recoveredAfterRetry],[1,1,1]);
  assert.deepEqual([m.display.pass,m.display.fail,m.display.unknown],[2,1,2]);
  assert.deepEqual([m.data.pass,m.data.fail,m.data.unknown],[3,1,3]);
  const text=ok(['score',file,'--details']);
  assert.match(text,/FIXTURE DATA, not model performance/);
  assert.match(text,/avoid funnel/);
});
test('review worksheet and separate review file',()=>temporary(dir=>{
  const answers=join(dir,'answers.jsonl'),reviews=join(dir,'reviews.jsonl');
  const c=bank.cases.find(x=>x.id==='biz-13');
  writeFileSync(answers,JSON.stringify(fixture(c,{text:'# not a heading'})));
  const sheet=ok(['review',answers]);
  assert.match(sheet,/480 units/);
  assert.match(sheet,/^ {4}# not a heading$/m);
  const [row]=rows(ok(['review',answers,'--format','jsonl']));
  writeFileSync(reviews,JSON.stringify(row));
  const metrics=()=>JSON.parse(ok(['score',answers,'--reviews',reviews,'--format','json'])).groups[0].metrics;
  assert.equal(metrics().data.rate,null);
  row.review={by:'Reviewer A',data:'correct',gaps:'handled'};
  row.display={status:'shown',evidence:'screenshot.png'};
  writeFileSync(reviews,JSON.stringify(row));
  assert.deepEqual([metrics().data.pass,metrics().gaps.pass,metrics().display.pass],[1,1,1]);
  row.case='biz-01';writeFileSync(reviews,JSON.stringify(row));
  assert.match(cli(['score',answers,'--reviews',reviews]).stderr,/does not match an answered record/);
}));
test('nothing is sent or loaded without an explicit call limit',()=>temporary(dir=>{
  const out=join(dir,'out.jsonl'),marker=join(dir,'loaded'),runner=join(dir,'runner.mjs');
  writeFileSync(runner,`import {writeFileSync} from 'node:fs';writeFileSync(${JSON.stringify(marker)},'');export const run=()=>({calls:[]});`);
  const base=['run',runner,...who,'--out',out];
  assert.match(ok(base),/Dry run\. 100 of 100.*Nothing was sent/);
  assert.ok(!existsSync(marker)&&!existsSync(out));
  for(const value of ['0','-1','yes'])assert.notEqual(cli([...base,'--authorize-calls='+value]).status,0);
  assert.ok(!existsSync(marker));
  ok([...base,'--authorize-calls','2']);
  assert.equal(rows(readFileSync(out,'utf8')).length,2);
}));
test('runs respect the limit, resume and label fixtures',()=>temporary(dir=>{
  const out=join(dir,'out.jsonl'),base=['run',local('examples/runner.fixture.mjs'),...who,'--domain','team','--out',out];
  ok([...base,'--authorize-calls','3']);
  assert.match(ok(base),/7 of 10 cases are pending/);
  ok([...base,'--authorize-calls','50']);
  const records=rows(readFileSync(out,'utf8'));
  assert.equal(new Set(records.map(r=>r.case)).size,10);
  assert.ok(records.every(r=>r.source==='fixture'));
  assert.equal(score(bank,records,spec).groups[0].coverage.tested,10);
}));
test('failing runners stop early and never store long tokens',()=>temporary(dir=>{
  const out=join(dir,'out.jsonl'),runner=join(dir,'runner.mjs'),secret='sk_'+'a1'.repeat(20);
  writeFileSync(runner,`export async function run(){throw Error('Rejected ${secret}')}`);
  const result=cli(['run',runner,...who,'--out',out,'--authorize-calls','100']);
  assert.equal(result.status,1);
  const body=readFileSync(out,'utf8');
  assert.equal(rows(body).length,3);
  assert.ok(!body.includes(secret)&&rows(body).every(r=>r.status==='error'));
}));
test('output files are never overwritten by accident',()=>temporary(dir=>{
  const out=join(dir,'template.jsonl'),args=['template',...who,'--out',out];
  ok(args);
  assert.match(cli(args).stderr,/exists/);
  ok([...args,'--force']);
}));
test('the tool has no network client and no dependencies',()=>{
  for(const file of ['lib.mjs','cli.mjs','selftest.mjs']){
    const source=readFileSync(local(file),'utf8');
    for(const [,name] of source.matchAll(/from '([^']+)'/g))assert.match(name,/^(node:(crypto|fs|path|url|util)|\.\/)/);
    assert.doesNotMatch(source,/\bfetch\(|node:https?|node:net|node:child_process|API_KEY/);
  }
});
