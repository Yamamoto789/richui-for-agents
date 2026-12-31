import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../src/protocol/capacity.js',import.meta.url),'utf8');
const context=vm.createContext({});
vm.runInContext('"use strict";\n'+source,context);
// Copy out of the vm realm so strict equality compares values, not prototypes.
const plan=b=>({...context.capacityPlan(b)});
const result=(margin,orders,stores,gap,issue=null)=>({margin,orders,stores,gap,issue});
const base={fixedCost:480,price:2,variableCost:0.8,ordersPerStore:100,currentStores:4};
const invalid=[undefined,null,NaN,Infinity,-Infinity,-1,1e9+1,'','2',true,[],{},2n];

test('Source embeds as one global function',()=>{
  assert.deepEqual(Object.keys(context),['capacityPlan']);
  assert.doesNotMatch(source,/`|^\s*(?:import|export)\b/m);
});

test('A fixed cost increase adds one store',()=>{
  assert.deepEqual(plan(base),result(1.2,400,4,0));
  assert.deepEqual(plan({...base,fixedCost:600}),result(1.2,500,5,1));
});

test('Decimal ceilings stay exact',()=>{
  const cases=[
    [0.1,0.3,0.2,0.1,1],[1.2,0.3,0.2,0.1,12],[1.2001,0.3,0.2,0.1,13],
    [0.7,0.8,0.7,0.1,7],[4.35,1.01,1,0.01,435],[0.0001,1e9,0,1e9,1],
    [1e9,0.0001,0,0.0001,1e13],[1e9,1e9,999999999.9999,0.0001,1e13],
    [999999999.9999,0.0003,0,0.0003,3333333333333],[1e9,0.0003,0,0.0003,3333333333334]
  ];
  for(const [fixedCost,price,variableCost,margin,orders] of cases)
    assert.deepEqual(plan({fixedCost,price,variableCost,ordersPerStore:1,currentStores:0}),result(margin,orders,orders,orders));
});

test('Results match integer arithmetic across the supported range',()=>{
  let seed=1;
  const next=max=>{
    seed=seed*48271%2147483647;
    return Math.floor(seed/2147483647*10**(1+seed%Math.log10(max)))+1;
  };
  const money=u=>Number(Math.floor(u/1e4)+'.'+String(u%1e4).padStart(4,'0'));
  const ceil=(a,b)=>Number((BigInt(a)+BigInt(b)-1n)/BigInt(b));
  for(let i=0;i<5000;i++){
    const margin=next(1e9),variable=next(1e9),ordersPerStore=next(1e9),currentStores=next(1e9);
    // Include exact multiples and their neighbours, where a rounded quotient would fail.
    const multiple=margin*Math.max(1,Math.floor(next(1e13)/margin));
    for(const fixed of [multiple-1,multiple,multiple+1]){
      const orders=ceil(fixed,margin),stores=ceil(orders,ordersPerStore);
      assert.deepEqual(plan({fixedCost:money(fixed),price:money(margin+variable),variableCost:money(variable),ordersPerStore,currentStores}),
        result(money(margin),orders,stores,Math.max(0,stores-currentStores)));
    }
  }
});

test('Zero costs and surplus stores never give a negative gap',()=>{
  assert.deepEqual(plan({...base,fixedCost:0,currentStores:0}),result(1.2,0,0,0));
  assert.deepEqual(plan({...base,fixedCost:-0,variableCost:-0,currentStores:-0}),result(2,0,0,0));
  assert.deepEqual(plan({...base,currentStores:1e9}),result(1.2,400,4,0));
  assert.deepEqual(plan({...base,ordersPerStore:1e9,currentStores:0}),result(1.2,400,1,1));
});

test('Missing or invalid costs keep only a known margin',()=>{
  for(const value of [...invalid,0.00001,0.1+0.2]){
    assert.deepEqual(plan({...base,fixedCost:value}),result(1.2,null,null,null,'costs'));
    assert.deepEqual(plan({...base,price:value}),result(null,null,null,null,'costs'));
    assert.deepEqual(plan({...base,variableCost:value}),result(null,null,null,null,'costs'));
  }
  assert.deepEqual(plan({}),result(null,null,null,null,'costs'));
  // A missing input is reported before a loss-making margin.
  assert.deepEqual(plan({price:1,variableCost:2}),result(-1,null,null,null,'costs'));
});

test('Non-positive margins stop the plan even without fixed cost',()=>{
  for(const fixedCost of [0,480]){
    assert.deepEqual(plan({...base,fixedCost,price:0.8}),result(0,null,null,null,'margin'));
    assert.deepEqual(plan({...base,fixedCost,price:0.2,variableCost:0.3}),result(-0.1,null,null,null,'margin'));
    assert.deepEqual(plan({...base,fixedCost,price:-0,variableCost:0}),result(0,null,null,null,'margin'));
  }
});

test('Missing or invalid volumes keep earlier results',()=>{
  for(const value of [...invalid,0.5]){
    assert.deepEqual(plan({...base,ordersPerStore:value}),result(1.2,400,null,null,'volume'));
    assert.deepEqual(plan({...base,currentStores:value}),result(1.2,400,4,null,'stores'));
  }
  assert.deepEqual(plan({...base,ordersPerStore:0}),result(1.2,400,null,null,'volume'));
  assert.deepEqual(plan({fixedCost:480,price:2,variableCost:0.8}),result(1.2,400,null,null,'volume'));
});

test('Inputs are not mutated',()=>{
  for(const input of [base,{...base,price:0.5},{...base,currentStores:null},{}]){
    // The source runs in strict mode here, so any write to a frozen object throws.
    const frozen=Object.freeze({...input});
    plan(frozen);
    assert.deepEqual(frozen,input);
  }
});
