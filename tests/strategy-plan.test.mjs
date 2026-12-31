import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../'+name+'.js',import.meta.url),'utf8');
const source=read('modules/business/strategy');
const deps=['src/protocol/capacity','src/protocol/projection','src/protocol/investment','src/protocol/venture','modules/business/linked','modules/business/frameworks','modules/business/audit'];
const context=vm.createContext({});
vm.runInContext('"use strict";\n'+deps.map(read).join(''),context);
const before=Object.keys(context);
vm.runInContext('"use strict";\n'+source,context);
// Clone out of the vm realm so strict equality compares values, not prototypes.
const plan=(...args)=>structuredClone(context.strategyPlan(...args));
const linked=(...args)=>structuredClone(context.linkedPlan(...args));
const freeze=o=>{
  if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}
  return o;
};

const axes={
  forces:['rivalry','entrants','substitutes','buyers','suppliers'],
  chain:['inbound','operations','outbound','marketing','service','infrastructure','people','technology','procurement'],
  canvas:['segments','value','channels','relationships','revenue','resources','activities','partners','costs'],
  moat:['moat'],organization:['organization'],execution:['execution']
};
const every=Object.values(axes).flat();
const check=(label,change)=>({method:'timmons',label,detail:'Repeat orders',status:'supported',source:'Test log',action:'Repeat',...change});
const factor=(axis,change)=>({axis,label:'About '+axis,claim:'Holds in the pilot',refs:['Trial'],action:'Repeat the pilot',owner:'Operations',...change});
const metric=change=>({label:'Repeat rate',unit:'%',current:60,target:50,direction:'at-least',source:'Order log',...change});
// Same linked numbers as the hand-checked plan in linked-math.test.mjs: ready, with a positive NPV.
const base=freeze({type:'strategy',demand:{base:1000,steps:[{label:'Fit',rate:50},{label:'Reach',rate:40}]},
  adoption:12.5,maxStores:20,ordersPerStore:100,price:5,variableCost:3,fixedCost:3000,
  opening:8000,reserve:2000,initial:5000,rate:1,delay:0,periods:6,
  checks:[check('Trial'),check('Terms',{dependsOn:['delay','price']}),check('Staffing',{dependsOn:['maxStores']})],
  factors:every.map(axis=>factor(axis))});
// Replaces the first factors and keeps every axis covered.
const using=(...changes)=>base.factors.map((f,i)=>({...f,...changes[i]}));
const first=(change,patch={},original)=>plan({...base,...patch,factors:using(change)},original);
const states=r=>r.rows.map(row=>row.state);

test('The plan embeds as one function without imports, template literals or continued lines',()=>{
  assert.deepEqual(Object.keys(context).filter(key=>!before.includes(key)),['strategyPlan']);
  assert.doesNotMatch(source,/`|\\\r?\n|^\s*(?:import|export)\b/m);
});

test('Complete, supported frameworks on a ready plan are ready',()=>{
  const r=plan(base);
  assert.deepEqual(Object.keys(r),['plan','decision','rows','groups','priority']);
  assert.deepEqual(r.plan,linked(base));
  assert.equal(r.plan.decision,'ready');
  assert.equal(r.decision,'ready');
  assert.deepEqual(r.rows,every.map(()=>({state:'supported',refs:[0],metric:'none'})));
  assert.deepEqual(r.groups,Object.entries(axes).map(([id,list])=>({id,covered:list.length,total:list.length,missing:[]})));
  assert.deepEqual(r.priority,[]);
  assert.equal(first({critical:true,metric:metric(),refs:['Trial','Terms','Staffing']}).decision,'ready');
});

test('Partial frameworks list missing axes and never reach ready',()=>{
  const r=plan({...base,factors:['buyers','rivalry','buyers','value','moat'].map(axis=>factor(axis))});
  assert.deepEqual(r.groups.map(g=>[g.id,g.covered,g.total]),
    [['forces',2,5],['chain',0,9],['canvas',1,9],['moat',1,1],['organization',0,1],['execution',0,1]]);
  assert.deepEqual(r.groups[0].missing,['entrants','substitutes','suppliers']);
  assert.deepEqual(r.groups[1].missing,axes.chain);
  assert.deepEqual(r.groups[2].missing,axes.canvas.filter(axis=>axis!=='value'));
  assert.deepEqual([r.decision,r.priority,r.plan.decision],['verify',[],'ready']);
  // Any single gap is enough, in every framework.
  for(const axis of every){
    const one=plan({...base,factors:base.factors.filter(f=>f.axis!==axis)});
    assert.deepEqual(one.groups.flatMap(g=>g.missing),[axis]);
    assert.equal(one.decision,'verify',axis);
  }
});

test('An axis counts as covered even when its evidence is weak, and unknown axes do not count',()=>{
  const r=plan({...base,factors:[factor('moat',{refs:['Nothing']}),factor('luck'),factor('toString')]});
  assert.deepEqual(r.groups.map(g=>g.covered),[0,0,0,1,0,0]);
  assert.deepEqual(states(r),['unknown','supported','supported']);
});

test('Missing references stay unknown, even beside supported evidence',()=>{
  for(const refs of [undefined,null,[],'Trial',['Nothing'],['Trial','Nothing'],['trial'],[''],[null],[0]]){
    const r=first({refs});
    assert.equal(r.rows[0].state,'unknown',JSON.stringify(refs));
    assert.deepEqual([r.decision,r.priority],['verify',[0]]);
  }
  assert.deepEqual(first({refs:['Trial','Nothing']}).rows[0].refs,[0]);
  // Two unlabelled sides are not a match.
  assert.equal(first({refs:['']},{checks:[...base.checks,check('')]}).rows[0].state,'unknown');
});

test('References keep the supplied order without repeats',()=>{
  assert.deepEqual(first({refs:['Staffing','Trial',' Staffing ','Terms']}).rows[0].refs,[2,0,1]);
  // Repeated labels are rejected by validation. Without it, the weakest match still counts.
  const r=first({},{checks:[...base.checks,check('Trial',{status:'blocked'})]});
  assert.deepEqual(r.rows[0],{state:'blocked',refs:[0,3],metric:'none'});
});

test('Evidence without a source or a verdict is unknown',()=>{
  for(const change of [{status:'unknown'},{status:undefined},{status:'done'},{source:undefined},{source:' \t'},{source:1}]){
    const r=first({refs:['Terms']},{checks:[base.checks[0],{...base.checks[1],...change},base.checks[2]]});
    assert.deepEqual([r.rows[0].state,r.decision],['unknown','verify'],JSON.stringify(change));
    assert.deepEqual(states(r).slice(1),every.slice(1).map(()=>'supported'));
  }
});

test('Blocked evidence stops only through a critical factor or a critical check',()=>{
  const checks=change=>[base.checks[0],{...base.checks[1],status:'blocked',...change},base.checks[2]];
  const run=(change,critical)=>{
    const r=first({refs:['Trial','Terms'],critical},{checks:checks(change)});
    return [r.rows[0].state,r.plan.decision,r.decision];
  };
  assert.deepEqual(run({},undefined),['blocked','verify','verify']);
  assert.deepEqual(run({},true),['blocked','verify','stop']);
  assert.deepEqual(run({critical:true},false),['blocked','stop','stop']);
  assert.deepEqual(run({source:''},true),['blocked','verify','stop']);
  // A stopped plan stops the strategy even if no factor cites the blocker.
  const uncited=plan({...base,checks:checks({critical:true})});
  assert.deepEqual([uncited.decision,uncited.priority],['stop',[]]);
  // A critical factor without blocked evidence never stops.
  assert.equal(first({critical:true,refs:['Nothing']}).decision,'verify');
  // Missing axes and missing references do not soften a stop.
  assert.equal(plan({...base,checks:checks({}),factors:[factor('moat',{critical:true,refs:['Nothing','Terms']})]}).decision,'stop');
});

test('Metrics compare exactly in both directions',()=>{
  const run=change=>first({metric:metric(change)});
  for(const [change,expected] of [[{current:50},'met'],[{current:49.99},'missed'],[{current:0,target:0},'met'],[{current:-1,target:0},'missed'],
    [{direction:'at-most',current:50},'met'],[{direction:'at-most',current:50.01},'missed'],[{direction:'at-most',current:0},'met']]){
    const r=run(change);
    assert.deepEqual(r.rows[0],{state:expected==='met'?'supported':'missed',refs:[0],metric:expected},JSON.stringify(change));
    assert.equal(r.decision,expected==='met'?'ready':'verify');
  }
  // A missed target asks for verification, even on a critical factor.
  assert.equal(first({critical:true,metric:metric({current:1})}).decision,'verify');
});

test('Incomplete metrics are unknown, never missed or met',()=>{
  for(const change of [{current:undefined},{current:null},{current:'60'},{current:NaN},{current:Infinity},{source:undefined},{source:' '},
    {current:1,source:''},{target:undefined},{target:NaN},{direction:undefined},{direction:'above'}]){
    const r=first({metric:metric(change)});
    assert.deepEqual([r.rows[0].metric,r.rows[0].state,r.decision],['unknown','unknown','verify'],JSON.stringify(change));
  }
  assert.equal(first({metric:null}).rows[0].metric,'unknown');
  assert.equal(first({metric:undefined}).rows[0].metric,'none');
});

test('The most urgent state wins and the metric result stays visible',()=>{
  const checks=[base.checks[0],{...base.checks[1],status:'blocked'},base.checks[2],check('Open',{status:'unknown',dependsOn:['maxStores']})];
  const original={...base,checks,factors:using({refs:['Terms','Open'],metric:metric({current:1})},
    {refs:['Open'],metric:metric({current:1})},{refs:['Staffing'],metric:metric({current:1})},{metric:metric({current:1})})};
  const r=plan({...original,maxStores:21},original);
  assert.deepEqual(r.plan.recheck,[2,3]);
  assert.deepEqual(states(r).slice(0,5),['blocked','unknown','recheck','missed','supported']);
  assert.deepEqual(r.rows.slice(0,5).map(row=>row.metric),['missed','missed','missed','missed','none']);
  assert.deepEqual(r.priority,[0,1,2,3]);
});

test('Priority sorts by state, then critical, then input order',()=>{
  const checks=[...base.checks,check('Lost',{status:'blocked'})];
  const missed={metric:metric({current:1})},gap={refs:['Nothing']},lost={refs:['Lost']};
  const r=plan({...base,checks,factors:using(missed,gap,{},lost,{...missed,critical:true},{...gap,critical:true},gap,{...lost,critical:true},lost)});
  assert.deepEqual(r.priority,[7,3,8,5,1,6,4,0]);
  assert.equal(r.decision,'stop');
  // Rows keep the input order.
  assert.deepEqual(states(r).slice(0,4),['missed','unknown','supported','blocked']);
});

test('Changed inputs flag only the factors that rely on them',()=>{
  const original={...base,factors:using({refs:['Terms']},{refs:['Staffing']},{refs:['Trial','Terms']})};
  assert.equal(plan(original).decision,'ready');
  const r=plan({...original,price:6},original);
  assert.deepEqual(r.plan,linked({...original,price:6},original));
  assert.deepEqual(states(r).slice(0,4),['recheck','supported','recheck','supported']);
  assert.deepEqual([r.decision,r.priority],['verify',[0,2]]);
  // Restoring the input clears it. Without a baseline there is nothing to compare.
  assert.equal(plan({...original,price:5},original).decision,'ready');
  assert.equal(plan({...original,price:6}).decision,'ready');
  // A stale check still needs review when no factor cites it.
  const uncited=plan({...base,price:6},base);
  assert.deepEqual([uncited.priority,uncited.plan.decision,uncited.decision],[[],'verify','verify']);
});

test('Weak finances verify even when every factor is supported',()=>{
  const checks=[base.checks[0]];
  for(const change of [{price:3},{maxStores:1},{rate:100},{adoption:null},{opening:0}]){
    const r=plan({...base,checks,...change});
    assert.deepEqual([r.priority,r.plan.decision,r.decision],[[],'verify','verify'],JSON.stringify(change));
  }
});

test('A what-if can lower the baseline decision but never raise it',()=>{
  const checks=[base.checks[0]];
  const weak={...base,checks,price:3},strong={...base,checks};
  // No check depends on the price, so the linked plan alone turns ready.
  const up=plan({...weak,price:5},weak);
  assert.deepEqual([up.plan.decision,up.priority,up.decision],['ready',[],'verify']);
  assert.equal(plan({...strong,price:3},strong).decision,'verify');
  assert.equal(plan({...strong,price:5.5},strong).decision,'ready');
  // The same numbers as a new baseline are judged on their own.
  assert.equal(plan({...weak,price:5}).decision,'ready');
  // Assumed evidence, targets and axes are capped as well.
  const lost={...base,factors:using({critical:true}),checks:[{...base.checks[0],status:'blocked'}]};
  assert.equal(plan({...lost,checks:base.checks},lost).decision,'stop');
  const missed={...base,factors:using({metric:metric({current:1})})};
  assert.deepEqual([plan({...base,factors:using({metric:metric()})},missed).decision,plan(base,{...base,factors:[]}).decision],['verify','verify']);
});

test('Changed inputs never improve any factor',()=>{
  const checks=[...base.checks,check('Lost',{status:'blocked',dependsOn:['price']}),check('Open',{status:'unknown',dependsOn:['rate']})];
  const original={...base,checks,factors:using({refs:['Lost']},{refs:['Open']},{refs:['Terms']},{metric:metric({current:1})})};
  const order=['blocked','unknown','recheck','missed','supported'],start=states(plan(original));
  for(const change of [{price:9},{price:1},{delay:3},{maxStores:25},{rate:0},{opening:1e6},{demand:null},{adoption:100,maxStores:200}]){
    states(plan({...original,...change},original)).forEach((state,i)=>
      assert.ok(order.indexOf(state)<=order.indexOf(start[i]),JSON.stringify(change)+' '+i));
  }
});

test('Broken blocks still return every field',()=>{
  for(const b of [undefined,null,{},[],'strategy',NaN,{factors:null,checks:'x'}]){
    const r=plan(b);
    assert.deepEqual([r.decision,r.rows,r.priority,r.groups.length,r.plan],['verify',[],[],6,linked(b)]);
    assert.deepEqual(r.groups.flatMap(g=>g.missing),every);
  }
  const r=plan({...base,checks:[null,...base.checks],factors:[null,...base.factors]});
  assert.deepEqual(r.rows.slice(0,2),[{state:'unknown',refs:[],metric:'none'},{state:'supported',refs:[1],metric:'none'}]);
  assert.equal(plan(base,null).decision,'verify');
});

test('Inputs are never mutated and results do not share state',()=>{
  const original=freeze({...structuredClone(base),factors:using({refs:['Terms'],metric:metric({current:1})},{refs:['Nothing']})});
  const changed=freeze({...structuredClone(original),price:6});
  const copies=[original,changed].map(b=>structuredClone(b));
  const result=context.strategyPlan(changed,original),expected=structuredClone(result);
  result.rows[0].refs.length=0;result.groups[0].missing.push('x');result.priority.length=0;result.plan.recheck.length=0;
  assert.deepEqual([original,changed],copies);
  assert.deepEqual(plan(changed,original),expected);
});

test('source audit can hold a ready case, never override blockers or inflate readiness from copies',()=>{
  const records=[{id:'A',origin:'raw',date:'2026-06-01',n:10},{id:'B',origin:'raw',date:'2026-06-01',n:10}];
  const reviews=base.checks.map(c=>({check:c.label,citations:[{id:'A',stance:'supports'}]}));
  const audit={asOf:'2026-06-10',records,reviews},doc={...base,audit};
  const good=plan(doc);
  assert.equal(good.decision,'ready');
  assert.deepEqual(good.audit.flagged,[]);
  reviews[0].citations.push({id:'B',stance:'supports'});
  assert.equal(plan(doc).decision,'ready');
  reviews[0].minOrigins=2;
  const held=plan(doc);
  assert.equal(held.decision,'verify');
  assert.equal(held.plan.decision,'ready');
  assert(held.rows.every(r=>r.state==='unknown'));
  assert.equal(held.audit.rows[0].eligible,1);
  assert.deepEqual(held.audit.flagged,[0]);
  assert.equal(plan({...doc,price:9},doc).decision,'verify');
  records[1].origin='independent';
  assert.equal(plan(doc).decision,'ready');
  reviews[0].citations[1].stance='challenges';
  assert.equal(plan(doc).decision,'verify');
  assert.equal(plan({...doc,checks:[check('Trial',{status:'blocked',critical:true})]}).decision,'stop');
});
test('orphan checks and missing review entries cannot silently pass',()=>{
  const audit={records:[],reviews:[],asOf:'2026-06-01'};
  const result=plan({...base,audit});
  assert.equal(result.decision,'verify');
  assert.deepEqual(result.audit.flagged,[0,1,2]);
  assert.equal(result.rows[0].state,'unknown');
});
