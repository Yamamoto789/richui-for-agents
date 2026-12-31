function capacityView(b,demo){
  const currency=b.currency||'USD',fmt=new Intl.NumberFormat(lang,{maximumFractionDigits:4});
  const moneyFormat=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:4});
  const show=n=>Number.isFinite(n)?fmt.format(n):'—';
  const values={},fields=box('capFields'),steps=box('capSteps'),bars=box('capBars');
  function result(key){
    const value=values[key]=el('strong');
    value.dataset.result=key;
    return value;
  }
  const message=el('span'),lead=box('capLead',message,result('gap'));
  lead.setAttribute('role','status');
  lead.setAttribute('aria-atomic','true');
  const gauges=[tr('現有門市','Current stores','现有门店'),tr('所需門市','Required stores','所需门店')].map(label=>{
    const value=el('b'),fill=el('i'),track=box('capTrack',fill);
    track.setAttribute('aria-hidden','true');
    bars.append(box('',box('row apart',el('span','',label),value),track));
    return (n,max)=>{
      value.textContent=show(n);
      fill.style.width=(n==null?0:n/max*100)+'%';
      track.className=n==null?'capTrack unknown':'capTrack';
    };
  });
  for(const [key,name,formula] of [
    ['margin',tr('每單貢獻','Margin per order','每单贡献')+' · '+currency,tr('售價 − 變動成本','Price − variable cost','售价 − 变动成本')],
    ['orders',tr('損益兩平訂單量','Break-even orders','盈亏平衡订单量'),tr('固定成本 ÷ 每單貢獻','Fixed cost ÷ margin','固定成本 ÷ 每单贡献')],
    ['stores',tr('所需門市','Required stores','所需门店'),tr('訂單量 ÷ 每店單量','Orders ÷ orders per store','订单量 ÷ 每店单量')]
  ])steps.append(box('capStep',el('span','',name),result(key),el('small','',formula)));

  const inputs=[],panels=[],{demand,cash}=b;
  function field(key,name,initial,max=1e9,step=1,money=false){
    const input=el('input');
    input.type='number';
    input.inputMode=step<1?'decimal':'numeric';
    input.min=key==='ordersPerStore'?'1':'0';
    input.max=String(max);
    input.step=String(step);
    input.dataset.field=key;
    input.setAttribute('aria-label',money?name+' · '+currency:name);
    input.addEventListener('input',draw);
    inputs.push([input,initial]);
    return append(el('label'),el('span','',name),input);
  }
  [
    ['fixedCost',tr('固定成本','Fixed cost')],
    ['price',tr('每單售價','Price per order','每单售价')],
    ['variableCost',tr('每單變動成本','Variable cost per order','每单变动成本')],
    ['ordersPerStore',tr('每店單量','Orders per store','每店单量')],
    ['currentStores',tr('現有門市','Current stores','现有门店')]
  ].forEach(([key,name],i)=>fields.append(field(key,name,b[key],cash&&i<3?1e6:1e9,i<3 ? .0001 : 1,i<3)));

  const metric=(key,name)=>box('row apart',el('span','',name),result(key));
  const bases=[],rows=[];
  if(demand){
    const panel=box('stack',el('b','',tr('市場推估（非實績）','Market estimate (not actuals)','市场预估（非实绩）')),
      el('small','',tr('各步按前一步推估值計算，僅顯示時向下取整。','Each rate uses the previous estimate. Counts round down for display only.','各步按上一步预估值计算，仅显示时向下取整。')),
      field('base',tr('起始家數','Starting stores','初始门店数'),demand.base));
    demand.steps.forEach(({label,rate,source,assumption},i)=>{
      const base=el('span'),detail=box('capNotes',box('row apart',base,metric('count'+i,tr('預估','Estimate','预估'))));
      bases.push(base);
      if(source)detail.append(el('small','',tr('原始來源','Original source','原始来源')+' · '+source));
      if(assumption||!source)detail.append(el('small','',tr('原始假設','Original assumption','原始假设')+' · '+(assumption||'—')));
      panel.append(box('capRate',field('rate'+i,label+' (%)',rate,100,.01),detail));
    });
    panel.append(metric('shortfall',tr('預估損平門市缺口','Estimated store shortfall at break-even','预计盈亏平衡门店缺口')));
    panels.push(panel);
  }
  if(cash){
    const headers=[tr('月份','Month'),tr('訂單','Orders','订单'),tr('收款','Cash in'),tr('付款','Cash out'),tr('月末餘額','Balance','月末余额')];
    const body=el('tbody'),table=append(el('table','capCash'),
      append(el('thead'),append(el('tr'),...headers.map(h=>el('th','',h)))),body);
    for(const month of cash.months){
      const row=append(el('tr'),el('th','',month.label));
      const cells=headers.slice(1).map(()=>{
        const cell=el('td');
        row.append(cell);
        return cell;
      });
      cells[0].textContent=show(month.orders);
      rows.push(cells.slice(1));
      body.append(row);
    }
    const extras=cash.months.filter(m=>m.extraIn||m.extraOut).map(m=>
      el('small','',m.label+' · '+tr('其他收款','Other receipts')+' '+show(m.extraIn??0)+' · '+tr('其他付款','Other payments')+' '+show(m.extraOut??0)));
    panels.push(box('stack',el('b','',tr('每月現金預算','Monthly cash forecast','每月现金预算')+' · '+currency),
      el('small','',tr('期初','Opening')+' '+show(cash.opening)+' · '+tr('最低準備金','Reserve threshold','最低准备金')+' '+show(cash.reserve)),
      el('small','',tr('銷售款按延遲月數入帳，成本當月支付。','Only sales receipts shift. Costs are paid in the month incurred.','销售款按延迟月数入账，成本当月支付。')),
      field('delay',tr('收款延遲（月）','Collection delay (months)','收款延迟（月）'),cash.delay,12),
      box('capBars',metric('low',tr('最低月末餘額','Lowest closing balance','最低月末余额')),
        metric('gapCash',tr('準備金缺口','Reserve shortfall','准备金缺口')),
        metric('first',tr('首次低於準備金','First month below reserve','首次低于准备金')),
        metric('pending',tr('期末未收款','Uncollected after forecast','期末未收款'))),table,...extras));
  }
  function draw(){
    const scenario={};
    for(const [input] of inputs){
      scenario[input.dataset.field]=input.value===''?null:Number(input.value);
      input.setAttribute('aria-invalid',String(input.validity?.valid===false));
    }
    const plan=capacityPlan(scenario);
    if(demand||cash){
      const p=projectionPlan({...scenario,
        demand:demand&&{base:scenario.base,steps:demand.steps.map((s,i)=>({...s,rate:scenario['rate'+i]}))},
        cash:cash&&{...cash,delay:scenario.delay}});
      bases.forEach((base,i)=>{
        const n=i?p.demand?.counts[i-1]:scenario.base;
        base.textContent=tr('分母','Base')+(i?' ≈ ':' ')+show(Number.isInteger(n)&&n>=0&&n<=1e9?n:null);
        plan['count'+i]=p.demand?.counts[i];
      });
      plan.shortfall=p.demand?.shortfall;
      const c=p.cash;
      rows.forEach(([inflow,outflow,balance],i)=>{
        const r=c?.rows[i];
        inflow.textContent=show(r?.receipts);
        outflow.textContent=show(r?.payments);
        balance.textContent=show(r?.balance);
      });
      plan.low=c?.low;
      plan.gapCash=c?.gap;
      plan.pending=c?.pending;
      plan.first=c&&(c.first===null?tr('無','None','无'):cash.months[c.first].label);
    }
    for(const key in values){
      const value=values[key];
      value.textContent=key==='first'?plan.first??'—':key==='margin'&&plan.margin!==null?moneyFormat.format(plan.margin):show(plan[key]);
      value.className=value.textContent.length>10?'capLong':'';
    }
    message.textContent=({
      costs:tr('請檢查成本與售價，最多四位小數','Check costs and price (up to 4 decimals)','请检查成本与售价，最多四位小数'),
      margin:tr('售價須高於每單變動成本','Price must exceed variable cost','售价须高于每单变动成本'),
      volume:tr('請輸入每店單量（正整數）','Enter whole orders per store (1 or more)','请输入每店单量（正整数）'),
      stores:tr('請輸入現有門市數（可為零）','Enter the current store count (0 or more)','请输入现有门店数（可为零）')
    })[plan.issue]||(plan.gap===0?tr('現有門市足夠，無需增店','No additional stores needed to break even','现有门店足够，无需增店'):
      tr('損益兩平尚缺門市數','Additional stores needed to break even','盈亏平衡尚缺门店数'));
    const n=scenario.currentStores,current=Number.isInteger(n)&&n>=0&&n<=1e9?n:null;
    const max=Math.max(1,current,plan.stores);
    gauges[0](current,max);
    gauges[1](plan.stores,max);
  }
  function restore(){
    for(const [input,initial] of inputs)input.value=initial??'';
    draw();
  }
  const reset=button(tr('還原','Reset','还原'),restore);
  reset.dataset.reset='';
  const notes=box('capNotes hint',el('p','',tr('固定成本與每店單量採同一期間。訂單量與門市數均向上取整。','Use the same period for fixed cost and orders per store. Round orders and stores up.','固定成本与每店单量采用同一期间。订单量与门店数均向上取整。')));
  if(b.assumption)notes.append(el('p','',tr('原始假設','Original assumption','原始假设')+' · '+b.assumption));
  if(b.source)notes.append(el('p','',tr('原始資料來源','Original source','原始数据来源')+' · '+b.source));
  restore();
  return box('stack capacity',box('capSummary',lead,bars),steps,
    box('row apart',el('b','',tr('情境試算','Scenario','情景测算')+' · '+currency),reset),fields,notes,...panels);
}
