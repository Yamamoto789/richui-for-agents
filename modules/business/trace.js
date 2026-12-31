function traceView(b,audit,j,jump){
  const {records,reviews,asOf}=b.audit,row=audit.rows[j];
  const review=reviews?.find(r=>r.check===b.checks[j].label);
  const name=key=>auditLabel(key,lang);
  const days=n=>n+tr(' 天',Math.abs(n)===1?' day':' days');
  const line=items=>items.filter(Boolean).join(' · ');
  const count=el('b','stOrigins',tr('有效支持來源','Valid supporting origins','有效支持来源')+' '+row.eligible+' / '+row.required);
  const view=box('stTrace',count);
  if(row.issues.length)view.append(el('span','stIssues',line(row.issues.map(name))));
  if(!review)return view;
  view.append(el('small','stThresholds',line([tr('截至','As of')+' '+asOf,
    review.minSample!=null&&'n ≥ '+review.minSample,
    review.maxAgeDays!=null&&tr('距查核日','Age','距核查日')+' ≤ '+days(review.maxAgeDays)])));
  if(!row.cites.length)return view;

  function picker(cls,label){
    const node=el('select',cls);
    node.setAttribute('aria-label',label);
    return node;
  }
  function option(i,text){
    const item=el('option','',text);
    item.value=String(i);
    return item;
  }
  const source=picker('stCitation',tr('查閱紀錄','Inspect record','查看记录'));
  const layers=box('stLayer stRecords');
  layers.setAttribute('aria-live','polite');
  const cards=row.cites.map((cite,i)=>{
    const r=records[cite.record];
    source.append(option(i,(i+1)+' / '+row.cites.length+' · '+r.title));
    const card=box('stRecord',el('b','',r.title),
      el('span','stStance',line([name(cite.stance),name(r.kind),r.date,days(cite.age),'n = '+(r.n??'—')])),
      box('stReference',el('span','stOrigin',tr('來源','Origin','来源')+' · '+r.origin),
        el('span','stLocator',tr('位置','Locator')+' · '+r.locator)));
    card.dataset.record=String(cite.record);
    if(r.note)card.append(el('small','stRecordNote',r.note));
    if(cite.issues.length)card.append(el('span','stIssues',line(cite.issues.map(name))));
    layers.append(card);
    return card;
  });
  if(cards.length>1)view.append(source);
  view.append(layers);

  // Share the pickers across citations. Only list factors for the selected check.
  const check=picker('stOriginCheck',tr('同源查核','Checks sharing this origin','同源核查'));
  const factor=picker('stOriginFactor',tr('受影響的分析項目','Affected factor','受影响的分析项目'));
  const go=button(tr('前往','Go'),()=>jump(Number(factor.value),Number(check.value),row.cites[Number(source.value)]),'stJump');
  go.setAttribute('aria-label',tr('前往分析項目及查核','Go to factor and check','前往分析项目及核查'));
  view.append(el('small','',tr('同源查核 → 分析項目','Related check → factor','同源核查 → 分析项目')),
    check,box('stDestination',factor,go));
  let origin;
  function showFactors(){
    const label=b.checks[Number(check.value)].label;
    const matches=origin.factors.filter(i=>b.factors[i].refs.includes(label));
    factor.replaceChildren(...(matches.length?matches.map(i=>option(i,b.factors[i].label)):
      [option('',tr('未連結分析項目','No linked factor','未关联分析项目'))]));
    go.disabled=factor.disabled=!matches.length;
  }
  function inspect(i){
    const cite=row.cites[i];
    origin=audit.origins[cite.origin];
    cards.forEach((card,k)=>card.setAttribute('aria-hidden',String(k!==i)));
    const shared=k=>audit.rows[k].cites.some(c=>c.record===cite.record);
    const current=tr('本項','Current','本项'),same=tr('同筆紀錄','Same record','同一记录'),related=tr('同源','Same origin');
    check.replaceChildren(...origin.checks.map(k=>option(k,line([k===j?current:shared(k)?same:related,b.checks[k].label]))));
    const others=origin.checks.filter(k=>k!==j&&origin.factors.some(f=>b.factors[f].refs.includes(b.checks[k].label)));
    check.value=String(others.find(shared)??others[0]??j);
    showFactors();
  }
  check.addEventListener('change',showFactors);
  source.addEventListener('change',()=>inspect(Number(source.value)));
  view.locate=cite=>{
    const exact=row.cites.findIndex(c=>c.record===cite.record);
    const i=exact<0?row.cites.findIndex(c=>c.origin===cite.origin):exact;
    if(i>=0){source.value=String(i);inspect(i)}
  };
  inspect(0);
  return view;
}
