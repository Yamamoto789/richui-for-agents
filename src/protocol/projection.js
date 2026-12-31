// Shared by the text fallback and the embedded renderer. Needs capacityPlan in the same scope.
// Amounts are BigInt units of 1/10000, rates 1/10000 of the previous step. Only returned values become numbers.
function projectionPlan(b){
  const units=(n,max,scale=1)=>{
    const u=Number.isFinite(n)&&n>=0&&n<=max?Math.round(n*scale):null;
    return u!==null&&u/scale===n?BigInt(u):null;
  };
  const money=n=>units(n,1e6,1e4);
  const extra=n=>n==null?0n:money(n);
  // Parsing the decimal text rounds once, even past 2^53 units.
  const number=u=>Number(u+'e-4');
  const list=(a,max)=>Array.isArray(a)&&a.length>0&&a.length<=max;

  function demandPlan(d){
    let product=units(d?.base,1e9),scale=1n;
    if(product===null||!list(d.steps,6))return null;
    // Carry the exact product. Only the reported count is floored.
    const counts=d.steps.map(step=>{
      const rate=units(step?.rate,100,100);
      product=product===null||rate===null?null:product*rate;
      scale*=10000n;
      return product===null?null:Number(product/scale);
    });
    const stores=capacityPlan(b).stores,last=counts[counts.length-1];
    return {counts,shortfall:stores===null||last===null?null:Math.max(0,stores-last)};
  }

  function cashPlan(c){
    if(units(c?.delay,12)===null||!list(c.months,12))return null;
    const amounts=[b.fixedCost,b.price,b.variableCost,c.opening,c.reserve].map(n=>money(n));
    const months=c.months.map(m=>[units(m?.orders,1e6),extra(m?.extraIn),extra(m?.extraOut)]);
    if([amounts,...months].some(a=>a.includes(null)))return null;
    const [fixed,price,variable,opening,reserve]=amounts;
    let balance=opening,low=null,first=null,pending=0n;
    const rows=months.map(([orders,extraIn,extraOut],i)=>{
      const receipts=(i<c.delay?0n:price*months[i-c.delay][0])+extraIn;
      const payments=fixed+variable*orders+extraOut;
      balance+=receipts-payments;
      if(low===null||balance<low)low=balance;
      if(first===null&&balance<reserve)first=i;
      if(i+c.delay>=months.length)pending+=price*orders;
      return {receipts:number(receipts),payments:number(payments),balance:number(balance)};
    });
    return {rows,low:number(low),gap:number(low<reserve?reserve-low:0n),first,pending:number(pending)};
  }

  return {demand:demandPlan(b.demand),cash:cashPlan(b.cash)};
}
