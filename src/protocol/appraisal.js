// Project net cash from first-period revenue. Round once per period, never compound rounded sales.
function appraise(b){
  let flows=b.flows;
  if(b.operating){
    if(flows)return null;
    const {periods,revenue,growth,margin,overhead}=b.operating;
    const valid=(v,max,min=0)=>Number.isFinite(v)&&v>=min&&v<=max&&Math.round(v*100)/100===v;
    if(!Number.isInteger(periods)||periods<1||periods>24||!valid(revenue,1e9)||!valid(overhead,1e9)||!valid(growth,100,-100)||!valid(margin,100))return null;
    const units=n=>BigInt(Math.round(n*100));
    let gross=units(revenue)*units(margin),scale=10000n;
    flows=Array.from({length:periods},()=>{
      const net=(gross+scale/2n)/scale-units(overhead);
      gross*=10000n+units(growth);
      scale*=10000n;
      return Number(net)/100;
    });
  }
  const plan=investmentPlan({...b,flows});
  return plan&&{...plan,flows};
}
function investmentLabels(tr){
  return {initial:tr('初始投資','Initial outlay','初始投资'),rate:tr('每期折現率','Discount rate','每期折现率')+' %',
    revenue:tr('首期營收','First sales','首期营收'),growth:tr('每期成長','Growth','每期增长')+' %',
    margin:tr('現金貢獻率','Cash margin','现金贡献率')+' %',overhead:tr('每期固定支出','Fixed payments'),
    flow:tr('淨現金流','Net cash','净现金流'),pv:tr('現值','Present value','现值'),
    payback:tr('首次回收期','First payback'),funding:tr('最大資金需求','Peak funding','最大资金需求'),
    multiple:tr('可能不唯一','May be ambiguous','可能不唯一'),none:tr('無解','No root','无解'),
    range:tr('超出範圍','Out of range','超出范围'),unpaid:tr('期內未回收','Not recovered','期内未回收'),
    source:tr('原始來源','Original source','原始来源'),assumption:tr('假設','Assumption','假设')};
}
