function strategyView(b,demo){
  const original=strategyPlan(b,b),unit=b.currency||'USD',name=key=>strategyLabel(key,lang);
  const ids=new Map(strategyFrameworks().flatMap(([id,axes])=>axes.map(axis=>[axis,id])));
  const groupOf=b.factors.map(f=>ids.get(f.axis));
  const titles=b.factors.map(f=>b.factors.some(other=>other!==f&&other.axis===f.axis)?name(f.axis)+' · '+f.label:name(f.axis));
  const decisions={stop:tr('暫停推進','Pause','暂停推进'),verify:tr('先查證','Verify first','先查证'),ready:tr('可進行下一項測試','Ready for the next test','可进行下一项测试')};
  const unknown=tr('待確認','Unknown','待确认'),recheck=tr('需複查','Recheck','需复查');
  const states={blocked:tr('受阻','Blocked'),unknown,recheck,missed:tr('未達標','Target missed','未达标'),supported:tr('有佐證','Supported','有佐证')};
  const critical=tr('關鍵','Critical','关键'),source=tr('來源','Source','来源'),assumption=tr('假設','Assumption','假设');
  const noSource=tr('缺來源','No source','缺来源'),missing=tr('未涵蓋','Missing axes','未覆盖');
  const count=new Intl.NumberFormat(lang,{maximumSignificantDigits:17});
  const money=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
  const format=(n,fmt=count)=>Number.isFinite(n)?fmt.format(n):'—';
  const baseline=tr('原始','Baseline'),scenario=tr('試算','Scenario','试算');
  const choice=(value,label)=>{
    const item=el('option','',label);
    item.value=String(value);
    return item;
  };
  const shown=(node,active)=>node.setAttribute('aria-hidden',String(!active));
  const note=(label,value)=>el('small','',label+' · '+value);
  const verdict=el('strong'),context=el('small'),review=el('small'),reason=el('span');
  verdict.dataset.result='decision';
  context.dataset.baseline='decision';
  context.textContent=decisions[original.decision];
  const summary=box('lnSummary stSummary',append(el('small'),baseline+' · ',context,' / '+scenario),verdict,reason,review);
  summary.setAttribute('role','status');
  summary.setAttribute('aria-atomic','true');
  if(b.why)summary.append(el('p','',b.why));
  const reasons={
    blocked:tr('關鍵項目受阻','Critical blocker','关键项目受阻'),
    unknown:tr('核對輸入或模型範圍','Check inputs or model limits','核对输入或模型范围'),
    margin:tr('每單貢獻不足','Nonpositive margin','每单贡献不足'),
    volume:tr('未達損平量','Below break-even','未达盈亏平衡量'),
    reserve:tr('低於準備金','Below reserve','低于准备金'),npv:'NPV ≤ 0',
    evidence:tr('證據不足','Evidence gaps','证据不足'),recheck
  };

  // Keep the baseline immutable, including changes outside the three sensitivity controls.
  const names={adoption:tr('採用率','Adoption','采用率')+' (%)',price:tr('單價','Price','单价')+' · '+unit,
    delay:tr('收款延遲（月）','Delay (mo)','收款延迟（月）'),maxStores:tr('門市上限','Store limit','门店上限'),
    ordersPerStore:tr('每店月單量','Orders/store/mo','每店月单量'),variableCost:tr('每單變動成本','Variable/order','每单变动成本'),
    fixedCost:tr('每月固定成本','Fixed cost/mo'),opening:tr('期初現金','Opening cash','期初现金'),
    reserve:tr('準備金','Reserve','准备金'),initial:tr('初始投資','Investment','初始投资'),
    rate:tr('月折現率','Discount/mo','月折现率')+' (%)',periods:tr('預測月數','Months','预测月数')};
  const fields=box('lnFields stFields'),buttons=box('row stPresets'),notes=box('stLayer');
  let selected,current;
  const inputs=['adoption','price','delay'].map((key,i)=>{
    const input=el('input');
    input.type='number';
    input.inputMode=key==='delay'?'numeric':'decimal';
    input.min='0';
    input.max=String([100,1e6,12][i]);
    input.step=key==='delay'?'1':'0.01';
    input.dataset.field=key;
    input.addEventListener('input',draw);
    fields.append(append(el('label'),el('span','',names[key]),input));
    return {key,input};
  });
  function apply(a){
    selected=a;
    for(const {input,key} of inputs)input.value=a?.changes[key]??b[key]??'';
    draw();
  }
  const presets=(b.alternatives||[]).map((a,i)=>{
    const btn=button(a.label,()=>apply(a));
    btn.dataset.alternative=String(i);
    buttons.append(btn);
    const extra=Object.keys(a.changes).filter(k=>!inputs.some(f=>f.key===k)).map(k=>names[k]+' '+format(a.changes[k]));
    const text=el('small','',[a.reason,...extra].join(' · ')),manual=el('small','',extra.join(' · '));
    notes.append(text,manual);
    return {a,btn,text,manual};
  });
  const reset=button(tr('全部還原','Reset all','全部还原'),()=>apply(null));
  reset.dataset.reset='';
  buttons.append(reset);
  const table=el('table','lnTable stTable'),body=el('tbody');
  const head=append(el('tr'),el('th','',unit),el('th','',baseline),el('th','',scenario));
  table.append(append(el('thead'),head),body);
  const cells=[
    ['orders',tr('每月訂單','Orders/mo','每月订单'),p=>p.orders,count],
    ['requiredOrders',tr('損平訂單','Break-even orders','盈亏平衡订单'),p=>p.capacity?.orders,count],
    ['margin',tr('每單貢獻','Margin/order','每单贡献'),p=>p.capacity?.margin],
    ['low',tr('最低餘額','Lowest cash','最低余额'),p=>p.cash?.low],
    ['gapCash',tr('準備金缺口','Reserve gap','准备金缺口'),p=>p.cash?.gap],
    ['pending',tr('期末未收款','Uncollected'),p=>p.cash?.pending],
    ['npv',tr('淨現值 NPV','NPV','净现值 NPV'),p=>p.investment?.npv]
  ].map(([key,label,get,fmt=money])=>{
    const th=el('th','',label),base=el('td','',format(get(original.plan),fmt)),value=el('strong');
    th.setAttribute('scope','row');
    base.dataset.baseline=key;
    value.dataset.result=key;
    body.append(append(el('tr'),th,base,append(el('td'),value)));
    return p=>{
      value.textContent=format(get(p),fmt);
      value.dataset.changed=String(value.textContent!==base.textContent);
    };
  });
  const simulator=box('stack stSim',buttons,fields,notes,table,note(source,b.source||noSource));
  if(b.assumption)simulator.append(note(assumption,b.assumption));

  const group=el('select'),factor=el('select'),gaps=box('stLayer'),panels=box('stLayer');
  panels.setAttribute('aria-live','polite');
  group.dataset.group='';
  factor.dataset.factor='';
  const coverage=original.groups.map(g=>{
    group.append(choice(g.id,name(g.id)+' · '+g.covered+'/'+g.total));
    const text=el('small','',g.missing.length?missing+' · '+g.missing.map(name).join(' / '):tr('已涵蓋全部面向','All axes covered','已覆盖全部维度'));
    text.dataset.missing=g.id;
    gaps.append(text);
    return text;
  });
  const pickers=box('stPickers',append(el('label'),el('small','',tr('架構與涵蓋數','Framework coverage','框架与覆盖数')),group),
    append(el('label'),el('small','',tr('分析項目','Factor','分析项目')),factor));
  const position=status(),prev=button('‹',()=>move(-1)),next=button('›',()=>move(1));
  prev.dataset.priority='prev';
  next.dataset.priority='next';
  prev.setAttribute('aria-label',tr('上一個待辦項目','Previous priority','上一个待办项目'));
  next.setAttribute('aria-label',tr('下一個待辦項目','Next priority','下一个待办项目'));
  const queue=box('row apart stQueue',el('b','',tr('優先查核','Review priorities','优先核查')),box('pager',prev,position,next));

  // One inspector per check, even when many factors cite it.
  const evidenceAudit=original.audit;
  const inspector=box('stLayer stInspectors');
  const checkPicker=el('select','stCheckPicker');
  checkPicker.setAttribute('aria-label',tr('查核來源','Review sources','核查来源'));
  const needsReview=j=>evidenceAudit?.flagged.includes(j);
  const traces=evidenceAudit?b.checks.map((c,j)=>{
    const label=(needsReview(j)?recheck+' · ':'')+c.label;
    checkPicker.append(choice(j,label));
    const trace=traceView(b,evidenceAudit,j,jump);
    trace.dataset.trace=String(j);
    inspector.append(trace);
    return trace;
  }):[];
  function inspect(j){
    if(!traces.length)return;
    checkPicker.value=String(j);
    traces.forEach((node,k)=>shown(node,k===j));
  }
  function jump(i,j,cite){
    const target=cards[i];
    const index=target?.evidence.findIndex(e=>e.j===j);
    if(!target||index<0)return;
    select(i);
    target.display(index);
    if(cite)traces[j].locate(cite);
    target.card.focus();
  }
  checkPicker.addEventListener('change',()=>{
    const j=Number(checkPicker.value);
    const i=cards.findIndex(c=>c.evidence.some(e=>e.j===j));
    if(i<0)inspect(j);
    else jump(i,j);
  });

  // Only the active card is exposed. In a fixed frame the other cards reserve their natural height.
  const cards=b.factors.map((f,i)=>{
    const state=el('b','stState'),tags=box('row apart',el('small','',name(f.axis)+(f.critical?' · '+critical:'')),state);
    const card=box('lnNotes stCard',tags,el('strong','',f.label),el('p','',f.claim));
    card.dataset.axis=f.axis;
    if(evidenceAudit)card.tabIndex=-1;
    card.dataset.index=String(i);
    const m=f.metric;
    if(m){
      const metric=original.rows[i].metric;
      const measured=el('strong','',Number.isFinite(m.current)?format(m.current)+' '+m.unit:unknown);
      const target=el('strong','',(m.direction==='at-most'?'≤ ':'≥ ')+format(m.target)+' '+m.unit);
      measured.dataset.observed='';
      target.dataset.target='';
      const block=box('lnNotes stMetric',box('row apart',el('b','',m.label),
        el('small','',metric==='met'?tr('已達標','Met','已达标'):metric==='missed'?tr('未達標','Missed','未达标'):unknown)),
        box('lnDetail',box('',el('small','',tr('實測','Observed','实测')),measured),box('',el('small','',tr('目標','Target','目标')),target)),
        note(source,m.source||noSource));
      block.dataset.metric=metric;
      card.append(block);
    }
    const refs=original.rows[i].refs,proofs=box('stLayer');
    const evidence=refs.map(j=>{
      const check=b.checks[j],status=el('small');
      const proof=box('lnNotes stProof',box('row apart',el('b','',check.label),status),el('p','',check.detail),note(source,check.source||noSource));
      if(check.assumption)proof.append(note(assumption,check.assumption));
      proof.dataset.check=String(j);
      proofs.append(proof);
      return {proof,status,j};
    });
    const heading=box('row apart',el('b','',tr('原始證據','Original evidence','原始证据')));
    let page=0;
    function display(n){
      page=n;
      evidence.forEach(({proof},k)=>shown(proof,k===page));
      nav.update(page,evidence.length);
      if(evidenceAudit&&factor.value===String(i))inspect(evidence[page].j);
    }
    const nav=navigatorRow(step=>display(page+step));
    if(evidence.length>1)heading.append(nav.node);
    if(!evidence.length)proofs.append(el('small','',tr('未連結證據','No evidence linked','未关联证据')));
    card.append(heading,proofs,box('lnNotes stAction',el('b','',tr('下一步','Next action')+' · '+f.action),
      box('row apart',note(tr('負責人','Owner','负责人'),f.owner),note(tr('期限','Due'),f.due||tr('未設定','Not set','未设置')))));
    panels.append(card);
    return {card,state,evidence,display,active:()=>evidence[page]?.j};
  });
  const empty=el('p','hint',tr('尚未提供此架構的分析項目。','No factors supplied for this framework.','尚未提供此框架的分析项目。'));
  panels.append(empty);
  const audit=box('stack stAudit',queue,pickers,gaps,panels);
  if(evidenceAudit)audit.append(box('row apart stTraceHeader',el('b','',tr('證據追溯','Trace evidence','证据追溯')),checkPicker),inspector);
  if(!evidenceAudit)for(const [j,c] of b.checks.entries()){
    if(cards.some(card=>card.evidence.some(e=>e.j===j)))continue;
    const proof=box('lnNotes stProof',el('b','',c.label+' · '+states[c.status]),el('p','',c.detail),
      note(source,c.source||noSource),note(tr('下一步','Next action'),c.action));
    proof.dataset.unlinked=String(j);
    audit.append(proof);
  }
  const view=box('stack linked stView',summary,box('stLayout',simulator,audit));
  function select(i,id=groupOf[i]){
    group.value=id;
    const items=titles.flatMap((label,j)=>groupOf[j]===id?[choice(j,label)]:[]);
    factor.disabled=!items.length;
    factor.replaceChildren(...(items.length?items:[choice('',tr('尚無項目','No factors','暂无项目'))]));
    factor.value=i==null?'':String(i);
    coverage.forEach((text,j)=>shown(text,current.groups[j].id===id));
    cards.forEach(({card},j)=>shown(card,i===j));
    shown(empty,i==null);
    if(evidenceAudit)inspect(cards[i]?.active()??evidenceAudit.flagged[0]??0);
    const rank=current.priority.indexOf(i),size=current.priority.length;
    position.textContent=size?(rank<0?'—':rank+1)+' / '+size:tr('無待辦','None','无待办');
    prev.disabled=rank<=0;
    next.disabled=rank>=size-1;
  }
  function move(step){
    const rank=current.priority.indexOf(factor.value===''?undefined:Number(factor.value));
    select(current.priority[rank+step]);
  }
  group.addEventListener('change',()=>{
    const id=group.value;
    const first=groupOf.indexOf(id);
    select(first<0?undefined:current.priority.find(i=>groupOf[i]===id)??first,id);
  });
  factor.addEventListener('change',()=>select(Number(factor.value)));
  function draw(){
    const edited={...b,...selected?.changes};
    let invalid=false;
    for(const {key,input} of inputs){
      const value=input.value===''?null:Number(input.value);
      const valid=Number.isFinite(value)&&input.validity.valid;
      input.setAttribute('aria-invalid',String(!valid));
      edited[key]=valid?value:null;
      input.dataset.changed=String(edited[key]!==b[key]);
      if(!valid)invalid=true;
    }
    current=strategyPlan(edited,b);
    const {plan,decision,priority,rows,groups}=current;
    for(const {a,btn,text,manual} of presets){
      const active=a===selected&&inputs.every(({key})=>edited[key]===(a.changes[key]??b[key]));
      btn.setAttribute('aria-pressed',String(active));
      shown(text,active);
      shown(manual,a===selected&&!active);
    }
    verdict.textContent=decisions[decision];
    summary.dataset.decision=decision;
    const holes=groups.reduce((sum,g)=>sum+g.missing.length,0);
    review.textContent=tr('待辦','Open factors','待办')+' '+priority.length+' · '+missing+' '+holes+' · '+recheck+' '+plan.recheck.length;
    if(evidenceAudit)review.textContent+=' · '+tr('來源待核','Checks to audit','来源待核')+' '+evidenceAudit.flagged.length;
    reason.textContent=invalid?reasons.unknown:decision==='stop'?reasons.blocked:
      plan.issues.map(k=>reasons[k]).join(' · ')||(evidenceAudit?.flagged.length?
        tr('請核對原始紀錄','Review source records','请核对原始记录'):
        priority.length?name(b.factors[priority[0]].axis)+' · '+states[rows[priority[0]].state]:holes?tr('請補齊未涵蓋的面向','Complete the missing axes','请补齐未覆盖的维度'):
        decision==='verify'?tr('原始方案仍須查證','Baseline still needs verification','原始方案仍须查证'):
        tr('下一步請用實測驗證','Validate in the next test','下一步请用实测验证'));
    cells.forEach(update=>update(plan));
    cards.forEach(({card,state,evidence,display},i)=>{
      card.dataset.state=rows[i].state;
      state.textContent=states[rows[i].state];
      evidence.forEach(({proof,status,j})=>{
        const affected=plan.recheck.includes(j),check=b.checks[j];
        proof.dataset.recheck=String(affected);
        const state=needsReview(j)&&check.status==='supported'?unknown:states[check.status];
        status.textContent=[check.critical&&critical,state,affected&&recheck].filter(Boolean).join(' · ');
      });
      // Open the relevant source first when a scenario affects a secondary reference.
      const focus=evidence.findIndex(({j})=>rows[i].state==='recheck'?plan.recheck.includes(j):
        b.checks[j].status===rows[i].state||(rows[i].state==='unknown'&&needsReview(j)));
      const metricSource=b.factors[i].metric?.source;
      const observed=evidence.findIndex(({j})=>metricSource&&b.checks[j].source===metricSource);
      if(evidence.length)display(focus<0?Math.max(0,observed):focus);
    });
    select(priority[0]??(cards.length?0:undefined),groupOf[priority[0]??0]??groups[0].id);
  }
  apply(null);
  return view;
}
