(() => {
'use strict';
const root=document.getElementById('rich-ui');
const doc=document.documentElement;
const embedded=JSON.parse(document.getElementById('rich-data').textContent);
const cleanups=new Set();
let lang='zh-Hant',capabilities={},uid=0,disposed=false;
const pending=new Map();
const tr=(z,en,s=z)=>lang==='en'?en:lang==='zh-Hans'?s:z;
const el=(tag,cls='',value)=>{
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(value!=null) node.textContent=value;
  return node;
};
function append(node,...children){node.append(...children);return node}
function box(cls,...children){return append(el('div',cls),...children)}
function button(label,handler,css=''){
  const node=el('button',css,label);
  node.type='button';
  node.addEventListener('click',handler);
  return node;
}
function status(){
  const n=el('div','hint');
  n.setAttribute('role','status');
  return n;
}
function navigatorRow(change){
  const left=button('‹',()=>change(-1)),right=button('›',()=>change(1)),count=status();
  left.setAttribute('aria-label',tr('上一頁','Previous','上一页'));
  right.setAttribute('aria-label',tr('下一頁','Next','下一页'));
  return {node:box('pager',left,count,right),update(i,n){
    count.textContent=(i+1)+' / '+n;
    left.disabled=i===0;right.disabled=i>=n-1;
  }};
}
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const percent=v=>(v>0?'+':'')+v.toFixed(2)+'%';
function paintTable(b){
  const node=box('stack'),wrap=box('scroll'),table=el('table'),header=el('tr'),body=el('tbody');
  const input=el('input'),report=status(),limit=8;
  const order=new Intl.Collator(lang,{numeric:true,sensitivity:'base'});
  const numeric=b.columns.map((_,i)=>b.rows.every(row=>row[i].trim()!=='' && Number.isFinite(Number(row[i]))));
  let sort=-1,dir=1,page=0;
  const pager=navigatorRow(d=>{page+=d;draw()});
  const headers=b.columns.map((label,i)=>{
    const th=el('th',numeric[i]?'numeric':'');
    th.scope='col';
    const control=button(label,()=>{
      dir=i===sort?-dir:1;sort=i;page=0;draw();
    });
    header.append(append(th,control));
    return {th,control};
  });
  input.type='search';input.placeholder=tr('搜尋表格','Search rows','搜索表格');
  input.setAttribute('aria-label',input.placeholder);input.autocomplete='off';
  input.addEventListener('input',()=>{page=0;draw()});
  function draw(){
    const query=input.value.trim().toLowerCase();
    const rows=b.rows.filter(row=>row.some(c=>c.toLowerCase().includes(query)));
    headers.forEach(({th,control},i)=>{
      th.setAttribute('aria-sort',i!==sort?'none':dir>0?'ascending':'descending');
      control.textContent=b.columns[i]+(i!==sort?' ↕':dir>0?' ↑':' ↓');
    });
    if(sort>=0) rows.sort((a,c)=>dir*(numeric[sort]?Number(a[sort])-Number(c[sort]):order.compare(a[sort],c[sort])));
    const start=page*limit;
    body.replaceChildren();
    for(const row of rows.slice(start,start+limit)){
      const tr=el('tr');
      row.forEach((value,i)=>{
        const format=b.formats?.[i],v=Number(value);
        const delta=format==='changeUSD'||format==='changePct';
        const sign=delta&&v!==0?(v>0?' gain':' loss'):'';
        const display=format==='changePct'?percent(v):format==='changeUSD'?
          (v<0?'('+dollars.format(-v)+')':(v>0?'+':'')+dollars.format(v)):
          format==='usd'?dollars.format(v):value;
        tr.append(el('td',(numeric[i]?'numeric':'')+sign,display));
      });
      body.append(tr);
    }
    report.textContent=rows.length? (start+1)+'–'+Math.min(rows.length,start+limit)+' / '+rows.length :tr('找不到符合的資料','No matches','没有匹配结果');
    pager.node.hidden=rows.length<=limit;
    pager.update(page,Math.max(1,Math.ceil(rows.length/limit)));
  }
  append(wrap,append(table,append(el('thead'),header),body));
  append(node,input,wrap,box('row apart',report,pager.node));
  draw();
  return node;
}
function graph(b){
  const node=box('stack'),graphic=box('chart'),data=box('data'),tabs=box('group'),slider=el('input','index');
  const labels=b.labels,values=b.values,count=labels.length;
  const fmt=(v)=>Number(v.toPrecision(12)).toLocaleString(lang,{maximumSignificantDigits:10});
  const axis=new Intl.NumberFormat(lang,{notation:'compact',maximumSignificantDigits:3});
  const sheet=paintTable({columns:[tr('項目','Item','项目'),b.unit||tr('數值','Value','数值')],rows:values.map((v,i)=>[labels[i],String(v)])});
  sheet.hidden=true;
  let mode=b.type,selected=b.type==='bar'?values.indexOf(Math.max(...values)):count-1,frame=0;
  const plot=box('stack',graphic,slider);
  const prefix='ru-plot-'+(++uid)+'-';
  const ranks=[...new Set(values.map(Math.abs))].sort((a,b)=>b-a);
  const controls=['bar','line','table'].map((kind,i)=>{
    const btn=button([tr('長條','Bars','柱状'),tr('折線','Line','折线'),tr('明細','Data','明细')][i],()=>{mode=kind;change()});
    if(kind==='line' && count<2)btn.disabled=true;
    tabs.append(btn);return btn;
  });
  slider.type='range';slider.min='0';slider.max=String(count-1);slider.step='1';
  slider.setAttribute('aria-label',tr('選擇資料點','Select point','选择数据点'));
  slider.hidden=count===1;
  slider.addEventListener('input',()=>select(Number(slider.value)));
  const svg= () => document.createElementNS('http://www.w3.org/2000/svg','svg');
  function draw(){
    if(plot.hidden||disposed||!graphic.isConnected)return;
    const width=Math.floor(graphic.getBoundingClientRect().width);
    if(width<=0)return;
    const g=svg();
    g.setAttribute('viewBox','0 0 '+width+' 211');
    g.setAttribute('aria-hidden','true');
    function shape(tag,attrs,text){
      const q=document.createElementNS(g.namespaceURI,tag);
      for(const [key,v] of Object.entries(attrs))q.setAttribute(key,String(v));
      if(text!==undefined)q.textContent=text;
      g.append(q);
      return q;
    }
    const low=Math.min(...values),high=Math.max(...values),spread=high-low||Math.abs(high)||1;
    const start=mode==='bar'?Math.min(low,0):low-spread*.05;
    const end=mode==='bar'?Math.max(high,0):high+spread*.05;
    const target=(end-start||1)/5;
    const scale=10**Math.floor(Math.log10(target||1));
    const tick=([1,2,2.5,5,10].find(n=>scale*n>=target)||10)*scale;
    const first=Math.floor(start/tick),last=Math.max(first+1,Math.ceil(end/tick));
    const min=first*tick,max=last*tick;
    const ticks=Array.from({length:Math.min(10,last-first+1)},(_,i)=>(first+i)*tick);
    const axisLabel=n=>b.finance?(b.unit==='%'?fmt(n)+'%':fmt(n)):Math.abs(n)>0 && Math.abs(n)<.001 ? n.toExponential(1) : axis.format(n);
    const left=Math.max(36,...ticks.map(v=>axisLabel(v).length*8+14));
    const exhibit=root.dataset.theme==='consulting';
    const sky='var(--sky)',ink='var(--ru-hue)';
    const series=exhibit&&b.finance&&b.unit==='%'?sky:ink;
    function ramp(key,from,to,opacity=1,endOpacity=1){
      const id=prefix+key;
      const grad=shape('linearGradient',{id,x1:0,y1:0,x2:0,y2:1});
      for(const [offset,color,alpha] of [[0,from,opacity],[1,to,endOpacity]]){
        const stop=document.createElementNS(g.namespaceURI,'stop');
        stop.setAttribute('offset',offset);
        stop.style.stopColor=color;
        stop.style.stopOpacity=alpha;
        grad.append(stop);
      }
      return 'url(#'+id+')';
    }
    const right=width-15,top=exhibit?24:12,bottom=179,step=(right-left)/(mode==='bar'?count:Math.max(1,count-1));
    const x=i=>left+step*(mode==='bar'?i+.5:i);
    const y=v=>bottom-(v-min)/(max-min)*(bottom-top);
    for(const v of ticks){
      shape('line',{x1:left,y1:y(v),x2:right,y2:y(v),stroke:'var(--ru-line)'});
      shape('text',{x:left-8,y:y(v)+4,'text-anchor':'end'},axisLabel(v));
    }
    // On small screens, keep a label for each short category that fits its own bar.
    const chartLabels=labels.map(label=>{
      if(/^\d{2}-\d{2} \d{2}:\d{2}$/.test(label))return label.slice(-5);
      return Array.from(label).length>5?Array.from(label).slice(0,4).join('')+'…':label;
    });
    const shortBars=mode==='bar' && chartLabels.every(label=>Array.from(label).reduce((n,c)=>n+(c.charCodeAt(0)>127?12:8),0)+5<=step);
    const maxLabels=shortBars?count:Math.max(2,Math.floor((right-left)/66));
    const slots=Math.min(count,maxLabels);
    for(let j=0;j<slots;j++){
      const i=slots===1?0:Math.round(j*(count-1)/(slots-1));
      const text=chartLabels[i];
      let at=x(i),anchor='middle';
      if(!shortBars && at<left+27){at=left;anchor='start'}
      else if(!shortBars && at>right-27){at=right;anchor='end'}
      shape('text',{x:at,y:202,'text-anchor':anchor},text);
    }
    if(mode==='bar'){
      const size=Math.min(64,step*.69);
      if(min<0 && max>0)shape('line',{x1:left,x2:right,y1:y(0),y2:y(0),stroke:'var(--ru-dim)'});
      // Keep the magnitude scale stable on hover. Equal values share a shade.
      values.forEach((v,i)=>{
        let fill=ink;
        if(exhibit){
          const weight=100*ranks.indexOf(Math.abs(v))/Math.max(1,ranks.length-1);
          const tone='color-mix(in srgb,var(--pale) '+weight+'%, '+ink+')';
          fill=ramp(i,tone,'color-mix(in srgb,'+tone+' 87%,var(--ru-bg))');
        }
        shape('rect',{x:x(i)-size/2,y:Math.min(y(v),y(0)),width:size,height:Math.abs(y(v)-y(0)),
          rx:Math.min(4,size/5),fill,opacity:exhibit||i===selected?1:.55});
        if(exhibit&&i===selected&&v!==0)shape('line',{x1:x(i)-size/2,x2:x(i)+size/2,y1:y(v),y2:y(v),stroke:sky,'stroke-width':2});
      });
      if(exhibit)values.forEach((v,i)=>{
        const label=fmt(v);
        if(label.length*8+6<=step)shape('text',{class:'amount',x:x(i),y:y(v)+(v<0?-5:-7),'text-anchor':'middle'},label);
      });
    }else{
      const points=values.map((v,i)=>x(i)+','+y(v)).join(' ');
      if(exhibit){
        const base=y(Math.min(max,Math.max(min,0)));
        const fill=high<=0?ramp('area',series,series,0,.2):ramp('area',series,series,.14,0);
        shape('polygon',{points:x(0)+','+base+' '+points+' '+x(count-1)+','+base,fill});
      }
      shape('polyline',{points,fill:'none',stroke:series,'stroke-width':2.5,'stroke-linejoin':'round'});
      if(exhibit){
        // Reserve space for the end point and extremes before filling gaps.
        const occupied=[];
        const order=new Set([count-1,values.indexOf(low),values.indexOf(high),0,...values.keys()]);
        for(const i of order){
          const v=values[i];
          if(i<count-1&&v===values[i+1])continue;
          const label=b.finance&&b.unit==='%'?fmt(Number(v.toFixed(2)))+'%':fmt(v);
          const half=label.length*4+2,at=Math.min(width-half,Math.max(left+half,x(i)));
          if(at-half<left-1||occupied.some(([a,b])=>at+half+6>a&&at-half-6<b))continue;
          const trough=i<count-1&&v<values[i+1]&&(i===0||v<values[i-1]);
          const baseline=trough&&y(v)+16<bottom+8?y(v)+16:y(v)-11;
          shape('text',{class:'amount',x:at,y:baseline,'text-anchor':'middle'},label);
          occupied.push([at-half,at+half]);
        }
      }
      shape('line',{x1:x(selected),x2:x(selected),y1:top,y2:bottom,stroke:'var(--ru-dim)','stroke-dasharray':'3 4'});
      values.forEach((v,i)=>shape('circle',{cx:x(i),cy:y(v),r:i===selected?5:count>18?1.5:3,fill:exhibit&&i===selected?(series===sky?ink:sky):series}));
    }
    function point(event){
      const offset=event.clientX-graphic.getBoundingClientRect().left;
      const index=Math.round((offset-left)/step-(mode==='bar' ? 0.5 : 0));
      select(Math.min(count-1,Math.max(0,index)));
    }
    graphic.onpointermove=e=>{if(e.pointerType==='mouse')point(e)};
    graphic.onclick=point;
    graphic.replaceChildren(g);
  }
  function select(i){
    selected=i;slider.value=String(i);
    const value=b.finance?(b.unit==='%'?percent(values[i]):dollars.format(values[i])):fmt(values[i])+(b.unit||'');
    slider.setAttribute('aria-valuetext',labels[i]+' '+value);
    data.replaceChildren(el('span','',labels[i]),el('strong','',value));
    cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
  }
  function change(){
    sheet.hidden=mode!=='table';plot.hidden=!sheet.hidden;data.hidden=plot.hidden;
    controls.forEach((c,i)=>c.setAttribute('aria-pressed',String(mode===['bar','line','table'][i])));
    select(selected);
  }
  const watch=new ResizeObserver(draw);
  watch.observe(graphic);
  const themeWatch=new MutationObserver(draw);
  themeWatch.observe(root,{attributes:true,attributeFilter:['data-theme']});
  node.cleanup=()=>{
    cancelAnimationFrame(frame);
    watch.disconnect();
    themeWatch.disconnect();
    cleanups.delete(node.cleanup);
  };
  cleanups.add(node.cleanup);
  append(node,box('row apart',data,tabs),plot,sheet);
  change();
  return node;
}
function external(raw,label){
  let url;
  try{url=new URL(raw)}catch{return el('span','hint',label)}
  if(url.protocol!=='https:'||url.username||url.password)return el('span','hint',label);
  const link=el('a','',label+' ↗');
  link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
  const error=status();
  if(!embedded)link.addEventListener('click',async e=>{
    e.preventDefault();
    if(capabilities.openLinks){
      try{const r=await call('ui/open-link',{url:url.href});if(!r?.isError)return}catch{}
    }
    error.textContent=url.href;
  });
  return append(el('div'),link,error);
}
function photo(item){
  const img=el('img','photo');
  img.alt=item.title;
  if(/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/]+={0,2}$/i.test(item.image)) img.src=item.image;
  img.onerror=()=>img.replaceWith(el('p','hint',tr('無法顯示圖片','Image unavailable','无法显示图片')));
  return img;
}
function caption(item,source=false){
  const card=box(source?'stack':'tile');
  if(item.emphasis)card.classList.add('emphasis');
  if(item.image && !source)card.append(photo(item));
  card.append(el('span',item.value?'hint':'',item.title));
  if(item.value)card.append(el('strong','',item.value));
  if(item.detail)card.append(el('p','hint',item.detail));
  if(item.url){
    const info=el('details','sourceInfo');
    const name=new URL(item.url).hostname;
    info.append(el('summary','',name+' ↗'),el('p','hint',item.url));
    if(item.preview){
      info.append(el('div','sourceText',item.preview));
      let pinned=false;
      info.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')info.open=true});
      info.addEventListener('pointerleave',()=>{if(!pinned&&!info.matches(':focus-within'))info.open=false});
      info.querySelector('summary').onclick=e=>{e.preventDefault();pinned=!pinned;info.open=pinned};
    }
    info.append(external(item.url,tr('開啟原文','Open original','打开原文')));
    card.append(info);
  }
  return card;
}
function cards(b){
  return box('deck',...b.items.map(item=>caption(item)));
}
function sources(b){
  return box('stack',...b.items.map((it,i)=>box('source',el('span','badge',i+1),caption(it,true))));
}
// All coordinates refer to the original image, including while zoomed.
function gallery(b,demo=false){
  const frame=box('stack illustrations'),stage=box('stack'),actions=box('row'),notes=box('stack');
  const items=b.items;
  let mode=b.mode||'steps',pos=0,cut=50;
  const names={
    steps:tr('步驟','Steps','步骤'),split:tr('並排','Side by side','并排'),
    wipe:tr('滑動對照','Swipe','滑动对照'),layers:tr('圖層','Layers','图层')
  };
  const pager=navigatorRow(d=>{pos+=d;draw()});
  notes.setAttribute('aria-live','polite');
  const tabs=box('row viewModes');
  const number=i=>String(i+1).padStart(2,'0');
  function go(i){
    if(i<0||i>=items.length)return;
    pos=i;draw();
    actions.children[i]?.focus({preventScroll:true});
  }
  function timeline(){
    actions.classList.add('timeline');
    actions.setAttribute('role','group');
    actions.setAttribute('aria-label',names.steps);
    items.forEach((a,i)=>{
      const step=button('',()=>go(i),'milestone');
      step.append(el('span','ordinal',number(i)),el('span','stepName',a.title));
      step.title=a.title;
      step.setAttribute('aria-label',names.steps+' '+(i+1)+' / '+items.length+' · '+a.title);
      if(i===pos)step.setAttribute('aria-current','step');
      step.tabIndex=i===pos?0:-1;
      actions.append(step);
    });
    // Scroll only the strip, never the host conversation.
    requestAnimationFrame(()=>{
      const step=actions.children[pos];
      if(step&&actions.classList.contains('timeline')){
        actions.scrollLeft=step.offsetLeft+(step.offsetWidth-actions.clientWidth)/2;
      }
    });
  }
  if(items.length>1)for(const [key,label] of Object.entries(names)){
    if(items.length!==2 && ['split','wipe'].includes(key))continue;
    const tab=button(label,()=>{mode=key;draw()});
    tab.dataset.mode=key;tabs.append(tab);
  }
  // Preserve the selected point, zoom and pending host response across view changes.
  const figures=new Map();
  function figure(a){
    if(figures.has(a))return figures.get(a);
    const drafts=new Map();
    let point=-1;
    const img=photo(a),plane=box('plane',img),viewport=box('viewport',plane);
    const detail=status(),follow=box('stack');
    let focus='',scale=1;
    img.addEventListener('load',()=>{viewport.style.maxWidth=Math.round(510*img.naturalWidth/img.naturalHeight)+'px'});
    const zoom=button('',()=>resize(scale===1?2:1));
    function resize(factor){
      scale=factor;plane.style.width=(scale*100)+'%';
      zoom.textContent=scale===1?tr('放大','Zoom','放大'):tr('還原','Reset','还原');
      zoom.setAttribute('aria-pressed',String(scale>1));
    }
    resize(1);
    img.addEventListener('click',e=>{
      const r=img.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      zoom.click();
      if(a.points)layout();
      viewport.scrollLeft=img.offsetLeft+img.offsetWidth*x-viewport.clientWidth/2;
      viewport.scrollTop=img.offsetTop+img.offsetHeight*y-viewport.clientHeight/2;
    });
    const labels=box('row landmarks'),pins=[];
    detail.classList.add('reading');
    detail.id='point-note-'+(++uid);
    // Image coordinates stay independent of the margin labels, including at 2x.
    const leaders=document.createElementNS('http://www.w3.org/2000/svg','svg');
    leaders.classList.add('leaders');leaders.setAttribute('aria-hidden','true');
    plane.append(leaders);
    function layout(){
      const bounds=plane.getBoundingClientRect(),w=bounds.width;
      if(!w||!img.naturalWidth||!a.points?.length)return;
      const sides=[[],[]];
      a.points.forEach((p,i)=>sides[Number(p.x>=50)].push(i));
      const rows=Math.max(...sides.map(side=>side.length));
      const rail=w<360?34:Math.min(122,w*.21,Math.max(66,...a.points.map(p=>12+Array.from(p.label).reduce((n,c)=>n+(c.charCodeAt(0)>127?16:9),0))));
      plane.style.paddingInline=rail+'px';
      plane.style.minHeight=rows*36+'px';
      const rect=img.getBoundingClientRect(),h=plane.getBoundingClientRect().height;
      const gap=Math.min(46,h/rows);
      leaders.replaceChildren();
      sides.forEach((side,right)=>{
        let previous=-gap;
        side.sort((i,j)=>a.points[i].y-a.points[j].y).forEach((i,k)=>{
          const p=a.points[i],pin=pins[i][0];
          const x=rect.left-bounds.left+rect.width*p.x/100;
          const y=rect.top-bounds.top+rect.height*p.y/100;
          const preferred=rect.top-bounds.top+rect.height*(p.labelY??p.y)/100;
          const v=Math.max(18,previous+gap,Math.min(preferred,h-18-(side.length-k-1)*gap));
          previous=v;
          pin.style.top=v+'px';
          pin.style[right?'right':'left']='0';
          pin.style.textAlign=right?'left':'right';
          pin.style.width=rail+'px';
          pin.textContent=p.label;
          if(pin.scrollWidth>pin.clientWidth||rail<45)pin.textContent=number(i);
          const end=right?w-rail:rail;
          const elbow=end+(right?-1:1)*Math.max(0,Math.abs(end-x)-Math.abs(y-v));
          const line=document.createElementNS(leaders.namespaceURI,'polyline');
          line.setAttribute('points',[x,y,elbow,v,end,v].join(' '));
          leaders.append(line);
        });
      });
    }
    for(const [i,p] of (a.points||[]).entries()){
      const select=()=>{
        point=i;
        focus=p.label;
        follow.replaceChildren(...(drafts.has(i)?[drafts.get(i)]:[]));
        detail.replaceChildren(el('span','index',number(i)),box('explanation',el('strong','',p.label),el('p','',p.detail)));
        labels.scrollLeft=label.offsetLeft+(label.offsetWidth-labels.clientWidth)/2;
        for(const [j,pair] of pins.entries())for(const n of pair)n.setAttribute('aria-pressed',String(i===j));
        viewport.scrollLeft=img.offsetLeft+img.offsetWidth*p.x/100-viewport.clientWidth/2;
        viewport.scrollTop=img.offsetTop+img.offsetHeight*p.y/100-viewport.clientHeight/2;
      };
      const pin=button(number(i),select,'pin'),label=button('',select);
      label.append(el('span','ordinal',number(i)),el('span','stepName',p.label));
      for(const control of [pin,label]){
        control.setAttribute('aria-pressed','false');
        control.setAttribute('aria-controls',detail.id);
      }
      pin.setAttribute('aria-label',p.label);
      pins.push([pin,label]);plane.append(pin);labels.append(label);
    }
    if(pins.length){
      pins[0][0].click();
      const watcher=new ResizeObserver(layout);
      plane.classList.add('annotated');
      watcher.observe(plane);watcher.observe(img);cleanups.add(()=>watcher.disconnect());
    }
    if(pins.length===1)labels.hidden=true;
    const ask=button(tr('針對此圖追問','Ask about figure','针对此图追问'),()=>{
      const subject=[b.title,a.title,focus].filter(Boolean).join(' · ');
      const text=tr('請進一步解釋「'+subject+'」。','Explain “'+subject+'” in more detail.','请进一步解释「'+subject+'」。');
      if(!drafts.has(point))drafts.set(point,response({type:'editor',text,title:subject},demo));
      follow.replaceChildren(drafts.get(point));
      follow.querySelector('textarea').focus();
    });
    const panel=box('stack',viewport,labels,detail,caption(a,true),box('row',zoom,ask),follow);
    figures.set(a,panel);
    return panel;
  }
  function draw(){
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.mode===mode));
    stage.replaceChildren();actions.replaceChildren();notes.replaceChildren();
    actions.classList.remove('timeline');
    actions.removeAttribute('role');actions.removeAttribute('aria-label');
    pager.node.hidden=items.length<2||mode!=='steps';
    if(!pager.node.hidden)timeline();
    if(mode==='split'){
      stage.append(box('twins',...items.map(figure)));
    }else if(mode==='wipe'){
      const before=photo(items[0]),after=photo(items[1]),line=box('divider');
      const plane=box('plane wipe',after,before,line),slider=el('input');
      slider.type='range';slider.min=0;slider.max=100;slider.value=cut;
      slider.setAttribute('aria-label',names.wipe);
      function move(){
        cut=Number(slider.value);
        before.style.clipPath='inset(0 '+(100-cut)+'% 0 0)';
        line.style.left=cut+'%';
        slider.setAttribute('aria-valuetext',items[0].title+' '+cut+'%');
      }
      slider.oninput=move;move();
      const drag=e=>{
        const rect=plane.getBoundingClientRect();
        slider.value=Math.round((e.clientX-rect.left)*100/rect.width);move();
      };
      plane.onpointerdown=e=>{plane.setPointerCapture(e.pointerId);drag(e)};
      plane.onpointermove=e=>{if(plane.hasPointerCapture(e.pointerId))drag(e)};
      stage.append(box('row apart',...items.map(a=>el('strong','',a.title))),plane,slider);
      notes.append(...items.map(a=>caption(a,true)));
    }else{
      if(mode==='layers')items.forEach((a,i)=>{
        const pick=button(a.title,()=>{pos=i;draw();actions.children[i].focus()});
        pick.setAttribute('aria-pressed',String(i===pos));actions.append(pick);
      });
      pager.update(pos,items.length);stage.append(figure(items[pos]));
    }
  }
  frame.addEventListener('keydown',e=>{
    if(e.target.closest('.landmarks,.plane')){
      const area=e.target.closest('.landmarks,.plane');
      const list=[...area.querySelectorAll('button')],i=list.indexOf(e.target);
      if(i>=0&&['ArrowRight','ArrowLeft'].includes(e.key)){
        e.preventDefault();
        const next=list[i+(e.key==='ArrowRight'?1:-1)];
        if(next){next.focus({preventScroll:true});next.click()}
      }
      return;
    }
    if(mode!=='steps'||e.target.matches('textarea,input,select'))return;
    if(e.target.closest('.timeline')){
      const target={ArrowRight:pos+1,ArrowLeft:pos-1,Home:0,End:items.length-1}[e.key];
      if(Number.isInteger(target)){e.preventDefault();go(target)}
      return;
    }
    if(e.key==='ArrowRight'&&pos<items.length-1){pos++;draw()}
    if(e.key==='ArrowLeft'&&pos>0){pos--;draw()}
  });
  draw();
  return append(frame,tabs,actions,stage,notes,pager.node);
}
function coordinates(b){
  const boxMap=box('geo'),select=el('select'),note=box('stack');
  select.setAttribute('aria-label',tr('切換地點','Choose place','切换地点'));
  const lng=b.items.map(p=>p.lon),lat=b.items.map(p=>p.lat);
  const project=(vs,v)=>{const min=Math.min(...vs),max=Math.max(...vs);return min===max ? 0.5 : (v-min)/(max-min)};
  boxMap.append(el('small','','↑ N'));
  const pins=b.items.map((a,i)=>{
    const btn=button(i+1,()=>show(i),'pin');
    btn.style.left=(10+80*project(lng,a.lon))+'%';
    btn.style.top=(87-74*project(lat,a.lat))+'%';
    btn.setAttribute('aria-label',a.title);
    const opt=el('option','',(i+1)+' · '+a.title);opt.value=String(i);select.append(opt);
    boxMap.append(btn);return btn;
  });
  function show(i){
    select.value=String(i);
    pins.forEach((p,j)=>p.setAttribute('aria-pressed',String(i===j)));
    const a=b.items[i];
    const url='https://www.openstreetmap.org/?mlat='+a.lat+'&mlon='+a.lon;
    note.replaceChildren(el('small','',a.lat+', '+a.lon),external(url,tr('在 OpenStreetMap 開啟','Open in OpenStreetMap','在 OpenStreetMap 打开')));
    if(a.detail) note.prepend(el('p','',a.detail));
    if(a.url)note.append(external(a.url,new URL(a.url).hostname));
  }
  select.onchange=()=>show(Number(select.value));show(0);
  return box('stack',el('p','hint',tr('相對位置示意，非等比例地圖','Relative positions, not to scale','相对位置示意，非等比例地图')),boxMap,select,note);
}

function response(b,demo=false){
  const form=el('form','stack'),out=el('output'),report=status();
  form.autocomplete='off';
  const fields=box('fields');
  const values=[];
  if(b.type==='editor'){
    const input=el('textarea');
    input.rows=8;input.required=true;input.maxLength=16000;input.value=b.text;
    input.setAttribute('aria-label',b.title||tr('草稿','Draft'));
    fields.append(input);values.push(()=>input.value.trim());
  }else for(const f of b.fields){
    const check=f.type==='checkbox';
    const label=el('label',check?'check':'');
    const input=el(f.type==='choice'?'select':'input');
    const name=el('span','',f.label+(f.required?' *':''));
    input.required=!!f.required;
    if(f.options){
      const empty=el('option','',tr('請選擇','Choose…','请选择'));
      empty.value='';input.append(empty);
      f.options.forEach(value=>{const item=el('option','',value);item.value=value;input.append(item)});
    }else{
      input.type=f.type;
      if(f.type==='number')input.step='any';
      if(f.type==='text')input.maxLength=600;
    }
    if(check)label.append(input,name);else label.append(name,input);
    if(f.hint)label.append(el('small','hint',f.hint));
    fields.append(label);
    values.push(()=>f.label+' · '+(check?(input.checked?tr('是','Yes'):tr('否','No')):(input.value.trim()||'—')));
  }
  const review=el('button','primary',tr('預覽內容','Review','预览内容'));
  review.type='submit';
  const select=button(tr('選取文字','Select text','选取文字'),()=>{
    const r=document.createRange();r.selectNodeContents(out);
    const s=getSelection();s.removeAllRanges();s.addRange(r);
  });
  const canSend=()=>!demo && !embedded && !!capabilities.message?.text;
  const label=tr('送回這段對話','Send to chat','发送到当前对话');
  let pendingSend=false,sentText=null,uncertain=null;
  const send=button(label,async()=>{
    if(!canSend()||pendingSend||send.disabled||preview.hidden||!out.textContent)return;
    const text=out.textContent;
    pendingSend=send.disabled=true;
    try{
      const delivered=await call('ui/message',{role:'user',content:[{type:'text',text}]});
      if(delivered?.isError)throw Error();
      sentText=text;
      if(uncertain===text)uncertain=null;
    }catch(error){
      if(error.name==='TimeoutError')uncertain=text;
      else if(out.textContent===text)report.textContent=tr('宿主未接受訊息，可再試一次。','Host rejected the message. Try again.','宿主未接受消息，可重试。');
    }finally{
      pendingSend=false;
      if(!preview.hidden)update(out.textContent!==text);
    }
  },'primary');
  const preview=box('stack',out,box('row',select,send),report);
  function update(fresh){
    const text=out.textContent;
    send.hidden=!canSend();
    send.disabled=pendingSend||sentText===text;
    send.textContent=uncertain===text?tr('仍要重送','Resend anyway','仍要重发'):label;
    if(sentText===text)report.textContent=tr('已送回對話','Sent to chat','已发送到对话');
    else if(uncertain===text)report.textContent=tr('未確認送達，重送前請先查看對話。','Delivery unknown. Check the conversation before resending.','未确认送达，重发前请先查看对话。');
    else if(fresh)report.textContent=canSend()?tr('只有按下送出才會分享上方內容。','Only the text above will be sent.','仅在点击发送后分享以上内容。'):
      tr('內容只在本機顯示，可選取後貼回對話。','Local preview only. Copy the text into the conversation.','内容仅在本机显示，可选取后粘贴到对话。');
  }
  preview.hidden=true;
  form.addEventListener('input',()=>{preview.hidden=true;out.textContent='';report.textContent=''});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    out.textContent=values.map(f=>f()).join('\n');
    preview.hidden=false;update(true);
  });
  return append(form,fields,box('row',review,el('small','hint',tr('請勿填入密碼或金鑰','Keep passwords and keys out','请勿填写密码或密钥'))),preview);
}
const kinds={bar:graph,line:graph,table:paintTable,cards,gallery,form:response,editor:response,sources,map:coordinates};
let renderSpecial=()=>null,extraSamples=()=>[];
/* OPTIONAL_VIEWS */
// Keep the user's answer intact while they try a separate, local example.
function playground(){
  const panel=el('details','playground');
  const menu=box('choices'),stage=box('stage'),hint=status();
  const prompt=el('textarea'),copy=button(tr('複製提示詞','Copy prompt','复制提示词'),async()=>{
    const value=prompt.value;
    try{
      await navigator.clipboard.writeText(value);
      if(prompt.value===value)hint.textContent=tr('已複製','Copied','已复制');
    }catch{
      prompt.focus();prompt.select();
      hint.textContent=tr('請手動複製','Copy the selected text','请手动复制');
    }
  });
  prompt.className='sample-prompt';prompt.readOnly=true;prompt.rows=3;
  prompt.setAttribute('aria-label',tr('給 Agent 的提示詞','Agent prompt','给 Agent 的提示词'));
  const labels=[tr('週一','Mon','周一'),tr('週二','Tue','周二'),tr('週三','Wed','周三')];
  const values=[12,17,14],orders=tr('訂單','Orders','订单');
  const images=['MINT','DUSK'].map((title,i)=>({title,image:'data:image/png;base64,'+['iVBORw0KGgoAAAANSUhEUgAAAGAAAAA2CAIAAAC3LQuFAAAA7ElEQVR42u3WywkCQRBF0crC1EzArAzJpUEYgruZAUFBevrfTVX1hfsSOKsn99eTIgkEAAEEEEAAAQQQQAQQQAABBFBl2/tx1upAEZoJTOJDZ5yRuNEZZCSedLobXW5XcabTxehw+QZQ2EU1UKNOqVHQBaCEy7pAmS4rApXSrAJU5+IfqNHFLVAvF29A3V2cAI1zsf2kJ7hYBZpJoxroz2i+iwGg9gvjFkiDi0YgVS6KgHS6/ICO4ZIA+gRNAmi0lC2XGFBfKaMuWUAtUtZdyoDypdy4VAKdSflzaQVaJ4AAAggggAACCCCAKNgO7kY+V7jjP9YAAAAASUVORK5CYII=','iVBORw0KGgoAAAANSUhEUgAAAGAAAAA2CAIAAAC3LQuFAAAA6klEQVR42u3W3QkCMRBF4SnLQmzAkrYc3y1oO3AXBEXI5j9hZnLg3Aa+pyvv50aRBAKAAAIIIIAAAgggAggggAACqLb9ddnqQBGa8UziRGeYkfjRGWMkrnR6G91vD/Gm08PodPkGUNhFN1CjTqFR0AWghMu6QJkuKwKV0qwCVOfiH6jRxS1QLxdvQN1dnACNc7H9pCe4WAWaSaMb6N9ovosFoOYL4xZIg4tGIFUuioB0uvyAzuGSAPoETQJotJQtlxhQXymjLllALVLWXcqA8qXcuFQCXUn5c2kFWieAAAIIIIAAAggggCjYAYfoQ6HBfeAEAAAAAElFTkSuQmCC'][i]}));
  const samples=[
    [tr('長條圖','Bar chart','条形图'),{type:'bar',labels,values},tr('用長條圖比較週一至週三的訂單數 12、17、14。','Compare Mon–Wed orders (12, 17, 14) in a bar chart.','用条形图比较周一至周三的订单数 12、17、14。')],
    [tr('折線圖','Line chart','折线图'),{type:'line',labels,values},tr('用折線圖顯示三天的訂單趨勢 12、17、14。','Plot the three-day order trend (12, 17, 14) as a line.','用折线图显示三天的订单趋势 12、17、14。')],
    [tr('表格','Table','表格'),{type:'table',columns:[tr('日期','Day'),orders],rows:labels.map((day,i)=>[day,String(values[i])])},tr('將週一至週三的訂單數 12、17、14 做成可排序表格。','Make a sortable table of Mon–Wed orders (12, 17, 14).','将周一至周三的订单数 12、17、14 做成可排序表格。')],
    [tr('資訊卡','Cards','信息卡'),{type:'cards',items:labels.map((title,i)=>({title,value:String(values[i]),detail:orders}))},tr('用三張卡片顯示週一至週三的訂單數 12、17、14。','Show Mon–Wed orders (12, 17, 14) on three cards.','用三张卡片显示周一至周三的订单数 12、17、14。')],
    [tr('圖片輪播','Gallery','图片轮播'),{type:'gallery',items:images},tr('把我附上的兩張產品圖片做成輪播。','Build a gallery from my two attached product images.','把我附上的两张产品图片做成轮播。')],
    [tr('來源','Sources','来源'),{type:'sources',items:[{title:'RichUI',url:'https://github.com/Yamamoto789/richui-for-agents'},{title:'MCP',url:'https://modelcontextprotocol.io'}]},tr('用來源清單列出 RichUI 專案和 MCP 官網。','List the RichUI repository and MCP website as sources.','用来源清单列出 RichUI 项目和 MCP 官网。')],
    [tr('位置圖','Locations','位置图'),{type:'map',items:[{title:'A',lat:-33.86,lon:151.21},{title:'B',lat:-33.88,lon:151.23}]},tr('標出 A (-33.86,151.21) 和 B (-33.88,151.23) 的相對位置。','Plot A (-33.86,151.21) and B (-33.88,151.23).','标出 A (-33.86,151.21) 和 B (-33.88,151.23) 的相对位置。')],
    [tr('表單','Form','表单'),{type:'form',fields:[{type:'choice',label:tr('交貨日','Delivery day','交货日'),options:labels,required:true},{type:'text',label:tr('備註','Notes','备注')}]},tr('做一個交貨表單，可選週一至週三並填寫備註。','Make a delivery form with Mon–Wed choices and notes.','做一个交货表单，可选周一至周三并填写备注。')],
    ...extraSamples(),
    [tr('草稿','Draft'),{type:'editor',text:tr('週二有 17 筆訂單，是這三天最多的一天。','Tuesday led the three days with 17 orders.','周二有 17 笔订单，是这三天最多的一天。')},tr('把「週二有 17 筆訂單」放入可編輯草稿。','Create an editable draft saying Tuesday had 17 orders.','把「周二有 17 笔订单」放入可编辑草稿。')]
  ];
  const cache=new Map();
  function select(i){
    const [title,block,request]=samples[i];
    for(const [j,node] of [...menu.children].entries())node.setAttribute('aria-pressed',String(i===j));
    if(!cache.has(i))cache.set(i,kinds[block.type](block,true));
    stage.replaceChildren(cache.get(i));
    prompt.value='RichUI · '+request;
    hint.textContent='';
  }
  samples.forEach(([name],i)=>menu.append(button(name,()=>select(i))));
  panel.addEventListener('toggle',()=>{if(panel.open&&!cache.size)select(0)});
  return append(panel,el('summary','',tr('試用 '+samples.length+' 種元件','Try '+samples.length+' components','试用 '+samples.length+' 种组件')),
    box('stack',el('p','hint',tr('示範資料 · 不會修改原回答。可複製提示詞給 Agent。','Sample data · Your answer stays intact. Copy a prompt to try with your agent.','示例数据 · 不会修改原回答。可复制提示词给 Agent。')),
      menu,stage,prompt,box('row',copy,hint)));
}
/* READING_SUMMARY */
// Keep the interactive DOM alive while reading the original answer as text.
function reading(view){
  const original=[...root.children].slice(1);
  const plain=el('div','readingText');
  plain.hidden=true;
  const toggle=button('',()=>{
    const reading=plain.hidden;
    if(reading&&!plain.childElementCount){
      for(const line of summary(view,true).split('\n'))plain.append(el('p','',line));
    }
    for(const node of original)node.hidden=reading;
    plain.hidden=!reading;
    toggle.textContent=reading?tr('回到互動版','Interactive view','返回交互版'):label;
    ask.hidden=true;
  });
  const label=tr('純文字','Read as text','纯文本');
  toggle.textContent=label;
  const draft=box('stack quoteDraft');
  const ask=button(tr('引用追問','Ask about selection','引用追问'),()=>{
    const title=tr('引用追問','Ask about selection','引用追问');
    const text=view.title+'\n'+quote.split('\n').map(line=>'> '+line).join('\n')+'\n\n'+tr('請解釋這一段。','Please explain this passage.','请解释这一段。');
    const entry=box('stack',response({type:'editor',title,text}));
    const origin=selected;
    entry.prepend(box('row',el('strong','',title),button(tr('關閉','Close','关闭'),()=>{
      entry.remove();
      const node=origin.startContainer;
      const anchor=node.nodeType===3?node.parentElement:node;
      if(!anchor||!root.contains(anchor)||!origin.getClientRects().length)return toggle.focus();
      if(!anchor.hasAttribute('tabindex'))anchor.tabIndex=-1;
      anchor.focus({preventScroll:true});
      const selection=getSelection();
      selection.removeAllRanges();selection.addRange(origin);
      const rect=origin.getBoundingClientRect();
      window.scrollBy(0,rect.top+rect.height/2-innerHeight/2);
    })));
    draft.append(entry);
    ask.hidden=true;
    entry.querySelector('textarea').focus();
  },'quoteAction');
  let quote='',selected;
  ask.setAttribute('aria-keyshortcuts','Control+Enter Meta+Enter');
  ask.title='Ctrl / ⌘ + Enter';
  function shortcut(e){
    if(ask.hidden||ask.disabled||e.key!=='Enter'||!(e.ctrlKey||e.metaKey)||e.target.closest?.('form,input,textarea,select,[contenteditable]'))return;
    selection(e);
    if(!ask.hidden&&!ask.disabled){e.preventDefault();ask.click()}
  }
  document.addEventListener('keydown',shortcut);
  cleanups.add(()=>document.removeEventListener('keydown',shortcut));
  ask.hidden=true;
  const bar=box('row readingBar',toggle,el('small','',tr('選取文字即可追問','Select text to ask a question','选中文字即可追问')));
  root.firstElementChild.after(bar,draft,plain);
  root.append(ask);
  function selection(e){
    if(ask.contains(e.target)||draft.contains(e.target))return;
    ask.hidden=true;
    const s=getSelection();
    if(!s?.rangeCount||s.isCollapsed)return;
    const range=s.getRangeAt(0);
    const node=range.commonAncestorContainer;
    const block=(node.parentElement&&node.nodeType===3?node.parentElement:node).closest?.('header,section,.readingText,footer');
    if(!block||!root.contains(block)||block.closest('.playground,.quoteDraft'))return;
    if([...block.querySelectorAll('form')].some(f=>range.intersectsNode(f)))return;
    quote=s.toString().trim();
    if(!quote)return;
    selected=range.cloneRange();
    ask.hidden=false;
    ask.disabled=quote.length>4000;
    ask.textContent=ask.disabled?tr('請縮短選取範圍','Select a shorter passage','请缩短选区'):tr('引用追問','Ask about selection','引用追问');
    const rect=range.getBoundingClientRect();
    ask.style.top=(rect.bottom+window.scrollY+4)+'px';
    ask.style.left=Math.max(0,Math.min(rect.left,doc.clientWidth-ask.offsetWidth-6))+'px';
  }
  root.onpointerup=selection;
  root.onkeyup=e=>{if(e.key==='Escape')ask.hidden=true;else if(e.shiftKey||e.key==='Shift')selection(e)};
}
let reportHeight;
function reset(){
  root.onpointerup=root.onkeyup=reportHeight=null;
  cleanups.forEach(cleanup=>cleanup());
  cleanups.clear();
  root.replaceChildren();
}
function show(view){
  if(disposed)return;
  reset();
  try{
    lang=view.locale||'zh-Hant';
    doc.lang=lang;
    root.dataset.theme=resolveTheme(view);
    const top=el('header');
    if(view.eyebrow)top.append(el('small','eyebrow',view.eyebrow));
    top.append(el('h2','',view.title));
    if(view.description)top.append(el('p','hint',view.description));
    root.append(top,playground());
    for(const b of view.blocks){
      const part=el('section');
      part.dataset.kind=b.type;
      if(b.type==='cards'&&b.items.length<=3&&b.items.every(a=>a.value&&!a.image)){
        part.classList.add('metrics');
        part.style.setProperty('--columns',b.items.length);
      }
      if(b.title){
        const heading=el('h3');
        const fold=button(b.title,()=>{
          const content=part.lastElementChild;
          content.hidden=!content.hidden;
          fold.setAttribute('aria-expanded',String(!content.hidden));
        },'fold');
        fold.setAttribute('aria-expanded','true');
        heading.append(fold);part.append(heading);
      }
      if(!Object.hasOwn(kinds,b.type))throw Error();
      part.append(renderSpecial(b)??kinds[b.type](b));root.append(part);
    }
    if(view.footnote)root.append(el('footer','footnote',view.footnote));
    reading(view);
    if(!embedded){
      let last=-1;
      reportHeight=()=>{
        const cap=doc.dataset.mode==='inline'?Math.min(780,maxHeight):maxHeight;
        const height=Math.min(cap,Math.ceil(root.getBoundingClientRect().height)+2);
        if(last!==height){last=height;notify('ui/notifications/size-changed',{height})}
      };
      const observer=new ResizeObserver(reportHeight);
      observer.observe(root);cleanups.add(()=>observer.disconnect());
    }
  }catch{
    reset();root.append(el('p','hint',tr('無法顯示，請檢查輸入資料。','Unable to render. Check the input.','无法显示，请检查输入数据。')));
  }
}
function post(payload){
  if(!embedded && !disposed && parent!==window) parent.postMessage({jsonrpc:'2.0',...payload},'*');
}
function notify(method,params={}){post({method,params})}
function call(method,params){
  return new Promise((resolve,reject)=>{
    const id=++uid;
    const timer=setTimeout(()=>{pending.delete(id);reject(new DOMException('No host response','TimeoutError'))},12000);
    pending.set(id,msg=>{
      clearTimeout(timer);
      if(msg.error)reject(Error('Host rejected request'));else resolve(msg.result);
    });
    post({id,method,params});
  });
}
let maxHeight=Infinity;
function theme(ctx){
  const limit=ctx?.containerDimensions?.maxHeight;
  if(ctx&&Object.hasOwn(ctx,'containerDimensions'))maxHeight=Number.isFinite(limit)&&limit>0?limit:Infinity;
  if(ctx?.displayMode)doc.dataset.mode=ctx.displayMode;
  reportHeight?.();
  if(['light','dark'].includes(ctx?.theme))doc.style.colorScheme=ctx.theme;
  for(const [name,value] of Object.entries(ctx?.styles?.variables||{})){
    if(/^--color-(background-primary|text-(primary|info)|border-tertiary)$/.test(name)&&CSS.supports('color',value))doc.style.setProperty(name,value);
  }
}
async function connect(){
  root.append(el('p','hint','RichUI …'));
  let ready=false,initial=null;
  window.addEventListener('message',e=>{
    const m=e.data;
    if(disposed||e.source!==parent||m?.jsonrpc!=='2.0')return;
    if(!m.method && pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);return}
    if(m.method==='ui/resource-teardown'){
      post({id:m.id,result:{}});disposed=true;
      for(const finish of pending.values())finish({error:true});
      pending.clear();reset();return;
    }
    if(!ready)return;
    const p=m.params||{};
    if(m.method==='ui/notifications/host-context-changed')theme(p);
    if(m.method==='ui/notifications/tool-input')initial=p.arguments;
    if(m.method==='ui/notifications/tool-result'){
      if(p.isError){reset();root.append(el('p','hint',p.content?.[0]?.text||'Invalid data'));return}
      show(p.structuredContent?.view??initial);
    }
    if(m.method==='ui/notifications/tool-cancelled'){reset();root.append(el('p','hint',tr('已取消','Cancelled')))}
  });
  try{
    const result=await call('ui/initialize',{protocolVersion:'2026-01-26',appInfo:{name:'rich-ui',version:'2.1.0'},appCapabilities:{availableDisplayModes:['inline','fullscreen']}});
    doc.dataset.mode="inline";capabilities=result.hostCapabilities||{};theme(result.hostContext);ready=true;notify('ui/notifications/initialized');
  }catch{
    if(!disposed)root.replaceChildren(el('p','hint','RichUI · 無法連線，請參閱文字摘要。 / See text summary.'));
  }
}
if(embedded){
  if(getComputedStyle(doc).getPropertyValue('--background').trim())doc.setAttribute('data-embedded','');
  show(embedded);
}else connect();
})();
