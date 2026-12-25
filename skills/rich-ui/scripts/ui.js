(() => {
'use strict';
const root=document.getElementById('rich-ui');
const doc=document.documentElement;
const embedded=JSON.parse(document.getElementById('rich-data').textContent);
const observers=[];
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
function equity(b){
  const controls=box('row'),summary=box('deck'),plot=box('stack'),notes=el('p','hint');
  const node=box('stack equity',controls,summary,plot,notes);
  const n=b.values.length;
  let length=n,loss=false,observer;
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
      tile(tr('區間變動','Change','区间变动'),percent(change),change>0?'gain':change<0?'loss':''),
      tile(tr('最大回撤','Max drawdown'),percent(Math.min(...dd)),Math.min(...dd)<0?'loss':''));
    notes.textContent=labels[0]+' → '+labels.at(-1)+' · '+tr('回撤以所選區間內的前高計算。','Drawdown uses the running peak within this window.','回撤以所选区间内的前高计算。');
    options.forEach((x,i)=>x.setAttribute('aria-pressed',String(periods[i]===length)));
    modes.forEach((x,i)=>x.setAttribute('aria-pressed',String(!!i===loss)));
    if(observer){observer.disconnect();observers.splice(observers.indexOf(observer),1)}
    plot.replaceChildren(graph({type:'line',values:loss?dd:values,labels,unit:loss?'%':' USD',finance:true}));
    observer=observers.at(-1);
  }
  draw();return node;
}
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
    const axisLabel=n=>Math.abs(n)>0 && Math.abs(n)<.001 ? n.toExponential(1) : axis.format(n);
    const left=Math.max(36,...ticks.map(v=>axisLabel(v).length*8+14));
    const right=width-15,top=12,bottom=179,step=(right-left)/(mode==='bar'?count:Math.max(1,count-1));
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
      values.forEach((v,i)=>shape('rect',{x:x(i)-size/2,y:Math.min(y(v),y(0)),width:size,height:Math.abs(y(v)-y(0)),
        rx:Math.min(4,size/5),fill:'var(--ru-hue)',opacity:i===selected?1:.55}));
    }else{
      shape('polyline',{points:values.map((v,i)=>x(i)+','+y(v)).join(' '),fill:'none',stroke:'var(--ru-hue)','stroke-width':2.5,'stroke-linejoin':'round'});
      shape('line',{x1:x(selected),x2:x(selected),y1:top,y2:bottom,stroke:'var(--ru-dim)','stroke-dasharray':'3 4'});
      values.forEach((v,i)=>shape('circle',{cx:x(i),cy:y(v),r:i===selected?5:count>18?1.5:3,fill:'var(--ru-hue)'}));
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
  watch.observe(graphic);observers.push(watch);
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
  if(item.image && !source)card.append(photo(item));
  card.append(el('span',item.value?'hint':'',item.title));
  if(item.value)card.append(el('strong','',item.value));
  if(item.detail)card.append(el('p','hint',item.detail));
  if(item.url)card.append(external(item.url,new URL(item.url).hostname));
  return card;
}
function cards(b){
  return box('deck',...b.items.map(item=>caption(item)));
}
function sources(b){
  return box('',...b.items.map((it,i)=>box('source',el('span','badge',i+1),caption(it,true))));
}
function gallery(b){
  const frame=box('stack'),note=box('stack');
  let pos=0;
  const pager=navigatorRow(d=>{pos+=d;draw()});
  const slide=box('');
  note.setAttribute('aria-live','polite');
  pager.node.hidden=b.items.length===1;
  function draw(){
    const a=b.items[pos];
    slide.replaceChildren(photo(a));note.replaceChildren(caption(a,true));
    pager.update(pos,b.items.length);
  }
  frame.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight' && pos<b.items.length-1){pos++;draw()}
    if(e.key==='ArrowLeft' && pos>0){pos--;draw()}
  });
  draw();
  return append(frame,slide,box('row apart',note,pager.node));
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
  let sentText=null;
  const send=button(tr('送回這段對話','Send to chat','发送到当前对话'),async()=>{
    if(!canSend()||send.disabled||preview.hidden||!out.textContent)return;
    send.disabled=true;
    const text=out.textContent;
    sentText=text;
    try{
      const delivered=await call('ui/message',{role:'user',content:[{type:'text',text}]});
      if(delivered?.isError)throw Error();
      if(out.textContent===text)report.textContent=tr('已送回對話','Sent to chat','已发送到对话');
    }catch{
      if(out.textContent===text)report.textContent=tr('無法確認傳送結果，請先查看對話。','Check the conversation before retrying.','无法确认发送结果，请先查看对话。');
    }
  },'primary');
  const canSend=()=>!demo && !embedded && !!capabilities.message?.text;
  const preview=box('stack',out,box('row',select,send),report);
  preview.hidden=true;
  form.addEventListener('input',()=>{preview.hidden=true;out.textContent='';report.textContent=''});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    out.textContent=values.map(f=>f()).join('\n');
    if(!preview.hidden && sentText===out.textContent)return;
    preview.hidden=false;send.hidden=!canSend();send.disabled=sentText===out.textContent;
    if(send.disabled){
      report.textContent=tr('已嘗試傳送相同內容，請先查看對話。','Already submitted. Check the conversation.','已尝试发送相同内容，请先查看对话。');
      return;
    }
    report.textContent=canSend()?tr('只有按下送出才會分享上方內容。','Only the text above will be sent.','仅在点击发送后分享以上内容。'):
      tr('內容只在本機顯示，可選取後貼回對話。','Local preview only. Copy the text into the conversation.','内容仅在本机显示，可选取后粘贴到对话。');
  });
  return append(form,fields,box('row',review,el('small','hint',tr('請勿填入密碼或金鑰','Keep passwords and keys out','请勿填写密码或密钥'))),preview);
}
function decision({criteria,options}){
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
      if(o.source||o.detail)card.append(el('small','',[o.source,o.detail].filter(Boolean).join(' · ')));
      if(o.url)card.append(external(o.url,new URL(o.url).hostname));
      results.append(card);
    });
    const shortlist=rows.filter(({o})=>saved.has(o));
    if(shortlist.length>=2){
      const compare=el('details');
      compare.open=only.checked;
      compare.append(el('summary','',tr('比較收藏','Compare saved','比较收藏')+' ('+shortlist.length+')'),
        paintTable({columns:[tr('方案','Choice'),...criteria.map(c=>c.label)],rows:shortlist.map(({o})=>[o.title,...o.metrics.map(String)])}));
      results.prepend(compare);
    }
    const places=rows.map(r=>r.o).filter(o=>o.lat!==undefined);
    if(places.length)results.append(coordinates({items:places}));
  }
  sort.onchange=source.onchange=only.onchange=draw;
  draw();
  return box('stack decision',box('row sorters',sort,source),panel,
    box('row apart',append(el('label','check'),only,tr('只看收藏','Saved only')),notice,reset),results);
}
const kinds={decision,bar:graph,line:graph,table:paintTable,cards,gallery,form:response,editor:response,sources,map:coordinates};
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
  prompt.readOnly=true;prompt.rows=3;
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
    [tr('決策','Decision','决策'),{type:'decision',criteria:[{label:'USD',direction:'min'},{label:'km',direction:'min'},{label:'★',direction:'max'}],options:[{title:'Harbour',metrics:[280,1.8,8.7]},{title:'Central',metrics:[326,0.2,8.9]},{title:'Garden',metrics:[304,0.7,9.2]}]},tr('比較三間飯店的含稅總價、距離與評分。','Compare three hotels by USD total, distance and rating.','比较三家酒店的含税总价、距离与评分。')],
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
  return append(panel,el('summary','',tr('試用 10 種元件','Try 10 components','试用 10 种组件')),
    box('stack',el('p','hint',tr('示範資料 · 不會修改原回答。可複製提示詞給 Agent。','Sample data · Your answer stays intact. Copy a prompt to try with your agent.','示例数据 · 不会修改原回答。可复制提示词给 Agent。')),
      menu,stage,prompt,box('row',copy,hint)));
}
function reset(){observers.splice(0).forEach(o=>o.disconnect());root.replaceChildren()}
function show(view){
  if(disposed)return;
  reset();
  try{
    lang=view.locale||'zh-Hant';
    doc.lang=lang;
    const top=el('header');
    top.append(el('h2','',view.title));
    if(view.description)top.append(el('p','hint',view.description));
    root.append(top,playground());
    for(const b of view.blocks){
      const part=el('section');
      if(b.title)part.append(el('h3','',b.title));
      if(!Object.hasOwn(kinds,b.type))throw Error();
      part.append(b.equity?equity(b):kinds[b.type](b));root.append(part);
    }
    if(!embedded){
      let last=-1;
      const observer=new ResizeObserver(()=>{
        const cap=doc.dataset.mode==='inline'?Math.min(780,maxHeight):maxHeight;
        const height=Math.min(cap,Math.ceil(root.getBoundingClientRect().height)+2);
        if(last!==height){last=height;notify('ui/notifications/size-changed',{height})}
      });
      observer.observe(root);observers.push(observer);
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
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('No host response'))},12000);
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
  if(Number.isFinite(limit)&&limit>0)maxHeight=limit;
  if(ctx?.displayMode)doc.dataset.mode=ctx.displayMode;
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
      post({id:m.id,result:{}});disposed=true;reset();return;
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
    const result=await call('ui/initialize',{protocolVersion:'2026-01-26',appInfo:{name:'rich-ui',version:'1.5.0'},appCapabilities:{availableDisplayModes:['inline','fullscreen']}});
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
