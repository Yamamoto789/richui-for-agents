function briefView(b,demo){
  const report=briefReport(b,lang);
  const allowed=['capacity','investment','venture','linked','strategy'];
  const models=report.models.filter(({block})=>allowed.includes(block.type));
  const baseline=tr('基準總覽','Baseline overview','基准概览');
  const decisions={
    stop:tr('暫停推進','Pause','暂停推进'),
    verify:tr('先查證','Verify first','先查证'),
    ready:tr('可進行下一項測試','Ready for the next test','可进行下一项测试'),
    incomplete:tr('資料不足','More information needed','信息不足')
  };
  const verdict=el('strong','',decisions[report.decision]);
  verdict.dataset.briefDecision=report.decision;
  const summary=box('brSummary',el('small','',baseline+' · '+report.intent),verdict,el('p','',report.headline));
  if(models.length)summary.append(el('small','',tr('模型中的調整不會改變基準。','Model edits leave the baseline unchanged.','模型中的调整不会改变基准。')));
  const overview=box('brOverview',summary);
  const panels=box('brPanels'),view=box('brief');
  const picker=el('select');
  picker.dataset.briefSelect='';
  function addPanel(key,label,content){
    const option=el('option','',label);
    option.value=key;
    picker.append(option);
    const panel=box('brPanel',content);
    panel.dataset.briefPanel=key;
    panel.setAttribute('role','group');
    panel.setAttribute('aria-label',label);
    panels.append(panel);
  }
  function choose(index,focus=false){
    picker.selectedIndex=index;
    view.dataset.briefActive=picker.value;
    if(focus)picker.focus();
    Array.from(panels.children).forEach((panel,i)=>{
      panel.inert=i!==index;
      panel.setAttribute('aria-hidden',String(i!==index));
    });
  }
  function list(title,items,tag,key){
    if(!items.length)return;
    const lines=el(tag);
    items.forEach((text,i)=>{
      const line=el('li','',text);
      line.dataset[key]=String(i);
      lines.append(line);
    });
    overview.append(box('brSection',el('h4','',title),lines));
  }
  addPanel('overview',baseline,overview);
  list(tr('主要發現','Key findings','主要发现'),report.findings,'ul','briefFinding');
  if(models.length||report.sources||report.lens||report.stress){
    view.append(append(el('label','brNav'),tr('檢視','View','查看'),picker));
    picker.addEventListener('change',()=>choose(picker.selectedIndex));
    const choices=box('brChoices');
    models.forEach(({block,label,reason},i)=>{
      // Mount once so each scenario keeps its own inputs and selection.
      addPanel(block.type,label,kinds[block.type](block,demo));
      const open=button(label,()=>choose(i+1,true));
      open.dataset.briefOpen=block.type;
      const arrow=el('span','','→');
      arrow.setAttribute('aria-hidden','true');
      open.append(arrow);
      const why=el('p','',reason);
      why.dataset.briefReason=block.type;
      choices.append(box('brChoice',open,why));
    });
    if(report.sources){
      const title=tr('原文與頁碼','Document excerpts','原文与页码');
      addPanel('sources',title,sourceView(b,report.sources));
      const open=button(title,()=>choose(models.length+1,true));
      open.dataset.briefOpen='sources';
      choices.append(box('brChoice',open,el('p','',tr('核對基準、引文與資料性質。','Check inputs against excerpts and their basis.','核对基准、引文与数据性质。'))));
    }
    if(report.lens){
      const title=tr('交叉核對與目標逆推','Cross-check and targets','交叉核对与目标反推');
      const index=panels.children.length;
      addPanel('lens',title,lensView(b,report.lens));
      const open=button(title,()=>choose(index,true));
      open.dataset.briefOpen='lens';
      choices.prepend(box('brChoice',open,el('p','',tr('切換管理層與投資人視角。','Switch between management and investor views.','切换管理层与投资人视角。'))));
    }
    if(report.stress){
      const title=tr('現金壓力測試','Cash stress test','现金压力测试');
      const index=panels.children.length;
      addPanel('stress',title,stressView(report.stress));
      const open=button(title,()=>choose(index,true));
      open.dataset.briefOpen='stress';
      choices.prepend(box('brChoice',open,el('p','',tr('調整獲客、成本或帳期，查看現金何時轉負。','Change acquisition, costs or collection lag to test liquidity.','调整获客、成本或账期，查看现金何时转负。'))));
    }
    const title=report.sources||report.lens||report.stress?tr('分析與依據','Analysis and sources','分析与依据'):
      tr('選用這些模型的原因','Why these models','选用这些模型的原因');
    overview.append(box('brSection',el('h4','',title),choices));
  }
  if(report.scenarios.length){
    const grid=box('brVariants');
    const at=models.findIndex(m=>['linked','strategy'].includes(m.block.type))+1;
    for(const [i,a] of report.scenarios.entries()){
      const open=button(a.label,()=>{
        choose(at,true);
        panels.children[at].querySelector('[data-alternative="'+i+'"]').click();
      });
      open.dataset.briefScenario=String(i);
      open.setAttribute('aria-label',tr('套用情境','Apply scenario','应用情境')+' · '+a.label);
      const card=box('brVariant',open,el('p','',a.note),el('b','',a.metrics));
      if(a.review)card.append(el('small','',a.review));
      grid.append(card);
    }
    overview.append(box('brSection',el('h4','',tr('情境影響','Scenario impact','情境影响')),grid));
  }
  if(report.priorities.length){
    const tasks=box('brTasks');
    for(const a of report.priorities)tasks.append(box('brTask',
      el('b','',a.label+' ('+a.count+')'),el('span','',a.owner+' · '+a.action)));
    overview.append(box('brSection',el('h4','',tr('各架構待辦數與首要行動','Open items and first action per framework','各框架待办数与首要行动')),tasks));
  }
  list(tr('待釐清的問題','Follow-up questions','待澄清的问题'),report.questions,'ol','briefQuestion');
  view.append(panels);
  choose(report.stress&&!report.sources&&!report.lens&&!b.checks&&models.length===1?panels.children.length-1:0);
  return view;
}
