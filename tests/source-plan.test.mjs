import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../modules/business/source-plan.js',import.meta.url),'utf8');
const context=vm.createContext({});
const before=Object.keys(context);
vm.runInContext('"use strict";\n'+source,context);
// Clone out of the vm realm so strict equality compares values, not prototypes.
const plan=(...args)=>structuredClone(context.sourcePlan(...args));
const freeze=o=>{
  if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}
  return o;
};

// Every document, figure and quote here is synthetic.
const cite=(quote,change)=>({doc:'Kiosk memo',page:1,quote,label:'Figure',basis:'observed',origin:'ledger',...change});
const sheet=(text,change)=>({doc:'Kiosk memo',page:1,text,...change});
const run=(citations,pages,fields)=>plan(...freeze([{type:'brief',...fields,citations},pages]));
const issues=(...args)=>run(...args).rows.map(row=>row.issues);
// Whether the value is read from the quote, both alone and on a page that holds the same words.
const reads=(quote,value,unit)=>{
  const c=cite(quote,{value,...unit===undefined?{}:{unit}});
  const alone=!issues([c])[0].includes('number'),placed=run([c],[sheet('Before. '+quote+' After.')]).rows[0];
  assert.equal(placed.verified,alone,quote+' reads differently on the page');
  return alone;
};
const every=(expected,cases)=>{
  for(const [quote,value,unit] of cases)assert.equal(reads(quote,value,unit),expected,JSON.stringify([quote,value,unit]));
};

test('The plan embeds as one standalone function',()=>{
  assert.deepEqual(Object.keys(context).filter(key=>!before.includes(key)),['sourcePlan']);
  assert.doesNotMatch(source,/`|\\\r?\n|^\s*(?:import|export)\b|\(\?<[!=]|<\/script/m);
});

test('Without citations there is nothing to report',()=>{
  const empty={rows:[],flagged:[],origins:0};
  for(const b of [undefined,null,{},{citations:undefined},{citations:null},{citations:[]},{citations:'memo'}]){
    assert.deepEqual(plan(b),empty);
    assert.deepEqual(plan(b,[sheet('Fee')]),empty);
  }
});

test('A quote on its page with a matching field is verified',()=>{
  const r=run([cite('The fee was USD 12 per order.',{field:'price',value:12,unit:'USD'}),cite('Renewals are open.',{page:2,origin:'board'})],
    [sheet('Pilot. The fee was USD 12 per order.'),sheet('Renewals are open.',{page:2})],{price:12});
  assert.deepEqual(r,{rows:[{issues:[],verified:true},{issues:[],verified:true}],flagged:[],origins:2});
});

test('Without pages every quote is unverified, and other faults still show',()=>{
  const list=[cite('Fee 12',{value:12,field:'price'}),cite('Fee 12',{value:13}),cite('Fee 12',{field:'price',value:12,origin:'other'})];
  for(const pages of [undefined,null,'Fee 12',{}]){
    const r=plan({price:12,citations:list},pages);
    assert.deepEqual(r.rows.map(x=>x.issues),[['unverified'],['unverified','number','duplicate'],['unverified']]);
    assert.ok(r.rows.every(x=>!x.verified));
    assert.deepEqual([r.flagged,r.origins],[[1],2]);
  }
});

test('A page must be present exactly once',()=>{
  const c=[cite('Fee 12')],good=sheet('Fee 12');
  for(const pages of [[],[null],[sheet('Fee 12',{page:2})],[sheet('Fee 12',{page:'1'})],[sheet('Fee 12',{doc:'Other memo'})],
    [good,good],[good,sheet('Something else')]])assert.deepEqual(issues(c,pages),[['page']]);
  assert.deepEqual(issues(c,[good,sheet('Fee 12',{page:2}),sheet('Fee 12',{doc:'Other memo'})]),[[]]);
  for(const change of [{page:0},{page:1.5},{page:'1'},{page:undefined},{page:NaN},{doc:''},{doc:undefined}])
    assert.deepEqual(issues([cite('Fee 12',change)],[sheet('Fee 12',change),good].slice(0,1)),[['page']]);
});

test('A quote matches contiguous characters after whitespace is collapsed',()=>{
  const page=[sheet('  The  fee\n\twas\u00a0agreed.\r\nRenewals are open. 试点 尚未\n开始。 ')];
  for(const quote of ['The fee was agreed.','fee  was\nagreed. Renewals','  Renewals are open. ','试点 尚未 开始。'])
    assert.deepEqual(issues([cite(quote)],page),[[]],quote);
  // Case, punctuation, gaps, paraphrase and joined words are all different text.
  for(const quote of ['the fee was agreed.','The fee was agreed!','The fee ... agreed.','The fee agreed.','Thefee','fee was the','试点尚未开始。','','  ',undefined,null,12])
    assert.deepEqual(issues([cite(quote)],page),[['quote']],String(quote));
  for(const text of ['',undefined,null,7])assert.deepEqual(issues([cite('Fee')],[sheet(text)]),[['quote']]);
});

test('Quote characters are never treated as a pattern',()=>{
  assert.deepEqual(issues([cite('fee (net) $1.50 [a|b]*',{value:1.5})],[sheet('A fee (net) $1.50 [a|b]* applies')]),[[]]);
  assert.deepEqual(issues([cite('fee .*')],[sheet('fee twelve')]),[['quote']]);
});

test('Whole numbers are read next to words, currency and Chinese text',()=>{
  every(true,[['Fee 5',5],['5 stores',5],['Fee is 5.',5],['5, then 6',5],['5, then 6',6],['共5家门店',5],['满 7 天',7],['¥50/月',50],['$5',5],['NT$50',50],
    ['USD 12',12,'USD'],['US$ 12',12],['12 USD',12],['0 orders',0],['合同收入为 0。',0],['fee: 5; cost: 6',6],['50+ stores',50],['“5”',5]]);
});

test('Part of another number never matches',()=>{
  every(false,[['Fee 50',5],['Fee 15',5],['Fee 151',5],['Fee 5',50],['Fee 0.5',5],['Fee 5.5',5],['Fee .5',5],['Fee 1.05',5],['Fee 5',5.5],['Fee twelve',12],
    ['1.2.3',1],['1.2.3',1.2],['1.2.3',2.3],['Fee 005',5],['Fee 1,2',1],['Fee 1,2',2],['５0 stores',0],['5½ days',5]]);
  every(true,[['Fee 5.50',5.5],['Fee 0.5',0.5],['Fee .5',0.5],['Fee 5.0',5],['Fee 0.05',0.05]]);
});

test('Thousands are read as one number',()=>{
  every(true,[['USD 1,500.',1500,'USD'],['1,234,567.89 total',1234567.89],["1'000 units",1000],['1 000 units',1000],['1 000 000.50',1000000.5],['100 50',50],['100 250 600',250]]);
  every(false,[['1,500',1],['1,500',500],['1,234,567',234],['1,000',0],['1 000',1],['1 000',0],["1'000",1],['12,34',12],['1,5000',1],['1,500',1.5]]);
});

test('The sign belongs to the number',()=>{
  every(true,[['Margin -5',-5],['Margin −5',-5],['Margin ‑5',-5],['Margin –5',-5],['Margin -$5',-5],['Margin $-5',-5],['Margin -US$50',-50],['Margin -USD 50',-50],
    ['净利润-5',-5],['增长负5',-5],['Margin +5',5],['Net (1,200)',-1200],['Net ($1,200)',-1200],['Fee - 5 stores',5],['——50 家门店',50],['Margin -5%',-5,'%']]);
  every(false,[['Margin -5',5],['Margin −5',5],['Margin ‑5',5],['Margin -$5',5],['Margin $-5',5],['Margin -US$50',50],['Margin -USD 50',50],['净利润-5',5],
    ['增长负5',5],['Margin 5',-5],['Margin +5',-5],['Net (1,200)',1200],['Net ($1,200)',1200],['Margin ±5',5],['Margin ±5',-5],['Margin -5%',5,'%']]);
});

test('A dash between numbers is a range, not a minus',()=>{
  every(true,[['3-5 stores',3],['3-5 stores',5],['3–5 stores',5],['3%-5%',5,'%'],['$3-$5',5],['3元-5元',5],['3~5 stores',5]]);
  every(false,[['3-5 stores',-5],['3–5 stores',-5],['3%-5%',-5,'%'],['$3-$5',-5]]);
  // Dates, ratios, clock times and names are not quantities.
  every(false,[['2026-12-31',12],['2026-12-31',31],['2026/12/31',12],['10:30',10],['1/2',1],['1/2',2],['3:1',3],['COVID-19',19]]);
});

test('A percentage needs the percent unit, and the percent unit needs a percentage',()=>{
  every(true,[['20% adoption',20,'%'],['20 % adoption',20,'%'],['20％',20,'%'],['2.5% a month',2.5,'% per month'],['20 percent',20,'%'],['20 per cent',20,'percent'],
    ['百分之20',20,'%'],['3-5%',3,'%'],['3-5%',5,'%'],['转化率（50%）',50,'%'],['half (50%)',50,'%']]);
  every(false,[['20% adoption',20],['20% adoption',20,'stores'],['20％',20],['20 percent',20],['百分之20',20],['20% adoption',0.2],['20% adoption',0.2,'%'],
    ['3-5%',3],['20 stores',20,'%'],['20‰',20],['20‰',20,'%']]);
});

test('A scaled amount is not the bare number and is never converted',()=>{
  every(false,[['收入 5 万元',5],['收入 5万元',5,'CNY'],['收入 5万元',50000],['3-5万元',3],['预算 5 亿',5],['5k',5],['5k',5000],['$5M',5],['$5 million',5,'USD'],['$5 bn',5]]);
  every(true,[['收入 5 万元',5,'万元'],['3-5万元',3,'万元'],['5k',5,'k'],['$5 million',5,'million'],['$5M',5,'M'],['5 千克',5,'千克']]);
});

test('Letters may touch a number only as its stated unit',()=>{
  every(false,[['Q4 plan',4],['L1 plan',1],['7x24',7],['7x24',24],['1e6',1],['1e6',6],['stage_5',5],['30ms',30],['USD50',50],['50kg',50,'k'],['5min',5,'m'],['XUSD50',50,'USD']]);
  every(true,[['30ms',30,'ms'],['USD50',50,'USD'],['usd50',50,'USD'],['50USD',50,'USD'],['-USD50',-50,'USD']]);
});

test('A quote cannot hide the rest of a number on the page',()=>{
  const cut=(text,quote,value,unit)=>issues([cite(quote,{value,...unit?{unit}:{}})],[sheet(text)])[0];
  for(const [text,quote,value,unit] of [['Fee is 50','Fee is 5',5],['Fee is 150','50',50],['Fee is 5.5','Fee is 5',5],['Fee is 1,500','500',500],['Fee is 5,000','Fee is 5',5],
    ['Margin -5','5',5],['Net (1,200)','1,200',1200],['Rate 5%','Rate 5',5],['收入 5 万元','收入 5',5],['Fee 5k','Fee 5',5]])
    assert.deepEqual(cut(text,quote,value,unit),['number'],JSON.stringify([text,quote]));
  // One clean occurrence is enough, and it must be the quoted one.
  assert.deepEqual(cut('Fee is 50. Later the fee is 5','is 5',5),[]);
  assert.deepEqual(cut('Fee is 50. There are 5 stores','Fee is 5',5),['number']);
  assert.deepEqual(cut('Total 100 500 600','500',500),[]);
});

test('A value must be a finite number, and its absence is not checked',()=>{
  for(const value of ['5',null,NaN,Infinity,true,[5],{}])assert.deepEqual(issues([cite('Fee 5',{value})],[sheet('Fee 5')]),[['number']]);
  assert.deepEqual(issues([cite('Fee five')],[sheet('Fee five')]),[[]]);
  assert.deepEqual(issues([cite('',{value:5})],[sheet('Fee 5')]),[['quote','number']]);
});

test('A field names one direct number on the block and equals the value',()=>{
  const fields={price:5,fixedCost:0,demand:{base:5},flows:[5],source:'5',rate:null};
  const field=(name,value=5,quote='Fee 5')=>issues([cite(quote,{field:name,...value===null?{}:{value}})],[sheet(quote)],fields)[0];
  assert.deepEqual(field('price'),[]);
  assert.deepEqual(field('fixedCost',0,'Fee 0'),[]);
  for(const name of ['fixedCost','demand','demand.base','flows','flows.0','source','rate','missing','citations','','toString','__proto__','constructor',0,null,['price']])
    assert.deepEqual(field(name),['field'],String(name));
  assert.deepEqual(field('price',null),['field']);
  assert.deepEqual(field('price',6,'Fee 6'),['field']);
  assert.deepEqual(field('price',6),['number','field']);
  // An inherited number is not a supplied fact.
  const b=Object.assign(Object.create({price:5}),{citations:[cite('Fee 5',{field:'price',value:5})]});
  assert.deepEqual(plan(b,[sheet('Fee 5')]).rows[0],{issues:['field'],verified:false});
});

test('Repeated origins are noted, counted once and not flagged',()=>{
  const list=['ledger','board',' ledger ','Ledger','ledger','',undefined].map(origin=>cite('Fee',{origin}));
  const r=run(list,[sheet('Fee')]);
  assert.deepEqual(r.rows.map(x=>x.issues),[[],[],['duplicate'],[],['duplicate'],[],[]]);
  assert.ok(r.rows.every(x=>x.verified));
  assert.deepEqual([r.flagged,r.origins],[[],3]);
});

test('Basis and label never change the result',()=>{
  for(const basis of ['observed','assumption','target','unknown',undefined])
    assert.deepEqual(run([cite('Fee 5',{value:5,basis,label:'Not 5'})],[sheet('Fee 5')]).rows,[{issues:[],verified:true}]);
});

test('Rows keep citation order and flagged lists only blocking faults',()=>{
  const r=run([cite('Fee 5',{value:5}),cite('Fee 6'),cite('Fee 5'),cite('Fee 5',{page:9}),null,cite('Fee 5',{value:4,origin:'board'})],[sheet('Fee 5')]);
  assert.deepEqual(r.rows,[{issues:[],verified:true},{issues:['quote','duplicate'],verified:false},{issues:['duplicate'],verified:true},
    {issues:['page','duplicate'],verified:false},{issues:['page'],verified:false},{issues:['number'],verified:false}]);
  assert.deepEqual([r.flagged,r.origins],[[1,3,4,5],2]);
});

test('A long page of figures stays quick',()=>{
  const started=performance.now();
  for(const text of ['123 '.repeat(30000),'1'.repeat(100000),'1,'.repeat(50000),'1-'.repeat(50000),'1/'.repeat(50000)])
    run([cite('77',{value:77}),cite('1',{value:1})],[sheet(text)]);
  assert.ok(performance.now()-started<5000);
});
