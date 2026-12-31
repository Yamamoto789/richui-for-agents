// Monthly target test. Integer arithmetic keeps exact ceilings even for fractional prices.
// Strings preserve large counts and amounts through JSON and the text fallback.
function goalPlan(b){
  const g=b.goal;
  if(!g)return null;
  const scaled=n=>BigInt(Math.round(n*10000));
  const decimal=n=>String(n/10000n)+'.'+String(n%10000n).padStart(4,'0').replace(/00$/,'');
  const ceil=(a,d)=>(a+d-1n)/d;
  const revenue=scaled(g.revenue);
  const r={revenue:decimal(revenue),constraints:[]};
  if(!(b.price>0)){
    r.constraints.push(b.price===0?'zeroPrice':'price');
    return r;
  }
  const orders=ceil(revenue,scaled(b.price));
  r.orders=String(orders);
  if(g.capacity!==undefined){
    const available=BigInt(g.capacity);
    if(available>0n)r.priceFloor=decimal(ceil(revenue,available));
    r.orderGap=String(orders>available?orders-available:0n);
    if(orders>available)r.constraints.push('capacity');
  }
  if(g.ordersPerCustomer){
    const customers=ceil(orders,BigInt(g.ordersPerCustomer));
    r.customers=String(customers);
    if(g.leads>0)r.minConversion=decimal(ceil(customers*1000000n,BigInt(g.leads)));
    if(g.conversion>0)r.requiredLeads=String(ceil(customers*1000000n,scaled(g.conversion)));
    if(g.conversion===0||g.leads!==undefined&&
      (customers>BigInt(g.leads)||g.conversion!==undefined&&BigInt(g.leads)*scaled(g.conversion)<customers*1000000n))
      r.constraints.push('funnel');
  }
  if(!g.ordersPerCustomer&&orders>0n&&(g.leads===0||g.conversion===0))r.constraints.push('funnel');
  if(b.fixedCost!==undefined&&b.variableCost!==undefined){
    const cost=scaled(b.fixedCost)+orders*scaled(b.variableCost);
    r.upfront=decimal(cost);
    if(g.cashAvailable!==undefined){
      const gap=cost-scaled(g.cashAvailable);
      r.cashGap=decimal(gap>0n?gap:0n);
      if(gap>0n)r.constraints.push('cash');
    }
  }
  return r;
}

function challengeLens(b,cross,locale){
  if(!cross?.groups.length&&!b.goal)return null;
  const t=(tw,en,cn=tw)=>locale==='en'?en:locale==='zh-Hans'?cn:tw;
  const groups=cross?.groups||[],goal=goalPlan(b);
  const metrics=[],management=[],investor=[],money=(b.currency||'USD')+' ';
  const add=(label,value,prefix='',suffix='')=>{
    if(value!==undefined)metrics.push({label,value:prefix+value+suffix});
  };
  const assumptions=[];
  if(b.goal){
    const g=b.goal;
    const input=(label,v)=>{if(v!==undefined)assumptions.push(label+' '+v)};
    input(t('單價','Price','单价'),b.price===undefined?undefined:money+b.price);
    input(t('每客單量','Orders per buyer','每客单量'),g.ordersPerCustomer);
    input(t('潛在客戶','Leads','潜在客户'),g.leads);
    input(t('轉換率','Conversion','转化率'),g.conversion===undefined?undefined:g.conversion+'%');
    input(t('每月產能','Monthly capacity','每月产能'),g.capacity);
    input(t('可用資金','Cash available','可用资金'),g.cashAvailable===undefined?undefined:money+g.cashAvailable);
  }
  const conflict=groups.find(g=>g.conflict);
  if(conflict){
    management.push(t('逐筆對帳，確認退款和截止日','Reconcile refunds and cutoff dates','逐笔对账，确认退款和截止日')+' · '+conflict.metric);
    investor.push(t('取得原始紀錄，解釋差額後再採信','Obtain original records and resolve discrepancies before relying on','取得原始记录，解释差额后再采信')+' · '+conflict.metric);
  }
  if(goal){
    add(t('月營收目標','Monthly target','月营收目标'),goal.revenue,money);
    add(t('所需訂單','Orders needed','所需订单'),goal.orders);
    add(t('所需客戶','Customers needed','所需客户'),goal.customers);
    add(t('所需潛在客戶','Leads needed','所需潜在客户'),goal.requiredLeads);
    add(t('最低轉換率','Minimum conversion','最低转化率'),goal.minConversion,'','%');
    add(t('交付缺口（單）','Order shortfall','交付缺口（单）'),goal.orderGap);
    add(t('滿載最低單價','Price floor at capacity','满载最低单价'),goal.priceFloor,money);
    add(t('收款前全額墊付','Costs before receipts','收款前全额垫付'),goal.upfront,money);
    const has=k=>goal.constraints.includes(k);
    if(!goal.orders){
      management.push(has('zeroPrice')?t('零單價無法達成正營收。','Zero price cannot deliver positive revenue.','零单价无法达成正营收。'):
        t('先核實可用單價。','Establish a usable price first.','先核实可用单价。'));
    }else{
      if(has('capacity'))management.push(t('補足交付缺口或測試滿載最低單價。','Close the delivery gap or test the price floor at capacity.','补足交付缺口或测试满载最低单价。'));
      if(has('funnel'))management.push(t('現有獲客條件不足，重新驗證客源與轉換率。','The funnel falls short. Retest lead volume and conversion.','现有获客条件不足，重新验证客源与转化率。'));
      if(!goal.customers)management.push(t('補充每位客戶月單量才能倒推客戶數。','Supply orders per customer to derive buyer count.','补充每位客户月单量才能倒推客户数。'));
      if(goal.cashGap!==undefined)investor.push(t('全額墊付資金缺口','Funding gap if costs precede receipts','全额垫付资金缺口')+' · '+money+goal.cashGap);
      if(goal.minConversion)investor.push(t('核對歷史轉換率能否達到門檻。','Compare historical conversion with the required rate.','核对历史转化率能否达到门槛。'));
    }
  }
  if(!management.length)management.push(t('將試算與下期實際訂單核對。','Reconcile projections with next period orders.','将测算与下期实际订单核对。'));
  if(!investor.length||!conflict&&groups.length)investor.push(t('核對獨立付款紀錄，意向不等於實收。','Request independent payment records. Intent alone cannot establish receipts.','核对独立付款记录，意向不等于实收。'));
  return {groups,goal,metrics,management,investor,assumptions:assumptions.join(' · ')};
}
