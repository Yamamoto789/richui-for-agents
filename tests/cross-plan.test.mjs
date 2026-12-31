import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=file=>readFileSync(new URL('../modules/business/'+file+'.js',import.meta.url),'utf8');
const source=read('cross-plan');
const load=code=>{
  const context=vm.createContext({}),before=Object.keys(context);
  vm.runInContext('"use strict";\n'+code,context);
  return {context,added:Object.keys(context).filter(key=>!before.includes(key))};
};
const alone=load(source),joined=load(read('source-plan')+read('source-case')+source);
// Clone out of the vm realm so strict equality compares values, not prototypes.
const plan=(...args)=>structuredClone(alone.context.crossPlan(...args));
const freeze=o=>{
  if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}
  return o;
};

// Every document, figure and quote here is synthetic.
const cite=(value,change)=>({doc:'Kiosk memo',page:1,quote:'Figure',label:'Figure',basis:'observed',origin:'ledger',
  metric:'paid orders',scope:'2026-05, net of refunds',unit:'orders',kind:'payment',value,...change});
// One list of issue codes per citation. Flagged rows follow the rule sourcePlan uses.
const reviewed=(citations,issues=[])=>{
  const rows=citations.map((c,i)=>({issues:issues[i]||[],verified:!issues[i]?.length}));
  return {rows,flagged:rows.flatMap((r,i)=>r.issues.some(code=>!['unverified','duplicate'].includes(code))?[i]:[]),origins:1};
};
const run=(citations,issues)=>plan(...freeze([{type:'brief',citations},reviewed(citations,issues)]));
const empty={groups:[],conflicts:[],blocked:[]};
// The real path. sourceCase reviews the citations and passes that review to crossPlan.
const chain=(b,pages)=>structuredClone(joined.context.sourceCase(freeze(b),pages));

test('The plan embeds as one standalone function',()=>{
  assert.deepEqual(alone.added,['crossPlan']);
  assert.doesNotMatch(source,/`|\\\r?\n|^\s*(?:import|export)\b|\(\?<[!=]|<\/script/m);
});

test('Without citations or a review there is nothing to compare',()=>{
  for(const b of [undefined,null,{},{citations:undefined},{citations:null},{citations:[]},{citations:'memo'},{citations:[null]}])
    for(const review of [undefined,null,{},reviewed([null])])assert.deepEqual(plan(b,review),empty);
  const b={citations:[cite(1),cite(2)]};
  for(const review of [undefined,null,{},{rows:null},{rows:[]},{rows:[null,{}]},{rows:[{issues:'field'},{issues:null}]}])
    assert.deepEqual(plan(b,review),empty);
});

test('A group reports every field and may hold one citation',()=>{
  const common={metric:'paid orders',scope:'2026-05, net of refunds',unit:'orders'};
  assert.deepEqual(run([cite(180)]),{groups:[{...common,indices:[0],origins:1,conflict:false,values:[180],strongest:'payment'}],conflicts:[],blocked:[]});
  assert.deepEqual(run([cite(180),cite(180,{doc:'Board deck',origin:'board',kind:'claim'})]),
    {groups:[{...common,indices:[0,1],origins:2,conflict:false,values:[180],strongest:'payment'}],conflicts:[],blocked:[]});
  assert.deepEqual(run([cite(180,{kind:'claim'}),cite(150,{doc:'Bank export',origin:'bank',field:'fixedCost'}),cite(180,{origin:'board',kind:'contract'})]),
    {groups:[{...common,indices:[0,1,2],origins:3,conflict:true,values:[180,150],strongest:'payment'}],conflicts:[0,1,2],blocked:['fixedCost']});
});

test('Only the same metric, scope and unit are compared',()=>{
  for(const change of [{metric:'orders'},{metric:'Paid orders'},{scope:'2026-06, net of refunds'},{scope:'2026-05, gross'},{scope:'2026-05, net of refunds '},{unit:'USD'},{unit:'Orders'}]){
    const r=run([cite(180),cite(150,change)]);
    assert.deepEqual(r.groups.map(g=>[g.indices,g.conflict]),[[[0],false],[[1],false]],JSON.stringify(change));
    assert.deepEqual([r.conflicts,r.blocked],[[],[]]);
  }
  // Names are kept apart even when they join to the same characters.
  assert.equal(run([cite(1,{metric:'a","b',scope:'c'}),cite(2,{metric:'a',scope:'b","c'})]).groups.length,2);
  assert.equal(run([cite(1,{metric:'__proto__'}),cite(2,{metric:'constructor'})]).groups.length,2);
});

test('A citation without a full name or a finite value is left out',()=>{
  for(const key of ['metric','scope','unit'])for(const value of [undefined,null,'','  ',5,['orders']])
    assert.deepEqual(run([cite(1,{[key]:value}),cite(2,{[key]:value})]),empty,key+' '+String(value));
  for(const value of [undefined,null,'150',NaN,Infinity,-Infinity,true,[150]]){
    const r=run([cite(180),cite(value)]);
    assert.deepEqual([r.groups[0].indices,r.conflicts],[[0],[]],String(value));
  }
});

test('Targets, assumptions and unknowns never join, support or contradict',()=>{
  for(const basis of ['target','assumption','unknown','Observed','',undefined,null]){
    assert.deepEqual(run([cite(350,{basis}),cite(400,{basis})]),empty);
    const r=run([cite(180,{kind:'claim'}),cite(350,{basis,field:'price',origin:'board',kind:'payment'}),cite(180,{kind:'claim',basis,origin:'budget'})]);
    assert.deepEqual([r.groups[0].indices,r.groups[0].origins,r.groups[0].strongest,r.conflicts,r.blocked],[[0],1,'claim',[],[]],String(basis));
  }
});

test('Unverified and duplicate citations are compared',()=>{
  for(const codes of [['unverified'],['duplicate'],['unverified','duplicate']])
    assert.deepEqual(run([cite(180),cite(150)],[[],codes]).conflicts,[0,1],codes.join());
});

test('Flagged citations are ignored',()=>{
  for(const code of ['page','quote','number','unit','basis','later'])for(const codes of [[code],[code,'field'],['unverified',code,'field','duplicate']]){
    const r=run([cite(180,{kind:'claim'}),cite(150,{field:'price',origin:'bank'})],[[],codes]);
    assert.deepEqual([r.groups[0].indices,r.groups[0].origins,r.groups[0].strongest,r.conflicts,r.blocked],[[0],1,'claim',[],[]],codes.join());
  }
  // A flag without a field issue is honored even when no code explains it.
  const list=[cite(180),cite(150)];
  assert.deepEqual(plan({citations:list},{...reviewed(list),flagged:[1]}).groups[0].indices,[0]);
});

test('A value that differs from its bound field still reveals a conflict',()=>{
  for(const codes of [['field'],['unverified','field'],['field','duplicate'],['unverified','field','duplicate']]){
    const r=run([cite(180),cite(150,{field:'price'})],[[],codes]);
    assert.deepEqual([r.conflicts,r.blocked],[[0,1],['price']],codes.join());
  }
  // Quotes that agree with each other are not a conflict, whatever the block says.
  assert.deepEqual(run([cite(150),cite(150,{field:'price'})],[[],['field']]).conflicts,[]);
});

test('One origin may contradict itself but counts once',()=>{
  const r=run([cite(180),cite(150,{doc:'Board deck'}),cite(180,{origin:'  ledger '})],[[],['duplicate'],['duplicate']]);
  assert.deepEqual([r.groups[0].origins,r.groups[0].conflict,r.groups[0].values,r.conflicts],[1,true,[180,150],[0,1,2]]);
  const count=(...names)=>run(names.map(origin=>cite(180,{origin}))).groups[0].origins;
  assert.equal(count('ledger','Ledger'),2);
  assert.equal(count('pilot ledger','pilot \n ledger'),1);
  assert.equal(count('ledger','',' ',undefined,null,7),1);
  assert.equal(count(''),0);
});

test('The strongest kind follows the fixed order and falls back to a claim',()=>{
  const kinds=['payment','contract','intent','interview','forecast','claim'];
  const strongest=(...names)=>run(names.map(kind=>cite(180,{kind}))).groups[0].strongest;
  kinds.forEach((kind,i)=>{
    assert.equal(strongest(kind),kind);
    assert.equal(strongest(...kinds.slice(i).reverse()),kind);
  });
  for(const kind of [undefined,null,'','Payment','paid','constructor',0,['payment']])assert.equal(strongest(kind),'claim',String(kind));
  assert.equal(strongest(undefined,'forecast'),'forecast');
});

test('Values are distinct numbers without rounding',()=>{
  const values=(...list)=>run(list.map(value=>cite(value))).groups[0].values;
  assert.deepEqual(values(5,3,5,3),[5,3]);
  assert.deepEqual(values(0,-0),[0]);
  assert.deepEqual(values(-5,5),[-5,5]);
  assert.deepEqual(values(1.5,1.50001),[1.5,1.50001]);
});

test('Groups keep citation order and conflicts are sorted',()=>{
  const price={metric:'price',unit:'USD'};
  const r=run([cite(180,{field:'periods'}),cite(12,{...price,field:'price'}),cite(150),cite(9,{metric:'stores',unit:'stores',field:'currentStores'}),
    cite(13,{...price,field:'price'}),cite(180,{field:'periods'})]);
  assert.deepEqual(r.groups.map(g=>[g.metric,g.indices,g.conflict]),[['paid orders',[0,2,5],true],['price',[1,4],true],['stores',[3],false]]);
  assert.deepEqual([r.conflicts,r.blocked],[[0,1,2,4,5],['periods','price']]);
});

test('Blocked lists only the fields named inside a conflict',()=>{
  assert.deepEqual(run([cite(1),cite(2)]).blocked,[]);
  for(const field of ['',' ',null,0,['price']])assert.deepEqual(run([cite(1,{field}),cite(2)]).blocked,[],String(field));
  assert.deepEqual(run([cite(1,{field:'price'}),cite(2,{field:'rate'}),cite(3,{field:'price'})]).blocked,['price','rate']);
});

test('The real source review feeds the comparison',()=>{
  const price={metric:'price',scope:'2026-05, list',unit:'USD',field:'price'};
  const list=[cite(12,{...price,quote:'The price was USD 12.'}),cite(15,{...price,doc:'Bank export',origin:'bank',quote:'Receipts show USD 15 each.'}),
    cite(20,{...price,field:undefined,doc:'Board deck',origin:'board',quote:'Price is USD 25.'}),
    cite(18,{...price,field:undefined,doc:'Board deck',origin:'board',basis:'target',quote:'The target price is USD 18.'})];
  const pages=[['Kiosk memo','The price was USD 12.'],['Bank export','Receipts show USD 15 each.'],['Board deck','Price is USD 25. The target price is USD 18.']]
    .map(([doc,text])=>({doc,page:1,text}));
  // Without pages the quotes are unverified, and the contradiction still shows.
  for(const sheets of [pages,undefined]){
    const {cross,excluded,usable}=chain({type:'brief',price:12,citations:list},sheets);
    assert.deepEqual(cross.groups.map(g=>[g.indices,g.origins,g.values]),[[[0,1],2,[12,15]]]);
    assert.deepEqual([cross.conflicts,cross.blocked,excluded,Object.hasOwn(usable,'price')],[[0,1],['price'],['price'],false]);
  }
});
