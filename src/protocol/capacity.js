// Shared by the text fallback and the embedded renderer.
// Money is compared in units of 1/10000 of the chosen currency. Every dividend stays below 2^53, so the ceilings are exact.
function capacityPlan(b){
  const units=n=>{
    const u=Number.isFinite(n)&&n>=0&&n<=1e9?Math.round(n*1e4)+0:null;
    return u!==null&&u/1e4===n?u:null;
  };
  const count=(n,min)=>Number.isInteger(n)&&n>=min&&n<=1e9;
  const result={margin:null,orders:null,stores:null,gap:null,issue:null};
  const stop=issue=>{result.issue=issue;return result};
  const fixed=units(b.fixedCost),price=units(b.price),variable=units(b.variableCost);
  const margin=price===null||variable===null?null:price-variable;
  if(margin!==null)result.margin=margin/1e4;
  if(fixed===null||margin===null)return stop('costs');
  if(margin<=0)return stop('margin');
  result.orders=Math.ceil(fixed/margin);
  if(!count(b.ordersPerStore,1))return stop('volume');
  result.stores=Math.ceil(result.orders/b.ordersPerStore);
  if(!count(b.currentStores,0))return stop('stores');
  result.gap=Math.max(0,result.stores-b.currentStores);
  return result;
}
