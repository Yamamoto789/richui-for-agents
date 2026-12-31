// Shared selection, evidence, assumptions and reviewed handoff across business views.
function strategyView(b,demo){
  const out=box('stack strategy'),plot=box('stack'),info=box('stack reasoning'),buttons=[];
  const nodes=b.nodes,unit=b.unit||'',fmt=(n,cut)=>{
    if(!Number.isFinite(n))return '—';
    if(!n)return '0';
    // Keep small nonzero values and the correct side of a classification boundary visible.
    if(Math.abs(n)<0.001||Number.isFinite(cut)&&Math.abs(n-cut)<0.001){
      const rounded=Number(n.toPrecision(6));
      const crossesCut=Number.isFinite(cut)&&Math.sign(rounded-cut)!==Math.sign(n-cut);
      const digits=crossesCut?17:6;
      return n.toLocaleString(lang,{maximumSignificantDigits:digits});
    }
    return n.toLocaleString(lang,{maximumFractionDigits:3});
  };
  let selected=0,metrics=()=>'',extra=()=>[];
  if(b.framework||b.frameworkId||b.why){
    const why=el('details','why');
    why.append(el('summary','',b.framework||b.frameworkId||tr('分析依據','Reasoning','分析依据')));
    if(b.why)why.append(el('p','',b.why));
    why.open=!!b.why;out.append(why);
  }
  if(b.type==='process'&&(b.edges||nodes.some(n=>n.via||n.modules)||(!demo&&root.dataset.theme==='engineering'&&!b.frameworkId)))
    return pipelineView(b,demo,out);
  const compose=()=>{
    const n=nodes[selected];
    return [b.framework||b.frameworkId,b.why,n.label,metrics(selected),n.detail,
      n.source&&tr('依據','Evidence','依据')+' · '+n.source,
      n.assumption&&tr('假設','Assumption','假设')+' · '+n.assumption,
      n.action&&tr('下一步','Next step')+' · '+n.action,...extra()].filter(Boolean);
  };
  const {ask,drafts}=followup(b,()=>[...compose(),tr('請檢驗這個判斷，並指出還缺少哪些資料。','Check this conclusion and identify the missing evidence.','请检验这个判断，并指出还缺少哪些资料。')],demo);
  info.setAttribute('aria-live','polite');
  function select(i){
    selected=i;
    buttons.forEach((a,j)=>a.setAttribute('aria-pressed',String(i===j)));
    const n=nodes[i];
    info.replaceChildren(el('strong','',n.label+(metrics(i)?' · '+metrics(i):'')));
    if(n.detail)info.append(el('p','',n.detail));
    for(const [key,name] of [['source',tr('依據','Evidence','依据')],['assumption',tr('假設','Assumption','假设')],['action',tr('下一步','Next step')]])
      if(n[key])info.append(el('p','hint',name+' · '+n[key]));
  }
  nodes.forEach((n,i)=>buttons.push(button(n.label,()=>select(i),'node')));
  if(b.type==='quadrant'){
    const bcg=isBCG(b),reverse=bcg||b.reverseX;
    const xy=nodes.map(n=>[bcg?n.x/n.rival:n.x,n.y]);
    const cuts=b.cuts.slice(),portfolioPlot=box('portfolioPlot'),choices=el('select'),caption=status();
    choices.setAttribute('aria-label',tr('選取項目','Select item','选取项目'));
    const read=()=>cuts.slice();
    const zone=i=>(xy[i][1]>=cuts[1]?0:2)+((xy[i][0]>=cuts[0])===!!reverse?0:1);
    metrics=i=>b.zones[zone(i)]+' · '+b.axes[0]+' '+fmt(xy[i][0],cuts[0])+(bcg?'× ('+nodes[i].x+'% ÷ '+nodes[i].rival+'%)':'')+' · '+b.axes[1]+' '+fmt(xy[i][1],cuts[1])+(bcg?'%':'')+(nodes[i].size?' · '+fmt(nodes[i].size)+unit:'');
    extra=()=>[tr('分界值','Thresholds','分界值')+' · '+cuts.join(' / ')];
    const maxSize=Math.max(...nodes.map(n=>n.size||1));
    const fields=cuts.map((v,i)=>{
      const input=el('input');input.type='number';input.step='any';input.value=v;input.disabled=bcg&&i===0;
      input.onchange=()=>{
        if(!Number.isFinite(input.valueAsNumber)||Math.abs(input.valueAsNumber)>1e18){input.value=cuts[i];return}
        cuts[i]=input.valueAsNumber;draw();history.record();
      };
      return input;
    });
    const counts=b.zones.map((name,j)=>{
      const label=el('span','zone',name);
      label.style[j%2?'right':'left']='3%';label.style[j<2?'top':'bottom']='3%';
      portfolioPlot.append(label);return label;
    });
    buttons.forEach((btn,i)=>{
      const n=nodes[i],dot=el('span','bubble');
      dot.style.width=Math.sqrt((n.size||1)/maxSize)*48+'px';
      const id=el('span','pointId',i+1);
      btn.replaceChildren(dot,id);
      if(nodes.length<=6&&n.label.length<=14){
        const name=el('span','pointName',n.label);
        btn.append(name);
      }
      btn.addEventListener('click',()=>{choices.selectedIndex=i});
      portfolioPlot.append(btn);
    });
    choices.onchange=()=>select(choices.selectedIndex);
    // Use a numbered marker only when the full name cannot fit around its bubble.
    function placeNames(){
      const bounds=portfolioPlot.getBoundingClientRect();
      if(!bounds.width)return;
      const names=buttons.map(btn=>btn.querySelector('.pointName'));
      for(const label of names)if(label)label.hidden=false;
      const blocked=[...counts,...buttons].map(n=>n.getBoundingClientRect());
      const boxes=names.map(label=>label?.getBoundingClientRect());
      boxes.forEach((r,i)=>{
        if(!r)return;
        const hide=r.left<bounds.left+3||r.right>bounds.right-3||
          blocked.some(q=>r.left<q.right+3&&r.right>q.left-3&&r.top<q.bottom+2&&r.bottom>q.top-2);
        names[i].hidden=hide;
        buttons[i].querySelector('.pointId').hidden=!hide;
        if(!hide)blocked.push(r);
      });
    }
    const resize=new ResizeObserver(placeNames);
    resize.observe(portfolioPlot);
    cleanups.add(()=>resize.disconnect());
    function draw(){
      const spans=cuts.map((v,j)=>Math.max(...xy.map(a=>Math.abs(a[j]-v)))||1);
      choices.replaceChildren();
      buttons.forEach((btn,i)=>{
        const [x,y]=xy[i];
        btn.style.left=50+(reverse?-1:1)*36*((x-cuts[0])/spans[0])+'%';
        btn.style.top=50-30*((y-cuts[1])/spans[1])+'%';
        const tag=btn.querySelector('.pointName');
        if(tag){
          const left=parseFloat(btn.style.left)>50;
          tag.style.left=left?'auto':'53px';tag.style.right=left?'53px':'auto';
        }
        btn.querySelector('.pointId').hidden=!!tag&&!tag.hidden;
        btn.title=nodes[i].label+' · '+metrics(i);
        btn.setAttribute('aria-label',btn.title);
        choices.add(new Option((i+1)+' · '+nodes[i].label+' · '+b.zones[zone(i)]));
      });
      counts.forEach((label,j)=>label.textContent=b.zones[j]+' · '+nodes.filter((_,i)=>zone(i)===j).length);
      caption.textContent=(reverse?'← ':'→ ')+b.axes[0]+'　↑ '+b.axes[1]+(nodes[0].size?'　○ '+(unit||tr('規模','Size','规模')):'');
      choices.selectedIndex=selected;select(selected);placeNames();
    }
    const history=revisionControls(read,values=>{values.forEach((v,k)=>{cuts[k]=v;fields[k].value=v});draw()},()=>extra()[0]);
    plot.append(caption,portfolioPlot,choices,box('thresholds',...fields.map((f,i)=>append(el('label','hint',b.axes[i]+' · '+tr('分界','Cut')),f))),history.node);
    draw();history.record();
  }else if(b.type==='scenario'){
    const formula=b.formula;
    const labels={difference:'A − B',ratio:'A ÷ B',roi:'(A − B) ÷ B × 100%',breakEven:'⌈A ÷ (B − C)⌉',profit:'(A − B) × C − D',product:'A × B'};
    const calculate=([a,c,d,e])=>{
      if(!Number.isFinite(a)||!Number.isFinite(c))return NaN;
      const delta=Number(decimalSum([a,-c]));
      switch(formula){
        case 'difference':return delta;
        case 'product':return a*c;
        case 'ratio':return c!==0?a/c:NaN;
        case 'roi':return c>0?100*delta/c:NaN;
        case 'profit':return delta*d-e;
        case 'breakEven':{
          if(a<0||c<=d)return NaN;
          // Round whole units only after dividing exact base-ten values.
          const pair=[decimalSum([a]),decimalSum([c,-d])].map(s=>s.split('.'));
          const places=Math.max(...pair.map(([,fraction=''])=>fraction.length));
          const [fixed,margin]=pair.map(([whole,fraction=''])=>BigInt(whole+fraction.padEnd(places,'0')));
          const units=(fixed+margin-1n)/margin;
          return units<=Number.MAX_SAFE_INTEGER?Number(units):NaN;
        }
      }
    };
    const inputs=nodes.map((n,i)=>b.drivers.map((name,k)=>{
      const f=el('input');f.type='number';f.step='any';f.placeholder='—';f.value=n.inputs[k]??'';
      f.setAttribute('aria-label',n.label+' · '+name);f.onfocus=()=>select(i);
      f.oninput=()=>{update();history.record()};return f;
    }));
    const baseline=()=>nodes.map(n=>b.drivers.map((_,k)=>String(n.inputs[k]??'')));
    const read=()=>inputs.map(row=>row.map(f=>f.value));
    const restore=values=>{inputs.forEach((row,i)=>row.forEach((f,k)=>f.value=values[i][k]));update()};
    const resultLabel=tr('結果','Result','结果'),total=status();
    const results=nodes.map(n=>{
      const result=el('output');
      result.setAttribute('aria-label',n.label+' · '+resultLabel);
      return result;
    });
    const table=el('table','scenarioTable'),head=el('tr');
    const headings=b.drivers.map((s,k)=>'ABCD'[k]+' · '+s);
    for(const h of ['…',...headings,resultLabel])head.append(el('th','',h));
    table.append(append(el('thead'),head));
    const body=el('tbody');table.append(body);
    inputs.forEach((row,i)=>{
      const cells=row.map((input,k)=>append(el('td'),append(el('label'),el('span','hint',headings[k]),input)));
      body.append(append(el('tr'),append(el('td'),buttons[i]),...cells,append(el('td'),results[i])));
    });
    metrics=i=>b.drivers.map((s,k)=>s+' '+(inputs[i][k].value||'—')).join(' · ')+' · '+tr('結果','Result','结果')+' '+results[i].textContent;
    extra=()=>[labels[formula],total.textContent];
    function update(){
      const values=inputs.map((row,i)=>{
        const raw=row.map(f=>f.valueAsNumber);
        const missing=row.some(f=>!f.value&&!f.validity.badInput);
        const v=raw.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e18)?calculate(raw):NaN;
        results[i].textContent=missing?tr('待補','Missing','待补'):Number.isFinite(v)?fmt(v)+(formula==='roi'?'%':unit):tr('無效','Invalid','无效');
        return v;
      });
      const threshold=formula==='breakEven';
      const best=threshold?Math.min(...values):Math.max(...values);
      total.textContent=!values.every(Number.isFinite)?tr('有缺值或無效輸入，暫不排名。','Complete or correct the inputs before comparing.','有缺值或无效输入，暂不排名。'):
        (threshold?tr('最低損益兩平量','Lowest break-even volume','最低盈亏平衡量'):tr('最高值','Maximum'))+' · '+nodes.flatMap((n,i)=>values[i]===best?[n.label]:[]).join(' / ')+' · '+results[values.indexOf(best)].textContent;
      select(selected);
    }
    const history=revisionControls(read,restore,()=>nodes.map((n,i)=>n.label+' · '+metrics(i)).join('\n'));
    plot.append(el('small','',labels[formula]),box('scroll',table),total,
      box('row',button(tr('還原輸入','Reset inputs','还原输入'),()=>{restore(baseline());history.record()})),history.node);
    update();history.record();
  }else if(b.type==='scorecard'){
    const table=el('table'),head=el('tr');
    for(const s of ['…',...b.headings])head.append(el('th','',s));
    const body=el('tbody');table.append(append(el('thead'),head),body);
    metrics=i=>b.headings.map((s,k)=>s+' '+nodes[i].cells[k]).join(' · ');
    nodes.forEach((n,i)=>body.append(append(el('tr'),append(el('th'),buttons[i]),...n.cells.map(s=>el('td','',s)))));
    plot.append(box('scroll',table));
  }else if(b.type==='tree'){
    const tree=el('ul','drivers'),children=new Map();
    nodes.forEach((n,i)=>{
      const branch=el('li'),group=el('ul');
      (n.parent?children.get(n.parent):tree).append(branch);
      branch.append(buttons[i],group);children.set(n.label,group);
      buttons[i].setAttribute('aria-expanded','true');
    });
    metrics=i=>nodes[i].parent||'';
    nodes.forEach((n,i)=>{
      const list=children.get(n.label),btn=buttons[i];
      if(!list.children.length){btn.removeAttribute('aria-expanded');return}
      btn.append(' ▾');
      btn.addEventListener('click',()=>{list.hidden=!list.hidden;btn.setAttribute('aria-expanded',String(!list.hidden));btn.lastChild.textContent=list.hidden?' ▸':' ▾'});
    });
    plot.append(box('scroll',tree));
  }else if(b.type==='funnel'){
    const rate=(i,j)=>nodes[j].value?fmt(nodes[i].value/nodes[j].value*100)+'%':'—';
    metrics=i=>fmt(nodes[i].value)+unit+' · '+tr('整體轉化','Overall conversion','整体转化')+' '+rate(i,0);
    nodes.forEach((n,i)=>{
      const bar=el('span','flowBar');
      bar.style.width=(nodes[0].value?100*n.value/nodes[0].value:0)+'%';
      buttons[i].append(bar,el('span','',fmt(n.value)+unit+(i?' · '+rate(i,i-1):'')));
      plot.append(buttons[i]);
    });
    plot.prepend(el('small','',tr('數量 · 相對上一步轉化率','Count · conversion from previous stage','数量 · 相对上一步转化率')));
  }else{
    const layout=box('board '+b.type);
    if(b.center)layout.append(el('strong','hub',b.center));
    if(b.grid)layout.append(el('span'),...b.grid.slice(0,2).map(s=>el('small','',s)));
    if(b.grid||nodes.length===4)layout.classList.add(b.grid?'labeled':'four');
    nodes.forEach((n,i)=>{
      if(b.grid&&i%2===0)layout.append(el('small','',b.grid[2+i/2]));
      const btn=buttons[i];
      if(b.type==='process'){
        const number=String(i+1).padStart(2,'0');
        const step=n.bottleneck?number+' · '+tr('瓶頸','Bottleneck','瓶颈'):number;
        btn.prepend(el('small','stepNumber',step),' ');
      }
      if(n.bottleneck)btn.classList.add('bottleneck');
      if(n.detail)btn.append(el('span','hint',n.detail));
      layout.append(btn);
    });
    plot.append(layout);
  }
  select(0);
  return append(out,plot,info,box('row',ask),drafts);
}
