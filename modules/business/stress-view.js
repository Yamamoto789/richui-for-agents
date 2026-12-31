function stressView(x){
  const start=(Math.round(x.opening*100)-Math.round((x.outlay||0)*100))/100;
  const baseline=tr('基準','Baseline','基准'),scenario=tr('情境','Scenario','情景');
  const reserve=tr('準備金','Reserve','准备金'),unit=x.currency;
  const money=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
  const count=new Intl.NumberFormat(lang,{maximumFractionDigits:2});
  const scale=new Intl.NumberFormat(lang,{notation:'compact',maximumSignificantDigits:3});
  const amount=n=>Number.isFinite(n)?money.format(n):'—';
  const signed=n=>(n>0?'+':'')+amount(n);
  const month=i=>i===0?'T0':tr('第 '+i+' 月','Month '+i,'第 '+i+' 个月');
  function option(value,label){
    const node=el('option','',label);
    node.value=String(value);
    return node;
  }
  const picker=el('select'),reset=button(tr('重設','Reset','重置'),()=>load('base'));
  picker.dataset.stressCase='';
  picker.setAttribute('aria-label',tr('套用情境','Apply scenario','应用情景'));
  picker.append(option('base',baseline),...x.cases.map((c,i)=>option(i,c.label)));
  const custom=option('',tr('自訂情境','Custom scenario','自定义情景'));
  custom.disabled=true;
  reset.dataset.stressReset='';
  reset.setAttribute('aria-label',tr('重設為基準','Reset to baseline','重置为基准'));
  picker.addEventListener('change',()=>load(picker.value));

  const end=el('strong'),delta=el('b'),reference=el('small'),warning=el('span');
  end.dataset.stressEnd='';
  delta.dataset.stressDelta='';
  warning.dataset.stressError='';
  const liquidity=el('small');
  liquidity.dataset.stressLow='';
  const summary=box('brStressSummary',el('small','',tr('期末現金','Ending cash','期末现金')+' · '+unit),
    box('row',end,delta),reference,liquidity,warning);
  summary.setAttribute('role','status');
  summary.setAttribute('aria-atomic','true');

  const period=el('select'),baseCash=el('b'),planCash=el('b');
  period.dataset.stressMonth='';
  for(let i=1;i<=x.months;i++)period.append(option(i,month(i)));
  period.value=String(x.months);
  const low=el('small'),high=el('small'),pointer=el('i','brStressPointer');
  const marker=el('i','brStressMarker');
  pointer.append(marker);
  const plot=box('brStressPlot'),chart=box('brStressChart',box('brStressScale',high,low),plot);
  plot.dataset.stressChart='';
  plot.setAttribute('role','img');
  const readout=box('brStressReadout',box('brStressBase',el('small','',baseline),baseCash),
    box('brStressPlan',el('small','',scenario),planCash));
  readout.setAttribute('aria-live','polite');
  const forecast=box('brStressForecast',chart,box('brStressAxis',el('small','','T0'),
    el('small','',reserve+' '+amount(x.reserve)),el('small','',month(x.months))),
    append(el('label','brStressMonth'),tr('月末現金','Monthly cash','月末现金')+' · '+unit,period),readout);

  const pages=box('brStressPages'),nav=box('group brStressNav');
  nav.setAttribute('role','group');
  nav.setAttribute('aria-label',tr('試算檢視','Simulation views','测算视图'));
  function activate(key){
    for(const btn of nav.children)btn.setAttribute('aria-pressed',String(btn.dataset.stressTab===key));
    for(const page of pages.children){
      page.inert=page.dataset.stressPanel!==key;
      page.setAttribute('aria-hidden',String(page.inert));
    }
  }
  function page(key,label,...content){
    const btn=button(label,()=>activate(key)),panel=box('brStressPage',...content);
    panel.id='stress-'+(++uid);
    panel.dataset.stressPanel=btn.dataset.stressTab=key;
    btn.setAttribute('aria-controls',panel.id);
    panel.setAttribute('role','group');
    panel.setAttribute('aria-label',label);
    nav.append(btn);
    pages.append(panel);
  }

  const body=el('tbody'),detail=append(el('table','brStressDetail'),
    append(el('thead'),append(el('tr'),...[unit,baseline,scenario].map(label=>el('th','',label)))),body);
  const rows=[
    ['retained',tr('留存客戶','Retained','留存客户')],['acquired',tr('新增客戶','Acquired','新增客户')],
    ['customers',tr('客戶總數','Customers','客户总数')],['revenue',tr('營收','Revenue','营收')],
    ['receipts',tr('收款','Receipts')],['cost',tr('成本','Cost')],['profit',tr('利潤','Profit','利润')],
    ['cash',tr('月末現金','Closing cash','月末现金')]
  ].map(([key,label],i)=>{
    const title=el('th','',label),left=el('td'),right=el('td');
    title.scope='row';
    right.dataset.stressRow=key;
    body.append(append(el('tr'),title,left,right));
    const format=n=>i<3&&Number.isFinite(n)?count.format(n):amount(n);
    return (a,b)=>{
      left.textContent=format(a?.[key]);
      right.textContent=format(b?.[key]);
    };
  });
  const caption=el('b');
  page('monthly',tr('月明細','Monthly','月明细'),caption,detail);

  const form=box('brStressFields'),fields=[];
  function field(key,label,max=1e6,step=.01){
    const input=el('input');
    input.type='number';
    input.inputMode=step===1?'numeric':'decimal';
    input.min=key==='price'?'0.01':'0';
    input.max=String(max);
    input.step=String(step);
    input.required=true;
    input.dataset.stressField=key;
    input.setAttribute('aria-label',label+(max===1e6?' · '+unit:''));
    input.addEventListener('input',draw);
    fields.push({key,input,label});
    form.append(append(el('label'),el('span','',label),input));
  }
  field('price',tr('單價','Unit price','单价'));
  field('variableCost',tr('單位變動成本','Variable / unit','单位变动成本'));
  field('fixedCost',tr('每月固定成本','Fixed / mo'));
  field('cac',tr('獲客成本','CAC','获客成本'));
  field('leads',tr('每月潛客','Leads / mo','每月潜客'),1e5,1);
  field('capacity',tr('客戶上限','Capacity','客户上限'),1e5,1);
  field('conversion',tr('轉換率','Conversion','转化率')+' (%)',100);
  field('churn',tr('月流失率','Churn / mo')+' (%)',100);
  field('delay',tr('收款延遲（月）','Delay (mo)','收款延迟（月）'),6,1);
  const effective=el('small');
  const assumptions=el('small','',[
    tr('期初現金','Opening cash','期初现金')+' '+unit+' '+amount(start),
    tr('期初客戶','Starting customers','期初客户')+' '+count.format(x.customers),
    tr('價格彈性','Price elasticity','价格弹性')+' '+count.format(x.elasticity)
  ].join(' · '));
  page('inputs',tr('調整','Inputs','调整'),el('b','',tr('情境假設','Scenario inputs','情景假设')+' · '+unit),
    assumptions,form,effective);
  const ranking=el('ol','brStressRanking'),limits=el('ul','brStressLimits'),risk=box('brStressRisk');
  page('drivers',tr('敏感度','Drivers','敏感度'),el('b','',tr('期末現金變化','Change in ending cash','期末现金变化')+' · '+unit),
    el('small','',tr('每次只改一項，影響不能直接相加。','Each input changes alone. Effects may not add up.',
      '每次只改一项，影响不能直接相加。')),ranking);
  page('limits',tr('臨界值','Limits','临界值'),risk,
    el('b','',tr('逆向壓力測試','Reverse stress test','逆向压力测试')+' · '+unit),limits);
  activate('monthly');

  let review,positions=[],frame=0,clientX;
  function point(at){
    // Interpolate only the visual marker. All amounts come from actual monthly rows.
    const left=Math.floor(at),right=Math.ceil(at);
    pointer.style.left=100*at/x.months+'%';
    marker.style.top=(positions[left]+(positions[right]-positions[left])*(at-left))+'%';
  }
  function readMonth(){
    const index=Number(period.value)-1,a=review?.base.rows[index],b=review?.plan.rows[index];
    caption.textContent=month(index+1);
    detail.setAttribute('aria-label',caption.textContent+' · '+unit);
    baseCash.textContent=amount(a?.cash);
    planCash.textContent=amount(b?.cash);
    rows.forEach(update=>update(a,b));
  }
  function settle(){
    cancelAnimationFrame(frame);
    frame=0;
    if(review)point(Number(period.value));
  }
  function inspect(){
    settle();
    readMonth();
  }
  function follow(){
    frame=0;
    if(!review)return;
    const rect=plot.getBoundingClientRect();
    if(!rect.width)return;
    const at=Math.max(0,Math.min(x.months,(clientX-rect.left)*x.months/rect.width));
    point(at);
    const selected=String(Math.max(1,Math.round(at)));
    if(period.value===selected)return;
    period.value=selected;
    readMonth();
  }
  period.addEventListener('change',inspect);
  // Let the browser own vertical scrolling and pinch zoom. A tap still uses click.
  let touch=null;
  plot.addEventListener('pointerdown',event=>{
    if(!review||event.pointerType!=='touch'||!event.isPrimary)return;
    touch={id:event.pointerId,x:event.clientX,y:event.clientY,dragging:false};
    plot.setPointerCapture(event.pointerId);
  });
  plot.addEventListener('pointermove',event=>{
    if(!review||!event.isPrimary)return;
    if(event.pointerType==='touch'){
      if(touch?.id!==event.pointerId)return;
      if(!touch.dragging){
        const dx=Math.abs(event.clientX-touch.x);
        if(dx<4||dx<=Math.abs(event.clientY-touch.y))return;
        touch.dragging=true;
      }
    }else if(touch)return;
    clientX=event.clientX;
    if(!frame)frame=requestAnimationFrame(follow);
  });
  function choose(event){
    cancelAnimationFrame(frame);
    clientX=event.clientX;
    follow();
    settle();
  }
  plot.addEventListener('pointerup',event=>{
    if(touch?.id!==event.pointerId)return;
    if(touch.dragging)choose(event);
    touch=null;
  });
  function stop(event){
    if(!event.isPrimary||touch&&touch.id!==event.pointerId)return;
    touch=null;
    settle();
  }
  plot.addEventListener('pointerleave',stop);
  plot.addEventListener('pointercancel',stop);
  plot.addEventListener('lostpointercapture',stop);
  plot.addEventListener('click',choose);
  function renderChart(){
    plot.replaceChildren();
    high.textContent=low.textContent='—';
    plot.setAttribute('aria-label',tr('逐月現金','Monthly cash balances','逐月现金')+' · '+unit);
    if(!review)return;
    const series=p=>[start,...p.rows.map(r=>r.cash)];
    const a=series(review.base),b=series(review.plan);
    const min=Math.min(x.reserve,...a,...b),max=Math.max(x.reserve,...a,...b);
    high.textContent=scale.format(max);
    low.textContent=scale.format(min);
    const y=n=>max===min?50:5+90*(max-n)/(max-min);
    positions=b.map(y);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 300 100');
    svg.setAttribute('preserveAspectRatio','none');
    function line(values,cls){
      const path=document.createElementNS(svg.namespaceURI,'polyline');
      path.setAttribute('class',cls);
      const points=values.map((v,i)=>300*i/(values.length-1)+','+y(v)).join(' ');
      if(cls==='brStressPlan'){
        const area=document.createElementNS(svg.namespaceURI,'polygon');
        area.setAttribute('points','0,100 '+points+' 300,100');
        svg.prepend(area);
      }
      path.setAttribute('points',points);
      svg.append(path);
    }
    if(min<0&&max>0&&x.reserve!==0)line([0,0],'brStressZero');
    line([x.reserve,x.reserve],'brStressReserve');
    line(b,'brStressPlan');
    line(a,'brStressBase');
    plot.append(svg,pointer);
    plot.setAttribute('aria-label',unit+' · '+reserve+' '+amount(x.reserve)+' · '+
      a.map((n,i)=>month(i)+' '+baseline+' '+amount(n)+' '+scenario+' '+amount(b[i])).join(', '));
  }
  function renderDrivers(){
    ranking.replaceChildren();
    if(!review)return;
    const peak=Math.max(0,...review.drivers.map(d=>Math.abs(d.delta)));
    for(const [i,d] of review.drivers.entries()){
      const bar=el('i'),value=el('b',d.delta<0?'loss':d.delta>0?'gain':'',signed(d.delta));
      const item=append(el('li'),box('row apart',el('span','',d.label),value),box('brStressTrack',bar));
      item.dataset.stressDriver=d.key??String(i);
      bar.style.width=(peak?50*Math.abs(d.delta)/peak:0)+'%';
      bar.className=d.delta<0?'loss':'gain';
      ranking.append(item);
    }
    if(!review.drivers.length)ranking.append(el('li','',tr('調整假設以查看各項影響。',
      'Change an input to see its effect.','调整假设以查看各项影响。')));
  }
  function renderRisk(){
    limits.replaceChildren();
    risk.replaceChildren();
    if(!review)return;
    const p=review.plan,first=n=>n==null?tr('無','None','无'):month(n);
    for(const [label,value] of [
      [tr('最低現金','Lowest cash','最低现金'),amount(p.minCash)],
      [tr('平均月耗現','Avg. burn / mo','月均消耗现金'),amount(p.burn)],
      [tr('首次虧損','First loss','首次亏损'),first(p.firstLoss)],
      [tr('首次現金為負','First deficit','首次现金为负'),first(p.firstDeficit)],
      [tr('首次低於準備金','Below reserve','首次低于准备金'),first(p.firstBreach)],
      [tr('期末應收','Receivables','期末应收'),amount(p.receivables)],
      ['LTV',amount(p.ltv)],['LTV / CAC',p.ltvCac==null?'—':count.format(p.ltvCac)+'×']
    ])risk.append(box('',el('small','',label),el('b','',value)));
    review.limits.forEach((text,i)=>{
      const line=el('li','',text);
      line.dataset.stressLimit=String(i);
      limits.append(line);
    });
  }
  function draw(){
    const changes={};
    let invalid='';
    for(const {input,key,label} of fields){
      const n=input.valueAsNumber,valid=Number.isFinite(n)&&input.validity.valid;
      input.setAttribute('aria-invalid',String(!valid));
      input.dataset.changed=String(n!==x[key]);
      if(!valid&&!invalid)invalid=label+' · '+input.min+'–'+input.max+' · '+tr('增量','Step','步长')+' '+input.step;
      if(valid&&n!==x[key])changes[key]=n;
    }
    review=invalid?null:stressReview(x,changes,lang);
    if(picker.value!==''){
      const preset=picker.value==='base'?{}:x.cases[Number(picker.value)].changes;
      if(fields.some(({input,key})=>input.valueAsNumber!==(preset[key]??x[key]))){
        picker.append(custom);
        picker.value='';
      }
    }
    const p=review?.plan,base=review?.base;
    end.textContent=amount(p?.endCash);
    delta.textContent=p?signed(p.endCash-base.endCash):'';
    delta.className=!p||p.endCash===base.endCash?'':p.endCash>base.endCash?'gain':'loss';
    reference.textContent=baseline+' '+amount(base?.endCash);
    if(p)reference.textContent+=' · '+(p.firstDeficit===null?
      tr('期內現金未轉負','No deficit in horizon','期内现金未转负'):
      tr('現金轉負','First deficit','现金转负')+' '+(p.firstDeficit?'M'+p.firstDeficit:'T0'));
    liquidity.textContent=p?tr('最低現金','Lowest cash','最低现金')+' '+amount(p.minCash)+' ('+
      (review.lowMonth?'M'+review.lowMonth:'T0')+') · '+tr('準備金缺口','Reserve gap','准备金缺口')+' '+amount(review.gap):'';
    warning.textContent=p?'':invalid||tr('請核對假設值及模型限制。','Check inputs and model limits.','请核对假设值及模型限制。');
    effective.textContent=p?tr('調整後轉換率','Effective conversion','调整后转化率')+' '+count.format(p.conversion)+'% · '+
      tr('留存率','Retention')+' '+count.format(p.retention)+'%':'';
    period.disabled=!p;
    renderChart();
    inspect();
    renderDrivers();
    renderRisk();
  }
  function load(value){
    custom.remove();
    picker.value=value;
    const preset=value==='base'?{}:x.cases[Number(value)].changes;
    for(const {input,key} of fields)input.value=String(preset[key]??x[key]);
    draw();
  }
  load(x.cases.length?'0':'base');
  return box('brStress',box('brStressBar',picker,reset),summary,forecast,nav,pages);
}
