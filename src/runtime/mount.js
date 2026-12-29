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
  // Never leave a live action in revision history.
  if(current.blocks[index].type==='action'||view.blocks[index].type==='action')return false;
  if(current.blocks[index].perspective!==view.blocks[index].perspective)return false;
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
  mounted.examples.refresh(current);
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
    for(const key of ['density','interaction','contrast']){
      if(view[key]&&view[key]!=='auto')root.dataset[key]=view[key];
      else delete root.dataset[key];
    }
    const top=el('header');
    if(view.eyebrow)top.append(el('small','eyebrow',view.eyebrow));
    top.append(el('h2','',view.title));
    if(view.description)top.append(el('p','hint',view.description));
    const examples=playground(view);
    root.append(top,examples);
    mounted={current:view,examples,originals:[],latest:[]};
    const columns=view.layout==='columns'?box('reportColumns'):null;
    if(columns)root.append(columns);
    view.blocks.forEach((b,i)=>{
      const part=renderPart(b,i);
      mounted.originals.push(part);(columns||root).append(part);
    });
    const lenses=view.blocks.flatMap((b,i)=>b.perspective?[i]:[]);
    if(lenses.length>1){
      const nav=box('row lenses'),panels=box('lensPanels');
      function choose(index){
        lenses.forEach((j,k)=>{
          panels.children[k].hidden=index!==j;
          nav.children[k].setAttribute('aria-pressed',String(index===j));
        });
      }
      mounted.originals[lenses[0]].before(nav,panels);
      for(const j of lenses){
        nav.append(button(view.blocks[j].perspective,()=>choose(j)));
        panels.append(box('lensPanel',mounted.originals[j]));
      }
      choose(lenses[0]);
    }
    if(view.footnote)root.append(el('footer','footnote',view.footnote));
    reading(view);
    if(!embedded){
      let last=-1;
      reportHeight=()=>{
        // Inline replies grow with their content. Only the host can impose a viewport limit.
        const height=Math.min(maxHeight,Math.ceil(root.getBoundingClientRect().height)+2);
        if(last!==height){last=height;notify('ui/notifications/size-changed',{height})}
      };
      const observer=new ResizeObserver(reportHeight);
      observer.observe(root);cleanups.add(()=>observer.disconnect());
    }
  }catch{
    reset();root.append(el('p','hint',tr('無法顯示，請檢查輸入資料。','Unable to render. Check the input.','无法显示，请检查输入数据。')));
  }
}
