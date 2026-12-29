// Market views plot supplied figures as they are. Nothing is resampled, smoothed or annualised.
function market(b,demo=false){
  const {kind,labels,values,events=[]}=b,n=labels.length,unit=(b.unit||'').replace(/^(?=[a-z])/i,' ');
  const candle=kind==='candlestick',curve=kind==='yieldCurve',under=kind==='drawdown',band=kind==='valuation';
  const grounded=under||kind==='volatility',relative=candle||band||kind==='price',volume=candle&&b.volume;
  const name=b.name||{candlestick:tr('K 線','Candlesticks','K 线'),drawdown:tr('回撤','Drawdown'),volatility:tr('波動率','Volatility','波动率'),
    yieldCurve:tr('殖利率','Yield','收益率'),valuation:tr('估值','Valuation'),price:tr('價格','Price','价格')}[kind];
  const lines=candle?[]:[{name,values},...(b.series||[])],many=lines.length>1;
  const ink='var(--ru-ink)',dim='var(--ru-dim)',rule='var(--ru-line)',bg='var(--ru-bg)',up='var(--ru-up)',down='var(--ru-down)';
  const tone=k=>!many?(under?down:'var(--ru-hue)'):k<6?'var(--ru-tone-'+(k+1)+')':dim;
  const key=b.sync?JSON.stringify([b.sync,labels]):'';
  const node=box('stack market'),data=box('data'),graphic=box('chart ranged'),slider=el('input','index'),note=status();
  let at=n-1,view=[0,n-1],anchor=null,drag=null,geo=null,frame=0,wide=0,tall=0,following=true;

  const amount=v=>financeNumber(v,b.format)+unit;
  const plain=new Intl.NumberFormat(lang,{maximumSignificantDigits:12}),short=new Intl.NumberFormat(lang,{notation:'compact',maximumSignificantDigits:4});
  // Differences of percentages are points, or basis points along a yield curve. Never a percentage of a percentage.
  function moved(from,to){
    const d=Number(decimalSum([to,-from])),points=(unit.trim()||b.format?.suffix)==='%';
    const sign=d>0&&b.format?.sign!=='always'?'+':'';
    if(points&&curve)return (d>0?'+':'')+plain.format(Number((d*100).toFixed(2)))+tr(' 個基點',' bp',' 个基点');
    return sign+(points?financeNumber(d,b.format?.suffix?{...b.format,suffix:''}:b.format)+tr(' 個百分點',' pp',' 个百分点'):amount(d))+(relative&&from>0?' ('+percent(100*d/from)+')':'');
  }
  // An empty name marks the headline figure. A colour adds a legend key.
  function facts(i){
    const list=many?lines.map((s,k)=>[s.name,amount(s.values[i]),tone(k)]):[['',amount(values[i])]];
    if(i&&!curve&&!many)list.push([tr('較前期','Change','较前期'),moved(values[i-1],values[i])]);
    if(candle)list.push([tr('開','Open','开'),amount(b.open[i])],[tr('高','High'),amount(b.high[i])],[tr('低','Low'),amount(b.low[i])]);
    if(volume)list.push([tr('量','Volume'),plain.format(b.volume[i])]);
    if(band)list.push([tr('估值區間','Valuation band','估值区间'),amount(b.lower[i])+' – '+amount(b.upper[i])+' · '+(values[i]>b.upper[i]?
      tr('高於區間','above','高于区间'):values[i]<b.lower[i]?tr('低於區間','below','低于区间'):tr('區間內','within','区间内')),dim]);
    return list;
  }
  const spoken=i=>facts(i).map(f=>(f[0]+' '+f[1]).trim()).join(' · ');
  function describe(a,z){
    const part=list=>list.slice(a,z+1),low=Math.min(...part(b.low||values)),high=Math.max(...part(b.high||values)),out=[];
    if(z>a)out.push(amount(values[a])+' → '+amount(values[z]),(curve?tr('利差 ','Spread '):'')+moved(values[a],values[z]));
    out.push((under?tr('最深 ','Deepest '):tr('最低 ','Low '))+amount(low));
    if(!under)out.push(tr('最高 ','High ')+amount(high));
    return out.join(' · ');
  }
  const range=rangePicker(b,{
    context:()=>name,point:spoken,describe,
    question:()=>tr('請分析這段區間，並區分資料顯示的事實與推測。','Explain this range. Separate what the data shows from inference.','请分析这段区间，并区分数据显示的事实与推测。')
  },demo);
  // Selections are summarised beside the chart, so linked charts never jump open while dragging.
  function pick(marks){
    const open=range.node.firstElementChild.open;
    range.restore(marks);
    range.node.firstElementChild.open=open;
  }

  const size=s=>[...s].reduce((a,c)=>a+(c.charCodeAt(0)>255?12:7),0);
  function cut(s,w){
    const a=[...s];
    if(size(s)<=w)return s;
    while(a.length>1&&size(a.join(''))+12>w)a.pop();
    return a.join('')+'…';
  }
  function scale(list,count,room,forms){
    let lo=Math.min(...list),hi=Math.max(...list);
    if(lo===hi){const pad=Math.abs(hi)*.05||1;lo-=pad;hi+=pad}
    // An extremely narrow spread at a large price can round both scale endpoints together.
    const pad=Math.max(Number.MIN_VALUE*1000,Math.max(Math.abs(lo),Math.abs(hi))*1e-11);
    if(hi-lo<pad){lo-=pad;hi+=pad}
    const raw=(hi-lo)/count,p=10**Math.floor(Math.log10(raw)),t=([1,2,2.5,5].find(k=>k*p>=raw)||10)*p;
    const a=Math.floor(lo/t+1e-9),z=Math.ceil(hi/t-1e-9);
    const ticks=Array.from({length:z-a+1},(_,i)=>Number(((a+i)*t).toPrecision(12)));
    // Take the first format that keeps every tick distinct and fits the margin.
    const text=forms.map(f=>ticks.map(f)).find(s=>new Set(s).size===s.length&&Math.max(...s.map(size))<=room)||ticks.map(v=>short.format(v));
    return {ticks,text,room:Math.max(...text.map(size))+12,map:(v,bottom,top)=>bottom-(v-a*t)/((z-a)*t)*(bottom-top)};
  }

  function draw(){
    frame=0;
    const W=Math.floor(graphic.clientWidth),[from,to]=view;
    if(disposed||!graphic.isConnected||W<=0)return;
    const g=document.createElementNS('http://www.w3.org/2000/svg','svg'),layer=document.createElementNS(g.namespaceURI,'g');
    const put=(tag,attrs,css,text,parent=g)=>{
      const q=document.createElementNS(g.namespaceURI,tag);
      for(const k in attrs)q.setAttribute(k,attrs[k]);
      Object.assign(q.style,css);
      if(text!=null)q.textContent=text;
      parent.append(q);return q;
    };
    const word=(x,y,text,anchor='middle',css)=>put('text',{x,y,'text-anchor':anchor},css,text);
    const path=(d,stroke,more)=>d&&put('path',{d,fill:'none',stroke,'stroke-linejoin':'round',...more});
    const seen=list=>list.slice(from,to+1),ids=seen(labels.map((_,i)=>i)),limit=Math.max(64,W*.24);
    const s=scale([...(candle?[b.low,b.high]:lines.map(q=>q.values)).concat(band?[b.lower,b.upper]:[]).flatMap(seen),...(grounded?[0]:[])],
      4,limit,[v=>financeNumber(v,b.format),v=>plain.format(v)]);
    const sv=volume&&scale([0,...seen(volume),...(Math.max(...seen(volume))?[]:[1])],2,limit,[v=>short.format(v)]);
    const end=many?Math.min(W*.27,Math.max(...lines.map(q=>size(q.name)))+18):0;
    // Linked charts start from one margin, so their crosshairs line up when stacked.
    const left=Math.max(s.room,sv?sv.room:0,key?52:0),right=W-6-end,pad=candle?0:6;
    const step=(right-left-pad*2)/(candle?ids.length:Math.max(1,ids.length-1));
    const round=v=>Math.round(v*10)/10,x=i=>round(left+pad+(i-from+(candle?.5:0))*step);
    // Nearby event markers move to another lane instead of covering each other.
    const lanes=[],flags=events.map((e,k)=>({...e,k})).filter(e=>e.index>=from&&e.index<=to).sort((p,q)=>p.index-q.index);
    for(const e of flags){
      const free=lanes.findIndex(p=>x(e.index)-p>=19);
      e.lane=free<0?lanes.length:free;
      lanes[e.lane]=x(e.index);
    }
    const head=(unit?20:0)+lanes.length*19,top=head+8,bottom=top+(W<480?180:220),vt=bottom+24,base=sv?vt+50:bottom,H=base+27;
    const y=v=>round(s.map(v,bottom,top)),vy=v=>round(sv.map(v,base,vt));
    const trace=(list,order=ids)=>order.map((i,k)=>(k?'L':'M')+x(i)+' '+y(list[i])).join('');
    const xticks=[],yticks=[];
    const rules=(q,at,ticks=q.ticks)=>ticks.forEach(v=>{
      path('M'+left+' '+at(v)+'H'+right,v===0?dim:rule);
      yticks.push({mid:at(v),node:word(left-8,at(v)+4,q.text[q.ticks.indexOf(v)],'end')});
    });
    if(unit)word(0,12,tr('單位：','Unit: ','单位：')+unit.trim(),'start');
    rules(s,y);
    if(sv){
      rules(sv,vy,[0,sv.ticks.at(-1)]);
      word(left,vt-6,tr('成交量','Volume'),'start');
    }
    const marked=range.bounds();
    if(marked&&marked[0]<=to&&marked[1]>=from&&!(marked[0]<=from&&marked[1]>=to)){
      const half=Math.min(candle?step/2:6,step/2),x1=x(Math.max(from,marked[0]))-half,x2=x(Math.min(to,marked[1]))+half;
      put('rect',{class:'range',x:x1,y:top,width:x2-x1,height:base-top});
      for(const edge of [x1,x2])put('line',{class:'edge',x1:edge,x2:edge,y1:top,y2:base});
    }
    if(candle){
      // One path per direction keeps 240 candles light. Hollow rises and solid falls, so colour is never the only cue.
      const w=Math.max(1,Math.min(15,step*.66)),rise=i=>Math.sign(values[i]-b.open[i]);
      for(const [d,color] of [[1,up],[-1,down],[0,dim]]){
        const own=ids.filter(i=>rise(i)===d),body=(i,p,q)=>'M'+round(x(i)-w/2)+' '+p+'h'+round(w)+'V'+q+'h'+-round(w)+'z';
        path(own.map(i=>'M'+x(i)+' '+y(b.high[i])+'V'+y(b.low[i])).join(''),color);
        path(own.map(i=>body(i,y(b.open[i]),y(values[i]))).join(''),color,{fill:d>0&&w>3?bg:color,'stroke-width':w>3?1.4:.6});
        if(sv)path(own.map(i=>body(i,vy(volume[i]),base)).join(''),'none',{fill:color,opacity:.5});
      }
    }
    if(band){
      path(trace(b.upper)+trace(b.lower,[...ids].reverse()).replace('M','L')+'Z','none',{fill:dim,opacity:.2});
      path(trace(b.upper)+trace(b.lower),dim,{'stroke-dasharray':'3 3'});
    }
    if(grounded)path(trace(values)+'L'+x(to)+' '+y(0)+'L'+x(from)+' '+y(0)+'Z','none',{fill:tone(0),opacity:.16});
    lines.map((q,k)=>[q,k]).reverse().forEach(([q,k])=>{
      path(trace(q.values),tone(k),{'stroke-width':k?1.75:2.25});
      if(curve)for(const i of ids)put('circle',{cx:x(i),cy:y(q.values[i]),r:3,fill:tone(k)});
    });
    if(many){
      // Spread end labels apart, then tie each one back to its line.
      const ends=lines.map((q,k)=>({k,name:q.name,from:y(q.values[to])})).sort((p,q)=>p.from-q.from);
      let last=-99;
      for(const e of ends)last=e.at=Math.max(last+15,e.from);
      last=base+15;
      for(const e of ends.reverse())last=e.at=Math.min(last-15,e.at);
      for(const e of ends){
        path('M'+(x(to)+4)+' '+e.from+'L'+(right+6)+' '+e.at,tone(e.k));
        word(right+10,e.at+4,cut(e.name,end-10),'start',{fill:ink});
      }
    }
    for(const e of flags){
      const cx=x(e.index),cy=head-lanes.length*19+e.lane*19+10;
      path('M'+cx+' '+(cy+8)+'V'+base,ink,{'stroke-dasharray':'2 4',opacity:.6});
      word(Math.min(W-9,cx),cy+4,e.k+1,'middle',{fill:ink,fontSize:'11px'});
    }
    // Thin labels evenly from the latest one when they cannot all fit.
    const wideLabel=Math.min(120,Math.max(...ids.map(i=>size(labels[i])))),stride=Math.max(1,Math.ceil((wideLabel+8)/step));
    for(let i=to,edge=Infinity;i>=from;i-=stride){
      const text=cut(labels[i],120),half=size(text)/2,mid=Math.max(half,Math.min(W-half,x(i)));
      if(mid+half>edge)continue;
      edge=mid-half-6;
      xticks.push({mid,half,node:word(mid,base+18,text)});
    }
    g.append(layer);
    g.setAttribute('viewBox','0 0 '+W+' '+H);
    g.setAttribute('aria-hidden','true');
    graphic.style.height=H+'px';
    graphic.replaceChildren(g);
    // Keep the slider thumb under the crosshair.
    slider.style.marginLeft=x(from)-7+'px';
    slider.style.width=x(to)-x(from)+14+'px';
    geo={W,x,y,step,left,right,top,base,xticks,yticks,put:(tag,attrs,css,text)=>put(tag,attrs,css,text,layer),layer};
    mark();
  }
  // Only the crosshair moves with the pointer. The plot underneath stays as drawn.
  function mark(){
    const {W,x,y,left,right,top,base,put,layer}=geo,cx=x(at),cy=y(values[at]);
    const tag=(text,from,y)=>{
      const w=size(text)+10,x=Math.max(0,Math.min(W-w,from(w)));
      put('rect',{x,y,width:w,height:18,rx:3,fill:ink});
      put('text',{x:x+w/2,y:y+13,'text-anchor':'middle'},{fill:bg},text);
      return {x,w};
    };
    layer.replaceChildren();
    put('path',{d:'M'+cx+' '+top+(candle?'V'+Math.max(top,y(b.high[at])-2)+'M'+cx+' '+(y(b.low[at])+2):'')+'V'+base,stroke:dim});
    put('path',{d:'M'+left+' '+cy+'H'+right,stroke:dim,'stroke-dasharray':'3 3'});
    lines.forEach((q,k)=>put('circle',{cx,cy:y(q.values[at]),r:4.5,fill:tone(k),stroke:bg,'stroke-width':2}));
    tag(financeNumber(values[at],b.format),w=>left-4-w,cy-9);
    const badge=tag(cut(labels[at],150),w=>cx-w/2,base+5);
    // A moving value tag replaces its tick. Restore the original label as it passes.
    for(const t of geo.xticks)t.node.style.visibility=t.mid+t.half>badge.x-3&&t.mid-t.half<badge.x+badge.w+3?'hidden':'';
    for(const t of geo.yticks)t.node.style.visibility=Math.abs(t.mid-cy)<17?'hidden':'';
  }

  const tool=(sign,label,run)=>{
    const t=button(sign,run);
    if(label){t.setAttribute('aria-label',label);t.title=label}
    return t;
  };
  const back=tool('‹',tr('往前平移','Pan back','向前平移'),()=>pan(-1)),ahead=tool('›',tr('往後平移','Pan forward','向后平移'),()=>pan(1));
  const wider=tool('−',tr('縮小','Zoom out','缩小'),()=>zoom(2)),closer=tool('+',tr('放大','Zoom in','放大'),()=>zoom(.5));
  const fit=tool(tr('放大選取','Zoom to selection','放大选区'),'',()=>{const m=range.bounds();if(m)look(...m)});
  const full=tool(tr('重設','Reset','重置'),'',()=>{pick(['','']);look(0,n-1)});
  const tools=box('group',back,wider,closer,ahead,fit,full);
  const notes=events.map((e,k)=>{
    const jump=button((k+1)+' · '+labels[e.index]+' · '+e.label,()=>select(e.index));
    return append(el('li'),jump,...(e.detail?[el('small','',e.detail)]:[]));
  });

  function tidy(){
    const [a,z]=view,m=range.bounds(),all=a===0&&z===n-1;
    slider.min=String(a);slider.max=String(z);slider.value=String(at);
    back.hidden=ahead.hidden=wider.disabled=all;
    back.disabled=a===0;ahead.disabled=z===n-1;
    closer.disabled=z-a<2;
    fit.disabled=!m||m[0]===a&&m[1]===z;
    full.disabled=all&&!m;
    if(tools.contains(document.activeElement)&&document.activeElement.disabled)slider.focus({preventScroll:true});
    // Linked charts update quietly. Only the one in use announces.
    note.setAttribute('aria-live',following?'off':'polite');
    note.textContent=m?labels[m[0]]+' → '+labels[m[1]]+' · '+describe(...m):all?
      tr('橫向拖曳或按 Shift 加方向鍵可選取區間','Drag across the chart or hold Shift with the arrow keys to select a range','横向拖动或按 Shift 加方向键可选取区间'):
      tr('顯示 ','Showing ','显示 ')+labels[a]+' → '+labels[z]+' ('+(z-a+1)+' / '+n+')';
    frame||=requestAnimationFrame(draw);
  }
  function select(i){
    at=Math.max(0,Math.min(n-1,i));
    const [a,z]=view,shift=at<a?at-a:at>z?at-z:0;
    if(shift){view=[a+shift,z+shift];tidy()}
    slider.value=String(at);
    slider.setAttribute('aria-valuetext',[labels[at],spoken(at),...events.filter(e=>e.index===at).map(e=>e.label)].join(' · '));
    data.replaceChildren(el('span','',labels[at]),...facts(at).map(([title,value,color])=>{
      if(!title)return el('strong','',value);
      const item=el('span'),swatch=el('i'),figure=el('b','',value);
      Object.assign(swatch.style,{display:'inline-block',width:'9px',height:'9px',marginRight:'5px',background:color});
      figure.style.color=ink;
      if(color)item.append(swatch);
      return append(item,title+' ',figure);
    }));
    // Hold the tallest readout so the plot stays under the pointer.
    if(data.offsetHeight>tall)data.style.minHeight=(tall=data.offsetHeight)+'px';
    notes.forEach((li,k)=>li.firstElementChild.setAttribute('aria-pressed',String(events[k].index===at)));
    if(geo&&!frame)mark();
    share();
  }
  function look(a,z){
    if(a===z){a=Math.max(0,a-1);z=Math.min(n-1,z+1)}
    view=[a,z];at=Math.max(a,Math.min(z,at));
    tidy();select(at);
  }
  function zoom(by){
    const [a,z]=view,count=z-a+1,next=Math.max(2,Math.min(n,Math.round(count*by)));
    const start=Math.max(0,Math.min(n-next,at-Math.round((at-a)/(count-1)*(next-1))));
    look(start,start+next-1);
  }
  function pan(way){
    const [a,z]=view,by=Math.max(-a,Math.min(n-1-z,way*Math.ceil((z-a+1)/2)));
    look(a+by,z+by);
  }
  range.paint=()=>{tidy();share()};

  // Linked charts are found inside the root on each move, so a removed chart leaves nothing behind.
  const peers=()=>key?[...root.querySelectorAll('.market')].filter(q=>q!==node&&q.market?.key===key):[];
  const state=()=>({at,view,marks:range.values()});
  function share(){if(!following)peers().forEach(q=>q.market.follow(state()))}
  node.market={key,state,follow(next){
    following=true;
    try{
      const changed=view!==next.view;
      view=next.view;
      if(changed||range.values().some((m,i)=>m!==next.marks[i]))pick(next.marks);
      select(next.at);
    }finally{following=false}
  }};

  const near=e=>{
    const [a,z]=view,i=a+Math.round((e.clientX-graphic.getBoundingClientRect().left-geo.x(a))/geo.step);
    return Math.max(a,Math.min(z,i));
  };
  graphic.onpointerdown=e=>{
    if(e.button||!e.isPrimary||!geo)return;
    graphic.setPointerCapture(e.pointerId);
    drag={start:near(e),x:e.clientX,moved:false,before:range.values()};
  };
  graphic.onpointermove=e=>{
    if(!geo)return;
    const i=near(e);
    if(drag&&(drag.moved||Math.abs(e.clientX-drag.x)>5&&i!==drag.start)){
      if(drag.moved&&i===at)return;
      drag.moved=true;
      pick([Math.min(drag.start,i),Math.max(drag.start,i)]);
    }
    if(i!==at&&(e.pointerType!=='touch'||drag?.moved))select(i);
  };
  graphic.onpointerup=e=>{
    if(drag?.moved)range.commit();
    else if(drag)select(near(e));
    drag=null;
  };
  graphic.onpointercancel=()=>{
    if(drag?.moved)pick(drag.before);
    drag=null;
  };
  slider.type='range';slider.step='1';
  slider.setAttribute('aria-label',name+' · '+tr('選擇資料點','Select point','选择数据点'));
  slider.addEventListener('input',()=>{anchor=null;select(Number(slider.value))});
  slider.addEventListener('keydown',e=>{
    const way={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(way){
      const next=Math.max(0,Math.min(n-1,at+way));
      anchor=e.shiftKey?anchor??at:null;
      select(next);
      if(anchor!==null){pick([Math.min(anchor,next),Math.max(anchor,next)]);range.commit()}
    }else if(e.key==='Enter')fit.click();
    else if(e.key==='Escape'){
      anchor=null;
      if(range.bounds())pick(['','']);else look(0,n-1);
    }else if(e.key==='+'||e.key==='=')closer.click();
    else if(e.key==='-')wider.click();
    else return;
    e.preventDefault();
  });
  const watch=new ResizeObserver(()=>{
    if(graphic.clientWidth===wide)return;
    // A chart that arrives later joins the range its group already shows.
    const mate=!wide&&!geo&&peers()[0];
    wide=graphic.clientWidth;tall=0;data.style.minHeight='';
    if(mate)node.market.follow(mate.market.state());
    else{tidy();data.style.minHeight=(tall=data.offsetHeight)+'px'}
  });
  watch.observe(graphic);
  node.cleanup=()=>{
    cancelAnimationFrame(frame);
    watch.disconnect();
    cleanups.delete(node.cleanup);
  };
  cleanups.add(node.cleanup);
  node.setAttribute('role','group');
  node.setAttribute('aria-label',name);
  data.style.alignContent='start';
  // Tools come first, so a longer summary never moves them.
  note.style.flex='1 1 220px';
  append(node,data,graphic,slider,box('row',tools,note));
  if(candle)node.append(el('small','',tr('空心：收盤高於開盤。實心：收盤低於開盤。','Hollow: closed above the open. Solid: closed below.','空心：收盘高于开盘。实心：收盘低于开盘。')));
  if(curve)node.append(el('small','',tr('期限依序等距排列，不按年期比例。','Tenors are evenly spaced, not to scale.','期限依次等距排列，不按年期比例。')));
  if(notes.length)node.append(append(el('ol','events'),...notes));
  node.append(range.node);
  tidy();select(at);
  following=false;
  return node;
}
