// Shared by the text fallback and the embedded renderer.
// Amounts are whole cents. Undiscounted sums stay below 2^53, so payback and funding are exact before the final division.
function investmentPlan(b){
  const cents=n=>{
    const u=Number.isFinite(n)&&Math.abs(n)<=1e9?Math.round(n*100)+0:null;
    return u!==null&&u/100===n?u:null;
  };
  const initial=cents(b?.initial),rate=b?.rate,list=b?.flows;
  if(!(initial>0)||!Number.isFinite(rate)||rate<0||rate>100)return null;
  if(!Array.isArray(list)||!list.length||list.length>24)return null;
  const flows=Array.from(list,n=>cents(n));
  if(flows.includes(null))return null;

  const discount=growth=>flows.map((flow,i)=>flow/growth**(i+1));
  const net=values=>values.reduce((sum,n)=>sum+n,-initial);

  let balance=-initial,deficit=initial,payback=null,sign=-1,changes=0;
  flows.forEach((flow,i)=>{
    if(flow*sign<0){sign=-sign;changes++}
    if(payback===null&&balance+flow>=0)payback=(i*flow-balance)/flow;
    balance+=flow;
    deficit=Math.max(deficit,-balance);
  });

  let irr=null,irrIssue=changes>1?'multiple':changes?null:'none';
  if(!irrIssue){
    // One sign change means one root. Bisect the growth factor on a log scale, slightly past the reported limits.
    let low=1e-5,high=1e5;
    for(let i=0;i<64;i++){
      const mid=Math.sqrt(low*high);
      if(net(discount(mid))>0)low=mid;else high=mid;
    }
    irr=Number(((high-1)*100).toFixed(9))+0;
    if(irr<-99.99||irr>1e6){irr=null;irrIssue='range'}
  }

  const values=discount((100+rate)/100),npv=net(values);
  // Rounding noise around break-even must not decide the sign. This is always below 0.03 cents.
  const noise=1e-14*values.reduce((sum,n)=>sum+Math.abs(n),initial);
  return {npv:Math.abs(npv)<noise?0:npv/100,irr,irrIssue,payback,funding:deficit/100,discounted:values.map(n=>n/100)};
}
