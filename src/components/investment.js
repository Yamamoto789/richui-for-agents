function investmentView(b){
  const l=investmentLabels(tr),unit=b.currency||'USD',original=appraise(b),inputs=[];
  const nf=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
  const fmt=n=>Number.isFinite(n)?nf.format(n):'—';
  const values={};
  function value(key){
    const node=values[key]=el('strong');
    node.dataset.result=key;
    return node;
  }
  function input(key,n,label){
    const node=el('input');
    node.type='number';node.step=key==='rate'?'any':'0.01';
    node.inputMode='decimal';
    const pct=['growth','rate','margin'].includes(key);
    node.min=key==='growth'?-100:key==='initial'?0.01:key.startsWith('flow')?-1e9:0;
    node.max=pct?100:1e9;
    node.dataset.field=key;
    node.setAttribute('aria-label',label+(pct?'':' · '+unit));
    node.oninput=draw;
    inputs.push([node,n]);
    return node;
  }
  const metrics=box('capBars',...['irr','payback','funding'].map(k=>box('row apart',el('span','',l[k]||'IRR'),value(k))));
  const lead=box('capLead',el('b','','NPV · '+unit),value('npv'),el('small','',tr('原始','Original')+' '+fmt(original.npv)));
  const banner=box('capSummary',lead,metrics);
  banner.setAttribute('role','status');
  const form=box('ivForm');
  for(const key of ['initial','rate',...b.operating?['revenue','growth','margin','overhead']:[]]){
    form.append(append(el('label'),el('span','',l[key]),input(key,b[key]??b.operating[key],l[key])));
  }
  const body=el('tbody');
  const table=append(el('table','capCash'),append(el('thead'),append(el('tr'),
    ...[b.period,l.flow,l.pv].map(t=>el('th','',t)))),body);
  const rows=original.flows.map((n,i)=>{
    const flow=el('td'),pv=el('td');
    if(b.flows)flow.append(input('flow'+i,n,l.flow+' '+(i+1)));
    body.append(append(el('tr'),el('th','',i+1),flow,pv));
    return {flow,pv};
  });
  const message=el('small','hint');
  function draw(){
    const data={...b,operating:b.operating&&{...b.operating},flows:b.flows?.slice()};
    for(const [node] of inputs){
      const k=node.dataset.field,n=node.valueAsNumber;
      node.setAttribute('aria-invalid',String(!Number.isFinite(n)||!node.validity.valid));
      if(k.startsWith('flow'))data.flows[+k.slice(4)]=n;
      else if(k in b)data[k]=n;
      else data.operating[k]=n;
    }
    const p=appraise(data);
    values.npv.textContent=fmt(p?.npv);
    values.npv.className=p?.npv<0?'negative':'';
    values.irr.textContent=!p?'—':p.irrIssue?l[p.irrIssue]:fmt(p.irr)+'%';
    values.payback.textContent=p?.payback===null?l.unpaid:fmt(p?.payback);
    values.funding.textContent=fmt(p?.funding);
    message.textContent=p?tr('期末折現，回收期按期內均勻收付估算。','End-period discounting. Payback assumes even cash flow within each period.','期末折现，回收期按期内均匀收付估算。'):
      tr('請檢查輸入與現金流範圍。','Check inputs and cash-flow limits.','请检查输入与现金流范围。');
    rows.forEach(({flow,pv},i)=>{
      if(!b.flows)flow.textContent=fmt(p?.flows[i]);
      pv.textContent=fmt(p?.discounted[i]);
    });
  }
  const restore=()=>{for(const [node,n] of inputs)node.value=n;draw()};
  const reset=button(tr('還原','Reset','还原'),restore);
  reset.dataset.reset='';
  restore();
  const out=box('stack investment',banner,box('row apart',el('b','','DCF · '+unit+' / '+b.period),reset),form,table,message);
  for(const text of [b.why,b.operating&&tr('每期營收 × 現金貢獻率 − 固定支出','Sales × cash margin − fixed payments','每期营收 × 现金贡献率 − 固定支出'),
    b.assumption&&l.assumption+' · '+b.assumption,l.source+' · '+b.source,'DCF · New Venture Creation 9e, p. 438 · NPV = Σ CFₜ / (1 + r)ᵗ − '+l.initial])if(text)out.append(el('small','hint',text));
  return out;
}
