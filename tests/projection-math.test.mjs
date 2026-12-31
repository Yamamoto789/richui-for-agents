import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../src/protocol/'+name+'.js',import.meta.url),'utf8');
const source=read('projection');
const context=vm.createContext({});
vm.runInContext('"use strict";\n'+read('capacity')+source,context);
// Clone out of the vm realm so strict equality compares values, not prototypes. Keeps -0 and NaN visible.
const plan=b=>structuredClone(context.projectionPlan(b));
const costs={fixedCost:480,price:2,variableCost:0.8,ordersPerStore:100,currentStores:4};
const demand=(base,...rates)=>plan({...costs,demand:{base,steps:rates.map(rate=>({label:'Step',rate}))}}).demand;
const cash={opening:1000,reserve:300,delay:1,months:[
  {label:'Jan',orders:400},{label:'Feb',orders:500},{label:'Mar',orders:300,extraIn:100,extraOut:50}
]};
const cashOf=(change={},cost={})=>plan({...costs,...cost,cash:{...cash,...change}}).cash;
const row=(receipts,payments,balance)=>({receipts,payments,balance});
const invalid=[null,NaN,Infinity,-Infinity,-1,-0.0001,'','2',true,[],{},2n];

test('Source embeds as one global function',()=>{
  assert.deepEqual(Object.keys(context),['capacityPlan','projectionPlan']);
  assert.doesNotMatch(source,/`|\\\r?\n|\/\*|^\s*(?:import|export)\b/m);
});

test('Absent sections stay null and are independent',()=>{
  assert.deepEqual(plan(costs),{demand:null,cash:null});
  assert.deepEqual(plan({...costs,demand:null,cash:null}),{demand:null,cash:null});
  const both=plan({...costs,demand:{base:10,steps:[{label:'A',rate:50}]},cash});
  assert.deepEqual(both,{demand:{counts:[5],shortfall:0},cash:cashOf()});
  assert.equal(plan({...costs,demand:{base:-1,steps:[]},cash}).cash.low,120);
});

test('Each rate applies to the previous step',()=>{
  assert.deepEqual(demand(1000,50,40,12.5),{counts:[500,200,25],shortfall:0});
  assert.deepEqual(demand(20,50,10),{counts:[10,1],shortfall:3});
  assert.deepEqual(demand(0,100),{counts:[0],shortfall:4});
  assert.deepEqual(demand(20,0,100),{counts:[0,0],shortfall:4});
  assert.deepEqual(demand(1e9,100,100,100,100,100,100),{counts:Array(6).fill(1e9),shortfall:0});
});

test('Fractions carry forward and only displayed counts are floored',()=>{
  // 3 × 50% = 1.5, then × 70% = 1.05. Flooring the first step would give 0.
  assert.deepEqual(demand(3,50,70).counts,[1,1]);
  // 1.5 × 50% = 0.75. Rounding the first step up would give 1.
  assert.deepEqual(demand(3,50,50).counts,[1,0]);
  // Binary floating point gives 28.999999999999996 here.
  assert.deepEqual(demand(100,29).counts,[29]);
  assert.deepEqual(demand(1e9,99.99,99.99,99.99,99.99,99.99,99.99).counts,
    [999900000,999800010,999700029,999600059,999500099,999400149]);
});

test('A missing or invalid rate leaves that step and later steps unknown',()=>{
  for(const rate of [undefined,...invalid,100.01,12.345,0.1+0.2])
    assert.deepEqual(demand(1000,50,rate,10),{counts:[500,null,null],shortfall:null});
  assert.deepEqual(demand(1000,undefined),{counts:[null],shortfall:null});
});

test('Shortfall needs a known store requirement',()=>{
  const steps=[{label:'A',rate:10}];
  const shortfall=change=>plan({...costs,...change,demand:{base:10,steps}}).demand;
  assert.deepEqual(shortfall({}),{counts:[1],shortfall:3});
  assert.deepEqual(shortfall({currentStores:undefined}),{counts:[1],shortfall:3});
  for(const change of [{ordersPerStore:undefined},{price:0.8},{fixedCost:undefined}])
    assert.deepEqual(shortfall(change),{counts:[1],shortfall:null});
});

test('Invalid demand bases and step lists return null',()=>{
  const steps=[{label:'A',rate:10}];
  for(const base of [undefined,...invalid,0.5,1e9+1])assert.equal(plan({...costs,demand:{base,steps}}).demand,null);
  for(const value of [undefined,null,[],{},'A',Array(7).fill(steps[0])])
    assert.equal(plan({...costs,demand:{base:10,steps:value}}).demand,null);
});

test('Receipts lag sales while costs are paid in the month',()=>{
  assert.deepEqual(cashOf(),{rows:[row(0,800,200),row(800,880,120),row(1100,770,450)],low:120,gap:180,first:0,pending:600});
  assert.deepEqual(cashOf({delay:0}),{rows:[row(800,800,1000),row(1000,880,1120),row(700,770,1050)],low:1000,gap:0,first:null,pending:0});
  const late=cashOf({delay:3});
  assert.deepEqual(late.rows.map(r=>r.receipts),[0,0,100]);
  assert.deepEqual([late.low,late.gap,late.first,late.pending],[-1350,1650,0,2400]);
  assert.equal(cashOf({delay:12}).pending,2400);
});

test('The reserve is breached only below its exact value',()=>{
  const at=reserve=>{const r=cashOf({reserve});return [r.gap,r.first]};
  assert.deepEqual(at(120),[0,null]);
  assert.deepEqual(at(120.0001),[0.0001,1]);
  assert.deepEqual(at(200),[80,1]);
  assert.deepEqual(at(0),[0,null]);
});

test('Amounts stay exact in decimals and beyond safe integers',()=>{
  const small=cashOf({opening:0.3,reserve:0.1,delay:0,months:[{label:'A',orders:0,extraIn:0.1,extraOut:0.3}]},{fixedCost:0});
  assert.deepEqual(small,{rows:[row(0.1,0.3,0.1)],low:0.1,gap:0,first:null,pending:0});
  // Receipts and payments exceed 2^53 units. Floating point would lose the last unit.
  const months=[{label:'A',orders:999999,extraIn:0.0001}];
  const large=cashOf({opening:0,reserve:0.0001,delay:0,months},{fixedCost:0,price:999999.9999,variableCost:999999.9999});
  assert.deepEqual([large.low,large.gap,large.first],[0.0001,0,null]);
  const top=cashOf({opening:1e6,reserve:1e6,delay:12,months:Array(12).fill({label:'A',orders:1e6,extraOut:1e6})},
    {fixedCost:1e6,price:1e6,variableCost:1e6});
  assert.deepEqual([top.low,top.gap,top.first,top.pending],[-12000023000000,12000024000000,0,12e12]);
});

test('Results match closed-form integer sums',()=>{
  let seed=1;
  const next=max=>{
    seed=seed*48271%2147483647;
    return seed%(max+1);
  };
  const text=u=>(u<0n?'-':'')+(u<0n?-u:u)/10000n+'.'+String((u<0n?-u:u)%10000n).padStart(4,'0');
  const number=u=>Number(text(u))+0;
  const amount=()=>BigInt(next(1)?next(1e9)*10:next(1e5));
  const sum=list=>list.reduce((a,n)=>a+n,0n);
  for(let run=0;run<2000;run++){
    const [fixed,price,variable,opening,reserve]=Array.from({length:5},amount),delay=next(12);
    const months=Array.from({length:1+next(11)},()=>({orders:next(1)?next(1e6):next(50),in:amount(),out:amount()}));
    const sales=months.map(m=>price*BigInt(m.orders));
    const balances=months.map((_,i)=>opening+sum(sales.slice(0,Math.max(0,i+1-delay)))+
      sum(months.slice(0,i+1).map(m=>m.in-m.out-fixed-variable*BigInt(m.orders))));
    const low=balances.reduce((a,n)=>n<a?n:a),first=balances.findIndex(n=>n<reserve);
    const actual=plan({fixedCost:number(fixed),price:number(price),variableCost:number(variable),cash:{
      opening:number(opening),reserve:number(reserve),delay,
      months:months.map(m=>({label:'M',orders:m.orders,extraIn:number(m.in),extraOut:number(m.out)}))
    }}).cash;
    assert.deepEqual(actual,{
      rows:months.map((m,i)=>row(number((sales[i-delay]??0n)+m.in),number(fixed+variable*BigInt(m.orders)+m.out),number(balances[i]))),
      low:number(low),gap:number(low<reserve?reserve-low:0n),first:first<0?null:first,
      pending:number(sum(sales.slice(Math.max(0,months.length-delay))))
    });

    const base=next(1e9),rates=Array.from({length:1+next(5)},()=>next(1e4));
    assert.deepEqual(demand(base,...rates.map(r=>r/100)).counts,rates.map((_,i)=>
      Number(rates.slice(0,i+1).reduce((a,r)=>a*BigInt(r),BigInt(base))/10n**BigInt(4*i+4))));
  }
});

test('Any missing or invalid cash input returns null',()=>{
  const month=change=>cashOf({months:[cash.months[0],{...cash.months[1],...change}]});
  for(const value of [undefined,...invalid,0.00001,0.1+0.2,1e6+0.0001]){
    for(const key of ['fixedCost','price','variableCost'])assert.equal(cashOf({},{[key]:value}),null);
    for(const key of ['opening','reserve'])assert.equal(cashOf({[key]:value}),null);
    // Only the optional extras may be left out.
    for(const key of ['extraIn','extraOut'])assert.equal(month({[key]:value})===null,value!=null);
  }
  for(const value of [undefined,...invalid,0.5,1e6+1])assert.equal(month({orders:value}),null);
  for(const delay of [undefined,...invalid,0.5,13])assert.equal(cashOf({delay}),null);
  for(const months of [undefined,null,[],{},[null],Array(13).fill(cash.months[0])])assert.equal(cashOf({months}),null);
});

test('Cash works without store counts or a positive margin',()=>{
  assert.deepEqual(cashOf({},{ordersPerStore:undefined,currentStores:undefined}),cashOf());
  const loss=cashOf({delay:0},{price:0.5});
  assert.deepEqual(loss.rows.map(r=>r.balance),[400,-230,-750]);
  assert.deepEqual([loss.low,loss.gap,loss.first],[-750,1050,1]);
});

test('Zero amounts never produce negative zero',()=>{
  const months=[{label:'A',orders:-0,extraIn:-0,extraOut:-0}];
  assert.deepEqual(cashOf({opening:-0,reserve:-0,delay:-0,months},{fixedCost:-0,price:-0,variableCost:-0}),
    {rows:[row(0,0,0)],low:0,gap:0,first:null,pending:0});
  assert.deepEqual(demand(-0,-0),{counts:[0],shortfall:4});
});

test('Inputs are not mutated',()=>{
  const freeze=v=>{
    if(v&&typeof v==='object')Object.values(Object.freeze(v)).forEach(freeze);
    return v;
  };
  const input={...costs,demand:{base:10,steps:[{label:'A',rate:50},{label:'B'}]},cash};
  // The source runs in strict mode here, so any write to a frozen object throws.
  const frozen=freeze(structuredClone(input));
  assert.deepEqual(plan(frozen),plan(frozen));
  assert.deepEqual(frozen,input);
});
