function equity(b){
  const controls=box('row'),summary=box('deck'),plot=box('stack'),notes=el('p','hint');
  const node=box('stack equity',controls,summary,plot);
  const n=b.values.length;
  let length=n,loss=false,falls=[];
  const basis=tr('回撤以顯示期間內的前高計算。','Drawdown uses the running peak within the displayed period.','回撤以当前显示期间内的前高计算。');
  // The range belongs to the dates, so it survives period and metric changes.
  const range=rangePicker(b,{
    context:()=>tr('目前檢視 ','Current view: ','当前视图 ')+(loss?tr('回撤','Drawdown'):tr('淨值','Equity','净值'))+
      ' · '+b.labels[range.first]+' → '+b.labels.at(-1)+(loss?' · '+basis:''),
    point:i=>dollars.format(b.values[i])+' · '+tr('回撤 ','Drawdown ')+percent(falls[i-range.first]),
    describe(a,z){
      const part=falls.slice(a-range.first,z-range.first+1);
      return dollars.format(b.values[a])+(z>a?' → '+dollars.format(b.values[z])+' · '+percent(100*(b.values[z]-b.values[a])/b.values[a]):'')+
        ' · '+tr('最深回撤 ','Deepest drawdown ','最深回撤 ')+percent(Math.min(...part));
    },
    question:()=>loss?tr('請分析這段區間的回撤，並區分資料顯示的事實與推測。','Explain the drawdown over this range. Separate what the data shows from inference.','请分析这段区间的回撤，并区分数据显示的事实与推测。'):
      tr('請分析這段區間的淨值變化，並區分資料顯示的事實與推測。','Explain the equity change over this range. Separate what the data shows from inference.','请分析这段区间的净值变化，并区分数据显示的事实与推测。')
  });
  const periods=[...new Set([5,20,n].filter(x=>x<=n))];
  const options=periods.map(x=>{
    const btn=button(x===n?tr('全部','All'):tr('近 '+x+' 筆','Last '+x,'近 '+x+' 笔'),()=>{length=x;draw()});
    controls.append(btn);return btn;
  });
  const tabs=box('group');
  const modes=[tr('淨值','Equity','净值'),tr('回撤','Drawdown')].map((name,i)=>{
    const btn=button(name,()=>{loss=!!i;draw()});
    tabs.append(btn);return btn;
  });
  controls.append(tabs);
  function draw(){
    const values=b.values.slice(-length),labels=b.labels.slice(-length);
    let peak=values[0];
    const dd=values.map(v=>{peak=Math.max(peak,v);return Number(((v-peak)/peak*100).toFixed(4))});
    const change=100*(values.at(-1)-values[0])/values[0];
    const tile=(label,value,style='')=>box('tile',el('span','hint',label),el('strong',style,value));
    summary.replaceChildren(tile(tr('期末淨值','Ending equity','期末净值'),dollars.format(values.at(-1))),
      tile(tr('顯示期間變動','Period change','显示期间变动'),percent(change),change>0?'gain':change<0?'loss':''),
      tile(tr('最大回撤','Max drawdown'),percent(Math.min(...dd)),Math.min(...dd)<0?'loss':''));
    notes.textContent=labels[0]+' → '+labels.at(-1)+' · '+basis;
    options.forEach((x,i)=>x.setAttribute('aria-pressed',String(periods[i]===length)));
    modes.forEach((x,i)=>x.setAttribute('aria-pressed',String(!!i===loss)));
    plot.firstElementChild?.cleanup();
    falls=dd;range.first=n-length;
    plot.replaceChildren(graph({type:'line',values:loss?dd:values,labels,unit:loss?'%':' USD',finance:true,range}));
    range.refresh();
  }
  const history=revisionControls(()=>({length,loss,span:range.values()}),state=>{
    length=state.length;loss=state.loss;draw();range.restore(state.span);
  },()=>[modes[Number(loss)].textContent,notes.textContent,summary.innerText,range.bounds()?.map(i=>b.labels[i]).join(' → ')].join('\n'));
  node.append(range.node,notes,history.node);
  draw();history.record();
  controls.addEventListener('click',history.record);
  range.node.addEventListener('change',history.record);
  return node;
}
function decision({criteria,options,title},demo=false,index=-1){
  const initial=!demo&&JSON.parse(document.getElementById('decision-state')?.textContent||'{}')[index];
  const change=status(),drafts=box('stack');
  let baseline,compareOpen=false,snapshot='';
  const ask=button(tr('用目前條件追問','Ask about these results','用当前条件追问'),()=>{
    const entry=box('stack',response({type:'editor',title,text:snapshot},demo));
    entry.prepend(button(tr('關閉','Close','关闭'),()=>{entry.remove();ask.focus()}));
    drafts.prepend(entry);
    entry.querySelector('textarea').focus();
  });
  const weights=criteria.map(c=>c.weight??50),saved=new Set();
  const sort=el('select'),source=el('select'),panel=el('details'),results=box('stack'),notice=status();
  const scoreLabel=tr('綜合分數','Weighted score','综合分数');
  sort.setAttribute('aria-label',tr('排序','Sort'));
  source.setAttribute('aria-label',tr('來源','Source','来源'));
  sort.append(el('option','',scoreLabel));
  source.append(el('option','',tr('全部來源','All sources','全部来源')));
  for(const s of new Set(options.map(o=>o.source).filter(Boolean)))source.append(el('option','',s));
  panel.append(el('summary','',tr('條件與權重','Limits and weights','条件与权重')));
  const controls=criteria.map(({label,direction},i)=>{
    const values=options.map(o=>o.metrics[i]),min=Math.min(...values),max=Math.max(...values);
    const low=direction==='min',caption=label+(low?' ↓':' ↑');
    sort.append(el('option','',caption));
    const bound=el('input'),weight=el('input'),out=el('output');
    bound.type='number';bound.step='any';bound.placeholder=low?'≤ '+max:'≥ '+min;
    weight.type='range';weight.value=weights[i];
    const limitLabel=label+(low?' ≤':' ≥');
    bound.setAttribute('aria-label',limitLabel);
    weight.setAttribute('aria-label',tr('權重','Weight','权重')+' '+label);
    panel.append(box('criterion',el('span','',limitLabel),bound,weight,out));
    weight.oninput=bound.oninput=()=>draw();
    return {min,max,low,bound,weight,out};
  });
  panel.append(el('p','hint',tr('分數以全部候選的最小與最大值換算，忽略無差異欄位。權重為相對值。','Scores use the full candidate range. Constant metrics are omitted. Weights are relative.','分数以全部候选的最小与最大值换算，忽略无差异列。权重为相对值。')));
  const only=el('input');only.type='checkbox';
  const reset=button(tr('重設','Reset','重置'),()=>{
    sort.selectedIndex=source.selectedIndex=0;only.checked=false;
    controls.forEach(({bound,weight},i)=>{bound.value='';weight.value=weights[i]});draw();
  });
  function capture(){
    return {weights:controls.map(c=>c.weight.value),bounds:controls.map(c=>c.bound.value),
      saved:[...saved].map(o=>options.indexOf(o)),only:only.checked,sort:sort.selectedIndex,
      source:source.selectedIndex,open:panel.open,compareOpen};
  }
  function remember(){
    if(!demo)document.dispatchEvent(new CustomEvent('decision-change',{detail:{index,state:capture()}}));
  }
  panel.ontoggle=remember;
  function draw(){
    const idx=sort.selectedIndex-1;
    let total=0;
    for(const c of controls){
      c.out.textContent=c.weight.value;
      if(c.max>c.min)total+=Number(c.weight.value);
    }
    const rows=[];
    for(const o of options){
      if(only.checked&&!saved.has(o)||source.selectedIndex&&o.source!==source.value)continue;
      let sum=0,pass=true;
      controls.forEach(({low,bound,min,max,weight},i)=>{
        const x=o.metrics[i];
        if(bound.value!==''&&(low?x>+bound.value:x<+bound.value))pass=false;
        if(max>min)sum+=+weight.value*(low?max-x:x-min)/(max-min);
      });
      if(pass)rows.push({o,score:total?100*sum/total:0});
    }
    rows.sort((a,b)=>idx<0?b.score-a.score:(controls[idx].low?1:-1)*(a.o.metrics[idx]-b.o.metrics[idx])||b.score-a.score);
    notice.textContent=rows.length+' / '+options.length+' · ★ '+saved.size+(!total?' · '+tr('無有效權重','No active weights','无有效权重'):'');
    const first=rows[0]?.o.title||'—';
    baseline??=first;
    change.hidden=!(idx>=0||source.selectedIndex||only.checked||controls.some((c,i)=>c.bound.value||+c.weight.value!==weights[i]));
    change.textContent=tr('已調整 · 排在最前','Adjusted · First shown','已调整 · 排在最前')+' · '+(baseline===first?'':baseline+' → ')+first;
    snapshot=[title,tr('請分析目前的排序與取捨。','Explain the current order and trade-offs.','请分析当前的排序与取舍。'),
      ...controls.map(c=>c.weight.getAttribute('aria-label')+' '+c.weight.value+(c.bound.value?(c.low?' ≤ ':' ≥ ')+c.bound.value:'')),
      sort.value+' · '+source.value+(only.checked?' · '+tr('只看收藏','Saved only'):''),
      notice.textContent,...rows.slice(0,3).map(({o,score},i)=>(i+1)+'. '+o.title+' · '+(total?score.toFixed(1):'—')),
      '★ '+[...saved].map(o=>o.title).join(', ')].filter(Boolean).join('\n');
    history.record();
    if(results.isConnected)remember();
    const previousCompare=results.querySelector(':scope > details');
    if(previousCompare)compareOpen=previousCompare.open;
    results.replaceChildren();
    if(!rows.length){results.append(el('p','hint',tr('沒有符合的選項','No matches','没有符合的选项')));return}
    rows.forEach(({o,score},i)=>{
      const star=button(saved.has(o)?'★':'☆',()=>{
        if(saved.has(o))saved.delete(o);else saved.add(o);
        draw();
      });
      star.setAttribute('aria-label',tr('收藏 ','Save ')+o.title);star.setAttribute('aria-pressed',String(saved.has(o)));
      const main=box('row apart',el('strong','',(i+1)+'. '+o.title),box('row',el('b','',total?score.toFixed(1)+' / 100':'—'),star));
      const card=box('candidate',main,el('p','',criteria.map((c,j)=>c.label+' '+o.metrics[j].toLocaleString(lang,{maximumFractionDigits:8})).join('  ·  ')));
      card.style.setProperty('--score',score+'%');
      if(o.source||o.detail)card.append(el('small','',[o.source,o.detail].filter(Boolean).join(' · ')));
      if(o.url)card.append(external(o.url,new URL(o.url).hostname));
      results.append(card);
    });
    const shortlist=rows.filter(({o})=>saved.has(o));
    if(shortlist.length>=2){
      const compare=el('details');
      compare.open=only.checked||compareOpen;
      compare.ontoggle=()=>{if(compare.isConnected){compareOpen=compare.open;remember()}};
      compare.append(el('summary','',tr('比較收藏','Compare saved','比较收藏')+' ('+shortlist.length+')'),
        paintTable({columns:[tr('方案','Choice'),...criteria.map(c=>c.label)],rows:shortlist.map(({o})=>[o.title,...o.metrics.map(String)])}));
      results.prepend(compare);
    }
    const places=rows.map(r=>r.o).filter(o=>o.lat!==undefined);
    if(places.length)results.append(coordinates({items:places}));
  }
  sort.onchange=source.onchange=only.onchange=draw;
  function restore(initial){
    saved.clear();
    controls.forEach((c,i)=>{c.weight.value=initial.weights[i];c.bound.value=initial.bounds[i]});
    initial.saved.forEach(i=>saved.add(options[i]));
    only.checked=initial.only;sort.selectedIndex=initial.sort;source.selectedIndex=initial.source;
    panel.open=initial.open;compareOpen=initial.compareOpen;draw();
  }
  const history=revisionControls(capture,restore,()=>snapshot);
  draw();
  if(initial)restore(initial);
  return box('stack decision',box('row sorters',sort,source),panel,
    box('row apart',append(el('label','check'),only,tr('只看收藏','Saved only')),notice,reset),change,history.node,ask,drafts,results);
}
function comparison(b){
  const root=box('stack comparison'),rows=box('stack'),count=status(),saved=new Set();
  const exported=el('textarea'),exportHint=status();
  exported.readOnly=true;exported.rows=6;
  exported.setAttribute('aria-label',tr('收藏資料','Saved JSON','收藏数据'));
  const preview=box('stack',exported,exportHint);
  const copy=button(tr('匯出收藏','Export saved','导出收藏'),async()=>{
    const selected=normalizeQuotes(b).flatMap((q,i)=>saved.has(q.key)?[b.quotes[i]]:[]);
    exported.value=JSON.stringify({title:b.title||tr('收藏','Saved'),locale:lang,blocks:[{type:'comparison',kind:b.kind,quotes:selected}]},null,2);
    preview.hidden=false;
    try{
      await navigator.clipboard.writeText(exported.value);
      exportHint.textContent=tr('已複製收藏組的全部報價，不含定位原點。','Copied all quotes in saved groups, excluding your origin.','已复制收藏组的全部报价，不含定位原点。');
    }catch{
      exported.focus();exported.select();
      exportHint.textContent=tr('請手動複製收藏組的報價。','Copy the selected group data manually.','请手动复制收藏组的报价。');
    }
  });
  let origin=b.origin;
  const hotel=b.kind==='hotel';
  const pick=(name,labels)=>{
    const s=el('select');
    s.setAttribute('aria-label',name);
    for(const label of labels)s.append(el('option','',label));
    s.onchange=draw;
    return s;
  };
  const labels=[tr('價格最低','Lowest price','价格最低'),tr('距離最近','Nearest','距离最近'),tr('評價最高','Highest rated','评价最高'),tr('考慮評論數量','Review-adjusted','考虑评论数量')];
  const sort=pick(tr('排序','Sort'),labels);
  const source=pick(tr('來源','Source','来源'),[tr('全部來源','All sources','全部来源'),...new Set(b.quotes.map(q=>q.source))]);
  const currency=pick(tr('幣別','Currency','币种'),[...new Set(b.quotes.map(q=>q.currency))]);
  const limit=el('input'),min=el('input');
  for(const [field,label] of [[limit,tr('預算上限','Max budget','预算上限')],[min,tr('最低評分 / 10','Min rating / 10','最低评分 / 10')]]){
    field.type='number';field.min='0';field.step='any';field.placeholder=label;
    field.setAttribute('aria-label',label);field.oninput=draw;
  }
  min.max='10';
  const checkbox=()=>{const c=el('input');c.type='checkbox';c.onchange=draw;return c};
  const flexible=checkbox(),only=checkbox(),complete=checkbox();
  const flexName=hotel?tr('免費取消','Free cancellation','免费取消'):tr('免費退貨','Free returns','免费退货');
  const checkLabel=(c,t)=>append(el('label','check'),c,t);
  const reset=button(tr('重設','Reset','重置'),()=>{
    sort.selectedIndex=source.selectedIndex=currency.selectedIndex=0;
    only.checked=flexible.checked=complete.checked=false;
    limit.value=min.value='';origin=b.origin;gpsStatus.textContent='';draw();
  });
  const gpsStatus=status();
  const gps=button(tr('使用我的位置','Use my location'),()=>{
    if(!navigator.geolocation){gpsStatus.textContent=tr('無法定位','Location unavailable','无法定位');return}
    gps.disabled=true;
    navigator.geolocation.getCurrentPosition(({coords})=>{
      origin={lat:coords.latitude,lon:coords.longitude};gps.disabled=false;
      gpsStatus.textContent=tr('位置僅用於本頁直線距離','Location used only for local straight-line distances','位置仅用于本页直线距离');draw();
    },()=>{gps.disabled=false;gpsStatus.textContent=tr('無法定位，保留原距離','Location unavailable. Original distances retained.','无法定位，保留原距离')},{timeout:8000});
  });
  gps.hidden=!b.quotes.some(q=>q.lat!==undefined);
  const price=q=>q.total??q.listed;
  const money=n=>currency.value+' '+n.toLocaleString(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
  const unknown=tr('費用未齊','Incomplete charges','费用未齐');
  const confirmed=tr('已含全部費用','All charges included','已含全部费用');
  const terms=q=>[q.variant,q.condition,q.destination,q.checkIn,q.checkOut,q.guests&&q.guests+tr(' 人',' guests'),q.room,q.board,q.policy,q.detail].filter(Boolean).join(' · ');
  function draw(){
    history.record();
    copy.disabled=!saved.size;preview.hidden=true;
    const groups=new Map();
    const quotes=normalizeQuotes({...b,origin});
    for(const q of quotes){
      if(q.currency!==currency.value||source.selectedIndex&&source.value!==q.source||flexible.checked&&!q.flexible||only.checked&&!saved.has(q.key))continue;
      if((complete.checked||limit.value!=='')&&q.total===null||limit.value!==''&&q.total>+limit.value||min.value!==''&&(q.rating10===null||q.rating10<+min.value))continue;
      if(!groups.has(q.key))groups.set(q.key,[]);
      groups.get(q.key).push(q);
    }
    const byPrice=(a,b)=>Number(a.total===null)-Number(b.total===null)||price(a)-price(b);
    const metric=q=>[0,q.distance??Infinity,-(q.rating10??-1),-(q.adjusted??-1)][sort.selectedIndex];
    const items=[...groups.values()].map(g=>g.sort(byPrice)).sort(([a],[b])=>metric(a)-metric(b)||byPrice(a,b));
    count.textContent=items.length+tr(' 組 · ',' groups · ',' 组 · ')+items.flat().length+' / '+quotes.length+tr(' 筆報價',' offers',' 条报价');
    rows.replaceChildren();
    if(!items.length)rows.append(el('p','hint',tr('沒有符合的報價，請調整條件。','No matches. Adjust filters.','没有符合的报价，请调整条件。')));
    if(sort.selectedIndex&&items.length&&items.every(([q])=>[null,q.distance,q.rating10,q.adjusted][sort.selectedIndex]===null))
      rows.append(el('p','hint',tr('缺少所選指標，暫按價格排序。','Metric unavailable. Ordered by price.','缺少所选指标，暂按价格排序。')));
    for(const [i,g] of items.entries()){
      const q=g[0],card=box('candidate stack'),details=el('details');
      const star=button(saved.has(q.key)?'★':'☆',()=>{if(saved.has(q.key))saved.delete(q.key);else saved.add(q.key);draw()});
      star.setAttribute('aria-pressed',String(saved.has(q.key)));star.setAttribute('aria-label',tr('收藏 ','Save ')+q.title);
      const facts=[q.source,q.provisional?tr('條款待核對','Terms unverified','条款待核对'):null,q.distance!==null?q.distance+' km':null,q.rating10!==null?'★ '+q.rating10+'/10':null,q.reviews!==undefined?'('+q.reviews+')':null,
        sort.selectedIndex===3&&q.adjusted!==null?'≈ '+q.adjusted+'/10':null,q.flexible?flexName:null];
      card.append(box('row apart',el('strong','',(i+1)+'. '+q.title),box('row',el('b','',money(price(q))),star)),
        el('p','hint',[q.total===null?unknown:confirmed,...facts].filter(Boolean).join(' · ')));
      if(terms(q))card.append(el('small','',terms(q)));
      details.append(el('summary','',tr('報價明細','Price breakdown','报价明细')+' · '+g.length));
      for(const o of g){
        const line=box('quote stack',box('row apart',el('strong','',o.source),el('b','',money(price(o)))));
        const charges=[[tr('稅','Tax','税'),o.tax],[tr('費','Fees','费'),o.fees]];
        if(!hotel)charges.push([tr('運費','Shipping','运费'),o.shipping]);
        const breakdown=charges.map(([label,n])=>label+' '+(n===undefined?'?':n)).join(' + ');
        line.append(el('small','',o.inclusive?confirmed:money(o.listed)+' + '+breakdown+(o.discount?' − '+o.discount:'')+(o.total===null?' · '+unknown:'')));
        if(o.rating10!==null)line.append(el('small','','★ '+o.rating+'/'+o.scale+' → '+o.rating10+'/10'+(o.reviews!==undefined?' ('+o.reviews+')':'')));
        if(o.asOf)line.append(el('small','',o.asOf));
        if(o.url)line.append(external(o.url,new URL(o.url).hostname));
        details.append(line);
      }
      card.append(details);rows.append(card);
    }
    const pinned=items.map(g=>g[0]).filter(q=>saved.has(q.key));
    if(pinned.length>=2)rows.prepend(paintTable({columns:[tr('名稱','Name','名称'),tr('來源','Source','来源'),currency.value,'km','★ / 10'],
      rows:pinned.map(q=>[q.title,q.source,String(price(q))+(q.total===null?'*':''),String(q.distance??'—'),String(q.rating10??'—')])}));
    const places=items.map(g=>g[0]).filter(q=>q.lat!==undefined);
    if(places.length)rows.append(coordinates({items:places}));
  }
  const note=tr('價格排序先列總價，* 或費用未齊者僅為標價，不納入預算。距離為直線。調整評分加入 20 筆 5/10 的基準。','Final totals first. * or incomplete prices are excluded from budget filters. Distances are straight-line. Adjusted scores add 20 baseline reviews of 5/10.','价格排序先列总价，* 或费用未齐者仅为标价，不纳入预算。距离为直线。调整评分加入 20 条 5/10 的基准。');
  const filters=[sort,source,currency,limit,min,flexible,complete,only];
  const history=revisionControls(()=>({
    values:filters.map(c=>c.type==='checkbox'?c.checked:c.value),saved:[...saved],origin
  }),state=>{
    filters.forEach((c,i)=>{c[c.type==='checkbox'?'checked':'value']=state.values[i]});
    saved.clear();state.saved.forEach(key=>saved.add(key));
    origin=state.origin;gpsStatus.textContent='';draw();
  },()=>[sort.value,source.value,currency.value,limit.placeholder+' '+(limit.value||'—'),min.placeholder+' '+(min.value||'—'),
    ...filters.slice(5).filter(c=>c.checked).map(c=>c.parentElement?.textContent),'★ '+saved.size].join('\n'));
  draw();
  return append(root,history.node,box('row sorters',sort,source,currency),box('row sorters',limit,min),
    box('row',checkLabel(flexible,flexName),checkLabel(complete,tr('只看總價','Final totals only','只看总价')),checkLabel(only,tr('只看收藏','Saved only'))),
    box('row apart',count,copy,gps,reset),preview,gpsStatus,el('small','',note),rows);
}
Object.assign(kinds,{comparison,decision});
renderSpecial=b=>b.equity?equity(b):null;
extraSamples=()=>[
    [tr('比價','Offers','比价'),{type:'comparison',kind:'product',quotes:['A','B'].map((source,i)=>({source,title:'Wave X1',id:'X1',variant:'Blue',condition:'New',policy:'30 days',destination:'US',currency:'USD',price:[189,185][i],fees:0,shipping:[0,8][i],tax:12}))},tr('比較同款商品的含稅到手價。','Compare final prices for identical products.','比较同款商品的含税到手价。')],
    [tr('決策','Decision','决策'),{type:'decision',criteria:[{label:'USD',direction:'min'},{label:'km',direction:'min'},{label:'★',direction:'max'}],options:[{title:'Harbour',metrics:[280,1.8,8.7]},{title:'Central',metrics:[326,0.2,8.9]},{title:'Garden',metrics:[304,0.7,9.2]}]},tr('比較三間飯店的含稅總價、距離與評分。','Compare three hotels by USD total, distance and rating.','比较三家酒店的含税总价、距离与评分。')],
];
