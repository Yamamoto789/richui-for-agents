import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../modules/business/stress-plan.js',import.meta.url),'utf8');
const context=vm.createContext({});
const before=Object.keys(context);
vm.runInContext('"use strict";\n'+source,context);
// Clone out of the vm realm so strict equality compares values, not prototypes.
const plan=(...args)=>structuredClone(context.stressPlan(...args));

// Every figure here is synthetic.
const shop=Object.freeze({price:50,variableCost:20,fixedCost:1000,opening:5000,reserve:2000,cac:40,customers:100,leads:200,
  capacity:120,conversion:10,churn:5,elasticity:1,delay:1,months:3});
// Nothing moves here unless a test asks for it.
const still=Object.freeze({price:10,variableCost:0,fixedCost:0,opening:0,reserve:0,cac:0,customers:0,leads:0,
  capacity:100000,conversion:0,churn:0,elasticity:0,delay:0,months:1});
const run=(base,fields,changes)=>{
  const r=changes===undefined?plan(Object.freeze({...base,...fields})):plan(Object.freeze({...base,...fields}),Object.freeze({...changes}));
  assert.notEqual(r,null,JSON.stringify([fields,changes]));
  return r;
};
const column=(r,key)=>r.rows.map(row=>row[key]);

test('The plan embeds as one standalone function',()=>{
  assert.deepEqual(Object.keys(context).filter(key=>!before.includes(key)),['stressPlan']);
  assert.doesNotMatch(source,/`|\\\r?\n|^\s*(?:import|export)\b|\(\?<[!=]|<\/script/m);
});

test('A three month plan matches the hand calculation',()=>{
  assert.deepEqual(plan(shop),{
    rows:[
      {month:1,retained:95,acquired:20,customers:115,revenue:5750,receipts:0,cost:4100,profit:1650,cash:900},
      {month:2,retained:110,acquired:10,customers:120,revenue:6000,receipts:5750,cost:3800,profit:2200,cash:2850},
      {month:3,retained:114,acquired:6,customers:120,revenue:6000,receipts:6000,cost:3640,profit:2360,cash:5210}],
    conversion:10,retention:95,ltv:600,ltvCac:15,burn:0,minCash:900,endCash:5210,receivables:6000,
    firstLoss:null,firstDeficit:null,firstBreach:1});
});

test('Changes replace inputs, and price also moves conversion from the original price',()=>{
  // Up 20% at elasticity 1 takes 20% off a 10% conversion.
  const r=run(shop,{},{price:60});
  assert.equal(r.conversion,8);
  assert.deepEqual(column(r,'acquired'),[16,14,6]);
  assert.equal(run(shop,{},{price:40}).conversion,12);
  assert.equal(run(shop,{elasticity:0},{price:500}).conversion,10);
  // A changed conversion is the starting point for the price effect.
  assert.equal(run(shop,{},{price:60,conversion:20}).conversion,16);
  // Setting the same value directly gives the same plan when price has no effect on it.
  for(const [key,value] of Object.entries({variableCost:25.5,fixedCost:0,cac:0,capacity:90,conversion:33.33,churn:0,delay:0,leads:7}))
    assert.deepEqual(run(shop,{},{[key]:value}),run(shop,{[key]:value}),key);
  assert.notDeepEqual(run(shop,{},{price:60}),run(shop,{price:60}));
  assert.deepEqual(run(shop,{},{price:50}),plan(shop));
  assert.deepEqual(plan(shop,{}),plan(shop));
  assert.deepEqual(plan(shop,{price:undefined,label:'Base'}),plan(shop));
});

test('Adjusted conversion stays between 0 and 100',()=>{
  const reach=(fields,price)=>{const r=run(still,{leads:100,...fields},{price});return [r.conversion,r.rows[0].acquired]};
  assert.deepEqual(reach({conversion:50,elasticity:5},12),[0,0]);
  assert.deepEqual(reach({conversion:50,elasticity:5},1000000),[0,0]);
  assert.deepEqual(reach({conversion:50,elasticity:5},8),[100,100]);
  assert.deepEqual(reach({conversion:50,elasticity:5},.01),[100,100]);
  assert.deepEqual(reach({conversion:0,elasticity:5},12),[0,0]);
  assert.deepEqual(reach({price:.01,conversion:100,elasticity:.01},.02),[99,99]);
});

test('Deals round down without losing a person to binary fractions',()=>{
  const deals=(leads,conversion,fields,changes)=>run(still,{leads,conversion,...fields},changes).rows[0].acquired;
  // Multiplying these as decimals lands just below the whole number.
  for(const [leads,conversion,want] of [[1000,32.3,323],[1000,64.1,641],[10000,.57,57],[10000,1.13,113],[100000,64.1,64100],[100000,83.85,83850]])
    assert.equal(deals(leads,conversion),want,leads+' at '+conversion);
  assert.equal(deals(1000,5,{elasticity:.1},{price:16}),47);
  assert.equal(deals(1000,12,{elasticity:.1},{price:15}),114);
  assert.equal(deals(1000,10,{elasticity:1,price:100},{price:110}),90);
  // Real fractions still round down.
  assert.equal(deals(99999,99.99),99989);
  assert.equal(deals(1,99.99),0);
  assert.equal(deals(3,33.33),0);
  assert.equal(deals(100000,100,{price:999999.99,elasticity:.01},{price:1000000}),99999);
});

test('Churn rounds down and leaves before new customers arrive',()=>{
  const kept=(customers,churn)=>run(still,{customers,churn}).rows[0].retained;
  assert.deepEqual([kept(19,5),kept(20,5),kept(100,29),kept(100000,.01),kept(100000,99.99),kept(9,100),kept(9,0)],[19,19,71,99990,10,0,9]);
  // This month's new customers first churn next month.
  const r=run(still,{leads:10,conversion:100,churn:50,months:3});
  assert.deepEqual([column(r,'retained'),column(r,'customers')],[[0,5,8],[10,15,18]]);
});

test('Existing customers fill capacity first, and only new customers cost CAC',()=>{
  const full=run(still,{customers:100,leads:50,conversion:100,capacity:80,cac:10,churn:10,months:2});
  assert.deepEqual([column(full,'retained'),column(full,'acquired'),column(full,'cost')],[[80,72],[0,8],[0,80]]);
  const closed=run(still,{customers:100,leads:50,conversion:100,capacity:0,fixedCost:5});
  assert.deepEqual(closed.rows[0],{month:1,retained:0,acquired:0,customers:0,revenue:0,receipts:0,cost:5,profit:-5,cash:-5});
  // Customers beyond capacity are gone for good, not queued.
  assert.deepEqual(column(run(still,{customers:100,capacity:30,churn:10,months:2}),'customers'),[30,27]);
});

test('Receipts follow revenue after the delay while costs are paid at once',()=>{
  const delayed=delay=>run(still,{customers:10,variableCost:4,opening:100,delay,months:4});
  assert.deepEqual([column(delayed(0),'receipts'),delayed(0).receivables],[[100,100,100,100],0]);
  assert.deepEqual([column(delayed(2),'receipts'),column(delayed(2),'cash'),delayed(2).receivables],[[0,0,100,100],[60,20,80,140],200]);
  assert.deepEqual([column(delayed(6),'receipts'),delayed(6).receivables,delayed(6).endCash],[[0,0,0,0],400,-60]);
  for(const delay of [0,2,6])assert.deepEqual(column(delayed(delay),'profit'),[60,60,60,60]);
});

test('Value, burn and cash follow their definitions',()=>{
  const r=run(shop,{churn:3},{});
  assert.equal(r.ltv,1000);
  assert.equal(r.ltvCac,25);
  assert.equal(r.retention,97);
  assert.equal(run(shop,{churn:29.11}).retention,70.89);
  // LTV is undefined without churn. The ratio also needs a CAC.
  assert.deepEqual([run(shop,{churn:0}).ltv,run(shop,{churn:0}).ltvCac],[null,null]);
  assert.deepEqual([run(shop,{cac:0}).ltv,run(shop,{cac:0}).ltvCac],[600,null]);
  // Selling below variable cost gives a negative value. At cost it is zero, not missing.
  assert.deepEqual([run(shop,{variableCost:60}).ltv,run(shop,{variableCost:60}).ltvCac],[-200,-5]);
  assert.deepEqual([run(shop,{variableCost:50}).ltv,run(shop,{variableCost:50}).ltvCac],[0,0]);
  const spending=run(still,{fixedCost:10,opening:100,months:3});
  assert.deepEqual([spending.burn,spending.minCash,spending.endCash],[10,70,70]);
  assert.equal(run(still,{customers:10,opening:100}).burn,0);
  // The opening balance counts as a low point.
  assert.deepEqual([run(still,{customers:10,opening:100}).minCash,run(still,{customers:10,opening:100}).endCash],[100,200]);
});

test('First months separate a loss, a deficit and a reserve breach',()=>{
  const first=(fields,changes)=>{const r=run(still,fields,changes);return [r.firstLoss,r.firstDeficit,r.firstBreach]};
  assert.deepEqual(first({fixedCost:10,opening:35,reserve:20,months:5}),[1,4,2]);
  // Exactly zero cash, zero profit or cash at the reserve is not a breach.
  assert.deepEqual(first({fixedCost:10,opening:20,months:2}),[1,null,null]);
  assert.deepEqual(first({customers:1,fixedCost:10,opening:5,reserve:5,months:2}),[null,null,null]);
  // The opening balance alone can be below the reserve, even if cash later recovers.
  assert.deepEqual(first({customers:10,opening:5,reserve:20,months:2}),[null,null,0]);
  // A profitable plan can still run out of cash.
  assert.deepEqual(first({customers:10,variableCost:5,opening:60,delay:2,months:3}),[null,2,2]);
  // Losses that start later are reported when they start.
  assert.deepEqual(first({customers:4,churn:50,fixedCost:15,opening:100,months:4}),[2,null,null]);
});

test('Money is exact to the cent',()=>{
  const r=run(still,{customers:3,price:.1,variableCost:.07,fixedCost:.01,opening:.3,months:3});
  assert.deepEqual([column(r,'revenue'),column(r,'cost'),column(r,'profit'),column(r,'cash')],
    [[.3,.3,.3],[.22,.22,.22],[.08,.08,.08],[.38,.46,.54]]);
  const top=run(still,{price:1000000,variableCost:999999.99,fixedCost:999999.99,cac:1000000,opening:1000000,
    customers:100000,leads:100000,conversion:100,churn:100,months:24});
  // Each month sells 100000 orders at one cent of margin, and replaces every customer at full CAC.
  assert.equal(top.rows[23].cash,-2400022975999.76);
  assert.equal(top.rows[23].profit,-100000998999.99);
});

test('Generated plans match an exact fraction model',()=>{
  // Repeats the rules with fractions and shares no code with the plan.
  const cents=v=>BigInt(v.toFixed(2).replace('.','')),money=n=>Number(n)/100;
  const model=(x,changes)=>{
    const now={...x,...changes},whole=key=>BigInt(now[key]);
    const from=cents(x.price),price=cents(now.price),bottom=100n*from;
    let top=cents(now.conversion)*(bottom-cents(x.elasticity)*(price-from));
    if(top<0n)top=0n;
    if(top>10000n*bottom)top=10000n*bottom;
    const demand=whole('leads')*top,divisor=10000n*bottom;
    let cumulativeLoss=0n;
    let customers=whole('customers'),cash=cents(x.opening);
    const balances=[cash],rows=[];
    for(let month=1;month<=x.months;month++){
      const previous=cumulativeLoss;
      cumulativeLoss+=customers*cents(now.churn);
      customers-=cumulativeLoss/10000n-previous/10000n;
      const deals=BigInt(month)*demand/divisor-BigInt(month-1)*demand/divisor;
      if(customers>whole('capacity'))customers=whole('capacity');
      const retained=customers,room=whole('capacity')-retained;
      customers+=deals<room?deals:room;
      const revenue=customers*price,cost=customers*cents(now.variableCost)+cents(now.fixedCost)+(customers-retained)*cents(now.cac);
      rows.push({month,retained,acquired:customers-retained,customers,revenue,cost,profit:revenue-cost});
      const receipts=rows.find(row=>row.month===month-now.delay)?.revenue??0n;
      cash+=receipts-cost;
      balances.push(cash);
      Object.assign(rows.at(-1),{receipts,cash});
    }
    const at=i=>i<0?null:i,month=i=>i<0?null:i+1;
    const total=key=>rows.reduce((sum,row)=>sum+row[key],0n);
    return {rows:rows.map(row=>({month:row.month,retained:Number(row.retained),acquired:Number(row.acquired),customers:Number(row.customers),
      revenue:money(row.revenue),receipts:money(row.receipts),cost:money(row.cost),profit:money(row.profit),cash:money(row.cash)})),
    conversion:Number(top)/Number(100n*bottom),minCash:money(balances.reduce((low,v)=>v<low?v:low)),endCash:money(cash),
    receivables:money(total('revenue')-total('receipts')),firstLoss:month(rows.findIndex(row=>row.profit<0n)),
    firstDeficit:at(balances.findIndex(v=>v<0n)),firstBreach:at(balances.findIndex(v=>v<cents(x.reserve)))};
  };
  let seed=20260731;
  const pick=(low,high,steps=1)=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    // Limits are frequent on purpose. The lowest bits repeat too soon to choose them.
    const turn=(seed>>>8)%8,place=turn===0?0:turn===1?1:seed/2**32;
    return Math.round((low+(high-low)*place)*steps)/steps;
  };
  for(let i=0;i<4000;i++){
    const most=i%2?1000000:200,crowd=i%3?300:100000;
    const x={price:pick(.01,most,100),variableCost:pick(0,most,100),fixedCost:pick(0,1000000,100),opening:pick(0,1000000,100),
      reserve:pick(0,100000,100),cac:pick(0,most,100),customers:pick(0,crowd),leads:pick(0,crowd),capacity:pick(0,crowd),
      conversion:pick(0,100,100),churn:pick(0,100,100),elasticity:pick(0,5,100),delay:pick(0,6),months:pick(1,24)};
    const all={price:pick(.01,most,100),variableCost:pick(0,most,100),fixedCost:pick(0,1000000,100),cac:pick(0,most,100),
      capacity:pick(0,crowd),conversion:pick(0,100,100),churn:pick(0,100,100),delay:pick(0,6),leads:pick(0,crowd)};
    const changes=Object.fromEntries(Object.entries(all).filter((_,k)=>i>>k&1));
    const r=run(x,{},changes),label=JSON.stringify([x,changes]);
    const {retention,ltv,ltvCac,burn,...rest}=r;
    assert.deepEqual(rest,model(x,changes),label);
    const now={...x,...changes},near=(a,b)=>assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(b)),label);
    near(retention,100-now.churn);
    near(burn,Math.max(0,(x.opening-r.endCash)/x.months));
    if(now.churn)near(ltv,money(cents(now.price)-cents(now.variableCost))/(now.churn/100));
    else assert.equal(ltv,null);
    if(now.churn&&now.cac)near(ltvCac,ltv/now.cac);
    else assert.equal(ltvCac,null);
    // Only plain numbers and nulls come back, so JSON keeps everything. -0 would not survive.
    assert.deepEqual(JSON.parse(JSON.stringify(r)),r,label);
  }
});

test('Inputs at each limit work and anything past it returns null',()=>{
  const money=[0,1000000,.005],count=[0,100000,.5],percent=[0,100,.005];
  const limits={price:[.01,1000000,.005],variableCost:money,fixedCost:money,opening:money,reserve:money,cac:money,customers:count,leads:count,
    capacity:count,conversion:percent,churn:percent,elasticity:[0,5,.005],delay:[0,6,.5],months:[1,24,.5]};
  assert.deepEqual(Object.keys(limits).sort(),Object.keys(shop).sort());
  const adjustable=['price','variableCost','fixedCost','cac','capacity','conversion','churn','delay','leads'];
  for(const [key,[low,high,fine]] of Object.entries(limits)){
    const bad=[low-1,low-fine,high+fine,high+1,low+fine,(low+high)/2+.001,NaN,Infinity,-Infinity,null,'5','',true,[5],{},5n];
    for(const value of [low,high])run(shop,{[key]:value});
    for(const value of [...bad,undefined])assert.equal(plan({...shop,[key]:value}),null,key+' '+String(value));
    const {[key]:gone,...partial}=shop;
    assert.equal(plan(partial),null,key+' missing');
    if(adjustable.includes(key)){
      for(const value of [low,high])run(shop,{},{[key]:value});
      for(const value of bad)assert.equal(plan(shop,{[key]:value}),null,'changed '+key+' '+String(value));
      // A valid change does not excuse a broken original.
      assert.equal(plan({...shop,[key]:-1},{[key]:high}),null,key);
    }else assert.equal(plan(shop,{[key]:shop[key]}),null,key+' cannot change');
  }
  for(const value of [undefined,null,'plan',7,[],{}])assert.equal(plan(value),null);
  for(const value of [null,'plan',7,true,[]])assert.equal(plan(shop,value),null);
});

test('Two decimals are accepted however they are stored, and -0 counts as 0',()=>{
  for(const value of [.07,.29,1.1,1.15,4.35,64.1,99.99])run(shop,{churn:value,conversion:value,price:value});
  assert.equal(plan({...shop,price:.1+.2}),null);
  const r=run(still,{opening:-0,fixedCost:-0,churn:-0,conversion:-0},{price:20});
  for(const value of [r.minCash,r.endCash,r.conversion,r.burn,r.rows[0].cash,r.rows[0].cost])assert.ok(Object.is(value,0));
});

test('Inputs stay as they were and calls do not affect each other',()=>{
  const x={...shop},changes={price:60,delay:3},copies=structuredClone([x,changes]);
  const once=plan(x,changes);
  assert.deepEqual([x,changes],copies);
  plan(shop,{leads:0});
  assert.deepEqual(plan(x,changes),once);
});
