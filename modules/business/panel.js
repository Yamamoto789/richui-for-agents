function linkedView(b,demo){
  const unit=b.currency||'USD',original=linkedPlan(b,b),fields=[],metrics=[];
  const count=new Intl.NumberFormat(lang),money=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
  const show=n=>Number.isFinite(n)?count.format(n):'—';
  const amount=n=>Number.isFinite(n)?money.format(n):'—';
  const baseline=tr('原始','Baseline'),scenario=tr('試算','Scenario','试算');
  const source=tr('原始來源','Source','原始来源'),assumption=tr('原始假設','Assumption','原始假设');
  const missing=tr('缺來源','No source','缺来源'),recheck=tr('需複查','Recheck','需复查');
  const decisions={stop:tr('暫停推進','Pause','暂停推进'),verify:tr('先查證再測試','Verify before testing','先查证再测试'),
    ready:tr('可進行下一項測試','Ready for the next test','可进行下一项测试')};
  const reasons={
    blocked:tr('關鍵項目受阻','Critical blocker','关键项目受阻'),evidence:tr('證據不足','Evidence gaps','证据不足'),
    recheck:tr('假設變更，需複查','Recheck evidence','假设变更，需复查'),
    unknown:tr('請核對輸入或模型範圍','Check inputs or model limits','请核对输入或模型范围'),
    margin:tr('每單貢獻不足','Nonpositive margin','每单贡献不足'),volume:tr('未達損平量','Below break-even','未达盈亏平衡量'),
    reserve:tr('低於準備金','Below reserve','低于准备金'),npv:'NPV ≤ 0'
  };
  function result(key){
    const node=el('strong');
    node.dataset.result=key;
    return node;
  }
  const mode=el('small'),verdict=result('decision'),issues=el('span'),review=el('small');
  const summary=box('lnSummary',mode,verdict,issues,review);
  summary.setAttribute('role','status');
  summary.setAttribute('aria-atomic','true');
  if(b.why)summary.append(el('p','',b.why));

  function comparison(title,rows){
    const body=el('tbody'),head=append(el('tr'),el('th','',title),el('th','',baseline),el('th','',scenario));
    for(const [key,label,get,format=show] of rows){
      const current=result(key),base=el('td','',format(get(original),original));
      base.dataset.baseline=key;
      const heading=el('th','',label);
      heading.setAttribute('scope','row');
      body.append(append(el('tr'),heading,base,append(el('td'),current)));
      metrics.push(p=>{
        current.textContent=format(get(p),p);
        current.dataset.changed=String(current.textContent!==base.textContent);
      });
    }
    return append(el('table','lnTable'),append(el('thead'),head),body);
  }
  const month=i=>tr('第 '+i+' 月','Month '+i,'第 '+i+' 个月');
  const operations=comparison(tr('營運','Operations','运营'),[
    ['reachable',tr('可觸及門市','Reachable','可触达门店'),p=>p.reachable],
    ['adopted',tr('預估採用','Adopters','预计采用'),p=>p.adopted],
    ['stores',tr('服務門市','Stores served','服务门店'),p=>p.stores],
    ['orders',tr('每月訂單','Orders / mo','每月订单'),p=>p.orders],
    ['margin',tr('每單貢獻','Margin / order','每单贡献'),p=>p.capacity?.margin,amount],
    ['requiredOrders',tr('損平訂單','Break-even orders','盈亏平衡订单'),p=>p.capacity?.orders],
    ['requiredStores',tr('損平門市','Break-even stores','盈亏平衡门店'),p=>p.capacity?.stores],
    ['gap',tr('門市缺口','Store gap','门店缺口'),p=>p.capacity?.gap]
  ]);
  const finance=comparison(unit,[
    ['low',tr('最低餘額','Lowest cash','最低余额'),p=>p.cash?.low,amount],
    ['gapCash',tr('準備金缺口','Reserve gap','准备金缺口'),p=>p.cash?.gap,amount],
    ['first',tr('首次不足','First breach','首次不足'),p=>p.cash?.first,(i,p)=>!p.cash?'—':i===null?tr('無','None','无'):i===-1?'T0':Number.isInteger(i)?month(i+1):'—'],
    ['pending',tr('期末未收款','Uncollected'),p=>p.cash?.pending,amount],
    ['npv',tr('淨現值 NPV','NPV','净现值 NPV'),p=>p.investment?.npv,amount],
    ['irr',tr('月 IRR','Monthly IRR'),p=>p.investment?.irr,(n,p)=>Number.isFinite(n)?amount(n)+'%':
      ({none:tr('無解','No root','无解'),multiple:tr('可能多解','Ambiguous'),range:tr('超出範圍','Out of range','超出范围')})[p.investment?.irrIssue]||'—'],
    ['payback',tr('回收期（月）','Payback (mo)','回收期（月）'),p=>p.investment?.payback,(n,p)=>p.investment&&n===null?tr('未回收','Unpaid'):amount(n)],
    ['funding',tr('資金需求','Funding need','资金需求'),p=>p.investment?.funding,amount]
  ]);

  // Bars start at the reserve line. Keep an exact, keyboard-accessible readout for each month.
  const chart=box('lnChart'),rule=el('i','lnRule'),threshold=el('small'),picker=el('select');
  let selectedMonth;
  picker.setAttribute('aria-label',tr('查看月份','Inspect month'));
  chart.setAttribute('role','img');
  chart.append(rule);
  const columns=Array.from({length:13},(_,i)=>{
    const bar=el('i'),column=box('lnColumn',bar,el('small','',i||'T0'));
    const option=el('option','',i?month(i):'T0');
    option.value=String(i);
    picker.append(option);
    chart.append(column);
    return {bar,column,option};
  });
  const detail=box('lnDetail'),readout=['receipts','payments','flow','balance'].map((key,i)=>{
    const value=result(key);
    detail.append(box('',el('small','',[tr('收款','Receipts'),tr('付款','Payments'),tr('營運淨流量','Net flow','经营净流量'),tr('餘額','Balance','余额')][i]),value));
    return value;
  });
  const forecast=box('lnForecast',box('row apart',el('b','',tr('現金餘額','Cash balance','现金余额')+' · '+unit),picker),
    threshold,chart,detail,el('small','',tr('T0 扣除初始投資。收款依延遲月數入帳，成本當月支付。NPV 按月末營運淨流量折現。',
      'T0 includes investment. Only receipts shift. NPV uses month-end flows.',
      'T0 扣除初始投资。收款按延迟月数入账，成本当月支付。NPV 按月末经营净流量折现。')));
  function plot(p,data){
    const rows=p.cash?.rows||[],valid=rows.length>0&&Number.isFinite(data.reserve);
    const balances=valid?[(Math.round(data.opening*100)-Math.round(data.initial*100))/100,...rows.map(r=>r.balance)]:[];
    const offsets=balances.map(n=>n-data.reserve),min=Math.min(0,...offsets),max=Math.max(0,...offsets);
    const y=n=>max===min?50:5+90*(max-n)/(max-min);
    threshold.textContent=tr('虛線為準備金','Dashed line · Reserve','虚线为准备金')+' '+amount(data.reserve);
    rule.style.top=y(0)+'%';
    rule.hidden=!valid;
    picker.disabled=!valid;
    chart.setAttribute('aria-label',tr('各月餘額','Monthly balances','各月余额')+' · '+
      (valid?balances.map((n,i)=>(i?month(i):'T0')+' '+amount(n)).join(', '):'—'));
    columns.forEach(({bar,column,option},i)=>{
      column.hidden=option.hidden=option.disabled=i>=balances.length;
      if(column.hidden)return;
      column.title=(i?month(i):'T0')+' · '+amount(balances[i]);
      bar.style.top=Math.min(y(0),y(offsets[i]))+'%';
      bar.style.height=Math.abs(y(offsets[i])-y(0))+'%';
      bar.dataset.below=String(offsets[i]<0);
    });
    if(valid)selectedMonth=Math.min(selectedMonth,rows.length);
    picker.value=valid?String(selectedMonth):'';
    picker.onchange=()=>{
      const i=Number(picker.value),row=rows[i-1];
      if(valid)selectedMonth=i;
      columns.forEach(({column},j)=>column.dataset.active=String(i===j));
      [i===0&&valid?0:row?.receipts,i===0&&valid?data.initial:row?.payments,i?p.flows?.[i-1]:null,balances[i]]
        .forEach((n,j)=>readout[j].textContent=amount(n));
    };
    picker.onchange();
  }

  const form=box('lnFields'),names={demand:tr('市場推估','Market estimate','市场预估')};
  function field(key,label,value,max=1e6,step=.01,min=0,unitLabel=unit){
    const input=el('input');
    input.type='number';
    input.inputMode=step===1?'numeric':'decimal';
    input.min=String(min);
    input.max=String(max);
    input.step=String(step);
    input.dataset.field=key;
    input.setAttribute('aria-label',label+(unitLabel?' · '+unitLabel:''));
    input.addEventListener('input',draw);
    names[key]=label;
    fields.push({key,input,value});
    form.append(append(el('label'),el('span','',label),input));
  }
  field('base',tr('起始門市','Starting stores','初始门店'),b.demand.base,1e9,1,0,'');
  b.demand.steps.forEach((s,i)=>field('rate'+i,s.label+' (%)',s.rate,100,.01,0,''));
  field('adoption',tr('採用率','Adoption','采用率')+' (%)',b.adoption,100,.01,0,'');
  field('maxStores',tr('門市上限','Store limit','门店上限'),b.maxStores,1e6,1,0,'');
  field('ordersPerStore',tr('每店月單量','Orders/store','每店月单量'),b.ordersPerStore,1e6,1,1,'');
  field('price',tr('單價','Price / order','单价'),b.price);
  field('variableCost',tr('每單變動成本','Variable/order','每单变动成本'),b.variableCost);
  field('fixedCost',tr('每月固定成本','Fixed cost / mo'),b.fixedCost);
  field('opening',tr('期初現金','Opening cash','期初现金'),b.opening);
  field('reserve',tr('準備金','Reserve','准备金'),b.reserve);
  field('initial',tr('初始投資','Investment','初始投资'),b.initial,1e6,.01,.01);
  field('rate',tr('月折現率','Disc./mo','月折现率')+' (%)',b.rate,100,.01,0,'');
  field('delay',tr('收款延遲（月）','Delay (mo)','收款延迟（月）'),b.delay,12,1,0,'');
  field('periods',tr('預測月數','Months','预测月数'),b.periods,12,1,1,'');

  function notes(parent,item,prefix=''){
    if(item.source||!item.assumption)parent.append(el('small','',prefix+(item.source?.trim()?source+' · '+item.source:missing)));
    if(item.assumption)parent.append(el('small','',prefix+assumption+' · '+item.assumption));
  }
  const evidence=box('lnNotes',el('b','',tr('資料與假設','Data and assumptions','数据与假设')));
  notes(evidence,b);
  b.demand.steps.forEach(s=>notes(evidence,s,s.label+' · '));
  const methods={'seven-domains':tr('七域機會分析','Seven Domains','七域机会分析'),
    'five-anchors':tr('五項機會篩選','Five Anchors','五项机会筛选'),timmons:'Timmons','quick-screen':'QuickScreen'};
  const states={supported:tr('有佐證','Supported','有佐证'),unknown:tr('待確認','Unknown','待确认'),blocked:tr('受阻','Blocked')};
  const list=box('lnList'),panels=box('lnPanels');
  function select(i){
    checks.forEach(({btn,panel},j)=>{
      btn.setAttribute('aria-pressed',String(i===j));
      panel.setAttribute('aria-hidden',String(i!==j));
    });
  }
  const checks=b.checks.map((c,i)=>{
    const state=c.status==='supported'&&!c.source?.trim()?missing:states[c.status];
    const status=el('small'),btn=button(c.label,()=>select(i));
    btn.dataset.check=i;
    btn.dataset.status=c.status;
    btn.append(status);
    list.append(btn);
    const heading=el('b');
    const title=[methods[c.method],c.critical&&tr('關鍵','Critical','关键')].filter(Boolean).join(' · ');
    const panel=box('lnNotes',heading,
      el('p','',c.detail));
    notes(panel,c);
    if(c.dependsOn?.length)panel.append(el('small','',tr('相關輸入','Inputs','相关输入')+' · '+c.dependsOn.map(k=>names[k]||k).join(' / ')));
    panel.append(el('b','',tr('下一項測試','Next test','下一项测试')+' · '+c.action));
    panels.append(panel);
    return {btn,panel,status,state,heading,title};
  });
  function draw(){
    const edited={...b,demand:{...b.demand,steps:b.demand.steps.map(s=>({...s}))}};
    let changed=false;
    for(const {key,input,value} of fields){
      const raw=input.value===''?null:Number(input.value);
      const valid=Number.isFinite(raw)&&input.validity?.valid!==false;
      const n=valid?raw:null;
      input.setAttribute('aria-invalid',String(!valid));
      input.dataset.changed=String(raw!==(value??null));
      if(raw!==(value??null))changed=true;
      if(key==='base')edited.demand.base=n;
      else if(/^rate\d+$/.test(key))edited.demand.steps[Number(key.slice(4))].rate=n;
      else edited[key]=n;
    }
    const p=linkedPlan(edited,b);
    let reason='';
    for(const {a,btn} of choices){
      const active=fields.every(({input,key,value})=>input.value===String(a.changes[key]??value??''));
      btn.setAttribute('aria-pressed',String(active));
      if(active)reason=a.reason;
    }
    mode.textContent=(changed?scenario:baseline)+' · '+unit+' · '+tr('月度推估','Monthly estimate','月度预估');
    verdict.textContent=decisions[p.decision];
    summary.dataset.decision=p.decision;
    issues.textContent=p.issues.length?p.issues.map(k=>reasons[k]).join(' · '):
      tr('目前假設通過查核。下一步請用實測驗證。','Check assumptions in the next test.','当前假设通过核查。下一步请用实测验证。');
    if(reason)issues.textContent=reason+' '+issues.textContent;
    review.textContent=tr('證據缺口','Evidence gaps','证据缺口')+' '+p.review.gaps+' / '+checks.length+' · '+recheck+' '+p.recheck.length;
    checks.forEach(({btn,state,status,heading,title},i)=>{
      const affected=p.recheck.includes(i);
      btn.dataset.recheck=String(affected);
      status.textContent=affected&&b.checks[i].status==='supported'?recheck:state;
      heading.textContent=title+' · '+status.textContent;
    });
    metrics.forEach(update=>update(p));
    plot(p,edited);
    return p;
  }
  // Scenario buttons always start from the supplied case, never stack hidden edits.
  const presets=box('row');
  const choices=(b.alternatives||[]).map((a,i)=>{
    const btn=button(a.label,()=>{
      fields.forEach(({key,input,value})=>input.value=a.changes[key]??value??'');
      selectedMonth=1;
      select(draw().recheck[0]??0);
    });
    btn.dataset.alternative=String(i);
    presets.append(btn);
    return {a,btn};
  });
  function restore(){
    fields.forEach(({input,value})=>input.value=value??'');
    selectedMonth=b.periods;
    select(0);
    draw();
  }
  const reset=button(tr('全部還原','Reset all','全部还原'),restore);
  reset.dataset.reset='';
  restore();
  return box('stack linked',summary,...(choices.length?[presets]:[]),box('lnCompare',operations,finance),forecast,
    box('row apart',el('b','',tr('編輯假設','Edit assumptions','编辑假设')+' · '+unit),reset),form,
    el('small','',tr('各步依序套用比例。服務門市取採用數與上限的較小值。試算不會改寫原始證據。',
      'Apply rates in order, then cap stores. Evidence stays unchanged.',
      '各步依次应用比例。服务门店取采用数与上限的较小值。测算不会改写原始证据。')),
    box('lnEvidence',box('stack',el('b','',tr('模型查核','Model checks','模型核查')),list,panels),evidence));
}
