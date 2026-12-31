import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../src/protocol/investment.js',import.meta.url),'utf8');
const context=vm.createContext({});
vm.runInContext('"use strict";\n'+source,context);
// Clone out of the vm realm so strict equality compares values, not prototypes. Keeps -0 and NaN visible.
const plan=b=>structuredClone(context.investmentPlan(b));
const of=(initial,flows,rate=0)=>plan({initial,rate,flows});
const irrOf=(initial,flows)=>{const r=of(initial,flows);return [r.irr,r.irrIssue]};
const near=(actual,expected,tolerance)=>
  assert.ok(Math.abs(actual-expected)<=tolerance,actual+' is not within '+tolerance+' of '+expected);

let seed=1;
const next=max=>{
  seed=seed*48271%2147483647;
  return seed%(max+1);
};
const cents=()=>[next(100),next(1e6),next(1e9)*100][next(2)]+1;
const sum=list=>list.reduce((a,n)=>a+n,0n);
// Exact NPV as a fraction over growth^n. The rate is an integer count of 1/scale.
const exact=(initial,flows,rate,scale)=>{
  const growth=scale+rate,n=BigInt(flows.length);
  const top=sum(flows.map((f,i)=>BigInt(f)*scale**BigInt(i+1)*growth**(n-BigInt(i+1))))-BigInt(initial)*growth**n;
  return {top,bottom:growth**n};
};

test('Source embeds as one small global function',()=>{
  assert.deepEqual(Object.keys(context),['investmentPlan']);
  assert.doesNotMatch(source,/`|\\\r?\n|\/\*|^\s*(?:import|export)\b/m);
  assert.ok(Buffer.byteLength(source)<2500);
});

test('A textbook project matches hand calculations',()=>{
  const r=of(1000,[500,400,300,100],10);
  near(r.npv,78.8197527491,1e-9);
  near(r.irr,14.488844279,1e-9);
  assert.deepEqual([r.irrIssue,r.payback,r.funding],[null,2+100/300,1000]);
  [454.5454545455,330.5785123967,225.3944402705,68.3013455365].forEach((n,i)=>near(r.discounted[i],n,1e-9));
});

test('A zero rate keeps every sum exact in decimals',()=>{
  assert.deepEqual(of(0.3,[0.1,0.2]),{npv:0,irr:0,irrIssue:null,payback:2,funding:0.3,discounted:[0.1,0.2]});
  assert.equal(of(0.1,[0.1,0.1,0.1]).npv,0.2);
  const large=of(1e9,Array(24).fill(999999999.99));
  assert.equal(large.npv,22999999999.76);
  assert.equal(of(1e9,[...Array(23).fill(-1e9),0.01]).funding,24e9);
  assert.equal(of(999999999.99,[1e9]).npv,0.01);
});

test('NPV is exactly zero when the rate equals the IRR',()=>{
  for(let rate=0;rate<=100;rate++)for(const periods of [1,2,24]){
    // A bond at par yields its coupon.
    const r=of(100,[...Array(periods-1).fill(rate),100+rate],rate);
    assert.deepEqual([r.npv,r.irr,r.irrIssue],[0,rate,null]);
  }
  // A one cent difference is never treated as noise.
  assert.ok(of(1e9,[...Array(23).fill(0),1e9]).npv===0);
  assert.equal(of(1e9,[...Array(22).fill(1e9),-1e9,0.01]).npv,20000000000.01);
});

test('Negative returns are valid',()=>{
  assert.deepEqual(irrOf(100,[50]),[-50,null]);
  assert.deepEqual(irrOf(100,[0,25]),[-50,null]);
  assert.deepEqual(irrOf(100,[-100,75]),[-50,null]);
  assert.deepEqual(of(100,[50],25),{npv:-60,irr:-50,irrIssue:null,payback:null,funding:100,discounted:[40]});
});

test('No return is chosen without exactly one sign change',()=>{
  for(const flows of [[0],[-0,0],[-5],[-5,0,-10]])assert.deepEqual(irrOf(100,flows),[null,'none']);
  // The first case has two valid roots, 10% and 20%. The others are reported as ambiguous too.
  for(const flows of [[230,-132],[200,-1],[200,0,-1,0,50],[-10,300,0,-20]])assert.deepEqual(irrOf(100,flows),[null,'multiple']);
  // Zeros are not sign changes.
  assert.deepEqual(irrOf(100,[0,-10,0,0,200,0])[1],null);
});

test('Returns outside -99.99% to 1,000,000% are reported as out of range',()=>{
  assert.deepEqual(irrOf(10000,[1]),[-99.99,null]);
  assert.deepEqual(irrOf(10000.01,[1]),[null,'range']);
  assert.deepEqual(irrOf(1,[10001]),[1e6,null]);
  assert.deepEqual(irrOf(1,[10001.01]),[null,'range']);
  assert.deepEqual(irrOf(0.01,[1e9]),[null,'range']);
  assert.deepEqual(irrOf(1e9,[...Array(23).fill(-1e9),0.01]),[null,'range']);
  assert.deepEqual(irrOf(0.01,Array(24).fill(1e9)),[null,'range']);
  // Other results stay available.
  assert.deepEqual(of(0.01,[1e9],100),{npv:499999999.99,irr:null,irrIssue:'range',payback:1e-11,funding:0.01,discounted:[5e8]});
});

test('Payback is the first undiscounted break-even',()=>{
  const payback=(initial,flows,rate)=>of(initial,flows,rate).payback;
  assert.equal(payback(100,[200]),0.5);
  assert.equal(payback(100,[50,50]),2);
  assert.equal(payback(100,[50,0,0,200]),3.25);
  assert.equal(payback(100,[99.99,0]),null);
  assert.equal(payback(100,[-50,300]),1.5);
  // A later loss does not move it, and neither does the discount rate.
  assert.equal(payback(100,[200,-500,1000]),0.5);
  assert.equal(payback(100,[50,50],100),2);
});

test('Funding is the deepest cumulative deficit',()=>{
  const funding=(initial,flows,rate)=>of(initial,flows,rate).funding;
  assert.equal(funding(100,[200]),100);
  assert.equal(funding(100,[-50,-25.5,300]),175.5);
  assert.equal(funding(100,[50,-80,300]),130);
  assert.equal(funding(100,[200,-500,1000]),400);
  assert.equal(funding(100,[-50],100),150);
});

test('Random cash flows match exact integer references',()=>{
  for(let run=0;run<2000;run++){
    const initial=cents(),flows=Array.from({length:1+next(23)},()=>next(5)?cents()*(next(2)?1:-1):0),rate=next(10000);
    const r=of(initial/100,flows.map(f=>f/100),rate/100);
    const size=(initial+flows.reduce((a,f)=>a+Math.abs(f),0))/100;
    const {top,bottom}=exact(initial,flows,BigInt(rate),10000n);
    near(r.npv,Number(top*10n**12n/bottom)/1e14,size*1e-13+1e-12);
    flows.forEach((f,i)=>near(r.discounted[i],f/100/(1+rate/1e4)**(i+1),Math.abs(f)*1e-15));
    const balances=[initial,...flows].map((_,i)=>sum(flows.slice(0,i).map(BigInt))-BigInt(initial));
    assert.equal(r.funding,Number(balances.reduce((a,n)=>n<a?n:a))/-100);
    const k=balances.findIndex(n=>n>=0n);
    if(k<0)assert.equal(r.payback,null);
    else near(r.payback,k-Number(balances[k])/flows[k-1],1e-13*k);
  }
});

test('Conventional cash flows give the unique root of a falling NPV',()=>{
  let solved=0,negative=0;
  for(let run=0;run<1500;run++){
    const length=1+next(23),costs=next(length-1),initial=cents();
    const flows=Array.from({length},(_,i)=>i===length-1?cents():(next(4)?cents():0)*(i<costs?-1:1));
    const input={initial:initial/100,flows:flows.map(f=>f/100)};
    const {irr,irrIssue}=plan({...input,rate:0});
    // Exact NPV signs on both sides of a rate, in units of 1e-9 percent.
    const scale=10n**11n,at=units=>exact(initial,flows,units,scale).top;
    if(irrIssue){
      assert.equal(irrIssue,'range');
      assert.ok(at(-scale+scale/10000n)<0n||at(scale*10000n)>0n);
      continue;
    }
    const units=BigInt(Math.round(irr*1e9)),step=2n+(scale+units)/10n**14n;
    assert.ok(at(units-step)>0n&&at(units+step)<0n,JSON.stringify({initial,flows,irr}));
    solved++;
    if(irr<0)negative++;
    for(const rate of [0,irr/2,irr-0.01,irr+0.01,irr*2,100])
      if(rate>=0&&rate<=100&&Math.abs(rate-irr)>1e-3)assert.equal(plan({...input,rate}).npv>0,rate<irr);
    if(!costs){
      const npvs=[0,0.5,5,12.345,50,100].map(rate=>plan({...input,rate}).npv);
      assert.ok(npvs.every((n,i)=>!i||n<npvs[i-1]));
    }
  }
  assert.ok(solved>1000&&negative>100,solved+' solved, '+negative+' negative');
});

test('Any invalid input returns null',()=>{
  const base={initial:100,rate:10,flows:[60,70]};
  assert.notEqual(plan(base),null);
  const invalid=[undefined,null,NaN,Infinity,-Infinity,'','2',true,[],{},2n];
  for(const value of [...invalid,0,-0,-1,0.001,0.1+0.2,1e9+0.01])assert.equal(plan({...base,initial:value}),null);
  for(const value of [...invalid,-0.01,100.01])assert.equal(plan({...base,rate:value}),null);
  for(const value of [...invalid,0.001,0.1+0.2,1e9+0.01,-1e9-0.01])assert.equal(plan({...base,flows:[60,value]}),null);
  for(const value of [undefined,null,[],{},'60',60,Array(1),Array(25).fill(1)])assert.equal(plan({...base,flows:value}),null);
  for(const value of [undefined,null,{},[]])assert.equal(plan(value),null);
  for(const change of [{initial:1e9},{rate:100},{rate:8.125},{flows:Array(24).fill(-1e9)}])assert.notEqual(plan({...base,...change}),null);
});

test('Zero amounts never produce negative zero',()=>{
  assert.deepEqual(of(1,[-0,1],-0),{npv:0,irr:0,irrIssue:null,payback:2,funding:1,discounted:[0,1]});
});

test('Inputs are not mutated',()=>{
  const input={initial:100,rate:10,flows:[-20,60,70]};
  // The source runs in strict mode here, so any write to a frozen object throws.
  const frozen=Object.freeze({...input,flows:Object.freeze([...input.flows])});
  assert.deepEqual(plan(frozen),plan(frozen));
  assert.deepEqual(frozen,input);
});
