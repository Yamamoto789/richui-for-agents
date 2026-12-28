function analytics(b){
  const {type,labels,values,series}=b;
  const bridge=type==='waterfall',stacked=type==='stacked',grid=type==='multiples',dots=type==='scatter',fan=type==='forecast';
  const node=box('stack'),data=box('data'),graphic=box('chart'),slider=el('input','index');
  // Keep the same series order in light and dark mode.
  const tones=Array.from({length:6},(_,i)=>'var(--ru-tone-'+(i+1)+')');
  const tone=i=>tones[i]||'var(--ru-dim)';
  const hue='var(--ru-hue)',ink='var(--ru-ink)',dim='var(--ru-dim)',rule='var(--ru-line)',soft='var(--ru-soft)',bg='var(--ru-bg)';
  const strong={fill:ink,fontWeight:600,fontSize:'12px',paintOrder:'stroke',stroke:bg,strokeWidth:'3px'};
  const spaced=u=>(u||'').replace(/^(?=[a-z])/i,' ');
  const format=new Intl.NumberFormat(lang,{maximumSignificantDigits:21});
  const fmt=v=>b.format?financeNumber(v,b.format):format.format(v);
  const amount=v=>fmt(v)+spaced(b.unit);
  const signed=v=>(v>0&&b.format?.sign!=='always'?'+':'')+fmt(v);
  const totals=bridge?values.map((_,i)=>decimalSum(values.slice(0,i+1))):[];
  const run=totals.map(Number);
  const names=bridge?[...labels,tr('終值','End','终值')]:labels,n=names.length;
  if(bridge){run.push(run[n-2]);totals.push(totals[n-2])}
  const sums=stacked?labels.map((_,i)=>decimalSum(series.map(s=>s.values[i]))):[];
  const known=fan?b.actualCount:n;
  const bound=(list,i)=>list[i-n+list.length];
  let selected=dots?values.indexOf(Math.max(...values)):n-1,frame=0,wide=0,tall=0,pick=()=>selected;

  const size=s=>[...s].reduce((a,c)=>a+(c.charCodeAt(0)>255?12:7),0);
  function cut(s,w){
    const a=[...s];
    if(size(s)<=w)return s;
    while(a.length>1&&size(a.join(''))+12>w)a.pop();
    return a.join('')+'…';
  }
  const words=s=>s.match(/[!-~]+|[^]/gu)||[];
  function wrap(s,w){
    const out=[''],first=size(s)>w?Math.min(w,size(s)/2+7):w;
    for(const t of words(s)){
      const k=out.length-1;
      if(!out[k]||k||size(out[k]+t)<=first)out[k]+=t;
      else out.push(t.trim());
    }
    return out.map(t=>cut(t.trim(),w));
  }
  function scale(lo,hi,count=4){
    const raw=(hi-lo||Math.abs(hi)||1)/count,p=10**Math.floor(Math.log10(raw));
    const t=([1,2,2.5,5].find(k=>k*p>=raw)||10)*p,a=Math.floor(lo/t),z=Math.max(a+1,Math.ceil(hi/t));
    const ticks=Array.from({length:Math.min(12,z-a+1)},(_,i)=>Number(((a+i)*t).toPrecision(12)));
    const compact=new Intl.NumberFormat(lang,{notation:'compact',maximumSignificantDigits:4});
    let text=ticks.map(v=>Math.abs(v)<1e5?fmt(v):compact.format(v));
    if(new Set(text).size<ticks.length)text=ticks.map(v=>format.format(v));
    return {ticks,text,room:Math.max(...text.map(size))+12,map:(v,from,to)=>from+(v-a*t)/((z-a)*t)*(to-from)};
  }

  function draw(){
    if(disposed||!graphic.isConnected)return;
    const W=Math.floor(graphic.clientWidth),small=W<480;
    if(W<=0)return;
    const g=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const put=(tag,attrs,css,text)=>{
      const q=document.createElementNS(g.namespaceURI,tag);
      for(const k in attrs)q.setAttribute(k,attrs[k]);
      Object.assign(q.style,css);
      if(text!=null)q.textContent=text;
      g.append(q);
    };
    const word=(x,y,text,anchor='middle',css)=>put('text',{x,y,'text-anchor':anchor},css,text);
    const line=(x1,y1,x2,y2,stroke=rule)=>put('line',{x1,y1,x2,y2,stroke});
    const rect=(x,y,width,height,fill,rx=0)=>put('rect',{x,y,width,height,fill,rx});
    const path=(points,stroke,more)=>put('polyline',{points:points.join(' '),fill:'none',stroke,'stroke-width':2.25,'stroke-linejoin':'round','stroke-linecap':'round',...more});
    const dot=(cx,cy,r,fill,more)=>put('circle',{cx,cy,r,fill,stroke:bg,'stroke-width':2,...more});
    const head=b.unit||dots?20:0;
    let H=small?250:290,left=0,right=W-6,top=head+22,bottom=H-34;
    const rules=(s,y,x1,x2,label=true)=>s.ticks.forEach((v,i)=>{
      line(x1,y(v),x2,y(v),v===0?dim:rule);
      if(label)word(x1-8,y(v)+4,s.text[i],'end');
    });
    // Two-line labels, evenly thinned from the latest one when they cannot all fit.
    const need=Math.min(84,8+Math.max(...names.map(s=>Math.max(size(s)*(size(s)<45?1:.6),...words(s).map(size)))));
    const below=(x,step)=>{
      if(!(step>0))return;
      const stride=Math.max(1,Math.ceil(need/step)),room=Math.min(stride,n)*step-6;
      H=bottom+24;
      for(let i=n-1,edge=Infinity;i>=0;i-=stride){
        const text=wrap(names[i],n>1?room:W),half=Math.max(...text.map(size))/2,at=Math.max(half,Math.min(W-half,x(i)));
        if(at+half>edge)continue;
        edge=at-half-3;
        text.forEach((t,k)=>word(at,bottom+17+k*14,t));
        if(text[1])H=bottom+38;
      }
    };
    if(head)word(0,12,dots?'Y'+(b.unit?' · '+b.unit:''):tr('單位：','Unit: ','单位：')+b.unit,'start');

    if(bridge)drawWaterfall();
    else if(stacked)drawStacked();
    else if(dots)drawScatter();
    else drawSeries();

    /* PLOTS */
    g.setAttribute('viewBox','0 0 '+W+' '+H);
    g.setAttribute('aria-hidden','true');
    graphic.style.height=H+'px';
    graphic.replaceChildren(g);
  }

  // An empty name marks the headline figure.
  function facts(i){
    if(bridge){
      if(!i)return [['',amount(totals[i])]];
      const end=i===n-1,prior=end?totals[0]:totals[i-1],delta=end?decimalSum(values.slice(1)):values[i];
      return [[end?tr('期初','Opening','期初'):tr('變動前','Before','变动前'),amount(prior)],
        [end?tr('淨變動','Net change','净变动'):tr('變動','Change','变动'),signed(delta)+spaced(b.unit),delta<0?tones[2]:delta>0?tones[1]:dim],
        [end?tr('期末','Closing','期末'):tr('累計','Running total','累计'),amount(totals[i])]];
    }
    if(dots)return [['X',format.format(b.xValues[i])+spaced(b.xUnit)],['Y',amount(values[i])],...(b.sizes?[[tr('面積','Area','面积'),format.format(b.sizes[i])]]:[])];
    if(fan)return [['',amount(values[i])],i<known?[tr('實際','Actual','实际'),'']:[tr('預測區間','Forecast range','预测区间'),fmt(bound(b.lower,i))+' – '+amount(bound(b.upper,i))]];
    const list=series.map((s,k)=>[s.name,amount(s.values[i])+(stacked&&Number(sums[i])?' ('+(s.values[i]/sums[i]*100).toFixed(1)+'%)':''),grid?'':tone(k)]);
    return stacked?[['',amount(sums[i])],...list]:list;
  }
  function select(i){
    selected=Math.max(0,Math.min(n-1,i));
    const list=facts(selected);
    slider.value=String(selected);
    slider.setAttribute('aria-valuetext',[names[selected],...list.map(a=>(a[0]+' '+a[1]).trim())].join(' · '));
    data.replaceChildren(el('span','',names[selected]),...(grid?[]:list).map(([name,value,color])=>{
      if(!name)return el('strong','',value);
      const item=el('span'),key=el('i'),figure=el('b','',value);
      Object.assign(key.style,{display:'inline-block',width:'9px',height:'9px',marginRight:'5px',background:color});
      figure.style.color=ink;
      if(color)item.append(key);
      return append(item,name+' ',figure);
    }));
    // Hold the tallest readout so the plot stays under the pointer.
    if(data.offsetHeight>tall)data.style.minHeight=(tall=data.offsetHeight)+'px';
    repaint();
  }
  function repaint(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
  const aim=e=>{
    const r=graphic.getBoundingClientRect(),i=pick(e.clientX-r.left,e.clientY-r.top);
    if(Number.isFinite(i)&&i!==selected)select(i);
  };
  graphic.addEventListener('pointerdown',aim);
  graphic.addEventListener('pointermove',aim);
  graphic.style.touchAction='pan-y';
  data.style.alignContent='start';
  slider.type='range';slider.min='0';slider.max=String(n-1);slider.step='1';slider.hidden=n<2;
  slider.setAttribute('aria-label',tr('選擇資料點','Select point','选择数据点'));
  slider.addEventListener('input',()=>select(Number(slider.value)));
  const watch=new ResizeObserver(()=>{
    if(graphic.clientWidth===wide)return;
    wide=graphic.clientWidth;tall=0;data.style.minHeight='';
    select(selected);
  });
  watch.observe(graphic);
  node.cleanup=()=>{
    cancelAnimationFrame(frame);
    watch.disconnect();
    cleanups.delete(node.cleanup);
  };
  cleanups.add(node.cleanup);
  append(node,data,graphic,slider);
  if(b.sizes)node.append(el('small','',tr('圓點面積與數值成正比。','Dot area is proportional to size.','圆点面积与数值成正比。')));
  select(selected);
  return node;
}

// Scenario cells are supplied observations or estimates. Never interpolate missing scenarios.
