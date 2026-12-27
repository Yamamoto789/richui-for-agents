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
// Each history belongs to one component. Keep editing and network actions out of replay.
function revisionControls(read,apply,describe){
  const entries=[],bar=box('row revisions'),comparison=box('versionGrid');
  let cursor=-1,replaying=false,prior=null,lastTime=0;
  const undo=button(tr('撤銷','Undo','撤销'),()=>go(cursor-1));
  const redo=button(tr('重做','Redo'),()=>go(cursor+1));
  const compare=button(tr('對照版本','Compare versions','对照版本'),()=>{
    comparison.hidden=!comparison.hidden;
    refresh();
  });
  comparison.hidden=true;
  bar.append(undo,redo,compare);
  function refresh(){
    bar.hidden=entries.length<2;
    undo.disabled=cursor<1;redo.disabled=cursor===entries.length-1;
    compare.setAttribute('aria-expanded',String(!comparison.hidden));
    if(comparison.hidden)return;
    const ids=[...new Set([0,Math.max(0,cursor-1),cursor,entries.length-1])];
    comparison.replaceChildren(...ids.map(i=>{
      const label=(i===0?tr('原始','Original'):tr('版本','Version')+' '+i)+(i===cursor?tr(' · 目前',' · Current',' · 当前'):'');
      const choose=button(label,()=>go(i));
      choose.disabled=i===cursor;
      return box('stack',choose,el('div','versionText',entries[i].text));
    }));
  }
  function go(i){
    if(!entries[i])return;
    prior=null;replaying=true;
    try{apply(entries[i].data);cursor=i}finally{replaying=false}
    refresh();
  }
  function record(){
    if(replaying)return;
    const data=read(),key=JSON.stringify(data);
    if(entries[cursor]?.key===key)return;
    const now=Date.now(),target=document.activeElement;
    const merge=cursor>0&&cursor===entries.length-1&&target===prior&&target?.matches('input:not([type=checkbox])')&&now-lastTime<500;
    prior=target;lastTime=now;
    entries.splice(cursor+1);
    if(merge)entries.pop();
    entries.push({key,data,text:describe()});
    if(entries.length>31)entries.splice(1,1);
    cursor=entries.length-1;refresh();
  }
  return {node:box('stack',bar,comparison),record};
}
// Turn the current selection into an editable draft. Nothing is sent from here.
function followup(b,compose,demo){
  const drafts=box('stack contextDrafts'),open=new Map();
  const ask=button(tr('針對選取內容追問','Ask about selection','针对选取内容追问'),()=>{
    const title=[demo?'':root.querySelector(':scope > header h2')?.textContent,b.title].filter(Boolean).join(' · ');
    const text=[title,...compose()].filter(v=>v!=null).join('\n').trim();
    // The same selection returns to its draft, so edits are never overwritten.
    if(!open.has(text)){
      const entry=box('stack',response({type:'editor',title:title||ask.textContent,text},demo));
      entry.prepend(button(tr('關閉','Close','关闭'),()=>{
        entry.remove();open.delete(text);
        (ask.disabled||ask.hidden?drafts.parentElement.querySelector('summary,input'):ask).focus();
      }));
      open.set(text,entry);drafts.prepend(entry);
    }
    open.get(text).querySelector('textarea').focus();
  });
  if(!demo)ask.selectionText=()=>[b.title,...compose()].filter(v=>v!=null).join('\n');
  return {ask,drafts};
}
// State lives in two native selects. Reading never rewrites them, so history can restore either first.
function rangePicker(b,{describe,point,question,context=()=>null},demo){
  const {labels}=b,panel=el('details','context'),report=status();
  const [from,to]=[tr('起點','From','起点'),tr('終點','To','终点')].map((name,i)=>{
    const s=el('select'),empty=el('option','',name+' …');
    s.setAttribute('aria-label',name);
    empty.value='';s.append(empty);
    labels.forEach((label,j)=>{const o=el('option','',label);o.value=String(j);s.append(o)});
    if(!demo)s.dataset.context=i?'range-to':'range-from';
    s.oninput=s.onchange=()=>range.refresh();
    return s;
  });
  const heading=([a,z])=>labels[a]+(a===z?'':' → '+labels[z])+' ('+(z-a+1)+' / '+labels.length+')';
  const {ask,drafts}=followup(b,()=>{
    const [a,z]=range.bounds();
    return [context(),tr('選取區間 ','Selected range: ','选取区间 ')+heading([a,z]),describe(a,z),'',
      ...labels.slice(a,z+1).map((label,i)=>label+' · '+point(a+i)),'',question()];
  },demo);
  const clear=button(tr('清除','Clear','清除'),()=>{range.set();range.commit();panel.querySelector('summary').focus()});
  let active=false;
  const range={
    node:box('stack',panel,drafts),paint(){},first:0,
    // Indices refer to all labels. Points before the displayed window are left out.
    bounds(){
      if(!from.value&&!to.value)return null;
      const a=Number(from.value||0),z=Number(to.value||labels.length-1);
      const low=Math.max(range.first,Math.min(a,z)),high=Math.max(a,z);
      return low<=high?[low,high]:null;
    },
    set(a='',z=a){
      range.restore(a===''?['','']:[Math.min(a,z),Math.max(a,z)]);
    },
    values:()=>[from.value,to.value],
    restore([a,z]){from.value=String(a);to.value=String(z);range.refresh()},
    commit(){to.dispatchEvent(new Event('change',{bubbles:true}))},
    refresh(){
      const current=range.bounds(),filled=!!(from.value||to.value);
      for(const s of [from,to])[...s.options].forEach((o,i)=>{o.disabled=i>0&&i-1<range.first});
      ask.disabled=!current;clear.disabled=!filled;
      report.textContent=current?heading(current)+' · '+describe(...current):
        filled?tr('選取的區間不在目前顯示的期間','The selected range is outside the displayed period','选取的区间不在当前显示的期间'):
        tr('也可在圖上橫向拖曳','Or drag across the chart','也可在图上横向拖动');
      if(filled&&!active)panel.open=true;
      active=filled;
      range.paint();
    }
  };
  panel.append(el('summary','',tr('選取區間追問','Ask about a range','选取区间追问')),
    box('stack',box('row ends',from,el('span','hint','→'),to),report,box('row',ask,clear)));
  range.refresh();
  return range;
}
function paintTable(b,demo=false){
  const node=box('stack'),wrap=box('scroll'),table=el('table'),header=el('tr'),body=el('tbody');
  const input=el('input'),report=status(),limit=8;
  const order=new Intl.Collator(lang,{numeric:true,sensitivity:'base'});
  // Missing values sort last in both directions. Do not mix amounts and percentages.
  const blank=v=>/^(?:|[-—–]|n\/a|null)$/i.test(v.trim());
  const number=v=>Number(v.trim().replace(/^\((.*)\)$/,'-$1').replace(/[$,%]/g,''));
  const numeric=b.columns.map((_,i)=>{
    const cells=b.rows.map(r=>r[i].trim()).filter(v=>!blank(v));
    return cells.length&&cells.every(v=>v.endsWith('%')===cells[0].endsWith('%')&&
      /^[+-]?\$?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i.test(v.replace(/^\((.*)\)$/,'-$1'))&&Number.isFinite(number(v)));
  });
  let sort=-1,dir=1,page=0,matches=[],visible=[];
  const pager=navigatorRow(d=>{page+=d;draw()});
  // Only standalone tables take selections. Chart data and shortlists have their own context.
  const selectable=b.type==='table',picked=new Set();
  const scope=el('select');
  scope.setAttribute('aria-label',tr('追問範圍','Follow-up scope','追问范围'));
  scope.add(new Option(tr('所有已選列','All selected','所有已选行'),'all'));
  scope.add(new Option(tr('符合篩選的已選列','Selected matches','符合筛选的已选行'),'matches'));
  scope.onchange=()=>mark();
  const all=el('input'),chosen=el('input'),picks=status();
  const display=(value,i)=>{
    const format=b.formats?.[i],v=Number(value);
    return format==='changePct'?percent(v):format==='changeUSD'?
      (v<0?'('+dollars.format(-v)+')':(v>0?'+':'')+dollars.format(v)):
      format==='usd'?dollars.format(v):value;
  };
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
  function arrange(rows){
    if(sort>=0)rows.sort((a,c)=>{
      const x=a[sort],y=c[sort];
      if(blank(x)||blank(y))return blank(x)-blank(y);
      return dir*(numeric[sort]?number(x)-number(y):order.compare(x,y));
    });
    return rows;
  }
  const {ask,drafts}=followup(b,()=>{
    const query=input.value.trim().slice(0,120),plain=v=>v.replace(/\s+/g,' ').trim();
    const rows=arrange([...picked].filter(r=>scope.value==='all'||matches.includes(r))),lines=[];
    let size=0;
    // Leave room in the editor. State any omission in the draft.
    for(const row of rows){
      const line=(matches.includes(row)?'':tr('[篩選外] ','[Outside filter] ','[筛选外] '))+row.map((v,i)=>plain(display(v,i))||'—').join(' | ');
      if(lines.length&&size+line.length>12000)break;
      size+=line.length+1;lines.push(line);
    }
    const rest=rows.length-lines.length;
    return [tr('已選 '+rows.length+' 列，全表 '+b.rows.length+' 列',rows.length+' of '+b.rows.length+' rows selected','已选 '+rows.length+' 行，全表 '+b.rows.length+' 行'),
      query?tr('目前篩選 ','Current filter: ','当前筛选 ')+query:null,
      sort>=0?tr('排序 ','Sorted by ','排序 ')+b.columns[sort]+(dir>0?' ↑':' ↓'):null,'',
      b.columns.map(plain).join(' | '),...lines,
      rest?tr('另有 '+rest+' 列因篇幅未列出',rest+' more selected rows omitted for length','另有 '+rest+' 行因篇幅未列出'):null,'',
      tr('請分析這些資料列的差異與重點。','Explain the key differences between these rows.','请分析这些数据行的差异与重点。')];
  },demo);
  const clear=button(tr('清除','Clear','清除'),()=>{picked.clear();commit();input.focus()});
  // One control holds the selection across pages, sorting and filters.
  chosen.type='hidden';
  if(selectable&&!demo)chosen.dataset.context='rows';
  chosen.oninput=chosen.onchange=()=>{
    picked.clear();
    for(const i of chosen.value.split(','))if(i!==''&&b.rows[i])picked.add(b.rows[i]);
    mark();
  };
  function commit(){
    chosen.value=b.rows.flatMap((row,i)=>picked.has(row)?[i]:[]).join(',');
    chosen.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function choose(rows,on){
    for(const row of rows)if(on)picked.add(row);else picked.delete(row);
    commit();
  }
  all.type='checkbox';
  all.onchange=()=>choose(matches,all.checked);
  // Update boxes in place so keyboard focus stays on the row.
  function mark(){
    if(!selectable)return;
    for(const {row,line,check} of visible){
      check.checked=picked.has(row);line.classList.toggle('picked',check.checked);
    }
    const shown=matches.filter(row=>picked.has(row)).length,away=picked.size-shown;
    all.checked=shown>0&&shown===matches.length;
    all.indeterminate=shown>0&&!all.checked;
    all.disabled=!matches.length;
    all.setAttribute('aria-label',tr('選取符合的 '+matches.length+' 列','Select all '+matches.length+' matching rows','选取符合的 '+matches.length+' 行'));
    all.title=all.getAttribute('aria-label');
    scope.hidden=!away;
    if(!away)scope.value='all';
    ask.disabled=scope.value==='matches'&&!shown;
    ask.hidden=clear.hidden=!picked.size;
    picks.textContent=picked.size?tr('已選 '+picked.size+' 列',picked.size+' selected','已选 '+picked.size+' 行')+
      (away?tr('，其中 '+away+' 列不在篩選結果',' · '+away+' outside the filter','，其中 '+away+' 行不在筛选结果'):''):
      tr('勾選資料列即可追問','Select rows to ask about them','勾选数据行即可追问');
  }
  function draw(){
    const query=input.value.trim().toLowerCase();
    const rows=b.rows.filter(row=>row.some((c,i)=>c.toLowerCase().includes(query)||display(c,i).toLowerCase().includes(query)));
    headers.forEach(({th,control},i)=>{
      th.setAttribute('aria-sort',i!==sort?'none':dir>0?'ascending':'descending');
      control.textContent=b.columns[i]+(i!==sort?' ↕':dir>0?' ↑':' ↓');
    });
    matches=arrange(rows);visible=[];
    const start=page*limit;
    body.replaceChildren();
    for(const row of rows.slice(start,start+limit)){
      const line=el('tr');
      if(selectable){
        const check=el('input');
        check.type='checkbox';
        check.setAttribute('aria-label',tr('選取 ','Select ','选取 ')+(row.find(v=>v.trim())||b.rows.indexOf(row)+1));
        check.onchange=()=>choose([row],check.checked);
        line.append(append(el('td','pick'),append(el('label'),check)));
        visible.push({row,line,check});
      }
      row.forEach((value,i)=>{
        const format=b.formats?.[i],v=Number(value);
        const delta=format==='changeUSD'||format==='changePct';
        const sign=delta&&v!==0?(v>0?' gain':' loss'):'';
        line.append(el('td',(numeric[i]?'numeric':'')+sign,display(value,i)));
      });
      body.append(line);
    }
    mark();
    report.textContent=rows.length? (start+1)+'–'+Math.min(rows.length,start+limit)+' / '+rows.length :tr('找不到符合的資料','No matches','没有匹配结果');
    pager.node.hidden=rows.length<=limit;
    pager.update(page,Math.max(1,Math.ceil(rows.length/limit)));
  }
  append(wrap,append(table,append(el('thead'),header),body));
  append(node,input,wrap,box('row apart',report,pager.node));
  if(selectable){
    const th=el('th','pick');
    th.scope='col';
    header.prepend(append(th,append(el('label'),all)));
    append(node,box('row context',picks,scope,ask,clear,chosen),drafts);
  }
  draw();
  if(selectable&&!demo){
    const history=revisionControls(()=>({sort,dir,page,filter:input.value,rows:chosen.value}),state=>{
      ({sort,dir,page}=state);input.value=state.filter;chosen.value=state.rows;chosen.onchange();draw();
    },()=>[input.value,sort<0?'':b.columns[sort]+(dir>0?' ↑':' ↓'),report.textContent,picks.textContent,
      ...[...picked].slice(0,5).map(row=>row.join(' · '))].filter(Boolean).join('\n'));
    node.append(history.node);
    history.record();
    chosen.addEventListener('change',history.record);
    input.addEventListener('input',history.record);
    header.addEventListener('click',history.record);
    pager.node.addEventListener('click',history.record);
  }
  return node;
}
function graph(b,demo=false){
  const node=box('stack'),graphic=box('chart'),data=box('data'),tabs=box('group'),slider=el('input','index');
  const labels=b.labels,values=b.values,count=labels.length;
  const fmt=(v)=>Number(v.toPrecision(12)).toLocaleString(lang,{maximumSignificantDigits:10});
  const axis=new Intl.NumberFormat(lang,{notation:'compact',maximumSignificantDigits:3});
  const sheet=paintTable({columns:[tr('項目','Item','项目'),b.unit||tr('數值','Value','数值')],rows:values.map((v,i)=>[labels[i],String(v)])});
  sheet.hidden=true;
  let mode=b.type,selected=b.type==='bar'?values.indexOf(Math.max(...values)):count-1,frame=0;
  const amount=v=>fmt(v)+(b.unit||'');
  // Finance views pass their own range, which outlives this chart.
  const range=b.range||(count>1?rangePicker(b,{
    point:i=>amount(values[i]),
    describe(a,z){
      const part=values.slice(a,z+1);
      return (b.type==='line'&&z>a?amount(values[a])+' → '+amount(values[z])+' · ':'')+
        tr('最低 ','Min ')+amount(Math.min(...part))+' · '+tr('最高 ','Max ')+amount(Math.max(...part));
    },
    question:()=>b.type==='line'?tr('請分析這段區間的變化，並區分資料顯示的事實與推測。','Explain how the values change over this range. Separate what the data shows from inference.','请分析这段区间的变化，并区分数据显示的事实与推测。'):
      tr('請比較這幾項的差異，並區分資料顯示的事實與推測。','Compare these items. Separate what the data shows from inference.','请比较这几项的差异，并区分数据显示的事实与推测。')
  },demo):null);
  let drag=null;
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
    const fullAxis=root.dataset.theme==='consulting'&&Math.max(Math.abs(min),Math.abs(max))<1e6;
    const axisLabel=n=>{
      if(b.finance)return fmt(n)+(b.unit==='%'?'%':'');
      if(n!==0&&Math.abs(n)<.001)return n.toExponential(1);
      return fullAxis?fmt(n):axis.format(n);
    };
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
    const span=range?.bounds()?.map(i=>i-range.first);
    if(span){
      const pad=mode==='bar'?step/2:Math.min(6,step/2),[x1,x2]=[x(span[0])-pad,x(span[1])+pad];
      shape('rect',{class:'range',x:x1,y:top,width:x2-x1,height:bottom-top});
      for(const edge of [x1,x2])shape('line',{class:'edge',x1:edge,x2:edge,y1:top,y2:bottom});
    }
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
          const stops=['var(--rank1)','var(--rank2)','var(--rank3)','var(--rank4)','var(--rank5)'];
          const slot=Math.min(3,Math.floor(weight/25));
          const tone='color-mix(in srgb,'+stops[slot+1]+' '+((weight-slot*25)*4)+'%, '+stops[slot]+')';
          fill=ramp(i,tone,'color-mix(in srgb,'+tone+' 95%,var(--ru-bg))');
        }
        shape('rect',{x:x(i)-size/2,y:Math.min(y(v),y(0)),width:size,height:Math.abs(y(v)-y(0)),
          rx:Math.min(4,size/5),fill,opacity:exhibit||i===selected?1:.55});
        if(exhibit&&i===selected&&v!==0)shape('line',{class:'selectionBand',x1:x(i)-size/2,x2:x(i)+size/2,y1:y(v),y2:y(v),stroke:sky,'stroke-width':2});
      });
      if(exhibit)values.forEach((v,i)=>{
        const label=fmt(v);
        const size=Math.min(13,Math.floor((step-3)/(label.length*.6)));
        if(size>=10){
          const text=shape('text',{class:'amount',x:x(i),y:y(v)+(v<0?-5:-7),'text-anchor':'middle'},label);
          text.style.fontSize=size+'px';
        }
      });
    }else{
      const points=values.map((v,i)=>x(i)+','+y(v)).join(' ');
      if(exhibit){
        const base=y(Math.min(max,Math.max(min,0)));
        const fill=high<=0?ramp('area',series,series,0,.2):ramp('area',sky,sky,.12,0);
        shape('polygon',{points:x(0)+','+base+' '+points+' '+x(count-1)+','+base,fill});
      }
      shape('polyline',{points,fill:'none',stroke:series,'stroke-width':2.5,'stroke-linejoin':'round'});
      if(exhibit){
        // Reserve space for the end point and extremes before filling gaps.
        const occupied=[];
        const order=new Set([values.indexOf(high),values.indexOf(low),selected,0,count-1]);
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
      values.forEach((v,i)=>shape('circle',{cx:x(i),cy:y(v),r:i===selected?5:exhibit?2:count>18?1.5:3,fill:exhibit&&i===selected?(series===sky?ink:sky):series}));
    }
    function point(event){
      const offset=event.clientX-graphic.getBoundingClientRect().left;
      const index=Math.round((offset-left)/step-(mode==='bar' ? 0.5 : 0));
      return Math.min(count-1,Math.max(0,index));
    }
    graphic.onpointerdown=e=>{
      if(!range||e.button||!e.isPrimary)return;
      // Redrawing replaces the SVG, so the stable container owns the drag.
      graphic.setPointerCapture(e.pointerId);
      drag={start:point(e),x:e.clientX,moved:false,before:range.values()};
    };
    graphic.onpointermove=e=>{
      const i=point(e);
      if(drag&&(drag.moved||Math.abs(e.clientX-drag.x)>5&&i!==drag.start)){
        drag.moved=true;
        range.set(range.first+drag.start,range.first+i);
      }
      if(e.pointerType==='mouse'||drag?.moved)select(i);
    };
    graphic.onpointerup=()=>{
      const done=drag;
      drag=null;
      if(done?.moved)range.commit();
    };
    graphic.onpointercancel=()=>{
      const undone=drag;
      drag=null;
      if(undone?.moved)range.restore(undone.before);
    };
    graphic.onclick=e=>select(point(e));
    graphic.replaceChildren(g);
  }
  function select(i){
    selected=i;slider.value=String(i);
    const value=b.finance?(b.unit==='%'?percent(values[i]):dollars.format(values[i])):amount(values[i]);
    slider.setAttribute('aria-valuetext',labels[i]+' '+value);
    data.replaceChildren(el('span','',labels[i]),el('strong','',value));
    repaint();
  }
  function repaint(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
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
  if(range){
    range.paint=repaint;
    graphic.classList.add('ranged');
    if(!b.range){
      node.append(range.node);
      if(!demo){
        const history=revisionControls(()=>({mode,span:range.values()}),state=>{
          mode=state.mode;change();range.restore(state.span);
        },()=>controls[['bar','line','table'].indexOf(mode)].textContent+' · '+(range.bounds()?.map(i=>labels[i]).join(' → ')||'—'));
        range.node.append(history.node);
        history.record();
        range.node.addEventListener('change',history.record);
        tabs.addEventListener('click',history.record);
      }
    }
  }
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
          if(root.hasAttribute('data-numbered')||pin.scrollWidth>pin.clientWidth||rail<45)pin.textContent=number(i);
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
      watcher.observe(plane);watcher.observe(img);
      root.addEventListener('labels-changed',layout);
      cleanups.add(()=>{watcher.disconnect();root.removeEventListener('labels-changed',layout)});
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
// Six business exhibits share one readout, one slider and one redraw path.
function analytics(b){
  const {type,labels,values,series}=b;
  const bridge=type==='waterfall',stacked=type==='stacked',grid=type==='multiples',dots=type==='scatter',fan=type==='forecast';
  const node=box('stack'),data=box('data'),graphic=box('chart'),slider=el('input','index');
  // Keep the same series order in light and dark mode.
  const tones=['#1d4fc4,#4a78ee','#0c9ac9,#12a5b8','#c43d63,#d9577c','#c77700,#bd8012','#7a4fc0,#9a70e0','#0a8268,#1a9a78'].map(c=>'light-dark('+c+')');
  const tone=i=>tones[i]||'var(--ru-dim)';
  const hue='var(--ru-hue)',ink='var(--ru-ink)',dim='var(--ru-dim)',rule='var(--ru-line)',soft='var(--ru-soft)',bg='var(--ru-bg)';
  const strong={fill:ink,fontWeight:600,fontSize:'12px',paintOrder:'stroke',stroke:bg,strokeWidth:'3px'};
  const spaced=u=>(u||'').replace(/^(?=[a-z])/i,' ');
  const format=new Intl.NumberFormat(lang,{maximumSignificantDigits:21});
  const fmt=v=>format.format(v);
  const amount=v=>fmt(v)+spaced(b.unit);
  const signed=v=>(v>0?'+':'')+fmt(v);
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
    if(new Set(text).size<ticks.length)text=ticks.map(fmt);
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

    if(bridge){
      const text=names.map((_,i)=>i&&i<n-1?signed(values[i]):fmt(totals[i]));
      const reach=Math.max(...text.map(size))+8,flat=Math.max(need,reach)>W/n;
      const side=flat?Math.min(W*.36,Math.max(...names.map(size))+10):0,step=flat?34:W/n;
      if(flat){H=head+n*step+4;top=head}
      const lo=Math.min(0,...run),span=Math.max(0,...run)-lo||1,thick=flat?18:Math.min(96,step*.68);
      const at=v=>flat?side+(v-lo)/span*(W-side-reach):bottom-(v-lo)/span*(bottom-top);
      const mid=i=>(i+.5)*step+(flat?top:0);
      if(flat)rect(0,mid(selected)-step/2,W,step,soft);
      else rect(mid(selected)-step/2,head,step,bottom-head,soft);
      if(flat)line(at(0),top,at(0),H-4,dim);
      else line(0,at(0),W,at(0),dim);
      names.forEach((name,i)=>{
        const whole=!i||i===n-1,from=at(whole?0:run[i-1]),to=at(run[i]),c=mid(i);
        const start=Math.min(from,to),length=Math.abs(to-from),fill=whole?hue:values[i]<0?tones[2]:tones[1];
        // Fill only the shared distance to zero. A change crossing zero has no base.
        const prior=run[i-1],next=run[i];
        if(!whole&&Math.sign(prior)===Math.sign(next)&&next!==0){
          const zero=at(0),edge=Math.abs(prior)<Math.abs(next)?from:to;
          const offset=Math.min(zero,edge),extent=Math.abs(edge-zero);
          const base='color-mix(in srgb,'+hue+' 24%,'+bg+')';
          if(flat)rect(offset,c-thick/2,extent,thick,base);
          else rect(c-thick/2,offset,thick,extent,base);
          const caption=tr('累計','Total','累计'),label=caption+' '+fmt(totals[i]);
          if(size(label)+8<=(flat?extent:thick)&&(flat||extent>54)){
            word(flat?(zero+edge)/2:c,(flat?c:(zero+edge)/2)+4,label,'middle',{fill:ink,fontSize:'12px'});
          }else if(!flat&&extent>70&&Math.max(size(caption),size(fmt(totals[i])))+6<=thick){
            const center=(zero+edge)/2;
            word(c,center-4,caption,'middle',{fill:ink,fontSize:'11px'});
            word(c,center+12,fmt(totals[i]),'middle',{fill:ink,fontSize:'12px'});
          }
        }
        if(flat){
          if(length)rect(start,c-thick/2,length,thick,fill,1);
          if(i<n-1)line(to,c+thick/2,to,c+step-thick/2,dim);
          word(4,c+4,cut(name,side-10),'start',whole?strong:{});
          word(start+length+5,c+4,text[i],'start',strong);
        }else{
          if(length)rect(c-thick/2,start,thick,length,fill,1);
          if(i<n-1)line(c+thick/2,to,c+step-thick/2,to,dim);
          word(c,start-6,text[i],'middle',strong);
        }
      });
      if(!flat)below(mid,step);
      pick=(x,y)=>Math.floor((flat?y-top:x)/step);
    }else if(stacked){
      const s=scale(0,Math.max(...sums)),y=v=>s.map(v,bottom,top);
      left=Math.min(s.room,W*.35);
      const step=(right-left)/n,thick=Math.min(60,step*.68),x=i=>left+(i+.5)*step;
      rect(x(selected)-step/2,top-20,step,bottom-top+20,soft);
      rules(s,y,left,right);
      sums.forEach((sum,i)=>{
        let base=0;
        series.forEach((item,k)=>{
          const v=item.values[i],y1=y(base+=v),h=y(base-v)-y1,label=fmt(v);
          if(!v)return;
          rect(x(i)-thick/2,y1,thick,Math.max(.5,h-1.5),tone(k));
          if(h>18&&size(label)+4<=thick)word(x(i),y1+h/2+3.5,label,'middle',{fill:k===1||k===3||k>5?'#000c14':'light-dark(#fff,#000c14)',fontWeight:600});
        });
        if(size(fmt(sum))<=step-2)word(x(i),y(sum)-6,fmt(sum),'middle',strong);
      });
      below(x,step);
      pick=x=>Math.floor((x-left)/step);
    }else if(dots){
      const xs=b.xValues,peak=Math.max(...(b.sizes||[1])),R=b.sizes?small?17:24:5;
      const sx=scale(Math.min(...xs),Math.max(...xs),small?3:5),sy=scale(Math.min(...values),Math.max(...values));
      left=sy.room;top=head+4;
      const x=v=>sx.map(v,left+R,right-R),y=v=>sy.map(v,bottom-R,top+R);
      rules(sy,y,left,right);
      sx.ticks.forEach((v,i)=>{line(x(v),top,x(v),bottom);word(x(v),bottom+16,sx.text[i])});
      word(right,bottom+33,'X'+(b.xUnit?' · '+b.xUnit:''),'end');
      const at=labels.map((name,i)=>[x(xs[i]),y(values[i]),b.sizes?R*Math.sqrt(b.sizes[i]/peak):R]);
      const order=labels.map((_,i)=>i).sort((i,j)=>at[j][2]-at[i][2]);
      for(const i of order)dot(...at[i],hue,{'stroke-width':b.sizes?0:1.5,'fill-opacity':i===selected?1:.6});
      dot(at[selected][0],at[selected][1],at[selected][2]+3,'none',{stroke:ink,'stroke-width':1.5});
      // Name what fits, starting with the selection. The readout always has the rest.
      const taken=at.map(([cx,cy,r])=>[cx-r,cy-r,cx+r,cy+r]);
      for(const i of [selected,...order.filter(i=>i!==selected)]){
        const [cx,cy,r]=at[i],text=cut(labels[i],small?90:130),w=size(text),gap=r+6;
        const spots=[[cx+gap,cy-6],[cx-gap-w,cy-6],[cx-w/2,cy-gap-12],[cx-w/2,cy+gap]].filter(([a])=>a>=left&&a+w<=W);
        const spot=spots.find(([a,t])=>t>=top&&t+12<=bottom&&!taken.some((q,j)=>j!==i&&a<q[2]&&a+w>q[0]&&t<q[3]&&t+12>q[1]))||i===selected&&spots[0];
        if(!spot)continue;
        taken.push([spot[0],spot[1],spot[0]+w,spot[1]+12]);
        word(spot[0],spot[1]+10,text,'start',i===selected?strong:{...strong,fontWeight:400});
      }
      pick=(px,py)=>at.reduce((best,[cx,cy],i)=>Math.hypot(cx-px,cy-py)<Math.hypot(at[best][0]-px,at[best][1]-py)?i:best,0);
    }else{
      const lines=fan?[{values}]:series,ahead=labels.map((_,i)=>i).slice(known);
      const all=lines.flatMap(s=>s.values).concat(fan?ahead.flatMap(i=>[bound(b.lower,i),bound(b.upper,i)]):[]);
      const s=scale(Math.min(...all),Math.max(...all),grid?2:4);
      left=Math.min(s.room,W*.35);
      if(grid){
        // One shared scale. Grey lines keep the other series as context.
        const count=lines.length,gap=18,ph=136;
        let cols=Math.min(count,Math.max(1,Math.floor((W-left)/(small?125:180))));
        if(cols>2&&count%cols===1)cols--;
        const pw=(W-left-gap*(cols-1)-6)/cols,step=pw/Math.max(1,n-1);
        H=head+Math.ceil(count/cols)*ph;
        lines.forEach((item,k)=>{
          const x0=left+k%cols*(pw+gap),t=head+Math.floor(k/cols)*ph+28,bot=t+76;
          const x=i=>n>1?x0+i*step:x0+pw/2,y=v=>s.map(v,bot,t),trace=q=>q.values.map((v,i)=>x(i)+','+y(v));
          const value=fmt(item.values[selected]);
          rules(s,y,x0,x0+pw,!(k%cols));
          lines.forEach(q=>q!==item&&path(trace(q),dim,{'stroke-width':1,opacity:.3}));
          line(x(selected),t,x(selected),bot,dim);
          path(trace(item),hue);
          dot(x(selected),y(item.values[selected]),4.5,hue);
          word(x0,t-11,cut(item.name,pw-size(value)-10),'start',strong);
          word(x0+pw,t-11,value,'end',strong);
          word(x0,bot+16,cut(labels[0],pw/2-5),'start');
          if(n>1)word(x0+pw,bot+16,cut(labels[n-1],pw/2-5),'end');
        });
        pick=x=>Math.round((x-left)%(pw+gap)/step);
      }else{
        const room=fan?0:Math.min(W*.27,Math.max(...lines.map(q=>size(q.name)))+18);
        right-=room;
        if(!fan)top=head+8;
        const step=(right-left)/Math.max(1,n-1),x=i=>n>1?left+i*step:(left+right)/2,y=v=>s.map(v,bottom,top);
        rules(s,y,left,right);
        if(ahead.length){
          const pivot=known-1,edge=(list,i)=>x(i)+','+y(i<known?values[i]:bound(list,i)),zone=[pivot,...ahead];
          put('polygon',{points:[...zone.map(i=>edge(b.upper,i)),...zone.reverse().map(i=>edge(b.lower,i))].join(' '),fill:tones[1],opacity:.2});
          line(x(pivot),top-16,x(pivot),bottom,dim);
          const a=tr('實際','Actual','实际'),f=tr('預測','Forecast','预测');
          const split=Math.max(size(a)+10,Math.min(W-size(f)-10,x(pivot)));
          word(split-6,top-7,a,'end');
          word(split+6,top-7,f,'start');
        }
        line(x(selected),top,x(selected),bottom,dim);
        lines.forEach((item,k)=>{
          const points=item.values.map((v,i)=>x(i)+','+y(v)),color=fan?hue:tone(k);
          path(points.slice(0,known),color);
          if(ahead.length)path(points.slice(known-1),color,{'stroke-dasharray':'5 5'});
          dot(x(selected),y(item.values[selected]),5,color);
        });
        if(fan)word(x(n-1)-9,y(values[n-1])-9,fmt(values[n-1]),'end',strong);
        else{
          // Spread end labels apart, then tie each one back to its line.
          const ends=lines.map((q,k)=>({k,name:q.name,from:y(q.values[n-1])})).sort((p,q)=>p.from-q.from);
          let last=-99;
          for(const e of ends)last=e.at=Math.max(last+15,e.from);
          last=bottom+15;
          for(const e of ends.reverse())last=e.at=Math.min(last-15,e.at);
          for(const e of ends){
            line(x(n-1)+4,e.from,x(n-1)+14,e.at,tone(e.k));
            word(x(n-1)+18,e.at+4,cut(e.name,room-14),'start',{fill:ink});
          }
        }
        below(x,step);
        pick=x=>Math.round((x-left)/step);
      }
    }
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
    if(dots)return [['X',fmt(b.xValues[i])+spaced(b.xUnit)],['Y',amount(values[i])],...(b.sizes?[[tr('面積','Area','面积'),fmt(b.sizes[i])]]:[])];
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
function scenarioGrid(b){
  const out=el('output'),table=el('table'),unit=b.unit||'';
  const head=el('tr'),body=el('tbody');
  head.append(el('th','',unit),...b.labels.map(l=>el('th','',l)));
  table.append(append(el('thead'),head),body);
  const distance=Math.max(...b.series.flatMap(s=>s.values.map(v=>Math.abs(v-b.baseline))))||1;
  let active;
  for(const s of b.series){
    const row=el('tr');
    row.append(el('th','',s.name));
    s.values.forEach((n,i)=>{
      const diff=decimalSum([n,-b.baseline]),caption=s.name+' · '+b.labels[i]+' · '+n+unit;
      const cell=button(String(n),()=>{
        active?.setAttribute('aria-pressed','false');
        active=cell;cell.setAttribute('aria-pressed','true');
        out.textContent=caption+'　Δ '+(diff>0?'+':'')+diff+unit;
      });
      cell.setAttribute('aria-label',caption);
      cell.setAttribute('aria-pressed','false');
      cell.style.background='color-mix(in srgb, '+(diff<0?'var(--loss)':'var(--gain)')+' '+(Math.abs(diff)/distance*27)+'%, transparent)';
      row.append(append(el('td'),cell));
    });
    body.append(row);
  }
  return box('stack',el('small','',tr('基準','Baseline','基准')+' '+b.baseline+unit+' · '+tr('選取格子查看差額','Select a cell for its difference','选取格子查看差额')),box('matrix',table),out);
}
function composite(b,demo){
  const total=decimalSum(b.breakdown.map(d=>d.value)),side=box('stack');
  side.append(el('small','',tr('合計','Total','合计')+' '+total+(b.unit||'')));
  for(const d of b.breakdown){
    const bar=el('div','share'),ratio=d.value/total;
    bar.style.width=ratio*100+'%';
    side.append(box('stack',el('span','',d.name+' · '+d.value+' ('+(ratio*100).toFixed(1)+'%)'),bar));
  }
  return box('pair',graph({...b,type:'line'},demo),side);
}
function exhibit(b){
  const node=box('stack',analytics(b)),more=el('details');
  const columns=[tr('項目','Item','项目')],rows=b.labels.map(label=>[label]);
  function add(name,values){
    columns.push(name);
    rows.forEach((row,i)=>row.push(String(values[i])));
  }
  if(b.xValues)add('X '+(b.xUnit||''),b.xValues);
  if(b.values)add((b.xValues?'Y ':'')+(b.unit||tr('數值','Value','数值')),b.values);
  if(b.sizes)add(tr('面積','Area','面积'),b.sizes);
  if(b.series)for(const s of b.series)add(s.name,s.values);
  if(b.lower){
    add(tr('下限','Low'),b.lower);add(tr('上限','High'),b.upper);
    add(tr('類別','Period','类别'),b.labels.map((_,i)=>i<b.actualCount?tr('實際','Actual','实际'):tr('預測','Forecast','预测')));
  }
  if(b.type==='waterfall')rows.push([tr('合計','Total','合计'),decimalSum(b.values)]);
  more.append(el('summary','',tr('資料明細','Data','数据明细')),paintTable({columns,rows},true));
  return append(node,more);
}
const kinds={matrix:scenarioGrid,composite,waterfall:exhibit,stacked:exhibit,forecast:exhibit,scatter:exhibit,multiline:exhibit,multiples:exhibit,bar:graph,line:graph,table:paintTable,cards,gallery,form:response,editor:response,sources,map:coordinates};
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
  const series=[{name:'A',values},{name:'B',values:[7,12,20]}];
  for(const [name,type,props] of [
    [tr('瀑布','Waterfall'),'waterfall',{values:[12,5,-3]}],
    [tr('堆疊','Stacked','堆叠'),'stacked',{series}],
    [tr('多線','Lines','多线'),'multiline',{series}],
    [tr('分面','Panels'),'multiples',{series}],
    [tr('情境','Matrix'),'matrix',{series,baseline:14}],
    [tr('散點','Scatter','散点'),'scatter',{values,xValues:[1,3,4],sizes:[3,6,9]}],
    [tr('預測','Forecast','预测'),'forecast',{values,lower:[12,17,9],upper:[12,17,19],actualCount:2}],
    [tr('組合','Composite','组合'),'composite',{values,breakdown:[{name:'A',value:30},{name:'B',value:13}]}]
  ]){
    const block={type,labels,...props};
    samples.push([name,block,tr('示範','Example','示例')+' '+JSON.stringify(block)]);
  }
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

  const plain=el('div','readingText');
  plain.hidden=true;
  const toggle=button('',()=>{
    const reading=plain.hidden;
    if(reading&&!plain.childElementCount){
      for(const line of summary(view,true).split('\n'))plain.append(el('p','',line));
    }
    for(const node of [...root.children]){
      if(node.matches('header,.readingBar,.readingText,.quoteDraft,.quoteAction'))continue;
      node.hidden=reading;
    }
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
  const folds=()=>[...root.querySelectorAll('section .fold')].filter(f=>f.closest('section')!==root.querySelector('section'));
  if(folds().length){
    const focus=button('',()=>setFocus(focus.getAttribute('aria-pressed')!=='true'));
    focus.className='focusReading';
    function setFocus(on){
      for(const fold of folds())if(fold.getAttribute('aria-expanded')===String(on))fold.click();
      focus.setAttribute('aria-pressed',String(on));
      focus.textContent=on?tr('展開全部','Expand all','展开全部'):tr('只看重點','Key results','只看重点');
    }
    setFocus(false);bar.append(focus);
    toggle.addEventListener('click',()=>{focus.hidden=!plain.hidden});
  }
  if(view.blocks.filter(b=>['table','bar','line'].includes(b.type)).length>1){
    const combined=button(tr('合併選取追問','Ask across selections','合并选取追问'),()=>{
      const sources=[...root.querySelectorAll('section button')].filter(b=>b.selectionText&&!b.hidden&&!b.disabled&&!b.closest('section[hidden]'));
      const parts=sources.map(b=>b.selectionText());
      if(!parts.length){
        info.textContent=tr('請先選取圖表區間或表格列。','Select a chart range or table rows first.','请先选取图表区间或表格行。');
        return;
      }
      const text=[view.title,...parts].join('\n\n');
      if(text.length>16000){
        info.textContent=tr('請縮小選取範圍。','Reduce the selection to fit the editor.','请缩小选取范围。');return;
      }
      info.textContent='';
      const entry=box('stack',response({type:'editor',title:combined.textContent,text}));
      entry.prepend(button(tr('關閉','Close','关闭'),()=>{entry.remove();combined.focus()}));
      draft.prepend(entry);entry.querySelector('textarea').focus();
    });
    const info=status();bar.append(combined,info);
    toggle.addEventListener('click',()=>{combined.hidden=!plain.hidden});
  }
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
  mounted=null;
  root.onpointerup=root.onkeyup=reportHeight=null;
  cleanups.forEach(cleanup=>cleanup());
  cleanups.clear();
  root.replaceChildren();
}
let mounted=null;
function renderPart(b,index){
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
  const before=new Set(cleanups);
  part.append(renderSpecial(b)??kinds[b.type](b,false,index));
  const owned=[...cleanups].filter(c=>!before.has(c));
  part.release=()=>owned.forEach(c=>{c();cleanups.delete(c)});
  return part;
}
// Hosts opt in to revising one block of the same answer. Never infer identity from titles.
function revise(view,index){
  if(!mounted||!Number.isInteger(index)||!view?.blocks?.[index])return false;
  const {current,originals,latest}=mounted;
  const without=v=>JSON.stringify({...v,theme:undefined,blocks:v.blocks.map((b,i)=>i===index?null:b)},
    (_,value)=>value&&typeof value==='object'&&!Array.isArray(value)
      ?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value);
  if(!originals[index]||without(view)!==without(current))return false;
  const first=originals[index],previous=latest[index];
  const next=renderPart(view.blocks[index],index);
  const holder=box('stack revision');
  const tabs=box('row revisions');
  const pair=box('versionGrid');
  const original=tr('原始與我的調整','Original and my edits','原始与我的调整');
  const updated=tr('更新結果','Updated result','更新结果');
  function choose(mode){
    first.hidden=mode===1;next.hidden=mode===0;
    [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
  }
  [original,updated,tr('並排對照','Compare side by side','并排对照')].forEach((name,i)=>tabs.append(button(name,()=>choose(i))));
  const old=previous?.holder||first;
  holder.hidden=old.hidden;
  old.replaceWith(holder);
  previous?.next.release();
  pair.append(first,next);holder.append(tabs,pair);
  choose(1);
  latest[index]={holder,next};
  current.blocks[index]=view.blocks[index];
  const plain=root.querySelector('.readingText');
  plain.replaceChildren();
  if(!plain.hidden)for(const line of summary(current,true).split('\n'))plain.append(el('p','',line));
  return true;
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
    mounted={current:view,originals:[],latest:[]};
    view.blocks.forEach((b,i)=>{
      const part=renderPart(b,i);
      mounted.originals.push(part);root.append(part);
    });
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
// Read host colours without inspecting parent documents or sampling the screen.
let hostScheme=null;
const prefersDark=matchMedia('(prefers-color-scheme: dark)');
function backgroundScheme(){
  const probe=el('span');
  probe.hidden=true;
  document.body.append(probe);
  try{
    const style=getComputedStyle(document.body),html=getComputedStyle(doc);
    const colors=[style.getPropertyValue('--color-background-primary'),style.getPropertyValue('--background'),
      style.backgroundColor,html.backgroundColor];
    for(const color of colors){
      if(!CSS.supports('color',color))continue;
      probe.style.color=color;
      // Use the browser's sRGB conversion for hex, HSL, OKLCH and display-p3.
      const canvas=el('canvas');
      canvas.width=canvas.height=1;
      const ctx=canvas.getContext('2d');
      if(!ctx)break;
      ctx.fillStyle=getComputedStyle(probe).color;
      ctx.fillRect(0,0,1,1);
      const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;
      if(a<230)continue;
      const linear=n=>n<=10?n/3294.6:((n/255+.055)/1.055)**2.4;
      const luminance=.2126*linear(r)+.7152*linear(g)+.0722*linear(b);
      return luminance<.179?'dark':'light';
    }
  }catch{}finally{probe.remove()}
  return null;
}
function syncAppearance(){
  if(disposed)return;
  // A cross-document frame can paint its own canvas behind transparent content.
  // Keep it in sync with explicit host themes, without retriggering the observer.
  if(!embedded&&doc.style.colorScheme!==(hostScheme||''))doc.style.colorScheme=hostScheme||'';
  const declared=getComputedStyle(document.body).colorScheme;
  const scheme=hostScheme||backgroundScheme()||(declared==='normal'?'light dark':'');
  if(root.style.colorScheme!==scheme)root.style.colorScheme=scheme;
}
const appearanceObserver=new MutationObserver(syncAppearance);
for(const node of [doc,document.body])appearanceObserver.observe(node,{
  attributes:true,attributeFilter:['style','class','data-theme','data-color-mode','data-appearance']
});
prefersDark.addEventListener('change',syncAppearance);
let maxHeight=Infinity;
function theme(ctx){
  const limit=ctx?.containerDimensions?.maxHeight;
  if(ctx&&Object.hasOwn(ctx,'containerDimensions'))maxHeight=Number.isFinite(limit)&&limit>0?limit:Infinity;
  if(ctx?.displayMode)doc.dataset.mode=ctx.displayMode;
  reportHeight?.();
  if(['light','dark'].includes(ctx?.theme))hostScheme=ctx.theme;
  else if(ctx?.theme==='auto')hostScheme=null;
  for(const [name,value] of Object.entries(ctx?.styles?.variables||{})){
    if(!/^--color-(background-primary|text-(primary|info)|border-tertiary)$/.test(name))continue;
    if(value===null||value==='')doc.style.removeProperty(name);
    else if(typeof value==='string'&&CSS.supports('color',value))doc.style.setProperty(name,value);
  }
  syncAppearance();
}
async function connect(){
  root.append(el('p','hint','RichUI …'));
  let ready=false,initial=null;
  function notice(text){
    if(!mounted)reset();
    const parent=mounted?root.querySelector('header'):root;
    parent.querySelector('.updateError')?.remove();
    const message=el('p','hint updateError',text);
    message.setAttribute('role','alert');
    parent.append(message);
  }
  window.addEventListener('message',e=>{
    const m=e.data;
    if(disposed||e.source!==parent||m?.jsonrpc!=='2.0')return;
    if(!m.method && pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);return}
    if(m.method==='ui/resource-teardown'){
      post({id:m.id,result:{}});disposed=true;
      appearanceObserver.disconnect();
      prefersDark.removeEventListener('change',syncAppearance);
      for(const finish of pending.values())finish({error:true});
      pending.clear();reset();return;
    }
    if(!ready)return;
    const p=m.params||{};
    if(m.method==='ui/notifications/host-context-changed')theme(p);
    if(m.method==='ui/notifications/tool-input')initial=p.arguments;
    if(m.method==='ui/notifications/tool-result'){
      if(p.isError){notice(p.content?.[0]?.text||'Invalid data');return}
      const content=p.structuredContent;
      if(mounted&&content?.reviseBlock!==undefined){
        try{if(revise(content.view,content.reviseBlock)){root.querySelector('.updateError')?.remove();return}}catch{}
        notice(tr('更新不符，已保留原回答。','Update did not match. Original retained.','更新不匹配，已保留原回答。'));
        return;
      }
      show(content?.view??initial);
    }
    if(m.method==='ui/notifications/tool-cancelled')notice(tr('已取消','Cancelled'));
  });
  try{
    const result=await call('ui/initialize',{protocolVersion:'2026-01-26',appInfo:{name:'rich-ui',version:'2.3.2'},appCapabilities:{availableDisplayModes:['inline','fullscreen']}});
    doc.dataset.mode="inline";capabilities=result.hostCapabilities||{};theme(result.hostContext);ready=true;notify('ui/notifications/initialized');
  }catch{
    if(!disposed)root.replaceChildren(el('p','hint','RichUI · 無法連線，請參閱文字摘要。 / See text summary.'));
  }
}
if(embedded){
  if(getComputedStyle(doc).getPropertyValue('--background').trim())doc.setAttribute('data-embedded','');
  syncAppearance();
  show(embedded);
}else connect();
})();
