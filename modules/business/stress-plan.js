// Shared by the text fallback and the embedded renderer. Needs nothing else in scope.
// One monthly order per customer. Returns null when an input is missing or out of range.
function stressPlan(x,changes={}){
  // Lowest, highest and steps per unit. Money and percentages allow two decimals.
  const money=[0,1e6,100],count=[0,1e5,1],percent=[0,100,100];
  const limits={price:[0.01,1e6,100],variableCost:money,fixedCost:money,opening:money,reserve:money,cac:money,
    customers:count,leads:count,capacity:count,conversion:percent,churn:percent,elasticity:[0,5,100],delay:[0,6,1],months:[1,24,1]};
  const adjustable=['price','variableCost','fixedCost','cac','capacity','conversion','churn','delay','leads'];
  if(changes===null||typeof changes!=='object'||Array.isArray(changes))return null;
  // Whole cents and hundredths of a percent keep every sum below exact.
  const whole=(value,[low,high,steps])=>{
    if(typeof value!=='number'||!(value>=low&&value<=high))return null;
    const n=Math.round(value*steps);
    // Adding zero turns -0 into 0.
    return n/steps===value?n+0:null;
  };
  const p={};
  for(const key of Object.keys(limits)){
    const start=whole(x?.[key],limits[key]),change=changes[key];
    p[key]=change===undefined?start:adjustable.includes(key)?whole(change,limits[key]):null;
    if(start===null||p[key]===null)return null;
  }

  const outlay=whole(x.outlay??0,money);
  if(outlay===null)return null;
  const start=p.opening-outlay;
  // A 1% price rise lowers conversion by elasticity % of itself, always measured from the original price.
  const original=whole(x.price,limits.price),scale=1e4*original;
  const share=Math.min(100*scale,Math.max(0,p.conversion*(100*original-p.elasticity*(p.price-original))));
  // This product can pass 2^53, so only this step needs BigInt. Its division drops the remainder.
  const demand=BigInt(p.leads)*BigInt(share),denominator=BigInt(100*scale);
  let lostFraction=0,newFraction=0n;

  const rows=[],sales=[];
  let customers=p.customers,cash=start,least=cash,owed=0,firstLoss=null,firstDeficit=start<0?0:null;
  let firstBreach=cash<p.reserve?0:null;
  for(let month=1;month<=p.months;month++){
    // Churn comes first. Existing customers then fill capacity before new ones.
    // Carry fractional people only. Whole orders turned away are lost.
    lostFraction+=customers*p.churn;
    const retained=Math.min(p.capacity,customers-Math.floor(lostFraction/1e4));
    lostFraction%=1e4;
    newFraction+=demand;
    const deals=Number(newFraction/denominator);
    newFraction%=denominator;
    const acquired=Math.min(deals,p.capacity-retained);
    customers=retained+acquired;
    const revenue=customers*p.price,cost=customers*p.variableCost+p.fixedCost+acquired*p.cac,profit=revenue-cost;
    sales.push(revenue);
    const receipts=month>p.delay?sales[month-p.delay-1]:0;
    owed+=revenue-receipts;
    cash+=receipts-cost;
    least=Math.min(least,cash);
    if(profit<0)firstLoss??=month;
    if(cash<0)firstDeficit??=month;
    if(cash<p.reserve)firstBreach??=month;
    rows.push({month,retained,acquired,customers,revenue:revenue/100,receipts:receipts/100,cost:cost/100,profit:profit/100,cash:cash/100});
  }

  // Lifetime value is gross margin before acquisition cost. Without churn it has no limit.
  const margin=p.price-p.variableCost;
  return {rows,conversion:share/scale,retention:(1e4-p.churn)/100,
    ltv:p.churn?margin*100/p.churn:null,ltvCac:p.churn&&p.cac?margin*1e4/(p.churn*p.cac):null,
    burn:Math.max(0,(start-cash)/(100*p.months)),minCash:least/100,endCash:cash/100,receivables:owed/100,
    firstLoss,firstDeficit,firstBreach};
}
