function lensView(b,lens){
  const view=box('brLens');
  function option(value,text){
    const node=el('option','',text);
    node.value=String(value);
    return node;
  }
  function layers(){
    const node=box('brLensLayers');
    node.setAttribute('aria-live','polite');
    node.setAttribute('aria-atomic','true');
    return node;
  }
  function show(stack,current){
    for(const item of stack.children)item.setAttribute('aria-hidden',String(item!==current));
  }
  const role=el('select'),actions=layers(),metrics=layers(),scenario=el('select');
  const cases=lens.stress?[lens,lens.stress]:[lens];
  role.dataset.lensRole='';
  role.append(option('management',tr('管理層','Management','管理层')),option('investor',tr('投資人','Investor','投资人')));
  view.append(append(el('label','brNav'),tr('決策視角','Perspective','决策视角'),role));
  if(lens.stress){
    scenario.dataset.lensScenario='';
    scenario.append(option('base',tr('基準','Baseline','基准')),
      option('floor',tr('滿載最低單價','Price floor at capacity','满载最低单价')+' · '+(b.currency||'USD')+' '+lens.goal.priceFloor));
    view.append(append(el('label','brNav'),tr('單價試算','Test price','单价测算'),scenario),
      el('small','',tr('僅改變單價，假設需求不變。','Only price changes. Demand is held constant.','仅改变单价，假设需求不变。')));
  }
  for(const entry of cases){
    for(const key of ['management','investor']){
      const list=el('ol');
      for(const action of entry[key])list.append(el('li','',action));
      actions.append(list);
    }
    const grid=box('brLensMetrics');
    for(const {label,value} of entry.metrics)
      grid.append(box('brLensMetric',el('small','',label),el('b','',value)));
    metrics.append(box('brSection',el('small','',entry.assumptions),grid));
  }
  function chooseRole(){
    const index=scenario.selectedIndex===1?1:0;
    const current=actions.children[2*index+role.selectedIndex];
    show(actions,current);
    show(metrics,metrics.children[index]);
    for(const list of actions.children)Array.from(list.children).forEach((line,i)=>{
      if(list===current)line.dataset.lensAction=String(i);
      else delete line.dataset.lensAction;
    });
    for(const layer of metrics.children)Array.from(layer.lastElementChild.children).forEach((item,i)=>{
      if(layer===metrics.children[index])item.dataset.lensMetric=String(i);
      else delete item.dataset.lensMetric;
    });
  }
  role.addEventListener('change',chooseRole);
  scenario.addEventListener('change',chooseRole);
  chooseRole();
  view.append(box('brSection',actions));
  if(lens.metrics.length)view.append(box('brSection',el('h4','',tr('目標逆推與敏感度','Targets and sensitivity','目标反推与敏感度')),metrics));
  if(!lens.groups.length)return view;

  const kinds={
    payment:tr('付款紀錄','Payment record','付款记录'),
    contract:tr('合約','Contract','合同'),
    intent:tr('意向','Intent'),
    interview:tr('訪談','Interview','访谈'),
    forecast:tr('預測','Forecast','预测'),
    claim:tr('陳述','Claim','陈述')
  };
  const kind=key=>kinds[key]||kinds.claim;
  const page=c=>tr('第 '+c.page+' 頁','Page '+c.page,'第 '+c.page+' 页');
  const group=el('select'),citation=el('select'),summaries=layers(),cards=layers();
  group.dataset.lensGroup='';
  citation.dataset.lensCitation='';
  group.setAttribute('aria-label',tr('選擇對照組','Select comparison','选择对照组'));
  citation.setAttribute('aria-label',tr('選擇組內引文','Select citation in this group','选择组内引文'));
  const entries=lens.groups.map((g,i)=>{
    const title=[g.metric,g.scope,g.unit].filter(Boolean).join(' · ');
    const status=g.conflict?tr('數值衝突','Conflicting values','数值冲突'):
      g.indices.length===1?tr('僅一筆引文','Only one citation','仅一条引文'):
      tr('未見數值衝突','No conflicting values','未见数值冲突');
    group.append(option(i,(i+1)+' · '+title));
    const summary=box('brLensSummary',el('b','',title),el('strong',g.conflict?'brLensWarning':'',status),
      el('small','',tr('不同來源','Distinct origins','不同来源')+' '+g.origins+' · '+
        tr('最高分級','Highest tier','最高分级')+' · '+kind(g.strongest)));
    if(g.values.length)summary.append(el('span','',tr('引用值','Cited values')+' · '+
      g.values.slice(0,3).join(' / ')+(g.values.length>3?' / …':'')));
    summaries.append(summary);
    return g.indices.map((index,j)=>{
      const c=b.citations[index];
      const value=c.value==null?'':c.value+' '+c.unit;
      const label=[(j+1)+' / '+g.indices.length,value,page(c),c.doc].filter(Boolean).join(' · ');
      const card=box('brLensCard',el('b','',[kind(c.kind),value,c.label].filter(Boolean).join(' · ')),
        el('span','',page(c)+' · '+c.doc),el('blockquote','brSourceQuote',c.quote),
        el('small','',tr('來源','Origin','来源')+' · '+c.origin));
      cards.append(card);
      return {card,option:option(index,label)};
    });
  });
  function chooseCitation(){
    show(cards,entries[group.selectedIndex][citation.selectedIndex].card);
  }
  function chooseGroup(){
    const i=group.selectedIndex;
    show(summaries,summaries.children[i]);
    summaries.dataset.lensConflict=String(lens.groups[i].conflict);
    citation.replaceChildren(...entries[i].map(entry=>entry.option));
    citation.selectedIndex=0;
    chooseCitation();
  }
  group.addEventListener('change',chooseGroup);
  citation.addEventListener('change',chooseCitation);
  chooseGroup();
  view.append(box('brSection brLensCompare',el('h4','',tr('跨文件對照','Document comparison','跨文档对照')),
    group,summaries,citation,cards,el('small','',tr('證據分級不代表內容已查證。',
      'Evidence tiers do not establish that a claim is true.','证据分级不代表内容已核实。'))));
  return view;
}
