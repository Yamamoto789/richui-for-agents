// The spine is ordered. Modules are peers within a stage, not extra hops.
function pipelineView(b,demo,out){
  const nodes=b.nodes,rail=box('pipeRail'),panel=box('pipePanel');
  const icons={
    start:'M3 13h4l3-9 4 16 3-9h4',
    group:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    step:'M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4',
    end:'M3 4h18v13H3z M12 17v3M8 20h8'
  };
  const ids=new Map(nodes.map((n,i)=>[n.label,i]));
  const edges=b.edges?.map(e=>({from:ids.get(e.from),to:ids.get(e.to),label:e.label}));
  const neighbors=i=>edges?[
    edges.filter(e=>e.to===i).map(e=>[e.from,e.label]),
    edges.filter(e=>e.from===i).map(e=>[e.to,e.label])
  ]:[i?[[i-1,nodes[i].via]]:[],i<nodes.length-1?[[i+1,nodes[i+1].via]]:[]];
  const current=new Map();
  let selected;
  rail.setAttribute('role','group');
  rail.setAttribute('aria-label',tr('流程節點','Flow stages','流程节点'));
  const stops=nodes.map((n,i)=>{
    if(i&&!edges){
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
    if(!edges)btn.append(icon);
    else{
      const incoming=neighbors(i)[0];
      if(incoming.length===1&&incoming[0][1])btn.append(el('small','',incoming[0][1]));
    }
    btn.append(el('span','',n.label));
    if(n.bottleneck)btn.append(el('small','',tr('瓶頸','Bottleneck','瓶颈')));
    btn.onkeydown=e=>{
      const order=network?.ranks||nodes.map((_,j)=>j),at=order.indexOf(i);
      const j=order[{ArrowDown:at+1,ArrowUp:at-1,ArrowRight:at+1,ArrowLeft:at-1,Home:0,End:nodes.length-1}[e.key]];
      if(Number.isInteger(j)&&stops[j]){e.preventDefault();stops[j].focus();choose(j)}
    };
    if(!edges)rail.append(btn);
    return btn;
  });
  const network=edges&&flowNetwork(rail,stops,edges);
  const captions=[tr('上游','Upstream','上游'),tr('下游','Downstream','下游')];
  const {ask,drafts}=followup(b,()=>{
    const n=nodes[selected],m=current.get(n);
    const links=neighbors(selected).flatMap((pairs,d)=>pairs.map(([j,via])=>[captions[d],nodes[j].label,via].filter(Boolean).join(' · ')));
    return [b.framework||b.frameworkId,b.why,n.label,n.detail,m?.label,m?.detail,m?.parts?.join(' / '),
      ...links,n.source,n.assumption,n.action,
      tr('請解釋這一段的輸入、處理與輸出。','Explain the inputs, processing and outputs here.','请解释这一段的输入、处理与输出。')];
  },demo);
  function choose(i){
    selected=i;
    network?.highlight(i);
    stops.forEach((s,j)=>s.setAttribute('aria-pressed',String(i===j)));
    paint(panel,i);
  }
  function paint(panel,i,measuring=false){
    const n=nodes[i];
    const head=box('row apart',el('small','pipePosition',tr('節點','Stage','节点')+' '+(network?network.ranks.indexOf(i)+1:i+1)+' / '+nodes.length));
    if(n.modules)head.append(el('small','',n.modules.length+tr(' 個模組',' modules',' 个模块')));
    panel.replaceChildren(head,el('div','pipeTitle',n.label));
    if(n.detail)panel.append(el('p','',n.detail));
    if(n.modules){
      const list=box('pipeParts'),detail=status();
      const describe=(target,m)=>{
        target.replaceChildren(el('span','',m.label));
        if(m.detail)target.append(el('p','',m.detail));
        if(m.parts)target.append(append(el('ul'),...m.parts.map(s=>el('li','',s))));
      };
      const pick=m=>{
        current.set(n,m);
        [...list.children].forEach((s,j)=>s.setAttribute('aria-pressed',String(n.modules[j]===m)));
        describe(detail,m);
      };
      for(const m of n.modules)list.append(button(m.label,()=>pick(m),'pipePart'));
      panel.append(list);
      if(measuring){
        // Overlap alternatives in one grid cell so only the tallest contributes.
        const alternatives=box('stack');
        for(const m of n.modules){
          const sample=status();
          sample.style.gridArea='1 / 1';
          describe(sample,m);
          alternatives.append(sample);
        }
        panel.append(alternatives);
      }else{
        panel.append(detail);
        pick(current.get(n)||n.modules[0]);
      }
    }
    if(edges||!n.modules)neighbors(i).forEach((pairs,d)=>{
      if(!pairs.length)return;
      const group=box('pipeAdjacent',el('small','',captions[d]));
      for(const [j,link] of pairs){
        const label=[nodes[j].label,link].filter(Boolean).join(' · ');
        group.append(edges?button(label,()=>{choose(j);stops[j].focus()}):el('p','',label));
      }
      panel.append(group);
    });
    for(const [key,name] of [['source',tr('依據','Evidence','依据')],['assumption',tr('假設','Assumption','假设')],['action',tr('下一步','Next step')]])
      if(n[key])panel.append(el('p','hint',name+' · '+n[key]));
    if(!demo&&root.dataset.interaction!=='minimal')panel.append(measuring?ask.cloneNode(true):ask);
  }
  panel.setAttribute('aria-live','polite');
  const first=edges?network.ranks.find(i=>neighbors(i)[1].length>1)??network.ranks[0]:nodes.findIndex(n=>n.modules);
  choose(first<0?0:first);
  const layout=box(network?'pipeline networkLayout':'pipeline',rail,panel);
  if(!demo&&root.hasAttribute('data-fixed-frame')){
    // The HTML host measures once. Size at the actual panel width without
    // changing the selection, moving focus or retaining duplicate controls.
    let lastWidth=0;
    function reserve(force=false){
      const width=panel.getBoundingClientRect().width;
      if(!width||!force&&width===lastWidth)return;
      lastWidth=width;
      const samples=box('stack');
      samples.inert=true;
      samples.style.cssText='position:absolute;visibility:hidden;width:'+width+'px';
      nodes.forEach((_,i)=>{
        const sample=box('pipePanel');
        sample.style.gridArea='1 / 1';
        paint(sample,i,true);
        samples.append(sample);
      });
      layout.append(samples);
      const height=Math.ceil(samples.getBoundingClientRect().height);
      samples.remove();
      panel.style.minHeight=height+'px';
    }
    queueMicrotask(()=>reserve());
    const observer=new ResizeObserver(()=>reserve());
    observer.observe(rail);
    const fonts=()=>reserve(true);
    document.fonts?.addEventListener('loadingdone',fonts);
    cleanups.add(()=>{observer.disconnect();document.fonts?.removeEventListener('loadingdone',fonts)});
  }
  return append(out,layout,drafts);
}
