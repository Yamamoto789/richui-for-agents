// The spine is ordered. Modules are peers within a stage, not extra hops.
function pipelineView(b,demo,out){
  const nodes=b.nodes,rail=box('pipeRail'),panel=box('pipePanel'),detail=status();
  const icons={
    start:'M3 13h4l3-9 4 16 3-9h4',
    group:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    step:'M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4',
    end:'M3 4h18v13H3z M12 17v3M8 20h8'
  };
  const current=new Map();
  let selected;
  rail.setAttribute('role','group');
  rail.setAttribute('aria-label',tr('流程節點','Flow stages','流程节点'));
  const stops=nodes.map((n,i)=>{
    if(i){
      const link=box('pipeLink');
      if(n.via)link.append(el('small','',n.via));
      rail.append(link);
    }
    const btn=button('',()=>choose(i),'node pipeStop'+(n.bottleneck?' bottleneck':''));
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path=document.createElementNS(icon.namespaceURI,'path');
    icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
    path.setAttribute('d',n.modules?icons.group:!i?icons.start:i===nodes.length-1?icons.end:icons.step);
    icon.append(path);
    btn.append(icon,el('span','',n.label));
    if(n.bottleneck)btn.append(el('small','',tr('瓶頸','Bottleneck','瓶颈')));
    btn.onkeydown=e=>{
      const j={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:nodes.length-1}[e.key];
      if(Number.isInteger(j)&&stops[j]){e.preventDefault();stops[j].focus();choose(j)}
    };
    rail.append(btn);
    return btn;
  });
  const {ask,drafts}=followup(b,()=>{
    const n=nodes[selected],m=current.get(n);
    return [b.framework||b.frameworkId,b.why,nodes[selected-1]?.label,n.via,n.label,n.detail,
      m?.label,m?.detail,nodes[selected+1]?.via,nodes[selected+1]?.label,n.source,n.assumption,n.action,
      tr('請解釋這一段的輸入、處理與輸出。','Explain the inputs, processing and outputs here.','请解释这一段的输入、处理与输出。')];
  },demo);
  function choose(i){
    const n=nodes[i];
    selected=i;
    stops.forEach((s,j)=>s.setAttribute('aria-pressed',String(i===j)));
    const head=box('row apart',el('small','pipePosition',tr('節點','Stage','节点')+' '+(i+1)+' / '+nodes.length));
    if(n.modules)head.append(el('small','',n.modules.length+tr(' 個模組',' modules',' 个模块')));
    panel.replaceChildren(head,el('div','pipeTitle',n.label));
    if(n.detail)panel.append(el('p','',n.detail));
    if(n.modules){
      const list=box('pipeParts');
      const pick=m=>{
        current.set(n,m);
        [...list.children].forEach((s,j)=>s.setAttribute('aria-pressed',String(n.modules[j]===m)));
        detail.replaceChildren(el('span','',m.label));
        if(m.detail)detail.append(el('p','',m.detail));
      };
      for(const m of n.modules)list.append(button(m.label,()=>pick(m),'pipePart'));
      panel.append(list,detail);
      pick(current.get(n)||n.modules[0]);
    }else{
      for(const [label,other,link] of [
        [tr('上游','Upstream','上游'),nodes[i-1],n.via],
        [tr('下游','Downstream','下游'),nodes[i+1],nodes[i+1]?.via]
      ])if(other)panel.append(box('pipeAdjacent',el('small','',label),el('p','',[other.label,link].filter(Boolean).join(' · '))));
    }
    for(const [key,name] of [['source',tr('依據','Evidence','依据')],['assumption',tr('假設','Assumption','假设')],['action',tr('下一步','Next step')]])
      if(n[key])panel.append(el('p','hint',name+' · '+n[key]));
    if(!demo&&root.dataset.interaction!=='minimal')panel.append(ask);
  }
  panel.setAttribute('aria-live','polite');
  const first=nodes.findIndex(n=>n.modules);
  choose(first<0?0:first);
  const layout=box('pipeline',rail,panel);
  return append(out,layout,drafts);
}
