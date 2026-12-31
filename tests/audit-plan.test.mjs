import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../modules/business/audit.js',import.meta.url),'utf8');
const context=vm.createContext({});
const before=Object.keys(context);
vm.runInContext('"use strict";\n'+source,context);
// Clone out of the vm realm so strict equality compares values, not prototypes.
const audit=b=>structuredClone(context.auditPlan(b));
const freeze=o=>{
  if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}
  return o;
};

const record=(id,origin,change)=>({id,origin,title:'About '+id,kind:'document',date:'2026-06-01',locator:'p. 1',...change});
const cite=(id,stance='supports')=>({id,stance});
const review=(check,citations,change)=>({check,citations,...change});
const block=(records,reviews,change)=>freeze({type:'strategy',checks:[{label:'Trial'}],factors:[],
  audit:{asOf:'2026-06-30',records,reviews},...change});
// One check with one review. Citations default to one support for every record.
const single=(records,change,citations=records.map(r=>cite(r.id)))=>audit(block(records,[review('Trial',citations,change)]));
const row=(...args)=>single(...args).rows[0];
// One support for one record, dated relative to a chosen day.
const aged=(asOf,date,maxAgeDays)=>audit(block([],[],{audit:{asOf,records:[record('a','Shop',{date})],
  reviews:[review('Trial',[cite('a')],maxAgeDays===undefined?{}:{maxAgeDays})]}})).rows[0];

test('The plan embeds as one standalone function',()=>{
  assert.deepEqual(Object.keys(context).filter(key=>!before.includes(key)),['auditPlan']);
  assert.doesNotMatch(source,/`|\\\r?\n|^\s*(?:import|export)\b|Date\.now|new Date\(\)/m);
});

test('Without an audit there is no result',()=>{
  for(const b of [undefined,null,{},[],'strategy',{checks:[{label:'Trial'}]},{audit:undefined},{audit:null}])assert.equal(audit(b),null);
});

test('A clean review reports every field and flags nothing',()=>{
  const r=single([record('a','Shop',{n:40})],{minSample:30,maxAgeDays:90,minOrigins:1});
  assert.deepEqual(r,{
    rows:[{issues:[],cites:[{record:0,origin:0,stance:'supports',age:29,issues:[]}],eligible:1,required:1}],
    origins:[{id:'Shop',records:[0],checks:[0],factors:[]}],flagged:[]
  });
  // Without thresholds neither age nor sample size matters.
  assert.deepEqual(row([record('a','Shop',{date:'1999-01-01'})]).issues,[]);
});

test('Rows follow the check order and a check without citations is missing',()=>{
  const r=audit(block([record('a','Shop')],[review('Staff',[cite('a')]),review('Terms',[],{minOrigins:2})],
    {checks:['Trial','Terms','Staff'].map(label=>({label}))}));
  assert.deepEqual(r.rows.map(x=>x.issues),[['missing','insufficient'],['missing','insufficient'],[]]);
  assert.deepEqual(r.rows.map(x=>[x.eligible,x.required,x.cites.length]),[[0,1,0],[0,2,0],[1,1,1]]);
  assert.deepEqual(r.flagged,[0,1]);
});

test('Ages are whole UTC days across leap days, years and centuries',()=>{
  for(const [asOf,date,age] of [
    ['2024-03-01','2024-02-29',1],['2024-03-01','2024-02-28',2],['2025-03-01','2025-02-28',1],
    ['2025-02-28','2024-02-29',365],['2025-03-01','2024-02-29',366],
    ['2000-03-01','2000-02-28',2],['2100-03-01','2100-02-28',1],
    ['2026-01-01','2025-12-31',1],['2026-06-30','2026-06-30',0]
  ])assert.equal(aged(asOf,date).cites[0].age,age,asOf+' '+date);
});

test('Ages do not depend on the local time zone or daylight saving',()=>{
  const zone=process.env.TZ;
  try{
    for(const TZ of ['Pacific/Kiritimati','America/Los_Angeles','Europe/London','UTC']){
      process.env.TZ=TZ;
      for(const [asOf,date,age] of [['2026-03-30','2026-03-01',29],['2026-11-02','2026-10-24',9],['2024-03-01','2024-02-29',1]]){
        assert.deepEqual([aged(asOf,date,age).cites[0].age,aged(asOf,date,age).issues],[age,[]],TZ+' '+asOf);
      }
    }
  }finally{
    if(zone===undefined)delete process.env.TZ;else process.env.TZ=zone;
  }
});

test('Age limits include the last day and apply across a leap day',()=>{
  assert.deepEqual(aged('2025-02-28','2024-02-29',365).issues,[]);
  assert.deepEqual(aged('2025-03-01','2024-02-29',365).issues,['stale','insufficient']);
  assert.deepEqual(aged('2025-03-01','2024-03-01',365).issues,[]);
  // Zero is a real limit: only the day itself passes.
  assert.deepEqual(aged('2026-06-30','2026-06-30',0).issues,[]);
  assert.deepEqual(aged('2026-06-30','2026-06-29',0).issues,['stale','insufficient']);
});

test('Records dated after the audit are flagged with or without an age limit',()=>{
  for(const max of [undefined,0,365]){
    const r=aged('2024-02-28','2024-02-29',max);
    assert.deepEqual([r.cites[0].age,r.cites[0].issues,r.issues,r.eligible],[-1,['future'],['future','insufficient'],0]);
  }
});

test('Sample limits include the minimum and need a stated sample',()=>{
  const at=n=>row([record('a','Shop',n===undefined?{}:{n})],{minSample:30});
  assert.deepEqual([at(30).issues,at(31).issues],[[],[]]);
  assert.deepEqual([at(29).issues,at(0).issues],[['small','insufficient'],['small','insufficient']]);
  assert.deepEqual([at(undefined).issues,at(undefined).cites[0].issues],[['unsampled','insufficient'],['unsampled']]);
});

test('Samples are never added together, within or across origins',()=>{
  const half=[record('a','Shop',{n:20}),record('b','Shop',{n:20}),record('c','Lab',{n:20})];
  const r=row(half,{minSample:30});
  assert.deepEqual([r.issues,r.eligible],[['duplicate','small','insufficient'],0]);
  assert.deepEqual(r.cites.map(c=>c.issues),[['small'],['small'],['small']]);
});

test('Origin limits count distinct origins, never copies',()=>{
  const copies=[record('a','Shop'),record('b','Shop'),record('c',' Shop ')];
  const one=single(copies,{minOrigins:1}),two=single(copies,{minOrigins:2});
  // A repeat is shown but does not flag the check by itself.
  assert.deepEqual([one.rows[0].issues,one.rows[0].eligible,one.flagged],[['duplicate'],1,[]]);
  assert.deepEqual([two.rows[0].issues,two.rows[0].eligible,two.flagged],[['duplicate','insufficient'],1,[0]]);
  assert.deepEqual(one.origins,[{id:'Shop',records:[0,1,2],checks:[0],factors:[]}]);
  assert.ok(one.rows[0].cites.every(c=>c.origin===0&&!c.issues.length));
  const more=row([...copies,record('d','Lab')],{minOrigins:2});
  assert.deepEqual([more.issues,more.eligible,more.required],[['duplicate'],2,2]);
  assert.deepEqual(row([...copies,record('d','Lab')],{minOrigins:3}).issues,['duplicate','insufficient']);
  // Citing one record twice is the same repeat.
  const twice=row([record('a','Shop')],{},[cite('a'),cite('a')]);
  assert.deepEqual([twice.issues,twice.eligible],[['duplicate'],1]);
});

test('One origin may serve several checks without counting as a repeat',()=>{
  const r=audit(block([record('a','Shop')],[review('Trial',[cite('a')]),review('Terms',[cite('a')])],{checks:[{label:'Trial'},{label:'Terms'}]}));
  assert.deepEqual([r.rows.map(x=>x.issues),r.flagged,r.origins[0].checks],[[[],[]],[],[0,1]]);
});

test('Support next to a challenge is a conflict, even within one origin',()=>{
  const both=[cite('a'),cite('b','challenges')];
  const apart=row([record('a','Shop'),record('b','Lab')],{},both);
  assert.deepEqual([apart.issues,apart.eligible],[['conflict'],1]);
  assert.deepEqual(apart.cites.map(c=>c.stance),['supports','challenges']);
  const same=single([record('a','Shop'),record('b','Shop')],{},both);
  assert.deepEqual([same.rows[0].issues,same.flagged],[['duplicate','conflict'],[0]]);
  // A weak challenge still conflicts. Quality limits never hide a disagreement.
  const weak=row([record('a','Shop',{n:50}),record('b','Lab',{n:1})],{minSample:30},both);
  assert.deepEqual([weak.issues,weak.eligible],[['conflict','small'],1]);
});

test('Challenges alone earn no support',()=>{
  const r=row([record('a','Shop'),record('b','Lab')],{},[cite('a','challenges'),cite('b','challenges')]);
  assert.deepEqual([r.issues,r.eligible],[['challenge','insufficient'],0]);
});

test('Each citation is filtered alone and weak ones stay flagged next to enough good ones',()=>{
  const records=[record('good','Shop',{n:30}),record('old','Lab',{n:90,date:'2025-01-01'}),record('few','Desk',{n:2}),
    record('none','Blog'),record('next','Bank',{n:90,date:'2026-07-01'}),record('worst','Mall',{n:2,date:'2025-01-01'})];
  const r=single(records,{minSample:30,maxAgeDays:90});
  assert.deepEqual(r.rows[0].cites.map(c=>c.issues),[[],['stale'],['small'],['unsampled'],['future'],['stale','small']]);
  assert.deepEqual([r.rows[0].issues,r.rows[0].eligible,r.flagged],[['future','stale','small','unsampled'],1,[0]]);
  // A stale copy does not cancel a valid record from the same origin.
  const pair=row([record('new','Shop'),record('old','Shop',{date:'2025-01-01'})],{maxAgeDays:90});
  assert.deepEqual([pair.issues,pair.eligible],[['duplicate','stale'],1]);
});

test('Limits belong to their own check',()=>{
  const r=audit(block([record('a','Shop',{n:10})],[review('Trial',[cite('a')],{minSample:30}),review('Terms',[cite('a')],{minSample:5})],
    {checks:[{label:'Trial'},{label:'Terms'}]}));
  assert.deepEqual([r.rows.map(x=>x.issues),r.flagged],[[['small','insufficient'],[]],[0]]);
});

test('Origins map back to records, checks and factors, including uncited records',()=>{
  const r=audit(block(
    [record('a','Shop'),record('b','Lab'),record('c','Shop'),record('d','Desk')],
    [review('Staff',[cite('c'),cite('a')]),review('Trial',[cite('b','challenges'),cite('a')])],
    {checks:['Trial','Terms','Staff'].map(label=>({label})),
      factors:[{refs:['Terms']},{refs:['Staff','Trial']},{refs:['Trial']},{refs:['Staff']},{refs:['Nothing']},{refs:[]}]}));
  assert.deepEqual(r.origins,[
    {id:'Shop',records:[0,2],checks:[0,2],factors:[1,2,3]},
    {id:'Lab',records:[1],checks:[0],factors:[1,2]},
    {id:'Desk',records:[3],checks:[],factors:[]}
  ]);
  // Citations keep their own order and point at the same tables.
  assert.deepEqual(r.rows.map(x=>x.cites.map(c=>[c.record,c.origin])),[[[1,1],[0,0]],[],[[2,0],[0,0]]]);
});

test('Unreadable dates, samples and limits never pass',()=>{
  for(const date of [undefined,null,'','2025-02-29','2026-02-30','2026-13-01','2026-6-1','2026-06-01T00:00:00Z',20260601,['2026-06-01']]){
    const r=row([record('a','Shop',{date})]);
    assert.deepEqual([r.cites[0].age,r.issues,r.eligible],[null,['stale','insufficient'],0],String(date));
    assert.deepEqual(aged(date,'2026-06-01').issues,['stale','insufficient'],String(date));
  }
  for(const n of [null,'40',40.5,-1,NaN,Infinity])assert.deepEqual(row([record('a','Shop',{n})],{minSample:1}).issues,['unsampled','insufficient'],String(n));
  const good=[record('a','Shop',{n:40})];
  for(const v of [null,'1',1.5,-1,NaN,Infinity]){
    assert.deepEqual(row(good,{minSample:v}).issues,['unsampled','insufficient'],String(v));
    assert.deepEqual(row(good,{maxAgeDays:v}).issues,['stale','insufficient'],String(v));
    const r=row(good,{minOrigins:v});
    assert.deepEqual([r.issues,r.eligible,r.required],[['insufficient'],1,1],String(v));
  }
});

test('Citations that cannot be resolved are flagged, not dropped or guessed',()=>{
  const records=[record('a','Shop'),record('b',''),record('c','Lab'),record('c','Desk')];
  const r=single(records,{},[cite('a'),cite('nothing'),cite('b'),cite('c'),cite('a','maybe'),null]);
  assert.deepEqual(r.rows[0].cites.map(c=>[c.record,c.origin,c.stance,c.issues]),[
    [0,0,'supports',[]],[null,null,'supports',['missing']],[1,null,'supports',['missing']],
    [null,null,'supports',['missing']],[0,0,null,['missing']],[null,null,null,['missing']]
  ]);
  assert.deepEqual([r.rows[0].issues,r.rows[0].eligible,r.flagged],[['missing','duplicate'],1,[0]]);
  assert.deepEqual(r.origins.map(o=>o.id),['Shop','Lab','Desk']);
  // Two reviews of one check are ambiguous, so neither is used.
  const two=audit(block([record('a','Shop')],[review('Trial',[cite('a')]),review('Trial',[cite('a')])]));
  assert.deepEqual(two.rows[0].issues,['missing','insufficient']);
});

test('Broken blocks still return every field',()=>{
  for(const value of ['x',1,[],{},{records:null,reviews:'x'}]){
    assert.deepEqual(audit({audit:value}),{rows:[],origins:[],flagged:[]});
    assert.deepEqual(audit({checks:[null,{label:'Trial'}],factors:[null,{refs:'Trial'}],audit:value}),
      {rows:[0,1].map(()=>({issues:['missing','insufficient'],cites:[],eligible:0,required:1})),origins:[],flagged:[0,1]});
  }
});

test('Inputs are never mutated and results do not share state',()=>{
  const b=block([record('a','Shop'),record('b','Shop')],[review('Trial',[cite('a'),cite('b','challenges')])],{factors:[{refs:['Trial']}]});
  const copy=structuredClone(b),result=context.auditPlan(b),expected=structuredClone(result);
  result.rows[0].issues.length=0;result.rows[0].cites[0].issues.push('x');result.rows[0].cites.length=0;
  result.origins[0].records.push(9);result.origins[0].checks.length=0;result.origins[0].factors.length=0;result.flagged.length=0;
  assert.deepEqual(b,copy);
  assert.deepEqual(audit(b),expected);
});
