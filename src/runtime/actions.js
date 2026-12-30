function revisionControls(read,apply,describe,reserve=false){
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
    // Fixed frames measure only once. Keep the controls in the initial layout.
    bar.hidden=!reserve&&entries.length<2;
    compare.disabled=entries.length<2;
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
