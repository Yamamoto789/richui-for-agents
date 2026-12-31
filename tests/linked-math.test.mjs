import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../'+name+'.js',import.meta.url),'utf8');
const source=read('modules/business/linked');
const parts=['capacity','projection','investment','venture'];
const context=vm.createContext({});
vm.runInContext('"use strict";\n'+parts.map(name=>read('src/protocol/'+name)).join('')+source,context);
// Clone out of the vm realm so strict equality compares values, not prototypes. Keeps -0 and NaN visible.
const plan=(...args)=>structuredClone(context.linkedPlan(...args));
const direct=(name,b)=>structuredClone(context[name](b));
const freeze=o=>{
  if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}
  return o;
};
const yes={method:'timmons',label:'Trial',detail:'Repeat orders',status:'supported',source:'Test log',action:'Repeat'};
const no={...yes,status:'blocked',source:'Failed trial'};
// 1000 × 50% × 40% = 200 reachable, × 12.5% = 25 adopted, 20 stores and 2000 orders a month.
const base=freeze({type:'linked',demand:{base:1000,steps:[{label:'Fit',rate:50},{label:'Reach',rate:40}]},
  adoption:12.5,maxStores:20,ordersPerStore:100,price:5,variableCost:3,fixedCost:3000,
  opening:8000,reserve:2000,initial:5000,rate:1,delay:0,periods:6,checks:[yes]});
const of=(change={},original)=>plan({...base,...change},original);
const funnel=(count,...rates)=>({base:count,steps:rates.map(rate=>({label:'Step',rate}))});
const row=(receipts,payments,balance)=>({receipts,payments,balance});
const near=(actual,expected,tolerance)=>
  assert.ok(Math.abs(actual-expected)<=tolerance,actual+' is not within '+tolerance+' of '+expected);
const pick=(r,...keys)=>keys.map(key=>r[key]);
const invalid=[undefined,null,NaN,Infinity,-Infinity,-1,-0.01,'','2',true,[],{},2n];
const fields=['reachable','adopted','stores','orders','capacity','cash','investment','flows','review','recheck','decision','issues'];

let seed=1;
const next=max=>{
  seed=seed*48271%2147483647;
  return seed%(max+1);
};

test('Source embeds as one self-contained global function',()=>{
  assert.deepEqual(Object.keys(context),['capacityPlan','projectionPlan','investmentPlan','venturePlan','linkedPlan']);
  assert.doesNotMatch(source,/`|\\\r?\n|\/\*|^\s*(?:import|export)\b/m);
  // The viewer embeds functions through toString, so helpers must live inside.
  const other=vm.createContext({});
  vm.runInContext([...parts,'linked'].map(name=>context[name+'Plan']).join('\n'),other);
  assert.deepEqual(structuredClone(other.linkedPlan(base)),of());
});

test('A complete plan matches hand calculations',()=>{
  const r=of();
  assert.deepEqual(Object.keys(r),fields);
  assert.deepEqual(pick(r,'reachable','adopted','stores','orders'),[200,25,20,2000]);
  assert.deepEqual(r.capacity,{margin:2,orders:1500,stores:15,gap:0,issue:null});
  assert.deepEqual(r.flows,Array(6).fill(1000));
  assert.deepEqual(r.cash,{rows:[4000,5000,6000,7000,8000,9000].map(n=>row(10000,9000,n)),low:3000,gap:0,first:null,pending:0});
  near(r.investment.npv,795.476475,1e-6);
  assert.deepEqual([r.investment.payback,r.investment.funding],[5,5000]);
  assert.deepEqual(pick(r,'review','recheck','decision','issues'),[{decision:'ready',gaps:0,blocked:0},[],'ready',[]]);
});

test('Adoption floors the reachable count exactly',()=>{
  const adopted=(count,adoption)=>of({demand:funnel(count,100),adoption}).adopted;
  // Binary floating point gives 56.99999999999999 and 112.99999999999999 here.
  assert.equal(adopted(10000,0.57),57);
  assert.equal(adopted(10000,1.13),113);
  assert.deepEqual([adopted(3,33.33),adopted(3,33.34),adopted(1,99.99),adopted(1,100)],[0,1,0,1]);
  assert.deepEqual([adopted(0,100),adopted(1e9,0),adopted(1e9,100),adopted(1e9,99.99),adopted(999999999,0.01)],[0,0,1e9,999900000,99999]);
  // The projection floors first: 3 × 50% = 1 reachable, so 70% adopts none.
  assert.deepEqual(pick(of({demand:funnel(3,50),adoption:70}),'reachable','adopted'),[1,0]);
  for(let i=0;i<3000;i++){
    const count=next(1e9),hundredths=next(10000);
    assert.equal(adopted(count,hundredths/100),Number(BigInt(count)*BigInt(hundredths)/10000n));
    // Whole results are where a rounded product would fall one short.
    assert.equal(adopted(10000,hundredths/100),hundredths);
  }
});

test('Stores are capped by adoption and by the limit',()=>{
  const stores=(adoption,maxStores)=>of({adoption,maxStores}).stores;
  assert.deepEqual([stores(12.5,24),stores(12.5,25),stores(12.5,26),stores(12.5,0),stores(0,20)],[24,25,25,0,0]);
  const none=of({maxStores:0});
  assert.deepEqual([none.orders,none.capacity.gap,none.flows],[0,15,Array(6).fill(-3000)]);
  assert.deepEqual(none.issues,['volume','reserve','npv']);
});

test('Orders above the supported range are unknown, not clamped',()=>{
  const large=(maxStores,ordersPerStore)=>of({demand:funnel(1e9,100),adoption:100,maxStores,ordersPerStore});
  assert.equal(large(1000,1000).orders,1e6);
  assert.equal(large(1e6,1).orders,1e6);
  for(const r of [large(1001,1000),large(1e6,1e6)]){
    assert.deepEqual(pick(r,'orders','cash','flows','investment'),[null,null,null,null]);
    assert.notEqual(r.stores,null);
    assert.equal(r.capacity.issue,null);
    assert.deepEqual([r.decision,r.issues],['verify',['unknown']]);
  }
});

test('Capacity uses the linked store count',()=>{
  assert.deepEqual(of({maxStores:14}).capacity,direct('capacityPlan',{...base,currentStores:14}));
  assert.equal(of({maxStores:14}).capacity.gap,1);
});

test('The initial outlay leaves once, before the first month',()=>{
  // Only t0 is below the reserve. The first month recovers exactly to it.
  const early=of({opening:6000});
  assert.deepEqual([early.cash.rows[0],early.cash.low,early.cash.gap,early.cash.first],[row(10000,9000,2000),1000,1000,-1]);
  assert.deepEqual([early.decision,early.issues],['verify',['reserve']]);
  const exact=of({opening:7000}).cash;
  assert.deepEqual([exact.low,exact.gap,exact.first],[2000,0,null]);
  const cent=of({opening:6999.99}).cash;
  assert.deepEqual([cent.low,cent.gap,cent.first],[1999.99,0.01,-1]);
  const debt=of({opening:0,reserve:0}).cash;
  assert.deepEqual([debt.low,debt.gap,debt.first,debt.rows[5].balance],[-5000,5000,-1,1000]);
});

test('Delay moves receipts only and leaves the rest pending',()=>{
  const r=of({delay:1});
  assert.deepEqual(r.flows,[-9000,1000,1000,1000,1000,1000]);
  assert.deepEqual(r.cash.rows.map(x=>x.balance),[-6000,-5000,-4000,-3000,-2000,-1000]);
  assert.deepEqual([r.cash.low,r.cash.gap,r.cash.first,r.cash.pending],[-6000,8000,0,10000]);
  assert.deepEqual(r.issues,['reserve','npv']);
  for(const delay of [6,12]){
    // No terminal value: unpaid sales never enter the flows.
    const late=of({delay});
    assert.deepEqual([late.flows,late.cash.pending],[Array(6).fill(-9000),60000]);
  }
  assert.deepEqual(of({periods:1}).flows,[1000]);
  assert.equal(of({periods:12,delay:12}).cash.rows.length,12);
});

test('Cash follows the existing projection when the outlay is an opening reduction',()=>{
  const months=Array(6).fill({orders:2000});
  for(const delay of [0,1,3,12])for(const reserve of [0,2999.99,3000]){
    const expected=direct('projectionPlan',{...base,cash:{opening:3000,reserve,delay,months}}).cash;
    const actual=of({delay,reserve}).cash;
    assert.deepEqual([actual.rows,actual.pending],[expected.rows,expected.pending]);
    assert.deepEqual([actual.low,actual.gap],[Math.min(3000,expected.low),Math.max(0,expected.gap)]);
    assert.equal(actual.first,expected.first);
  }
});

test('Amounts match integer cents across the supported range',()=>{
  const cents=max=>[next(100),next(1e5),next(1e8)][next(2)]%(max+1);
  for(let i=0;i<1500;i++){
    const [price,variableCost,fixedCost,opening,reserve]=Array.from({length:5},()=>cents(1e8)),initial=cents(1e8-1)+1;
    const maxStores=next(1000),ordersPerStore=next(999)+1,delay=next(12),periods=next(11)+1,orders=BigInt(maxStores*ordersPerStore);
    const r=of({demand:funnel(1e6,100),adoption:100,maxStores,ordersPerStore,price:price/100,variableCost:variableCost/100,
      fixedCost:fixedCost/100,opening:opening/100,reserve:reserve/100,initial:initial/100,delay,periods});
    let balance=BigInt(opening-initial),low=balance,first=balance<reserve?-1:null;
    const money=u=>Number(u+'e-2'),flows=[],balances=[];
    for(let m=0;m<periods;m++){
      const flow=(m<delay?0n:orders*BigInt(price))-orders*BigInt(variableCost)-BigInt(fixedCost);
      balance+=flow;
      if(balance<low)low=balance;
      if(first===null&&balance<reserve)first=m;
      flows.push(money(flow));
      balances.push(money(balance));
    }
    assert.deepEqual(r.flows,flows);
    assert.deepEqual(r.cash.rows.map(x=>x.balance),balances);
    assert.deepEqual([r.cash.low,r.cash.gap,r.cash.first,r.cash.pending],[money(low),low<reserve?money(BigInt(reserve)-low):0,first,
      money(BigInt(Math.min(delay,periods))*orders*BigInt(price))]);
    assert.deepEqual(r.investment,direct('investmentPlan',{initial:initial/100,flows,rate:1}));
  }
});

test('Decimal amounts carry no floating point residue',()=>{
  const r=of({demand:funnel(3,100),adoption:100,ordersPerStore:1,price:0.3,variableCost:0.1,fixedCost:0.3,
    opening:0.3,reserve:0,initial:0.1,rate:0,periods:3});
  assert.deepEqual([r.flows,r.cash.rows.map(x=>x.balance),r.cash.low],[[0.3,0.3,0.3],[0.5,0.8,1.1],0.2]);
  assert.equal(r.investment.npv,0.8);
});

test('Investment ignores the opening balance and reserve',()=>{
  const expected=of();
  for(const change of [{opening:0},{reserve:1e6},{opening:undefined},{reserve:null},{opening:'2',reserve:-1}]){
    const r=of(change);
    assert.deepEqual(pick(r,'flows','investment'),pick(expected,'flows','investment'));
  }
  assert.deepEqual(expected.investment,direct('investmentPlan',{initial:5000,flows:Array(6).fill(1000),rate:1}));
});

test('A zero or negative NPV needs verification',()=>{
  const npv=change=>{const r=of(change);return [r.investment.npv,r.issues]};
  assert.deepEqual(npv({initial:6000,rate:0,opening:9000}),[0,['npv']]);
  assert.deepEqual(npv({initial:6000.01,rate:0,opening:9000}),[-0.01,['npv']]);
  assert.deepEqual(npv({initial:5999.99,rate:0,opening:9000}),[0.01,[]]);
  assert.equal(of({rate:100}).issues.includes('npv'),true);
});

test('Margin and volume are judged at the exact break-even',()=>{
  assert.deepEqual(of({maxStores:15,opening:1e6}).issues,['npv']);
  assert.deepEqual(of({maxStores:15,ordersPerStore:99,opening:1e6}).issues,['volume','npv']);
  for(const price of [3,2.99]){
    const r=of({price,opening:1e6});
    assert.deepEqual([r.capacity.issue,r.capacity.orders,r.issues],['margin',null,['margin','npv']]);
  }
  // Without fixed costs, zero orders is break-even but still no return.
  assert.deepEqual(of({fixedCost:0,maxStores:0}).issues,['npv']);
});

test('Each invalid input blanks only what depends on it',()=>{
  const full=of();
  const affected={
    adoption:['adopted','stores','orders','cash','investment','flows'],
    maxStores:['stores','orders','cash','investment','flows'],
    ordersPerStore:['orders','cash','investment','flows'],
    price:['cash','investment','flows'],variableCost:['cash','investment','flows'],fixedCost:['cash','investment','flows'],
    delay:['cash','investment','flows'],periods:['cash','investment','flows'],
    opening:['cash'],reserve:['cash'],initial:['cash','investment'],rate:['investment']
  };
  const extra={adoption:[100.01,1.234],maxStores:[0.5,1e6+1],ordersPerStore:[0,0.5,1e6+1],delay:[13,0.5],periods:[0,13,1.5],
    price:[0.001,1e6+1],variableCost:[1.005,1e6+1],fixedCost:[0.001,1e6+1],opening:[0.001,1e6+1],reserve:[0.001,1e6+1],
    initial:[0,-0,0.001,1e6+1],rate:[100.01,1.234]};
  for(const [key,lost] of Object.entries(affected))for(const value of [...invalid,...extra[key]]){
    const r=of({[key]:value});
    for(const field of ['reachable','adopted','stores','orders','cash','investment','flows'])
      assert.deepEqual(r[field],lost.includes(field)?null:full[field],key+' '+String(value)+' '+field);
    assert.deepEqual([r.decision,r.issues,r.review],['verify',['unknown'],full.review]);
  }
});

test('Capacity keeps the parts it can still prove',()=>{
  const capacity=change=>of(change).capacity;
  assert.deepEqual(capacity({adoption:null}),{margin:2,orders:1500,stores:15,gap:null,issue:'stores'});
  assert.deepEqual(capacity({ordersPerStore:null}),{margin:2,orders:1500,stores:null,gap:null,issue:'volume'});
  assert.deepEqual(capacity({fixedCost:null}),{margin:2,orders:null,stores:null,gap:null,issue:'costs'});
  // More precision than two decimals is invalid here, although capacityPlan alone accepts it.
  assert.deepEqual(capacity({price:5.0001}),{margin:null,orders:null,stores:null,gap:null,issue:'costs'});
  // A known non-positive margin is reported next to an unknown fixed cost.
  assert.deepEqual(of({price:3,fixedCost:null}).issues,['unknown','margin']);
});

test('Unknown demand never becomes zero',()=>{
  for(const demand of [undefined,null,{},[],funnel(-1,50),funnel(1.5,50),funnel(10),funnel(10,50,undefined),
    funnel(10,undefined,50),funnel(10,1.234),funnel(10,...Array(7).fill(100)),{base:10,steps:[null]},{base:10,steps:{}}]){
    const r=of({demand});
    assert.deepEqual(pick(r,'reachable','adopted','stores','orders','cash','flows','investment'),Array(7).fill(null));
    assert.deepEqual([r.capacity.stores,r.capacity.gap,r.decision,r.issues],[15,null,'verify',['unknown']]);
  }
  // A zero limit or adoption does not stand in for unknown demand either.
  assert.equal(of({demand:null,maxStores:0}).stores,null);
  assert.equal(of({demand:null,adoption:0}).adopted,null);
});

test('Returns outside the investment range stay unknown',()=>{
  const r=of({demand:funnel(1e6,100),adoption:100,maxStores:1e6,ordersPerStore:1,price:1e6,variableCost:0,fixedCost:0});
  assert.deepEqual([r.flows[0],r.cash.rows[5].balance,r.investment],[1e12,6e12+3000,null]);
  assert.deepEqual([r.decision,r.issues],['verify',['unknown']]);
});

test('Broken blocks still return every field',()=>{
  for(const b of [undefined,null,{},[],'linked',{checks:null},{checks:'x'}]){
    const r=plan(b);
    assert.deepEqual(Object.keys(r),fields);
    assert.deepEqual([r.review.decision,r.recheck,r.decision,r.issues],['verify',[],'verify',['evidence','unknown']]);
  }
  assert.deepEqual(of({checks:[null,yes]}).review,{decision:'verify',gaps:1,blocked:0});
});

test('Evidence gaps verify and critical blockers stop',()=>{
  const review=(...checks)=>{const r=of({checks});return [r.decision,r.issues,r.review.gaps,r.review.blocked]};
  assert.deepEqual(review(),['verify',['evidence'],0,0]);
  assert.deepEqual(review(yes,{...yes,source:' '}),['verify',['evidence'],1,0]);
  assert.deepEqual(review(yes,no),['verify',['evidence'],1,1]);
  assert.deepEqual(review(yes,{...no,critical:true}),['stop',['blocked','evidence'],1,1]);
  // Strong numbers or missing numbers never lift a critical blocker.
  const all=of({checks:[{...no,critical:true,dependsOn:['price']}],price:2,maxStores:1,rate:null},base);
  assert.deepEqual([all.decision,all.issues],['stop',['blocked','evidence','recheck','unknown','margin','reserve']]);
});

test('Issues are unique, ordered and agree with the decision',()=>{
  const order=['blocked','evidence','recheck','unknown','margin','volume','reserve','npv'];
  const seen=new Set();
  for(let i=0;i<2000;i++){
    const checks=[{...[yes,yes,yes,no][next(3)],critical:next(1)===1,dependsOn:['price']}];
    const r=of({checks,price:[5,4,3,null][next(3)],maxStores:[20,14,0][next(2)],opening:[8000,1e6][next(1)],rate:[0,1,100][next(2)]},{...base,checks});
    assert.deepEqual(r.issues,order.filter(id=>r.issues.includes(id)));
    assert.equal(r.decision,r.issues.includes('blocked')?'stop':r.issues.length?'verify':'ready');
    r.issues.forEach(id=>seen.add(id));
  }
  assert.equal(seen.size,order.length);
});

test('Changed inputs flag only dependent checks',()=>{
  const keys=['demand','adoption','maxStores','ordersPerStore','price','variableCost','fixedCost','opening','reserve','initial','rate','delay','periods'];
  const original={...base,opening:1e6,checks:keys.map(key=>({...yes,dependsOn:[key]}))};
  assert.deepEqual(plan(original).recheck,[]);
  assert.deepEqual(plan(structuredClone(original),original).recheck,[]);
  keys.forEach((key,i)=>{
    for(const value of [key==='demand'?funnel(1001,50,40):original[key]+(key==='opening'?-1:1),undefined]){
      const r=plan({...original,[key]:value},original);
      assert.deepEqual(r.recheck,[i],key);
      assert.equal(r.issues.includes('recheck'),true);
      assert.notEqual(r.decision,'ready');
    }
  });
  const two=plan({...original,price:6,rate:2,checks:[yes,{...yes,dependsOn:['rate','price']},{...yes,dependsOn:[]},{...yes,dependsOn:['price']}]},original);
  assert.deepEqual([two.recheck,two.decision,two.issues],[[1,3],'verify',['recheck']]);
});

test('Any demand input change is a demand change, but labels are not',()=>{
  const checks=[{...yes,dependsOn:['demand']}];
  const recheck=demand=>of({demand,checks},{...base,checks}).recheck;
  assert.deepEqual(recheck({base:1000,steps:[{label:'契合',rate:50},{label:'觸及',rate:40}]}),[]);
  // Same reachable count, different assumptions.
  for(const demand of [funnel(1000,40,50),funnel(1000,20),funnel(1000,50,40,100),funnel(500,100,40),funnel(1000,50,null),null])
    assert.deepEqual(recheck(demand),[0]);
});

test('Restoring the original input clears the recheck',()=>{
  const checks=[{...yes,dependsOn:['price']}],original={...base,checks};
  assert.equal(plan({...original,price:6},original).decision,'verify');
  assert.equal(plan({...original,price:5},original).decision,'ready');
  // Unknown names, inherited names and malformed lists never match by accident.
  for(const dependsOn of [undefined,null,'price',['prize'],['toString'],['checks'],['type']])
    assert.deepEqual(plan({...original,price:6,checks:[{...yes,dependsOn}]},original).recheck,[]);
});

test('Inputs are never mutated and results do not share state',()=>{
  const checks=freeze([{...no,critical:true,dependsOn:['price']},yes]);
  const original=freeze({...base,checks}),changed=freeze({...structuredClone(original),price:6});
  const copies=[original,changed].map(b=>structuredClone(b));
  const first=context.linkedPlan(changed,original);
  first.flows[0]=0;first.cash.rows[0].balance=0;first.issues.length=0;first.capacity.margin=0;
  assert.deepEqual([original,changed],copies);
  const again=plan(changed,original);
  assert.deepEqual([again.flows[0],again.capacity.margin,again.recheck,again.decision],[3000,3,[0],'stop']);
  assert.deepEqual(plan(changed,original),again);
});
