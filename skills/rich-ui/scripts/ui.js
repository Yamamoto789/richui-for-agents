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
      row.forEach((value,i)=>tr.append(el('td',numeric[i]?'numeric':'',value)));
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
    const chartLabels=labels.map(label=>Array.from(label).length>5?Array.from(label).slice(0,4).join('')+'…':label);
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
    const value=fmt(values[i])+(b.unit||'');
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

function response(b){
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
  const canSend=()=>!embedded && !!capabilities.message?.text;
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
const kinds={bar:graph,line:graph,table:paintTable,cards,gallery,form:response,editor:response,sources,map:coordinates};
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
    root.append(top);
    for(const b of view.blocks){
      const part=el('section');
      if(b.title)part.append(el('h3','',b.title));
      if(!Object.hasOwn(kinds,b.type))throw Error();
      part.append(kinds[b.type](b));root.append(part);
    }
    if(!embedded){
      let last=-1;
      const observer=new ResizeObserver(()=>{
        const height=Math.ceil(root.getBoundingClientRect().height)+2;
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
function theme(ctx){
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
    const result=await call('ui/initialize',{protocolVersion:'2026-01-26',appInfo:{name:'rich-ui',version:'1.0.0'},appCapabilities:{availableDisplayModes:['inline','fullscreen']}});
    capabilities=result.hostCapabilities||{};theme(result.hostContext);ready=true;notify('ui/notifications/initialized');
  }catch{
    if(!disposed)root.replaceChildren(el('p','hint','RichUI · 無法連線，請參閱文字摘要。 / See text summary.'));
  }
}
if(embedded){
  if(getComputedStyle(doc).getPropertyValue('--background').trim())doc.setAttribute('data-embedded','');
  show(embedded);
}else connect();
})();
