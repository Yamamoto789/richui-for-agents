// Pass only financial inputs to the engine. Display metadata is never a calculation input.
function stressReview(x,changes={},locale){
  if(!x)return null;
  const keys=['price','variableCost','fixedCost','opening','reserve','delay','customers','leads','capacity','cac','conversion','churn','elasticity','months'];
  const input=Object.fromEntries(keys.map(k=>[k,x[k]]));
  input.outlay=x.outlay;
  const base=stressPlan(input),plan=stressPlan(input,changes);
  if(!base||!plan)return null;
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  const currency=(x.currency||'USD')+' ';
  const labels={
    price:t('單價','Price','单价'),variableCost:t('每單成本','Unit cost','每单成本'),
    fixedCost:t('固定成本','Fixed costs'),cac:'CAC',capacity:t('產能','Capacity','产能'),
    conversion:t('轉換率','Conversion','转化率'),churn:t('流失率','Churn'),
    delay:t('收款月數','Collection lag','收款月数'),leads:t('潛在客戶','Leads','潜在客户')
  };
  const cents=n=>Math.round(n*100);
  const drivers=[];
  for(const [key,label] of Object.entries(labels)){
    if(!Object.hasOwn(changes,key)||changes[key]===input[key])continue;
    const isolated=stressPlan(input,{[key]:changes[key]});
    drivers.push({key,label,delta:(cents(isolated.endCash)-cents(base.endCash))/100});
  }
  drivers.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));

  // Adding one cent of recurring cost subtracts m cents from month m cash.
  // Negative, not zero, triggers the first loss or deficit. No extrapolation past the horizon.
  const fixed=cents(changes.fixedCost??x.fixedCost);
  const loss=fixed+Math.min(...plan.rows.map(r=>cents(r.profit)))+1;
  const deficit=fixed+Math.min(...plan.rows.map(r=>Math.floor(cents(r.cash)/r.month)))+1;
  const firstLossCost=Math.max(0,loss)/100,firstDeficitCost=plan.firstDeficit===0?0:Math.max(0,deficit)/100;
  const threshold=n=>n>1e6?t('超出試算範圍','Outside simulation range','超出测算范围'):currency+n.toFixed(2);
  let breachDelay=null;
  for(let delay=0;delay<=6;delay++){
    if(stressPlan(input,{...changes,delay}).firstBreach!==null){breachDelay=delay;break}
  }
  const gap=Math.max(0,cents(x.reserve)-cents(plan.minCash))/100;
  // Include the post-investment opening balance and keep the first occurrence on ties.
  const lowMonth=cents(x.opening)-cents(x.outlay??0)===cents(plan.minCash)
    ?0:plan.rows.find(r=>r.cash===plan.minCash).month;
  const limits=[
    t('期內任一月虧損的最低月固定成本','Min. monthly fixed cost for any loss','期内任一月亏损的最低月固定成本')+' · '+threshold(firstLossCost),
    t('期內現金轉負的最低月固定成本','Min. monthly fixed cost for negative cash','期内现金转负的最低月固定成本')+' · '+threshold(firstDeficitCost),
    t('首次跌破準備金的最短收款延遲','Shortest lag breaching reserve','首次跌破准备金的最短收款延迟')+' · '+
      (breachDelay===null?t('0–6 個月內未觸發','None at 0–6 months','0–6 个月内未触发'):
        plan.firstBreach===0?t('期初已不足','Already below at opening','期初已不足'):breachDelay+t(' 個月',' mo',' 个月')),
    t('守住準備金需補足','Cash needed to protect reserve','守住准备金需补足')+' · '+currency+gap.toFixed(2)
  ];
  return {base,plan,drivers,limits,firstLossCost,firstDeficitCost,breachDelay,gap,lowMonth};
}

function stressInput(b){
  if(!b.stress)return null;
  const {price,variableCost,fixedCost,opening,reserve,delay}=b;
  const x={currency:b.currency||'USD',cases:[],...b.stress,price,variableCost,fixedCost,opening,reserve,delay};
  // Direct DCF inputs are independent. A linked operating case shares the T0 outlay.
  if(!b.flows&&!b.operating&&!b.period&&b.initial!==undefined)x.outlay=b.initial;
  return stressPlan(x)?x:null;
}
