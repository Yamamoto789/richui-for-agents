// Shared by the text fallback and the embedded renderer.
// Needs capacityPlan, projectionPlan, investmentPlan and venturePlan in the same scope.
// Sums use whole cents below 2^53, so only the discounted values are rounded.
function linkedPlan(b,original=b){
  const valid=(n,max,min=0,scale=100)=>{
    const u=Number.isFinite(n)&&n>=min&&n<=max?Math.round(n*scale)+0:null;
    return u!==null&&u/scale===n?u/scale:null;
  };
  const cents=n=>Math.round(n*100);
  // Invalid values become null, so they stay unknown everywhere. Demand becomes one comparable text.
  const inputs=p=>{
    const money=(key,min)=>valid(p?.[key],1e6,min),count=(key,max,min)=>valid(p?.[key],max,min,1);
    const steps=p?.demand?.steps;
    return {
      demand:[valid(p?.demand?.base,1e9,0,1)].concat(Array.isArray(steps)?steps.map(s=>valid(s?.rate,100)):[]).join(),
      adoption:valid(p?.adoption,100),maxStores:count('maxStores',1e6),ordersPerStore:count('ordersPerStore',1e6,1),
      price:money('price'),variableCost:money('variableCost'),fixedCost:money('fixedCost'),
      opening:money('opening'),reserve:money('reserve'),initial:money('initial',0.01),
      rate:valid(p?.rate,100),delay:count('delay',12),periods:count('periods',12,1)
    };
  };
  const now=inputs(b),before=inputs(original);
  const {fixedCost,price,variableCost,ordersPerStore,delay,periods,initial,rate}=now;

  const counts=projectionPlan({demand:b?.demand}).demand?.counts;
  const reachable=counts?.[counts.length-1]??null;
  const adopted=reachable===null||now.adoption===null?null:Math.floor(reachable*cents(now.adoption)/1e4);
  const stores=adopted===null||now.maxStores===null?null:Math.min(adopted,now.maxStores);
  // Orders above the supported range are unknown, never clamped.
  const orders=stores===null||ordersPerStore===null?null:valid(stores*ordersPerStore,1e6,0,1);
  const capacity=capacityPlan({fixedCost,price,variableCost,ordersPerStore,currentStores:stores});

  // Start from zero so operating flows never depend on the opening balance, reserve or initial outlay.
  const operating=projectionPlan({fixedCost,price,variableCost,
    cash:{opening:0,reserve:0,delay,months:periods===null?null:Array(periods).fill({orders})}}).cash;
  const flows=operating&&operating.rows.map(r=>(cents(r.receipts)-cents(r.payments))/100);
  let cash=null;
  if(operating&&![now.opening,now.reserve,initial].includes(null)){
    const start=cents(now.opening)-cents(initial),reserve=cents(now.reserve);
    // Index 0 is the balance right after the initial outlay, before the first month.
    const balances=[start].concat(operating.rows.map(r=>start+cents(r.balance)));
    const low=Math.min(...balances),first=balances.findIndex(n=>n<reserve);
    cash={rows:operating.rows.map((r,i)=>({...r,balance:balances[i+1]/100})),low:low/100,
      gap:Math.max(0,reserve-low)/100,first:first<0?null:first-1,pending:operating.pending};
  }
  const investment=investmentPlan({initial,flows,rate});

  const checks=Array.isArray(b?.checks)?b.checks.map(c=>c||{}):[];
  const review=venturePlan({checks});
  const recheck=checks.flatMap((c,i)=>Array.isArray(c.dependsOn)&&c.dependsOn.some(key=>now[key]!==before[key])?[i]:[]);
  const issues=[
    ['blocked',review.decision==='stop'],
    ['evidence',review.decision!=='ready'],
    ['recheck',recheck.length>0],
    ['unknown',!cash||!investment],
    ['margin',capacity.margin!==null&&capacity.margin<=0],
    ['volume',orders!==null&&capacity.orders!==null&&orders<capacity.orders],
    ['reserve',cash!==null&&cash.gap>0],
    ['npv',investment!==null&&investment.npv<=0]
  ].filter(([,applies])=>applies).map(([id])=>id);
  const decision=review.decision==='stop'?'stop':issues.length?'verify':'ready';
  return {reachable,adopted,stores,orders,capacity,cash,investment,flows,review,recheck,decision,issues};
}
